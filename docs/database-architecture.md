# SnapNotes Database Architecture

This document explains the PostgreSQL database foundation for **SnapNotes** on Supabase, including schema design, relationships, Row Level Security (RLS), unique extension activation counting, `Asia/Dhaka` reporting metrics, strict privacy guarantees, and future backend integration requirements.

**Source Migration:** [`supabase/migrations/20261229000000_database_foundation.sql`](../supabase/migrations/20261229000000_database_foundation.sql)  
**Verification Suite:** [`supabase/tests/verify_database_foundation.sql`](../supabase/tests/verify_database_foundation.sql)

---

## 1. Design Principles & Privacy Guarantees

SnapNotes is a **free, privacy-first, local-first** Chromium extension. The database is intentionally minimal and exists solely for:

1. Minimal user account linkage (`public.profiles`).
2. Server-managed administrator authorization (`private.admin_users`).
3. Privacy-safe aggregate account & activation metrics for the private Admin Dashboard.

### Strict Data Boundary

| Category | Stored in Supabase? | Where It Lives |
| :--- | :--- | :--- |
| Email address, email verification status, signup timestamp | **Yes** (managed by Supabase Auth) | `auth.users` |
| Profile link, `created_at`, `updated_at`, `first_activated_at` | **Yes** (minimal non-PII linkage) | `public.profiles` |
| Administrator allowlist (`user_id`, `granted_at`, `granted_by`) | **Yes** (isolated, server-only) | `private.admin_users` |
| Screenshots, written notes, YouTube URLs, video titles, video timestamps, browsing history, exported documents, Focus Mode history | **NEVER** | User's local device only |
| Browser fingerprints, usage telemetry, third-party analytics | **NEVER** | Not collected |

`auth.users` remains the **single authoritative source** for email addresses, verification timestamps (`email_confirmed_at`), soft-deletion (`deleted_at`), and signup timestamps (`created_at`). `public.profiles` intentionally avoids duplicating personal data.

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    "auth.users" ||--|| "public.profiles" : "1:1 (ON DELETE CASCADE)"
    "auth.users" ||--o| "private.admin_users" : "0..1 admin allowlist (ON DELETE CASCADE)"
    "auth.users" ||--o{ "private.admin_users" : "granted_by (ON DELETE SET NULL)"

    "auth.users" {
        uuid id PK
        text email
        timestamptz created_at
        timestamptz email_confirmed_at
        timestamptz deleted_at
    }

    "public.profiles" {
        uuid id PK, FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz first_activated_at "nullable, write-once"
    }

    "private.admin_users" {
        uuid user_id PK, FK
        timestamptz granted_at
        uuid granted_by FK "nullable"
        text notes "max 200 chars"
    }
```

---

## 3. Tables & Constraints

### `public.profiles`

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, `REFERENCES auth.users(id) ON DELETE CASCADE` | 1:1 link to the Supabase Auth user. Automatically removed when the user deletes their account. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Profile creation timestamp (immutable after insert). |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Automatically updated by `trg_profiles_protect_invariants` on valid updates. |
| `first_activated_at` | `TIMESTAMPTZ` | `NULL` | Write-once timestamp set only when a verified account activates the SnapNotes extension. |

- **Index:** `idx_profiles_first_activated_at` (partial index on `first_activated_at WHERE first_activated_at IS NOT NULL`) accelerates unique activation counts and daily activation queries.

### `private.admin_users`

| Column | Type | Constraints | Purpose |
| :--- | :--- | :--- | :--- |
| `user_id` | `UUID` | `PRIMARY KEY`, `REFERENCES auth.users(id) ON DELETE CASCADE` | Authorized administrator's `auth.users.id`. |
| `granted_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Timestamp when admin permission was granted. |
| `granted_by` | `UUID` | `NULL`, `REFERENCES auth.users(id) ON DELETE SET NULL` | Optional audit reference to who granted admin access. |
| `notes` | `TEXT` | `NULL`, `CHECK (char_length(notes) <= 200)` | Short non-PII note (e.g., `"Owner"`). |

- **Why a separate `private` schema?** Supabase PostgREST exposes `public` by default and does **not** expose `private`. Keeping administrator authorization in `private.admin_users` isolates it from the client Data API, in addition to RLS and revoked privileges.
- **Zero automatic admins:** The migration does not insert any admin records. Admins must be added deliberately by the database owner.

---

## 4. Triggers & Functions

All custom functions specify `SET search_path = ''` and fully qualify schema references (`public.*`, `private.*`, `auth.*`, `pg_catalog.*`) to prevent search-path hijacking and satisfy Supabase Security Advisors.

| Object | Type | Security | Purpose |
| :--- | :--- | :--- | :--- |
| `public.handle_new_user()` | Trigger Function (`AFTER INSERT ON auth.users`) | `SECURITY DEFINER`, `search_path = ''`, revoked from `PUBLIC`/`anon`/`authenticated` | Automatically inserts a `public.profiles` row with `first_activated_at = NULL`. Uses `ON CONFLICT (id) DO NOTHING` to prevent duplicates. Never reads `raw_user_meta_data` for roles or permissions. |
| `public.protect_profile_invariants()` | Trigger Function (`BEFORE UPDATE ON public.profiles`) | `search_path = ''`, revoked from `PUBLIC`/`anon`/`authenticated` | Prevents mutating `id`, `created_at`, or an already-set `first_activated_at`; refreshes `updated_at`. |
| `public.is_admin(p_user_id UUID)` | Server RPC (`BOOLEAN`) | `SECURITY DEFINER`, `STABLE`, `search_path = ''`, `service_role` only | Returns `TRUE` only if `p_user_id` exists in `private.admin_users` **and** has an active, email-verified `auth.users` row. |
| `public.record_verified_activation(p_user_id UUID)` | Server RPC (`TABLE`) | `SECURITY DEFINER`, `search_path = ''`, `service_role` only | Atomically records `first_activated_at` once for a verified, active account. Rejects unverified accounts. Idempotent on subsequent calls. |
| `public.get_admin_user_metrics()` | Server RPC (`TABLE`) | `SECURITY DEFINER`, `STABLE`, `search_path = ''`, `service_role` only | Returns aggregate account and verified signup metrics using `Asia/Dhaka` day boundaries. |
| `public.get_admin_daily_signup_growth(p_days INTEGER DEFAULT 30)` | Server RPC (`TABLE`) | `SECURITY DEFINER`, `STABLE`, `search_path = ''`, `service_role` only | Returns a gap-free `Asia/Dhaka` daily series (`1..365` days) of verified signups, new activations, and cumulative verified accounts. |

The migration also performs an idempotent backfill (`INSERT ... SELECT FROM auth.users ON CONFLICT (id) DO NOTHING`) so any pre-existing users receive a profile safely without touching existing data.

---

## 5. Security Model (RLS & Explicit Grants)

Defense in depth is enforced across schema visibility, SQL privileges, Row Level Security, and trigger invariants:

| Role | `public.profiles` | `private.admin_users` | Privileged RPCs (`is_admin`, `record_verified_activation`, `get_admin_*`) |
| :--- | :--- | :--- | :--- |
| `anon` | **Denied** (revoked + no RLS policy) | **Denied** (private schema + revoked + RLS) | **Denied** (`EXECUTE` revoked) |
| `authenticated` | **`SELECT` own row only** (`(SELECT auth.uid()) = id`). No `INSERT`, `UPDATE`, or `DELETE`. | **Denied** (private schema + revoked + RLS) | **Denied** (`EXECUTE` revoked) |
| `service_role` (trusted server backend) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` (subject to `protect_profile_invariants()`) | `SELECT` only (cannot mint new admins at runtime) | `EXECUTE` granted |
| `postgres` (DB owner / SQL Editor) | Full owner access | Full owner access (used to grant/revoke admins manually) | Full owner access |

### Key Protections
- **No self-escalation:** User-editable `auth.users.raw_user_meta_data` is never consulted for authorization.
- **No client-side activation spoofing:** `authenticated` has zero write privileges on `public.profiles` and cannot execute `record_verified_activation()`.
- **No leaked admin metrics:** All metrics functions are revoked from `PUBLIC`, `anon`, and `authenticated`.
- **Optimized RLS evaluation:** `profiles_select_own` uses `(SELECT auth.uid()) = id` so PostgreSQL evaluates `auth.uid()` once per query rather than per row.

---

## 6. Activation Counting & `Asia/Dhaka` Reporting Logic

### Unique Extension Activation
1. **Signup and login do NOT activate an account:** `handle_new_user()` always initializes `first_activated_at = NULL`.
2. **Email verification is mandatory:** `record_verified_activation(p_user_id)` checks `auth.users.email_confirmed_at IS NOT NULL AND auth.users.deleted_at IS NULL` and raises an authorization error (`SQLSTATE 42501`) for unverified users.
3. **Counted at most once:** `UPDATE public.profiles SET first_activated_at = now() WHERE id = p_user_id AND first_activated_at IS NULL` ensures a user who reinstalls the extension or logs in on multiple Chromium browsers is still counted only once.
4. **Write-once guarantee:** Even server-side updates cannot overwrite a non-null `first_activated_at` due to `trg_profiles_protect_invariants`.

### `Asia/Dhaka` Reporting Day Boundaries
All reporting windows use **`Asia/Dhaka`** (UTC+06:00):
- **Today:** `[v_today 00:00 +06, v_tomorrow 00:00 +06)`
- **Last 7 days:** 7 calendar days inclusive of today (`v_today - 6` through `v_today`)
- **Last 30 days:** 30 calendar days inclusive of today (`v_today - 29` through `v_today`)
- **Verified signup timestamp:** Metrics bucket verified accounts by `auth.users.email_confirmed_at` (with `deleted_at IS NULL`), ensuring unverified accounts are never counted and historical daily counts do not retroactively shift if an old unverified user confirms days later.
- **Unique activated accounts:** Counts `auth.users` joined with `public.profiles` where `deleted_at IS NULL AND email_confirmed_at IS NOT NULL AND first_activated_at IS NOT NULL`.

---

## 7. Future Backend Integration Requirements

When implementing the Vercel Serverless Functions (`api/`) in upcoming phases:

1. **Server-Only Credentials:**
   - Store `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (or Supabase secret key) exclusively as server-side environment variables in Vercel and `.env.local`.
   - **Never** prefix secret keys with `VITE_` or import them in `src/`.
2. **Admin Dashboard API (`/api/admin/metrics`):**
   - Extract the `Authorization: Bearer <access_token>` header from the incoming request.
   - Verify the JWT using `supabaseAdmin.auth.getUser(token)`.
   - Call `supabaseAdmin.rpc('is_admin', { p_user_id: user.id })`. Return `403 Forbidden` unless `true`.
   - Only after verification, call `supabaseAdmin.rpc('get_admin_user_metrics')` and `supabaseAdmin.rpc('get_admin_daily_signup_growth', { p_days: 30 })`.
3. **Extension Activation API (`/api/account/activate` or during extension code exchange):**
   - Verify the caller's live Supabase JWT on the server.
   - Call `supabaseAdmin.rpc('record_verified_activation', { p_user_id: user.id })`.
   - Never trust a `user_id` supplied in the request body; always derive it from the verified JWT.
4. **Account Deletion API (`/api/account/delete`):**
   - Verify the caller's live Supabase JWT on the server.
   - Call `supabaseAdmin.auth.admin.deleteUser(user.id)`.
   - `ON DELETE CASCADE` automatically removes the corresponding `public.profiles` (and any `private.admin_users`) row cleanly.
5. **Frontend TypeScript Types:**
   - After applying the migration to the SnapNotes Supabase project, update the `Database` type in `src/lib/supabase.ts` so `public.profiles` is strongly typed on the frontend.

---

## 8. Applying the Migration & Bootstrapping an Admin

### Applying the Migration
Once connected to the verified SnapNotes Supabase project (`xlhcmtantefahrgpzuyd`):
1. Run [`supabase/migrations/20261229000000_database_foundation.sql`](../supabase/migrations/20261229000000_database_foundation.sql) via Supabase CLI (`supabase db push`), Supabase MCP (`apply_migration`), or the Supabase SQL Editor.
2. Run [`supabase/tests/verify_database_foundation.sql`](../supabase/tests/verify_database_foundation.sql) in the SQL Editor (runs inside `BEGIN; ... ROLLBACK;` and leaves zero test data behind).
3. Run Supabase **Security Advisors** and **Performance Advisors** to confirm zero warnings on `public.profiles`, `private.admin_users`, and the new functions.

### Manually Granting the First Admin (Later, After Creating Your Account)
Never hardcode admin users in migrations. After you register and verify your own account, run this manually in the Supabase SQL Editor (replacing `<YOUR_VERIFIED_USER_UUID>`):

```sql
INSERT INTO private.admin_users (user_id, notes)
VALUES ('<YOUR_VERIFIED_USER_UUID>', 'Primary owner')
ON CONFLICT (user_id) DO NOTHING;
```
