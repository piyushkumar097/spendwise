-- ============================================================================
-- SpendWise Owner Super Admin Bootstrap (20261127000001)
-- Idempotent & verification-safe: only grants super_admin when a confirmed
-- auth.users account exists for lofi44764@gmail.com.
-- Prerequisite: apply 20261127000000_spendwise_saas_platform.sql first.
-- ============================================================================

DO $$
DECLARE
  target_email CONSTANT TEXT := 'lofi44764@gmail.com';
  target_uid UUID;
BEGIN
  SELECT id INTO target_uid
  FROM auth.users
  WHERE lower(email) = target_email
    AND email_confirmed_at IS NOT NULL
  LIMIT 1;

  IF target_uid IS NULL THEN
    RAISE NOTICE 'No email-confirmed auth.users record found for %. Sign up / confirm email (or sign in with Google) first, then re-run this script.', target_email;
  ELSE
    INSERT INTO public.profiles (user_id, email, full_name, status)
    SELECT
      id,
      email,
      COALESCE(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', 'SpendWise Owner'),
      'active'
    FROM auth.users
    WHERE id = target_uid
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_preferences (user_id)
    VALUES (target_uid)
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.subscriptions (user_id, plan_id, status)
    VALUES (target_uid, 'free', 'active')
    ON CONFLICT (user_id) DO NOTHING;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (target_uid, 'super_admin')
    ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin';

    RAISE NOTICE 'Granted super_admin role to % (user_id=%).', target_email, target_uid;
  END IF;
END $$;
