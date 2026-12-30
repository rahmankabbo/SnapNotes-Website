-- =============================================================================
-- SnapNotes Database Hardening, Extension PKCE Codes & Serverless Rate Limits
-- File: supabase/migrations/20261230000000_hardening_and_extension_auth.sql
--
-- Safe, additive, idempotent migration:
--   1. Hardens pre-existing public.rls_auto_enable() event trigger privileges
--      (fixes Supabase Security Advisor lints 0028 & 0029).
--   2. Adds covering index on private.admin_users(granted_by)
--      (fixes Performance Advisor lint 0001).
--   3. Creates private.extension_auth_codes + atomic single-use PKCE
--      consumption RPC for secure cross-Chromium extension authentication.
--   4. Creates private.rate_limit_buckets + atomic check_rate_limit RPC for
--      stateless Vercel Serverless Function rate limiting (zero PII stored).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Harden pre-existing Supabase event-trigger helper function
--    Event trigger functions are invoked internally by PostgreSQL; client roles
--    (anon, authenticated) must never execute them via PostgREST RPC.
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'rls_auto_enable'
      AND p.pronargs = 0
  ) THEN
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM anon;
    REVOKE ALL ON FUNCTION public.rls_auto_enable() FROM authenticated;
  END IF;
END
$$;

-- -----------------------------------------------------------------------------
-- 2. Covering index on private.admin_users(granted_by) FK
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_admin_users_granted_by
  ON private.admin_users (granted_by)
  WHERE granted_by IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 3. Short-lived, single-use PKCE extension authorization codes
--    Raw code is NEVER stored — only its SHA-256 hex digest (code_hash).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS private.extension_auth_codes (
  code_hash TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  code_challenge TEXT NOT NULL,
  state TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT extension_auth_codes_hash_len CHECK (
    pg_catalog.char_length(code_hash) = 64
  ),
  CONSTRAINT extension_auth_codes_challenge_len CHECK (
    pg_catalog.char_length(code_challenge) BETWEEN 43 AND 128
  ),
  CONSTRAINT extension_auth_codes_state_len CHECK (
    pg_catalog.char_length(state) BETWEEN 8 AND 128
  )
);

COMMENT ON TABLE private.extension_auth_codes IS
  'Ephemeral, single-use SHA-256 hashed PKCE handoff codes for Chrome/Edge/Brave/Arc extension auth.';

CREATE INDEX IF NOT EXISTS idx_extension_auth_codes_user_id
  ON private.extension_auth_codes (user_id);

CREATE INDEX IF NOT EXISTS idx_extension_auth_codes_expires_at
  ON private.extension_auth_codes (expires_at);

ALTER TABLE private.extension_auth_codes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE private.extension_auth_codes FROM PUBLIC;
REVOKE ALL ON TABLE private.extension_auth_codes FROM anon;
REVOKE ALL ON TABLE private.extension_auth_codes FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE private.extension_auth_codes TO service_role;

-- Atomic server-only code issuance (with automatic expired code pruning)
CREATE OR REPLACE FUNCTION public.create_extension_auth_code(
  p_code_hash TEXT,
  p_user_id UUID,
  p_code_challenge TEXT,
  p_state TEXT,
  p_ttl_seconds INTEGER DEFAULT 120
)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ttl INTEGER := LEAST(GREATEST(COALESCE(p_ttl_seconds, 120), 30), 300);
  v_expires_at TIMESTAMPTZ := pg_catalog.now() + pg_catalog.make_interval(secs => v_ttl);
  v_email_confirmed_at TIMESTAMPTZ;
BEGIN
  SELECT u.email_confirmed_at
  INTO v_email_confirmed_at
  FROM auth.users AS u
  WHERE u.id = p_user_id
    AND u.deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Email must be verified before connecting the extension.'
      USING ERRCODE = '42501';
  END IF;

  -- Prune expired or already-consumed codes older than 10 minutes
  DELETE FROM private.extension_auth_codes
  WHERE expires_at < pg_catalog.now() - INTERVAL '10 minutes';

  INSERT INTO private.extension_auth_codes (
    code_hash,
    user_id,
    code_challenge,
    state,
    expires_at
  )
  VALUES (
    p_code_hash,
    p_user_id,
    p_code_challenge,
    p_state,
    v_expires_at
  );

  RETURN v_expires_at;
END;
$$;

REVOKE ALL ON FUNCTION public.create_extension_auth_code(TEXT, UUID, TEXT, TEXT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_extension_auth_code(TEXT, UUID, TEXT, TEXT, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.create_extension_auth_code(TEXT, UUID, TEXT, TEXT, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.create_extension_auth_code(TEXT, UUID, TEXT, TEXT, INTEGER) TO service_role;

-- Atomic single-use PKCE verification & consumption
CREATE OR REPLACE FUNCTION public.consume_extension_auth_code(
  p_code_hash TEXT,
  p_code_challenge TEXT,
  p_state TEXT
)
RETURNS TABLE (
  user_id UUID,
  email TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_email TEXT;
BEGIN
  UPDATE private.extension_auth_codes AS c
  SET consumed_at = pg_catalog.now()
  WHERE c.code_hash = p_code_hash
    AND c.code_challenge = p_code_challenge
    AND c.state = p_state
    AND c.consumed_at IS NULL
    AND c.expires_at > pg_catalog.now()
  RETURNING c.user_id INTO v_user_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT u.email
  INTO v_email
  FROM auth.users AS u
  WHERE u.id = v_user_id
    AND u.deleted_at IS NULL
    AND u.email_confirmed_at IS NOT NULL;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  RETURN QUERY SELECT v_user_id, v_email;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_extension_auth_code(TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.consume_extension_auth_code(TEXT, TEXT, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.consume_extension_auth_code(TEXT, TEXT, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.consume_extension_auth_code(TEXT, TEXT, TEXT) TO service_role;

-- -----------------------------------------------------------------------------
-- 4. Privacy-Safe Serverless Rate Limiting (Hashed Bucket Keys Only, Zero PII)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS private.rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 1,
  window_reset_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT rate_limit_buckets_key_len CHECK (
    pg_catalog.char_length(bucket_key) BETWEEN 8 AND 128
  )
);

COMMENT ON TABLE private.rate_limit_buckets IS
  'Stateless serverless rate-limit counters keyed by hashed route+actor identifiers. Stores zero PII.';

CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_reset
  ON private.rate_limit_buckets (window_reset_at);

ALTER TABLE private.rate_limit_buckets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE private.rate_limit_buckets FROM PUBLIC;
REVOKE ALL ON TABLE private.rate_limit_buckets FROM anon;
REVOKE ALL ON TABLE private.rate_limit_buckets FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE private.rate_limit_buckets TO service_role;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_bucket_key TEXT,
  p_max_requests INTEGER,
  p_window_seconds INTEGER
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining INTEGER,
  reset_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now TIMESTAMPTZ := pg_catalog.now();
  v_window INTERVAL := pg_catalog.make_interval(secs => GREATEST(p_window_seconds, 1));
  v_count INTEGER;
  v_reset TIMESTAMPTZ;
BEGIN
  -- Periodically clean up stale expired buckets
  DELETE FROM private.rate_limit_buckets
  WHERE window_reset_at < v_now - INTERVAL '1 hour';

  INSERT INTO private.rate_limit_buckets (bucket_key, request_count, window_reset_at)
  VALUES (p_bucket_key, 1, v_now + v_window)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    request_count = CASE
      WHEN private.rate_limit_buckets.window_reset_at <= v_now THEN 1
      ELSE private.rate_limit_buckets.request_count + 1
    END,
    window_reset_at = CASE
      WHEN private.rate_limit_buckets.window_reset_at <= v_now THEN v_now + v_window
      ELSE private.rate_limit_buckets.window_reset_at
    END
  RETURNING private.rate_limit_buckets.request_count, private.rate_limit_buckets.window_reset_at
  INTO v_count, v_reset;

  RETURN QUERY
  SELECT
    (v_count <= p_max_requests) AS allowed,
    GREATEST(p_max_requests - v_count, 0) AS remaining,
    v_reset AS reset_at;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
