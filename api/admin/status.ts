import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  enforceRateLimit,
  forwardToEdgeBackend,
  getSupabaseAdmin,
  hasDirectServiceRoleKey,
  setSecurityHeaders,
  verifyAuthenticatedUser,
} from "../_lib/server.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    if (!hasDirectServiceRoleKey()) {
      await forwardToEdgeBackend(req, res, "/admin/status");
      return;
    }
    const supabaseAdmin = getSupabaseAdmin();
    const user = await verifyAuthenticatedUser(req, res, supabaseAdmin);
    if (!user) return;

    const allowed = await enforceRateLimit(
      supabaseAdmin,
      res,
      "admin-status",
      user.id,
      30,
      60
    );
    if (!allowed) return;

    const { data, error } = await supabaseAdmin.rpc("is_admin", {
      p_user_id: user.id,
    });

    if (error) {
      return res.status(200).json({ isAdmin: false });
    }

    return res.status(200).json({ isAdmin: Boolean(data) });
  } catch {
    return res.status(200).json({ isAdmin: false });
  }
}
