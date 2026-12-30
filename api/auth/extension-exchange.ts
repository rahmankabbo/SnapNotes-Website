import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
import {
  enforceRateLimit,
  forwardToEdgeBackend,
  getClientActorKey,
  getSupabaseAdmin,
  getSupabaseUrl,
  hasDirectServiceRoleKey,
  parseJsonBody,
  setExtensionCorsHeaders,
  setSecurityHeaders,
  sha256Base64Url,
  sha256Hex,
} from "../_lib/server.js";

const CODE_RE = /^[A-Za-z0-9_-]{16,128}$/;
const VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;
const STATE_RE = /^[A-Za-z0-9._-]{8,128}$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  const originAllowed = setExtensionCorsHeaders(req, res);

  if (req.method === "OPTIONS") {
    return res.status(originAllowed ? 204 : 403).end();
  }

  if (!originAllowed) {
    return res.status(403).json({ error: "Origin not permitted." });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    if (!hasDirectServiceRoleKey()) {
      await forwardToEdgeBackend(req, res, "/auth/extension-exchange");
      return;
    }
    const supabaseAdmin = getSupabaseAdmin();

    const allowed = await enforceRateLimit(
      supabaseAdmin,
      res,
      "extension-exchange",
      getClientActorKey(req),
      15,
      60
    );
    if (!allowed) return;

    const body = parseJsonBody<{
      code?: unknown;
      codeVerifier?: unknown;
      state?: unknown;
    }>(req);

    const code = typeof body?.code === "string" ? body.code.trim() : "";
    const codeVerifier =
      typeof body?.codeVerifier === "string" ? body.codeVerifier.trim() : "";
    const state = typeof body?.state === "string" ? body.state.trim() : "";

    if (!CODE_RE.test(code) || !VERIFIER_RE.test(codeVerifier) || !STATE_RE.test(state)) {
      return res.status(400).json({
        error: "Invalid code, PKCE codeVerifier, or state.",
      });
    }

    const codeHash = sha256Hex(code);
    const computedChallenge = sha256Base64Url(codeVerifier);

    // Atomically verify & consume the single-use PKCE-bound code
    const { data: consumed, error: consumeErr } = await supabaseAdmin.rpc(
      "consume_extension_auth_code",
      {
        p_code_hash: codeHash,
        p_code_challenge: computedChallenge,
        p_state: state,
      }
    );

    if (consumeErr || !Array.isArray(consumed) || consumed.length === 0) {
      return res.status(401).json({
        error: "Authorization code is invalid, expired, or already used.",
      });
    }

    const match = consumed[0] as { user_id: string; email: string };

    // Count unique verified extension activation exactly once per account
    const { data: activationData } = await supabaseAdmin.rpc(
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

    // Issue a fresh, independent Supabase Auth session for the extension
    // via server-side generateLink + verifyOtp (no email is sent; no tokens ever touch URLs)
    const { data: linkData, error: linkErr } =
      await supabaseAdmin.auth.admin.generateLink({
        type: "magiclink",
        email: match.email,
      });

    const hashedToken = linkData?.properties?.hashed_token;
    if (linkErr || !hashedToken) {
      return res.status(500).json({
        error: "Unable to issue extension session.",
      });
    }

    const publishableKey = (
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
      process.env.SUPABASE_PUBLISHABLE_KEY ??
      process.env.SUPABASE_SERVICE_ROLE_KEY ??
      ""
    ).trim();

    const ephemeralClient = createClient(getSupabaseUrl(), publishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data: sessionData, error: verifyErr } =
      await ephemeralClient.auth.verifyOtp({
        token_hash: hashedToken,
        type: "magiclink",
      });

    if (verifyErr || !sessionData?.session) {
      return res.status(500).json({
        error: "Unable to finalize extension session.",
      });
    }

    const s = sessionData.session;
    return res.status(200).json({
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
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error.";
    return res.status(500).json({ error: message });
  }
}
