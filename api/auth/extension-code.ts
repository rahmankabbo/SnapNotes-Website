import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  enforceRateLimit,
  forwardToEdgeBackend,
  generateOpaqueCode,
  getSupabaseAdmin,
  hasDirectServiceRoleKey,
  parseJsonBody,
  setSecurityHeaders,
  sha256Hex,
  verifyAuthenticatedUser,
} from "../_lib/server.js";

const CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;
const STATE_RE = /^[A-Za-z0-9._-]{8,128}$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    if (!hasDirectServiceRoleKey()) {
      await forwardToEdgeBackend(req, res, "/auth/extension-code");
      return;
    }
    const supabaseAdmin = getSupabaseAdmin();
    const user = await verifyAuthenticatedUser(req, res, supabaseAdmin);
    if (!user) return;

    const allowed = await enforceRateLimit(
      supabaseAdmin,
      res,
      "extension-code",
      user.id,
      10,
      60
    );
    if (!allowed) return;

    if (!user.email_confirmed_at) {
      return res.status(403).json({
        error: "Please verify your email address before connecting the extension.",
      });
    }

    const body = parseJsonBody<{
      codeChallenge?: unknown;
      state?: unknown;
    }>(req);

    const codeChallenge =
      typeof body?.codeChallenge === "string" ? body.codeChallenge.trim() : "";
    const state = typeof body?.state === "string" ? body.state.trim() : "";

    if (!CHALLENGE_RE.test(codeChallenge)) {
      return res.status(400).json({
        error: "Invalid PKCE code_challenge parameter.",
      });
    }

    if (!STATE_RE.test(state)) {
      return res.status(400).json({
        error: "Invalid state parameter.",
      });
    }

    const rawCode = generateOpaqueCode();
    const codeHash = sha256Hex(rawCode);

    const { data: expiresAt, error } = await supabaseAdmin.rpc(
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
      return res.status(400).json({
        error: error.message ?? "Unable to generate extension authentication code.",
      });
    }

    return res.status(200).json({
      code: rawCode,
      state,
      expiresAt,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error.";
    return res.status(500).json({ error: message });
  }
}
