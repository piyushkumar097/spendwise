-- ============================================================================
-- SpendWise SaaS Platform Additive Migration (20261127000000)
-- Backward-compatible: preserves public.spendwise_user_data and all existing data.
-- Rollback note: new tables/functions/policies can be dropped cleanly without
-- touching auth.users or public.spendwise_user_data.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION public.spendwise_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. User Roles (Server-enforced RBAC; users cannot self-promote)
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'user'
    CHECK (role IN ('super_admin', 'admin', 'support_agent', 'analyst', 'user')),
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

DROP TRIGGER IF EXISTS trg_user_roles_updated_at ON public.user_roles;
CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

CREATE OR REPLACE FUNCTION public.spendwise_has_role(target_uid UUID, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = target_uid
      AND ur.role = ANY(allowed_roles)
  );
$$;

-- 3. Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  country TEXT NOT NULL DEFAULT 'IN',
  preferred_currency CHAR(3) NOT NULL DEFAULT 'INR',
  budget_period TEXT NOT NULL DEFAULT 'monthly'
    CHECK (budget_period IN ('monthly', 'weekly', 'annual', 'custom')),
  user_segment TEXT NOT NULL DEFAULT 'professional'
    CHECK (user_segment IN ('student', 'professional', 'freelancer', 'household')),
  student_mode BOOLEAN NOT NULL DEFAULT false,
  monthly_income_range TEXT,
  financial_goals_focus TEXT[] NOT NULL DEFAULT '{}',
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  onboarding_step INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'disabled', 'pending_deletion')),
  deletion_requested_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at DESC);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

-- 4. User Preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  warning_threshold INTEGER NOT NULL DEFAULT 80 CHECK (warning_threshold BETWEEN 1 AND 100),
  danger_threshold INTEGER NOT NULL DEFAULT 100 CHECK (danger_threshold BETWEEN 50 AND 500),
  notifications JSONB NOT NULL DEFAULT '{"budgetWarnings":true,"spendingAlerts":true,"recurringReminders":true,"goalMilestones":true,"securityAlerts":true,"productAnnouncements":true,"emailDigest":false}'::jsonb,
  dashboard_widgets JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

-- 5. Accounts / Wallets
CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  type TEXT NOT NULL DEFAULT 'bank'
    CHECK (type IN ('cash', 'bank', 'upi', 'card', 'wallet', 'savings')),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  opening_balance NUMERIC(14,2) NOT NULL DEFAULT 0,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_accounts_user ON public.accounts(user_id);

DROP TRIGGER IF EXISTS trg_accounts_updated_at ON public.accounts;
CREATE TRIGGER trg_accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

-- 6. Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  kind TEXT NOT NULL DEFAULT 'expense' CHECK (kind IN ('expense', 'income')),
  icon TEXT NOT NULL DEFAULT 'tag',
  color TEXT NOT NULL DEFAULT '#059669',
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_student_only BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_user ON public.categories(user_id);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

-- 7. Recurring Transactions
CREATE TABLE IF NOT EXISTS public.recurring_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  description TEXT NOT NULL CHECK (char_length(trim(description)) > 0),
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  category_name TEXT NOT NULL,
  merchant TEXT,
  payment_method TEXT,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly', 'custom')),
  interval_days INTEGER CHECK (interval_days IS NULL OR interval_days >= 1),
  next_occurrence DATE NOT NULL,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  last_generated_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recurring_user_next ON public.recurring_transactions(user_id, status, next_occurrence);

DROP TRIGGER IF EXISTS trg_recurring_updated_at ON public.recurring_transactions;
CREATE TRIGGER trg_recurring_updated_at
  BEFORE UPDATE ON public.recurring_transactions
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

-- 8. Transactions (Exact NUMERIC(14,2), Soft-Delete Ready, Duplicate-Safe Recurring FK)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  description TEXT NOT NULL CHECK (char_length(trim(description)) > 0),
  merchant TEXT,
  payment_method TEXT,
  transaction_date DATE NOT NULL,
  notes TEXT,
  receipt_path TEXT,
  recurring_rule_id UUID REFERENCES public.recurring_transactions(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON public.transactions(user_id, transaction_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_user_type ON public.transactions(user_id, type) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_recurring_dedupe
  ON public.transactions(recurring_rule_id, transaction_date)
  WHERE recurring_rule_id IS NOT NULL AND deleted_at IS NULL;

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

-- 9. Budgets & Budget Categories
CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_type TEXT NOT NULL DEFAULT 'monthly' CHECK (period_type IN ('monthly', 'weekly', 'annual', 'custom')),
  period_key TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  start_date DATE,
  end_date DATE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  rollover_enabled BOOLEAN NOT NULL DEFAULT false,
  rollover_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  warning_threshold INTEGER NOT NULL DEFAULT 80,
  danger_threshold INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, period_type, period_key)
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_period ON public.budgets(user_id, period_type, period_key);

DROP TRIGGER IF EXISTS trg_budgets_updated_at ON public.budgets;
CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

CREATE TABLE IF NOT EXISTS public.budget_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id UUID REFERENCES public.budgets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_key TEXT NOT NULL,
  category_name TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, period_key, category_name)
);

CREATE INDEX IF NOT EXISTS idx_budget_categories_user ON public.budget_categories(user_id, period_key);

DROP TRIGGER IF EXISTS trg_budget_categories_updated_at ON public.budget_categories;
CREATE TRIGGER trg_budget_categories_updated_at
  BEFORE UPDATE ON public.budget_categories
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

-- 10. Financial Goals & Contributions
CREATE TABLE IF NOT EXISTS public.financial_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  category TEXT NOT NULL DEFAULT 'Savings Target',
  target_amount NUMERIC(14,2) NOT NULL CHECK (target_amount > 0),
  current_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  deadline DATE,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_goals_user ON public.financial_goals(user_id);

DROP TRIGGER IF EXISTS trg_financial_goals_updated_at ON public.financial_goals;
CREATE TRIGGER trg_financial_goals_updated_at
  BEFORE UPDATE ON public.financial_goals
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

CREATE TABLE IF NOT EXISTS public.goal_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES public.financial_goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  contributed_at DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goal_contributions_goal ON public.goal_contributions(goal_id);

-- 11. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'danger', 'success')),
  action_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, read_at, created_at DESC);

-- 12. Support Tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_support_tickets_updated_at ON public.support_tickets;
CREATE TRIGGER trg_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.spendwise_set_updated_at();

-- 13. Platform Settings, Announcements, Legal Docs, Audit Logs, Error Logs, Subscriptions
CREATE TABLE IF NOT EXISTS public.system_settings (
  id TEXT PRIMARY KEY DEFAULT 'global',
  site_name TEXT NOT NULL DEFAULT 'SpendWise',
  site_description TEXT NOT NULL DEFAULT 'Personal finance, budgeting, and spending intelligence built for real-world financial clarity.',
  brand_logo_url TEXT,
  favicon_url TEXT,
  support_email TEXT NOT NULL DEFAULT 'support@spendwise.app',
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  registration_enabled BOOLEAN NOT NULL DEFAULT true,
  default_currency CHAR(3) NOT NULL DEFAULT 'INR',
  default_theme TEXT NOT NULL DEFAULT 'light' CHECK (default_theme IN ('light', 'dark')),
  announcement JSONB NOT NULL DEFAULT '{"enabled":false,"title":"","message":"","variant":"info"}'::jsonb,
  feature_flags JSONB NOT NULL DEFAULT '{"googleAuth":true,"receiptUploads":true,"recurringAutomation":true,"csvImport":true,"subscriptionsPreview":true}'::jsonb,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.system_settings (id) VALUES ('global') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  variant TEXT NOT NULL DEFAULT 'info' CHECK (variant IN ('info', 'warning', 'success')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.legal_documents (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  current_version TEXT NOT NULL DEFAULT '2.0.0',
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.legal_document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_slug TEXT NOT NULL REFERENCES public.legal_documents(slug) ON DELETE CASCADE,
  version TEXT NOT NULL,
  summary TEXT NOT NULL,
  content_md TEXT NOT NULL,
  requires_reacceptance BOOLEAN NOT NULL DEFAULT false,
  published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (document_slug, version)
);

CREATE TABLE IF NOT EXISTS public.user_legal_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_slug TEXT NOT NULL,
  version TEXT NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, document_slug, version)
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  previous_value JSONB,
  new_value JSONB,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON public.admin_audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS public.error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  route TEXT,
  message TEXT NOT NULL,
  stack TEXT,
  severity TEXT NOT NULL DEFAULT 'error' CHECK (severity IN ('warning', 'error', 'fatal')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_error_logs_created ON public.error_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  monthly_price_inr NUMERIC(10,2) NOT NULL DEFAULT 0,
  monthly_price_usd NUMERIC(10,2) NOT NULL DEFAULT 0,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true
);

INSERT INTO public.subscription_plans (id, name, monthly_price_inr, monthly_price_usd, features) VALUES
  ('free', 'Starter (Free)', 0, 0, '["Unlimited daily transactions","Monthly & category budgets","Student Mode & Pocket Money tracking","CSV export & import","Multi-currency formatting"]'::jsonb),
  ('pro', 'Pro (Architecture Ready)', 0, 0, '["Multi-account ledger & receipt vault","Automated recurring schedules","Printable & PDF financial reports","Priority email support"]'::jsonb),
  ('premium', 'Premium (Architecture Ready)', 0, 0, '["Everything in Pro","Extended audit & export packs","Early access to upcoming bank & tax exports"]'::jsonb)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.subscriptions (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL DEFAULT 'free' REFERENCES public.subscription_plans(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'past_due', 'canceled')),
  provider TEXT,
  provider_subscription_id TEXT,
  current_period_end TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- ROW LEVEL SECURITY & ACCESS CONTROL
-- ============================================================================

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legal_document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_legal_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- User-owned tables: strict auth.uid() = user_id isolation
CREATE POLICY "Users read own role" ON public.user_roles
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id OR public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin']));

CREATE POLICY "Super admins manage roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin']))
  WITH CHECK (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin']));

CREATE POLICY "Users manage own profile" ON public.profiles
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Admins read profiles metadata" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin','support_agent','analyst']));

CREATE POLICY "Users manage own preferences" ON public.user_preferences
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own accounts" ON public.accounts
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own categories" ON public.categories
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own recurring rules" ON public.recurring_transactions
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own transactions" ON public.transactions
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own budgets" ON public.budgets
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own budget categories" ON public.budget_categories
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own goals" ON public.financial_goals
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own goal contributions" ON public.goal_contributions
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own notifications" ON public.notifications
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users manage own legal consents" ON public.user_legal_consents
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users view own subscription" ON public.subscriptions
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users create own support tickets" ON public.support_tickets
  FOR INSERT TO authenticated
  WITH CHECK (user_id IS NULL OR (SELECT auth.uid()) = user_id);

CREATE POLICY "Users read own support tickets" ON public.support_tickets
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin','support_agent']));

CREATE POLICY "Admins update support tickets" ON public.support_tickets
  FOR UPDATE TO authenticated
  USING (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin','support_agent']))
  WITH CHECK (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin','support_agent']));

-- Public read-only configuration & legal docs
CREATE POLICY "Public read system settings" ON public.system_settings
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins update system settings" ON public.system_settings
  FOR UPDATE TO authenticated
  USING (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin']))
  WITH CHECK (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin']));

CREATE POLICY "Public read active announcements" ON public.announcements
  FOR SELECT TO anon, authenticated USING (is_active = true);

CREATE POLICY "Admins manage announcements" ON public.announcements
  FOR ALL TO authenticated
  USING (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin']))
  WITH CHECK (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin']));

CREATE POLICY "Public read legal documents" ON public.legal_documents
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Public read legal versions" ON public.legal_document_versions
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Public read active subscription plans" ON public.subscription_plans
  FOR SELECT TO anon, authenticated USING (is_active = true);

-- Audit logs: read-only for admins; tamper-resistant (no UPDATE/DELETE policies)
CREATE POLICY "Admins read audit logs" ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin','analyst']));

CREATE POLICY "Admins read error logs" ON public.error_logs
  FOR SELECT TO authenticated
  USING (public.spendwise_has_role((SELECT auth.uid()), ARRAY['super_admin','admin']));

-- ============================================================================
-- STORAGE BUCKET FOR RECEIPTS
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'receipts',
  'receipts',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Users manage own receipt files'
  ) THEN
    CREATE POLICY "Users manage own receipt files"
      ON storage.objects
      FOR ALL
      TO authenticated
      USING (bucket_id = 'receipts' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
      WITH CHECK (bucket_id = 'receipts' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;
END $$;

-- ============================================================================
-- SERVER-SIDE RPC FUNCTIONS & AUTH TRIGGER
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_spendwise_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email, ''), '@', 1))
  )
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.subscriptions (user_id, plan_id, status)
  VALUES (NEW.id, 'free', 'active')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_spendwise ON auth.users;
CREATE TRIGGER on_auth_user_created_spendwise
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_spendwise_user();

-- Aggregated platform metrics RPC (never exposes individual user transaction records)
CREATE OR REPLACE FUNCTION public.get_admin_platform_metrics()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller UUID := auth.uid();
  result JSONB;
BEGIN
  IF caller IS NULL OR NOT public.spendwise_has_role(caller, ARRAY['super_admin','admin','analyst']) THEN
    RAISE EXCEPTION 'Forbidden: administrative role required';
  END IF;

  SELECT jsonb_build_object(
    'totalUsers', (SELECT count(*) FROM public.profiles),
    'activeUsers', (SELECT count(*) FROM public.profiles WHERE status = 'active'),
    'suspendedUsers', (SELECT count(*) FROM public.profiles WHERE status = 'suspended'),
    'disabledUsers', (SELECT count(*) FROM public.profiles WHERE status = 'disabled'),
    'totalTransactions', (SELECT count(*) FROM public.transactions WHERE deleted_at IS NULL),
    'totalIncomeRecorded', COALESCE((SELECT sum(amount) FROM public.transactions WHERE deleted_at IS NULL AND type = 'income'), 0),
    'totalExpensesRecorded', COALESCE((SELECT sum(amount) FROM public.transactions WHERE deleted_at IS NULL AND type = 'expense'), 0),
    'recentErrors', (SELECT count(*) FROM public.error_logs WHERE created_at >= now() - interval '24 hours')
  ) INTO result;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.spendwise_request_account_deletion()
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller UUID := auth.uid();
  ts TIMESTAMPTZ := now();
BEGIN
  IF caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  UPDATE public.profiles
  SET status = 'pending_deletion', deletion_requested_at = ts
  WHERE user_id = caller;
  RETURN ts;
END;
$$;
