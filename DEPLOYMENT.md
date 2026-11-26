# SpendWise — Production Deployment & Operations Guide

## 1. Environment Variables (Vercel & Local)

| Variable | Scope | Exposure | Required | Purpose |
|---|---|---|---|---|
| `SUPABASE_URL` | Local `.env.local` + Vercel Production/Preview | Served via `/api/config` | **Yes** | Supabase project HTTPS URL |
| `SUPABASE_ANON_KEY` | Local `.env.local` + Vercel Production/Preview | Served via `/api/config` (browser-safe anon/publishable key only) | **Yes** | Browser Supabase client initialization |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel Server Env Only (**NEVER** prefix with `VITE_`) | Server-only (`api/admin.js`, `api/account.js`, `api/errors.js`) | Required for `/admin` cross-user ops & instant account deletion | Privileged server-side admin verification & user management |
| `SPENDWISE_APP_VERSION` | Optional | Public `/api/health` | No | Deployment release identifier (`2.0.0` default) |

> **Critical Security Note:** Never place `SUPABASE_SERVICE_ROLE_KEY` or Google OAuth `client_secret` in any `VITE_*` variable or commit `.env.local` or `client_secret_*.json` to Git.

---

## 2. Database Migration Steps (Supabase PostgreSQL)

1. Verify `supabase/migrations/20261126000000_spendwise_user_data.sql` is applied (already verified on the live project).
2. Open the Supabase Dashboard → **SQL Editor** and run [`supabase/migrations/20261127000000_spendwise_saas_platform.sql`](./supabase/migrations/20261127000000_spendwise_saas_platform.sql).
   - This migration is **strictly additive and backward-compatible**: it preserves `public.spendwise_user_data` and all existing user records.
   - It creates normalized financial tables (`profiles`, `user_preferences`, `accounts`, `categories`, `transactions`, `budgets`, `budget_categories`, `financial_goals`, `goal_contributions`, `recurring_transactions`, `notifications`), RBAC (`user_roles`, `admin_audit_logs`), platform settings (`system_settings`, `announcements`), legal versioning (`legal_documents`, `legal_document_versions`, `user_legal_consents`), `support_tickets`, `error_logs`, `subscriptions`, RLS policies, and the private `receipts` storage bucket.
3. **Rollback considerations:** Because the migration is additive, rolling back new tables (`DROP TABLE ...`) leaves `auth.users` and `public.spendwise_user_data` untouched. Always take a Supabase point-in-time or logical snapshot before dropping tables in production.

---

## 3. Authentication & Google OAuth Setup

In Supabase Dashboard → **Authentication → URL Configuration**:
- **Site URL:** `https://spendwise097.vercel.app` (or your custom production domain over HTTPS)
- **Redirect URLs:**
  - `https://spendwise097.vercel.app/auth/callback`
  - `http://localhost:5173/auth/callback` (Vite dev)
  - `http://localhost:3000/auth/callback` (Vercel dev)
- Keep **Email** and **Google** providers enabled. Ensure email confirmations remain enabled (`mailer_autoconfirm = false`).

---

## 4. Initialize the Owner Super Admin (`lofi44764@gmail.com`)

Regular users cannot self-promote to admin roles (enforced by RLS and server checks). First ensure [`supabase/migrations/20261127000000_spendwise_saas_platform.sql`](./supabase/migrations/20261127000000_spendwise_saas_platform.sql) has been run and `lofi44764@gmail.com` has registered and verified their email (or signed in with Google OAuth). Then run [`supabase/migrations/20261127000001_grant_owner_super_admin.sql`](./supabase/migrations/20261127000001_grant_owner_super_admin.sql) or execute directly in Supabase SQL Editor:

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'super_admin'
FROM auth.users
WHERE lower(email) = 'lofi44764@gmail.com'
  AND email_confirmed_at IS NOT NULL
ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin';

-- Verify assignment:
SELECT u.email, u.email_confirmed_at, r.role
FROM public.user_roles r
JOIN auth.users u ON u.id = r.user_id
WHERE lower(u.email) = 'lofi44764@gmail.com';
```

---

## 5. Vercel Deployment Checklist

Earlier repository audit detected **no Vercel environment variables configured yet** for `spendwise097`. Before deploying:

```bash
vercel env add SUPABASE_URL production
vercel env add SUPABASE_ANON_KEY production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
# Repeat for preview if desired, then deploy:
vercel --prod
```

Verify post-deploy:
- `GET /api/config` returns `{ "url": "...", "anonKey": "..." }` (status `200`).
- `GET /api/health` reports `status: "healthy"`, `authReachable: true`, `databaseReachable: true`, `saasSchemaApplied: true`, and `serviceRoleConfigured: true`.
- Security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Referrer-Policy`) are returned by `vercel.json`.

---

## 6. Backups, Monitoring & Recovery

- **Automated Backups:** Enable Supabase daily database backups / Point-in-Time Recovery (PITR) on paid Supabase tiers, or schedule `pg_dump` exports to encrypted cold storage.
- **Error Monitoring:** Client `ErrorBoundary` sends sanitized crash telemetry to `POST /api/errors`, stored in `error_logs` and viewable under `/admin/monitoring`.
- **Legal Review:** Before commercial launch or enabling paid subscriptions, have qualified legal counsel review all documents under `/privacy-policy`, `/terms-of-service`, `/financial-disclaimer`, `/cookie-policy`, `/data-deletion`, `/refund-policy`, and `/acceptable-use-policy`.
