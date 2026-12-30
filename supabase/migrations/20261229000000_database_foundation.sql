-- =============================================================================
-- SnapNotes Database Foundation Migration
-- File: supabase/migrations/20261229000000_database_foundation.sql
--
-- Privacy-first, local-first architecture:
--   - Stores ONLY minimal account identity linkage, activation timestamp,
--     and protected admin authorization.
--   - Strictly stores ZERO screenshots, written notes, YouTube video URLs,
--     video titles, video timestamps, browsing history, exported documents,
--     or Focus Mode history.
--   - Safe, additive, and idempotent. Does not drop, truncate, or overwrite
--     any existing data.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Dedicated private schema for server-managed authorization tables
--    (Not exposed via Supabase PostgREST Data API by default.)
-- -----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private FROM anon;
REVOKE ALL ON SCHEMA private FROM authenticated;
GRANT USAGE ON SCHEMA private TO service_role;

-- -----------------------------------------------------------------------------
-- 2. Minimal public.profiles table
--    Supabase auth.users remains the authoritative source of email,
--    email_confirmed_at (verification status), and signup timestamps.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  first_activated_at TIMESTAMPTZ NULL
);

COMMENT ON TABLE public.profiles IS
  'Minimal account metadata linked 1:1 with auth.users. No PII duplication and no user study content.';
COMMENT ON COLUMN public.profiles.id IS
  'References auth.users(id) with ON DELETE CASCADE.';
COMMENT ON COLUMN public.profiles.first_activated_at IS
  'Write-once timestamp recorded only when a verified account activates the SnapNotes extension.';

CREATE INDEX IF NOT EXISTS idx_profiles_first_activated_at
  ON public.profiles (first_activated_at)
  WHERE first_activated_at IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 3. Protected administrator authorization table (separate from profiles)
--    No user is automatically assigned as admin.
--    Admins must be granted explicitly by database owner via SQL/migration.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS private.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  granted_by UUID NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  notes TEXT NULL,
  CONSTRAINT admin_users_notes_length CHECK (
    notes IS NULL OR pg_catalog.char_length(notes) <= 200
  )
);

COMMENT ON TABLE private.admin_users IS
  'Server-managed administrator allowlist. Isolated in private schema with RLS enabled and zero client access.';

-- -----------------------------------------------------------------------------
-- 4. Row Level Security & Minimum-Privilege Table Grants
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.admin_users ENABLE ROW LEVEL SECURITY;

-- Explicitly revoke default/broad privileges before granting minimum required
REVOKE ALL ON TABLE public.profiles FROM PUBLIC;
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.profiles FROM authenticated;

REVOKE ALL ON TABLE private.admin_users FROM PUBLIC;
REVOKE ALL ON TABLE private.admin_users FROM anon;
REVOKE ALL ON TABLE private.admin_users FROM authenticated;

-- Authenticated users may ONLY read their own profile row (enforced by RLS).
-- They cannot insert, update, or delete profiles or manipulate timestamps.
GRANT SELECT ON TABLE public.profiles TO authenticated;

-- Trusted server-side role (service_role) privileges
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO service_role;
GRANT SELECT ON TABLE private.admin_users TO service_role;

-- RLS policy: authenticated users can SELECT only their own profile
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'profiles_select_own'
  ) THEN
    CREATE POLICY profiles_select_own
      ON public.profiles
      FOR SELECT
      TO authenticated
      USING ((SELECT auth.uid()) = id);
  END IF;
END
$$;

-- Note: No permissive RLS policies exist on private.admin_users.
-- Combined with schema isolation and revoked grants, anon and authenticated
-- users have zero access to administrator records.

-- -----------------------------------------------------------------------------
-- 5. Profile Invariants & updated_at Maintenance Trigger
--    Prevents mutating id, created_at, or an already-recorded first_activated_at.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_invariants()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Profile id is immutable.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Profile created_at is immutable.'
      USING ERRCODE = '42501';
  END IF;

  IF OLD.first_activated_at IS NOT NULL
     AND NEW.first_activated_at IS DISTINCT FROM OLD.first_activated_at THEN
    RAISE EXCEPTION 'Profile first_activated_at is immutable once set.'
      USING ERRCODE = '42501';
  END IF;

  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_invariants() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.protect_profile_invariants() FROM anon;
REVOKE ALL ON FUNCTION public.protect_profile_invariants() FROM authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_trigger
    WHERE tgname = 'trg_profiles_protect_invariants'
      AND tgrelid = 'public.profiles'::regclass
  ) THEN
    CREATE TRIGGER trg_profiles_protect_invariants
      BEFORE UPDATE ON public.profiles
      FOR EACH ROW
      EXECUTE FUNCTION public.protect_profile_invariants();
  END IF;
END
$$;

-- -----------------------------------------------------------------------------
-- 6. Automatic Profile Creation on auth.users INSERT + Safe Backfill
--    - Prevents duplicates with ON CONFLICT (id) DO NOTHING.
--    - Uses fixed empty search_path and SECURITY DEFINER.
--    - Never reads or trusts user_metadata for roles or admin flags.
--    - Never sets first_activated_at during signup or login.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now TIMESTAMPTZ := COALESCE(NEW.created_at, pg_catalog.now());
BEGIN
  INSERT INTO public.profiles (id, created_at, updated_at, first_activated_at)
  VALUES (NEW.id, v_now, v_now, NULL)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_trigger
    WHERE tgname = 'on_auth_user_created'
      AND tgrelid = 'auth.users'::regclass
  ) THEN
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_new_user();
  END IF;
END
$$;

-- Safely backfill profiles for any pre-existing auth.users rows (idempotent)
INSERT INTO public.profiles (id, created_at, updated_at, first_activated_at)
SELECT
  u.id,
  COALESCE(u.created_at, pg_catalog.now()),
  COALESCE(u.created_at, pg_catalog.now()),
  NULL
FROM auth.users AS u
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 7. Server-Side Administrator Check Helper
--    Verifies membership in private.admin_users AND active verified auth.users.
--    Restricted exclusively to service_role (never callable by clients).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM private.admin_users AS au
    INNER JOIN auth.users AS u
      ON u.id = au.user_id
    WHERE au.user_id = p_user_id
      AND u.email_confirmed_at IS NOT NULL
      AND u.deleted_at IS NULL
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin(UUID) FROM anon;
REVOKE ALL ON FUNCTION public.is_admin(UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO service_role;

-- -----------------------------------------------------------------------------
-- 8. Server-Side Unique Extension Activation Recording
--    - Requires an existing, non-deleted, email-verified auth.users record.
--    - Counts activation at most once per verified account (write-once).
--    - Restricted exclusively to service_role.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_verified_activation(p_user_id UUID)
RETURNS TABLE (
  user_id UUID,
  activated BOOLEAN,
  newly_activated BOOLEAN,
  first_activated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email_confirmed_at TIMESTAMPTZ;
  v_activated_at TIMESTAMPTZ;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id is required.'
      USING ERRCODE = '22004';
  END IF;

  SELECT u.email_confirmed_at
  INTO v_email_confirmed_at
  FROM auth.users AS u
  WHERE u.id = p_user_id
    AND u.deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account not found.'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Unverified accounts cannot be activated.'
      USING ERRCODE = '42501';
  END IF;

  -- Ensure a profile exists even if created outside normal flow
  INSERT INTO public.profiles (id)
  VALUES (p_user_id)
  ON CONFLICT (id) DO NOTHING;

  -- Write-once update: only sets first_activated_at when still NULL
  UPDATE public.profiles AS p
  SET first_activated_at = pg_catalog.now()
  WHERE p.id = p_user_id
    AND p.first_activated_at IS NULL
  RETURNING p.first_activated_at INTO v_activated_at;

  IF FOUND THEN
    RETURN QUERY
    SELECT p_user_id, TRUE, TRUE, v_activated_at;
    RETURN;
  END IF;

  SELECT p.first_activated_at
  INTO v_activated_at
  FROM public.profiles AS p
  WHERE p.id = p_user_id;

  RETURN QUERY
  SELECT p_user_id, (v_activated_at IS NOT NULL), FALSE, v_activated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.record_verified_activation(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_verified_activation(UUID) FROM anon;
REVOKE ALL ON FUNCTION public.record_verified_activation(UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.record_verified_activation(UUID) TO service_role;

-- -----------------------------------------------------------------------------
-- 9. Server-Side Admin User Metrics Summary (Asia/Dhaka Day Boundaries)
--    - Total registered accounts (active auth.users)
--    - Total verified accounts (email_confirmed_at IS NOT NULL)
--    - Unique activated accounts (verified + first_activated_at IS NOT NULL)
--    - Today's verified signups (Asia/Dhaka calendar day)
--    - Last 7 days' verified signups (7 Asia/Dhaka calendar days incl. today)
--    - Last 30 days' verified signups (30 Asia/Dhaka calendar days incl. today)
--    Restricted exclusively to service_role.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_admin_user_metrics()
RETURNS TABLE (
  report_timezone TEXT,
  report_date DATE,
  total_registered_accounts BIGINT,
  total_verified_accounts BIGINT,
  unique_activated_accounts BIGINT,
  todays_verified_signups BIGINT,
  last_7_days_verified_signups BIGINT,
  last_30_days_verified_signups BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_tz CONSTANT TEXT := 'Asia/Dhaka';
  v_today DATE := (pg_catalog.now() AT TIME ZONE v_tz)::DATE;
  v_start_today TIMESTAMPTZ := (v_today::TIMESTAMP AT TIME ZONE v_tz);
  v_start_tomorrow TIMESTAMPTZ := ((v_today + 1)::TIMESTAMP AT TIME ZONE v_tz);
  v_start_7d TIMESTAMPTZ := ((v_today - 6)::TIMESTAMP AT TIME ZONE v_tz);
  v_start_30d TIMESTAMPTZ := ((v_today - 29)::TIMESTAMP AT TIME ZONE v_tz);
BEGIN
  RETURN QUERY
  SELECT
    v_tz AS report_timezone,
    v_today AS report_date,
    COUNT(*) FILTER (
      WHERE u.deleted_at IS NULL
    )::BIGINT AS total_registered_accounts,
    COUNT(*) FILTER (
      WHERE u.deleted_at IS NULL
        AND u.email_confirmed_at IS NOT NULL
    )::BIGINT AS total_verified_accounts,
    COUNT(*) FILTER (
      WHERE u.deleted_at IS NULL
        AND u.email_confirmed_at IS NOT NULL
        AND p.first_activated_at IS NOT NULL
    )::BIGINT AS unique_activated_accounts,
    COUNT(*) FILTER (
      WHERE u.deleted_at IS NULL
        AND u.email_confirmed_at IS NOT NULL
        AND u.email_confirmed_at >= v_start_today
        AND u.email_confirmed_at < v_start_tomorrow
    )::BIGINT AS todays_verified_signups,
    COUNT(*) FILTER (
      WHERE u.deleted_at IS NULL
        AND u.email_confirmed_at IS NOT NULL
        AND u.email_confirmed_at >= v_start_7d
        AND u.email_confirmed_at < v_start_tomorrow
    )::BIGINT AS last_7_days_verified_signups,
    COUNT(*) FILTER (
      WHERE u.deleted_at IS NULL
        AND u.email_confirmed_at IS NOT NULL
        AND u.email_confirmed_at >= v_start_30d
        AND u.email_confirmed_at < v_start_tomorrow
    )::BIGINT AS last_30_days_verified_signups
  FROM auth.users AS u
  LEFT JOIN public.profiles AS p
    ON p.id = u.id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_user_metrics() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_user_metrics() FROM anon;
REVOKE ALL ON FUNCTION public.get_admin_user_metrics() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_user_metrics() TO service_role;

-- -----------------------------------------------------------------------------
-- 10. Server-Side Daily Signup Growth Series (Asia/Dhaka Day Boundaries)
--     Returns a complete, gap-free date series for the requested window
--     (clamped between 1 and 365 days, default 30).
--     Restricted exclusively to service_role.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_admin_daily_signup_growth(p_days INTEGER DEFAULT 30)
RETURNS TABLE (
  report_date DATE,
  verified_signups BIGINT,
  new_activations BIGINT,
  cumulative_verified_accounts BIGINT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_tz CONSTANT TEXT := 'Asia/Dhaka';
  v_days INTEGER := LEAST(GREATEST(COALESCE(p_days, 30), 1), 365);
  v_today DATE := (pg_catalog.now() AT TIME ZONE v_tz)::DATE;
  v_start_date DATE := v_today - (v_days - 1);
  v_start_ts TIMESTAMPTZ := (v_start_date::TIMESTAMP AT TIME ZONE v_tz);
  v_end_ts TIMESTAMPTZ := ((v_today + 1)::TIMESTAMP AT TIME ZONE v_tz);
  v_prior_verified BIGINT := 0;
BEGIN
  SELECT COUNT(*)::BIGINT
  INTO v_prior_verified
  FROM auth.users AS u
  WHERE u.deleted_at IS NULL
    AND u.email_confirmed_at IS NOT NULL
    AND u.email_confirmed_at < v_start_ts;

  RETURN QUERY
  WITH days AS (
    SELECT d::DATE AS day_date
    FROM pg_catalog.generate_series(
      v_start_date::TIMESTAMP,
      v_today::TIMESTAMP,
      INTERVAL '1 day'
    ) AS d
  ),
  daily_verified AS (
    SELECT
      (u.email_confirmed_at AT TIME ZONE v_tz)::DATE AS day_date,
      COUNT(*)::BIGINT AS cnt
    FROM auth.users AS u
    WHERE u.deleted_at IS NULL
      AND u.email_confirmed_at IS NOT NULL
      AND u.email_confirmed_at >= v_start_ts
      AND u.email_confirmed_at < v_end_ts
    GROUP BY 1
  ),
  daily_activations AS (
    SELECT
      (p.first_activated_at AT TIME ZONE v_tz)::DATE AS day_date,
      COUNT(*)::BIGINT AS cnt
    FROM public.profiles AS p
    INNER JOIN auth.users AS u
      ON u.id = p.id
    WHERE u.deleted_at IS NULL
      AND u.email_confirmed_at IS NOT NULL
      AND p.first_activated_at IS NOT NULL
      AND p.first_activated_at >= v_start_ts
      AND p.first_activated_at < v_end_ts
    GROUP BY 1
  )
  SELECT
    days.day_date AS report_date,
    COALESCE(dv.cnt, 0)::BIGINT AS verified_signups,
    COALESCE(da.cnt, 0)::BIGINT AS new_activations,
    (
      v_prior_verified
      + SUM(COALESCE(dv.cnt, 0)) OVER (ORDER BY days.day_date ASC)
    )::BIGINT AS cumulative_verified_accounts
  FROM days
  LEFT JOIN daily_verified AS dv
    ON dv.day_date = days.day_date
  LEFT JOIN daily_activations AS da
    ON da.day_date = days.day_date
  ORDER BY days.day_date ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_daily_signup_growth(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_daily_signup_growth(INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.get_admin_daily_signup_growth(INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_daily_signup_growth(INTEGER) TO service_role;
