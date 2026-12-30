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

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    if (!hasDirectServiceRoleKey()) {
      await forwardToEdgeBackend(req, res, "/account/activate");
      return;
    }
    const supabaseAdmin = getSupabaseAdmin();
    const user = await verifyAuthenticatedUser(req, res, supabaseAdmin);
    if (!user) return;

    const allowed = await enforceRateLimit(
      supabaseAdmin,
      res,
      "account-activate",
      user.id,
      10,
      60
    );
    if (!allowed) return;

    if (!user.email_confirmed_at) {
      return res.status(403).json({
        error: "Email address must be verified before activating SnapNotes.",
      });
    }

    const { data, error } = await supabaseAdmin.rpc(
      "record_verified_activation",
      { p_user_id: user.id }
    );

    if (error || !Array.isArray(data) || data.length === 0) {
      return res.status(400).json({
        error: error?.message ?? "Could not record account activation.",
      });
    }

    const row = data[0] as {
      user_id: string;
      activated: boolean;
      newly_activated: boolean;
      first_activated_at: string | null;
    };

    return res.status(200).json({
      userId: row.user_id,
      activated: row.activated,
      newlyActivated: row.newly_activated,
      firstActivatedAt: row.first_activated_at,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error.";
    return res.status(500).json({ error: message });
  }
}
