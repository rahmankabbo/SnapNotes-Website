-- =============================================================================
-- SnapNotes Database Foundation — Rollback-Safe Verification Suite
-- File: supabase/tests/verify_database_foundation.sql
--
-- Runs entirely inside a single transaction that ends with ROLLBACK.
-- Leaves ZERO test users, ZERO test profiles, and ZERO permanent changes.
-- Execute in Supabase SQL Editor (as postgres) AFTER applying
-- supabase/migrations/20261229000000_database_foundation.sql.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_unverified_id UUID := '00000000-0000-4000-8000-000000000001';
  v_verified_id   UUID := '00000000-0000-4000-8000-000000000002';
  v_other_id      UUID := '00000000-0000-4000-8000-000000000003';
  v_count         INTEGER;
  v_rls_profiles  BOOLEAN;
  v_rls_admins    BOOLEAN;
  v_activated     BOOLEAN;
  v_newly         BOOLEAN;
  v_first_ts      TIMESTAMPTZ;
  v_second_ts     TIMESTAMPTZ;
  v_error_caught  BOOLEAN;
  v_metrics       RECORD;
  v_growth_rows   INTEGER;
BEGIN
  -- 1. Verify tables & RLS flags
  SELECT relrowsecurity INTO v_rls_profiles
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'profiles';

  IF NOT COALESCE(v_rls_profiles, FALSE) THEN
    RAISE EXCEPTION 'FAIL: RLS is not enabled on public.profiles';
  END IF;

  SELECT relrowsecurity INTO v_rls_admins
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'private' AND c.relname = 'admin_users';

  IF NOT COALESCE(v_rls_admins, FALSE) THEN
    RAISE EXCEPTION 'FAIL: RLS is not enabled on private.admin_users';
  END IF;

  -- 2. Verify minimum-privilege grants
  IF has_table_privilege('anon', 'public.profiles', 'SELECT') THEN
    RAISE EXCEPTION 'FAIL: anon must NOT have SELECT on public.profiles';
  END IF;

  IF NOT has_table_privilege('authenticated', 'public.profiles', 'SELECT') THEN
    RAISE EXCEPTION 'FAIL: authenticated must have SELECT on public.profiles';
  END IF;

  IF has_table_privilege('authenticated', 'public.profiles', 'INSERT')
     OR has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.profiles', 'DELETE') THEN
    RAISE EXCEPTION 'FAIL: authenticated must NOT have write privileges on public.profiles';
  END IF;

  IF has_schema_privilege('anon', 'private', 'USAGE')
     OR has_schema_privilege('authenticated', 'private', 'USAGE') THEN
    RAISE EXCEPTION 'FAIL: client roles must NOT have USAGE on private schema';
  END IF;

  IF has_function_privilege('anon', 'public.get_admin_user_metrics()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.get_admin_user_metrics()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.get_admin_daily_signup_growth(integer)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.get_admin_daily_signup_growth(integer)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.record_verified_activation(uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.record_verified_activation(uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.is_admin(uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.is_admin(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: privileged functions must NOT be executable by anon/authenticated';
  END IF;

  -- 3. Insert isolated synthetic auth.users rows (rolled back at end)
  INSERT INTO auth.users (
    id, aud, role, email, raw_user_meta_data, created_at, updated_at, email_confirmed_at
  ) VALUES
    (
      v_unverified_id,
      'authenticated',
      'authenticated',
      'unverified-test@example.invalid',
      '{"role":"admin","is_admin":true}'::jsonb,
      now(),
      now(),
      NULL
    ),
    (
      v_verified_id,
      'authenticated',
      'authenticated',
      'verified-test@example.invalid',
      '{"role":"admin"}'::jsonb,
      now(),
      now(),
      now()
    ),
    (
      v_other_id,
      'authenticated',
      'authenticated',
      'other-test@example.invalid',
      '{}'::jsonb,
      now(),
      now(),
      now()
    );

  -- 4. Verify trigger automatically created profiles with NULL first_activated_at
  SELECT COUNT(*) INTO v_count
  FROM public.profiles
  WHERE id IN (v_unverified_id, v_verified_id, v_other_id)
    AND first_activated_at IS NULL;

  IF v_count <> 3 THEN
    RAISE EXCEPTION 'FAIL: Expected 3 auto-created unactivated profiles, got %', v_count;
  END IF;

  -- 5. Verify duplicate prevention (ON CONFLICT DO NOTHING)
  INSERT INTO public.profiles (id) VALUES (v_verified_id) ON CONFLICT (id) DO NOTHING;
  SELECT COUNT(*) INTO v_count FROM public.profiles WHERE id = v_verified_id;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: Duplicate profile detected';
  END IF;

  -- 6. Verify user_metadata {"role":"admin"} NEVER grants admin privileges
  IF public.is_admin(v_unverified_id) OR public.is_admin(v_verified_id) THEN
    RAISE EXCEPTION 'FAIL: user_metadata must NEVER grant admin status';
  END IF;

  -- 7. Verify unverified user CANNOT be activated
  v_error_caught := FALSE;
  BEGIN
    PERFORM * FROM public.record_verified_activation(v_unverified_id);
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_error_caught := TRUE;
  END;
  IF NOT v_error_caught THEN
    RAISE EXCEPTION 'FAIL: Unverified user activation should have been rejected';
  END IF;

  -- 8. Verify verified user activation succeeds ONCE and is idempotent on repeat
  SELECT r.activated, r.newly_activated, r.first_activated_at
  INTO v_activated, v_newly, v_first_ts
  FROM public.record_verified_activation(v_verified_id) AS r;

  IF NOT (v_activated AND v_newly AND v_first_ts IS NOT NULL) THEN
    RAISE EXCEPTION 'FAIL: First verified activation did not succeed as expected';
  END IF;

  SELECT r.activated, r.newly_activated, r.first_activated_at
  INTO v_activated, v_newly, v_second_ts
  FROM public.record_verified_activation(v_verified_id) AS r;

  IF NOT (v_activated AND NOT v_newly AND v_second_ts = v_first_ts) THEN
    RAISE EXCEPTION 'FAIL: Second activation must be idempotent and preserve original timestamp';
  END IF;

  -- 9. Verify first_activated_at immutability trigger
  v_error_caught := FALSE;
  BEGIN
    UPDATE public.profiles
    SET first_activated_at = now() + INTERVAL '1 hour'
    WHERE id = v_verified_id;
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_error_caught := TRUE;
  END;
  IF NOT v_error_caught THEN
    RAISE EXCEPTION 'FAIL: Mutating first_activated_at after activation should have been rejected';
  END IF;

  -- 10. Verify RLS & privilege isolation as anon and authenticated roles
  EXECUTE 'SET LOCAL ROLE anon';
  v_error_caught := FALSE;
  BEGIN
    PERFORM 1 FROM public.profiles LIMIT 1;
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_error_caught := TRUE;
  END;
  IF NOT v_error_caught THEN
    RAISE EXCEPTION 'FAIL: anon must be denied SELECT on public.profiles';
  END IF;
  EXECUTE 'RESET ROLE';

  EXECUTE format('SET LOCAL request.jwt.claim.sub = %L', v_verified_id::text);
  EXECUTE 'SET LOCAL request.jwt.claim.role = ''authenticated''';
  EXECUTE format(
    'SET LOCAL request.jwt.claims = %L',
    json_build_object('sub', v_verified_id::text, 'role', 'authenticated')::text
  );
  EXECUTE 'SET LOCAL ROLE authenticated';

  SELECT COUNT(*) INTO v_count FROM public.profiles;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL: Authenticated user should only see 1 own profile row, saw %', v_count;
  END IF;

  v_error_caught := FALSE;
  BEGIN
    UPDATE public.profiles SET first_activated_at = now() WHERE id = v_verified_id;
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_error_caught := TRUE;
  END;
  IF NOT v_error_caught THEN
    RAISE EXCEPTION 'FAIL: Authenticated user must not be able to UPDATE public.profiles';
  END IF;

  v_error_caught := FALSE;
  BEGIN
    PERFORM * FROM public.get_admin_user_metrics();
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_error_caught := TRUE;
  END;
  IF NOT v_error_caught THEN
    RAISE EXCEPTION 'FAIL: Authenticated user must not execute get_admin_user_metrics()';
  END IF;

  v_error_caught := FALSE;
  BEGIN
    PERFORM 1 FROM private.admin_users LIMIT 1;
  EXCEPTION
    WHEN insufficient_privilege THEN
      v_error_caught := TRUE;
  END;
  IF NOT v_error_caught THEN
    RAISE EXCEPTION 'FAIL: Authenticated user must not access private.admin_users';
  END IF;

  EXECUTE 'RESET ROLE';

  -- 11. Verify metrics & daily growth functions execute cleanly
  SELECT * INTO v_metrics FROM public.get_admin_user_metrics();
  IF v_metrics.report_timezone <> 'Asia/Dhaka' THEN
    RAISE EXCEPTION 'FAIL: Expected Asia/Dhaka timezone, got %', v_metrics.report_timezone;
  END IF;
  IF v_metrics.total_registered_accounts < 3
     OR v_metrics.total_verified_accounts < 2
     OR v_metrics.unique_activated_accounts < 1 THEN
    RAISE EXCEPTION 'FAIL: Unexpected metrics counts: %', v_metrics;
  END IF;

  SELECT COUNT(*) INTO v_growth_rows FROM public.get_admin_daily_signup_growth(30);
  IF v_growth_rows <> 30 THEN
    RAISE EXCEPTION 'FAIL: Expected 30 daily growth rows, got %', v_growth_rows;
  END IF;

  -- 12. Verify ON DELETE CASCADE removes profile when auth.users row is deleted
  DELETE FROM auth.users WHERE id = v_other_id;
  SELECT COUNT(*) INTO v_count FROM public.profiles WHERE id = v_other_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL: Profile was not cascade-deleted on auth.users deletion';
  END IF;

  RAISE NOTICE 'ALL 12 DATABASE FOUNDATION VERIFICATION CHECKS PASSED.';
END
$$;

ROLLBACK;
