import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2";

const CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;
const CODE_RE = /^[A-Za-z0-9_-]{16,128}$/;
const VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;
const STATE_RE = /^[A-Za-z0-9._-]{8,128}$/;
const ALLOWED_DAY_WINDOWS = new Set([7, 14, 30, 90, 365]);

const BASE_HEADERS: Record<string, string> = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, ...extraHeaders },
  });
}

function getSupabaseAdmin(): { url: string; admin: SupabaseClient; anonKey: string } {
  const url = (Deno.env.get("SUPABASE_URL") ?? "").trim();
  const serviceRoleKey = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "").trim();
  const anonKey = (Deno.env.get("SUPABASE_ANON_KEY") ?? serviceRoleKey).trim();

  if (!url || !serviceRoleKey) {
    throw new Error("Edge runtime missing Supabase credentials.");
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return { url, admin, anonKey };
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );
  return bytesToHex(new Uint8Array(digest));
}

async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );
  return bytesToBase64Url(new Uint8Array(digest));
}

function generateOpaqueCode(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

async function getEdgePeerKey(req: Request): Promise<string> {
  const peerIp =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() ||
    "unknown";
  return (await sha256Hex(`peer:${peerIp}`)).slice(0, 32);
}

async function getClientActorKey(req: Request): Promise<string> {
  const explicit = req.headers.get("x-snapnotes-actor-hash")?.trim();
  if (explicit && /^[a-f0-9]{16,64}$/i.test(explicit)) {
    return explicit.toLowerCase().slice(0, 32);
  }
  return getEdgePeerKey(req);
}

async function enforceRateLimit(
  admin: SupabaseClient,
  routeKey: string,
  actorKey: string,
  maxRequests: number,
  windowSeconds: number
): Promise<{ allowed: boolean; headers: Record<string, string> }> {
  const bucketKey = await sha256Hex(`rl:${routeKey}:${actorKey}`);
  const { data, error } = await admin.rpc("check_rate_limit", {
    p_bucket_key: bucketKey,
    p_max_requests: maxRequests,
    p_window_seconds: windowSeconds,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    return { allowed: true, headers: {} };
  }

  const row = data[0] as {
    allowed: boolean;
    remaining: number;
    reset_at: string;
  };
  const headers: Record<string, string> = {
    "X-RateLimit-Remaining": String(row.remaining ?? 0),
  };
  if (row.reset_at) {
    headers["X-RateLimit-Reset"] = row.reset_at;
  }

  return { allowed: Boolean(row.allowed), headers };
}

async function verifyUser(
  req: Request,
  admin: SupabaseClient
): Promise<{ user: User | null; response?: Response }> {
  const authHeader = req.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    return {
      user: null,
      response: jsonResponse(
        { error: "Missing or invalid authorization token." },
        401
      ),
    };
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token || token.length < 20) {
    return {
      user: null,
      response: jsonResponse({ error: "Invalid authorization token." }, 401),
    };
  }

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) {
    return {
      user: null,
      response: jsonResponse({ error: "Session expired or unauthorized." }, 401),
    };
  }

  return { user: data.user };
}

async function parseJson<T extends Record<string, unknown>>(
  req: Request
): Promise<T | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as T) : null;
  } catch {
    return null;
  }
}

function normalizeRoute(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, "");
  const idx = cleaned.indexOf("/snapnotes-backend");
  if (idx >= 0) {
    return cleaned.slice(idx + "/snapnotes-backend".length) || "/";
  }
  return cleaned || "/";
}

function resolveExtensionCors(req: Request): {
  allowed: boolean;
  headers: Record<string, string>;
} {
  const origin = req.headers.get("origin") ?? "";
  if (!origin) return { allowed: true, headers: {} };

  // Strict exact origin allowlist — no arbitrary *.vercel.app wildcard matching
  const allowedOrigins = new Set([
    "https://snap-notes-extension.vercel.app",
    "https://snap-notes-extension-git-feat-auth-backend-admin-seam8.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);

  let allowed = allowedOrigins.has(origin);
  if (!allowed && /^chrome-extension:\/\/[a-p]{32}$/.test(origin)) {
    allowed = true;
  }

  if (!allowed) {
    return { allowed: false, headers: {} };
  }

  return {
    allowed: true,
    headers: {
      "Access-Control-Allow-Origin": origin,
      Vary: "Origin",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, apikey, Authorization",
    },
  };
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const route = normalizeRoute(url.pathname);

  try {
    const { url: supabaseUrl, admin, anonKey } = getSupabaseAdmin();

    // ------------------------------------------------------------------
    // 1. POST /account/activate
    // ------------------------------------------------------------------
    if (route === "/account/activate") {
      if (req.method !== "POST") {
        return jsonResponse({ error: "Method not allowed." }, 405, { Allow: "POST" });
      }
      const { user, response } = await verifyUser(req, admin);
      if (!user) return response!;

      const rl = await enforceRateLimit(admin, "account-activate", user.id, 10, 60);
      if (!rl.allowed) {
        return jsonResponse(
          { error: "Too many requests. Please wait a moment and try again." },
          429,
          rl.headers
        );
      }

      if (!user.email_confirmed_at) {
        return jsonResponse(
          { error: "Email address must be verified before activating SnapNotes." },
          403,
          rl.headers
        );
      }

      const { data, error } = await admin.rpc("record_verified_activation", {
        p_user_id: user.id,
      });

      if (error || !Array.isArray(data) || data.length === 0) {
        return jsonResponse(
          { error: error?.message ?? "Could not record account activation." },
          400,
          rl.headers
        );
      }

      const row = data[0] as {
        user_id: string;
        activated: boolean;
        newly_activated: boolean;
        first_activated_at: string | null;
      };

      return jsonResponse(
        {
          userId: row.user_id,
          activated: row.activated,
          newlyActivated: row.newly_activated,
          firstActivatedAt: row.first_activated_at,
        },
        200,
        rl.headers
      );
    }

    // ------------------------------------------------------------------
    // 2. POST /account/delete
    // ------------------------------------------------------------------
    if (route === "/account/delete") {
      if (req.method !== "POST") {
        return jsonResponse({ error: "Method not allowed." }, 405, { Allow: "POST" });
      }
      const { user, response } = await verifyUser(req, admin);
      if (!user) return response!;

      const rl = await enforceRateLimit(admin, "account-delete", user.id, 5, 300);
      if (!rl.allowed) {
        return jsonResponse(
          { error: "Too many requests. Please wait a moment and try again." },
          429,
          rl.headers
        );
      }

      const body = await parseJson<{ confirmation?: unknown }>(req);
      if (body?.confirmation !== "DELETE") {
        return jsonResponse(
          { error: 'Explicit confirmation ("DELETE") is required.' },
          400,
          rl.headers
        );
      }

      const { error } = await admin.auth.admin.deleteUser(user.id);
      if (error) {
        return jsonResponse(
          { error: "Unable to delete account right now. Please try again." },
          500,
          rl.headers
        );
      }

      return jsonResponse({ deleted: true }, 200, rl.headers);
    }

    // ------------------------------------------------------------------
    // 3. GET /admin/status
    // ------------------------------------------------------------------
    if (route === "/admin/status") {
      if (req.method !== "GET") {
        return jsonResponse({ error: "Method not allowed." }, 405, { Allow: "GET" });
      }
      const { user, response } = await verifyUser(req, admin);
      if (!user) return response!;

      const rl = await enforceRateLimit(admin, "admin-status", user.id, 30, 60);
      if (!rl.allowed) {
        return jsonResponse(
          { error: "Too many requests. Please wait a moment and try again." },
          429,
          rl.headers
        );
      }

      const { data, error } = await admin.rpc("is_admin", {
        p_user_id: user.id,
      });

      return jsonResponse(
        { isAdmin: error ? false : Boolean(data) },
        200,
        rl.headers
      );
    }

    // ------------------------------------------------------------------
    // 4. GET /admin/metrics
    // ------------------------------------------------------------------
    if (route === "/admin/metrics") {
      if (req.method !== "GET") {
        return jsonResponse({ error: "Method not allowed." }, 405, { Allow: "GET" });
      }
      const { user, response } = await verifyUser(req, admin);
      if (!user) return response!;

      const rl = await enforceRateLimit(admin, "admin-metrics", user.id, 30, 60);
      if (!rl.allowed) {
        return jsonResponse(
          { error: "Too many requests. Please wait a moment and try again." },
          429,
          rl.headers
        );
      }

      const { data: isAdmin, error: adminErr } = await admin.rpc("is_admin", {
        p_user_id: user.id,
      });

      if (adminErr || !isAdmin) {
        return jsonResponse(
          { error: "Administrator access required." },
          403,
          rl.headers
        );
      }

      const rawDays = Number.parseInt(url.searchParams.get("days") ?? "30", 10);
      const days = ALLOWED_DAY_WINDOWS.has(rawDays) ? rawDays : 30;

      const [summaryRes, growthRes] = await Promise.all([
        admin.rpc("get_admin_user_metrics"),
        admin.rpc("get_admin_daily_signup_growth", { p_days: days }),
      ]);

      if (summaryRes.error || growthRes.error) {
        return jsonResponse(
          { error: "Unable to load administrative metrics." },
          500,
          rl.headers
        );
      }

      const summaryRow = Array.isArray(summaryRes.data)
        ? summaryRes.data[0] ?? null
        : null;

      return jsonResponse(
        {
          days,
          summary: summaryRow,
          dailyGrowth: Array.isArray(growthRes.data) ? growthRes.data : [],
        },
        200,
        rl.headers
      );
    }

    // ------------------------------------------------------------------
    // 5. POST /auth/extension-code
    // ------------------------------------------------------------------
    if (route === "/auth/extension-code") {
      if (req.method !== "POST") {
        return jsonResponse({ error: "Method not allowed." }, 405, { Allow: "POST" });
      }
      const { user, response } = await verifyUser(req, admin);
      if (!user) return response!;

      const rl = await enforceRateLimit(admin, "extension-code", user.id, 10, 60);
      if (!rl.allowed) {
        return jsonResponse(
          { error: "Too many requests. Please wait a moment and try again." },
          429,
          rl.headers
        );
      }

      if (!user.email_confirmed_at) {
        return jsonResponse(
          { error: "Please verify your email address before connecting the extension." },
          403,
          rl.headers
        );
      }

      const body = await parseJson<{ codeChallenge?: unknown; state?: unknown }>(req);
      const codeChallenge =
        typeof body?.codeChallenge === "string" ? body.codeChallenge.trim() : "";
      const state = typeof body?.state === "string" ? body.state.trim() : "";

      if (!CHALLENGE_RE.test(codeChallenge)) {
        return jsonResponse(
          { error: "Invalid PKCE code_challenge parameter." },
          400,
          rl.headers
        );
      }

      if (!STATE_RE.test(state)) {
        return jsonResponse({ error: "Invalid state parameter." }, 400, rl.headers);
      }

      const rawCode = generateOpaqueCode();
      const codeHash = await sha256Hex(rawCode);

      const { data: expiresAt, error } = await admin.rpc(
        "create_extension_auth_code",
        {
          p_code_hash: codeHash,
          p_user_id: user.id,
          p_code_challenge: codeChallenge,
          p_state: state,
          p_ttl_seconds: 120,
        }
      );

      if (error) {
        return jsonResponse(
          { error: error.message ?? "Unable to generate extension authentication code." },
          400,
          rl.headers
        );
      }

      return jsonResponse({ code: rawCode, state, expiresAt }, 200, rl.headers);
    }

    // ------------------------------------------------------------------
    // 6. POST /auth/extension-exchange
    // ------------------------------------------------------------------
    if (route === "/auth/extension-exchange") {
      const cors = resolveExtensionCors(req);
      if (req.method === "OPTIONS") {
        return new Response(null, {
          status: cors.allowed ? 204 : 403,
          headers: { ...BASE_HEADERS, ...cors.headers },
        });
      }
      if (!cors.allowed) {
        return jsonResponse({ error: "Origin not permitted." }, 403);
      }
      if (req.method !== "POST") {
        return jsonResponse({ error: "Method not allowed." }, 405, {
          ...cors.headers,
          Allow: "POST, OPTIONS",
        });
      }

      // Dual-bucket rate limit: unspoofable Edge peer IP + end-user actor bucket
      const peerKey = await getEdgePeerKey(req);
      const peerRl = await enforceRateLimit(admin, "extension-exchange-peer", peerKey, 60, 60);
      if (!peerRl.allowed) {
        return jsonResponse(
          { error: "Too many requests. Please wait a moment and try again." },
          429,
          { ...cors.headers, ...peerRl.headers }
        );
      }

      const actorKey = await getClientActorKey(req);
      const rl = await enforceRateLimit(admin, "extension-exchange", actorKey, 15, 60);
      if (!rl.allowed) {
        return jsonResponse(
          { error: "Too many requests. Please wait a moment and try again." },
          429,
          { ...cors.headers, ...rl.headers }
        );
      }

      const body = await parseJson<{
        code?: unknown;
        codeVerifier?: unknown;
        state?: unknown;
      }>(req);

      const code = typeof body?.code === "string" ? body.code.trim() : "";
      const codeVerifier =
        typeof body?.codeVerifier === "string" ? body.codeVerifier.trim() : "";
      const state = typeof body?.state === "string" ? body.state.trim() : "";

      if (
        !CODE_RE.test(code) ||
        !VERIFIER_RE.test(codeVerifier) ||
        !STATE_RE.test(state)
      ) {
        return jsonResponse(
          { error: "Invalid code, PKCE codeVerifier, or state." },
          400,
          { ...cors.headers, ...rl.headers }
        );
      }

      const codeHash = await sha256Hex(code);
      const computedChallenge = await sha256Base64Url(codeVerifier);

      const { data: consumed, error: consumeErr } = await admin.rpc(
        "consume_extension_auth_code",
        {
          p_code_hash: codeHash,
          p_code_challenge: computedChallenge,
          p_state: state,
        }
      );

      if (consumeErr || !Array.isArray(consumed) || consumed.length === 0) {
        return jsonResponse(
          { error: "Authorization code is invalid, expired, or already used." },
          401,
          { ...cors.headers, ...rl.headers }
        );
      }

      const match = consumed[0] as { user_id: string; email: string };

      const { data: activationData } = await admin.rpc(
        "record_verified_activation",
        { p_user_id: match.user_id }
      );
      const activationRow =
        Array.isArray(activationData) && activationData.length > 0
          ? (activationData[0] as {
              newly_activated: boolean;
              first_activated_at: string | null;
            })
          : null;

      const { data: linkData, error: linkErr } =
        await admin.auth.admin.generateLink({
          type: "magiclink",
          email: match.email,
        });

      const hashedToken = linkData?.properties?.hashed_token;
      if (linkErr || !hashedToken) {
        return jsonResponse(
          { error: "Unable to issue extension session." },
          500,
          { ...cors.headers, ...rl.headers }
        );
      }

      const ephemeral = createClient(supabaseUrl, anonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });

      const { data: sessionData, error: verifyErr } =
        await ephemeral.auth.verifyOtp({
          token_hash: hashedToken,
          type: "magiclink",
        });

      if (verifyErr || !sessionData?.session) {
        return jsonResponse(
          { error: "Unable to finalize extension session." },
          500,
          { ...cors.headers, ...rl.headers }
        );
      }

      const s = sessionData.session;
      return jsonResponse(
        {
          session: {
            access_token: s.access_token,
            refresh_token: s.refresh_token,
            token_type: s.token_type,
            expires_in: s.expires_in,
            expires_at: s.expires_at,
          },
          user: {
            id: s.user.id,
            email: s.user.email,
            email_confirmed_at: s.user.email_confirmed_at,
          },
          activation: {
            newlyActivated: Boolean(activationRow?.newly_activated),
            firstActivatedAt: activationRow?.first_activated_at ?? null,
          },
        },
        200,
        { ...cors.headers, ...rl.headers }
      );
    }

    return jsonResponse({ error: "Not found." }, 404);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error.";
    return jsonResponse({ error: message }, 500);
  }
});
