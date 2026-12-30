import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  enforceRateLimit,
  forwardToEdgeBackend,
  getSupabaseAdmin,
  hasDirectServiceRoleKey,
  parseJsonBody,
  setSecurityHeaders,
  verifyAuthenticatedUser,
} from "../_lib/server.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    if (!hasDirectServiceRoleKey()) {
      await forwardToEdgeBackend(req, res, "/account/delete");
      return;
    }
    const supabaseAdmin = getSupabaseAdmin();
    const user = await verifyAuthenticatedUser(req, res, supabaseAdmin);
    if (!user) return;

    const allowed = await enforceRateLimit(
      supabaseAdmin,
      res,
      "account-delete",
      user.id,
      5,
      300
    );
    if (!allowed) return;

    const body = parseJsonBody<{ confirmation?: unknown }>(req);
    if (body?.confirmation !== "DELETE") {
      return res.status(400).json({
        error: 'Explicit confirmation ("DELETE") is required.',
      });
    }

    // Always delete the authenticated JWT owner — never accept userId from body
    const { error } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    if (error) {
      return res.status(500).json({
        error: "Unable to delete account right now. Please try again.",
      });
    }

    return res.status(200).json({ deleted: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error.";
    return res.status(500).json({ error: message });
  }
}
