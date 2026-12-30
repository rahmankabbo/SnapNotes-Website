import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  enforceRateLimit,
  forwardToEdgeBackend,
  getSupabaseAdmin,
  hasDirectServiceRoleKey,
  setSecurityHeaders,
  verifyAuthenticatedUser,
} from "../_lib/server.js";

const ALLOWED_DAY_WINDOWS = new Set([7, 14, 30, 90, 365]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    if (!hasDirectServiceRoleKey()) {
      await forwardToEdgeBackend(req, res, "/admin/metrics");
      return;
    }
    const supabaseAdmin = getSupabaseAdmin();
    const user = await verifyAuthenticatedUser(req, res, supabaseAdmin);
    if (!user) return;

    const allowed = await enforceRateLimit(
      supabaseAdmin,
      res,
      "admin-metrics",
      user.id,
      30,
      60
    );
    if (!allowed) return;

    // Server-side administrator authorization check
    const { data: isAdmin, error: adminErr } = await supabaseAdmin.rpc(
      "is_admin",
      { p_user_id: user.id }
    );

    if (adminErr || !isAdmin) {
      return res.status(403).json({ error: "Administrator access required." });
    }

    const rawDays =
      typeof req.query.days === "string" ? Number.parseInt(req.query.days, 10) : 30;
    const days = ALLOWED_DAY_WINDOWS.has(rawDays) ? rawDays : 30;

    const [summaryRes, growthRes] = await Promise.all([
      supabaseAdmin.rpc("get_admin_user_metrics"),
      supabaseAdmin.rpc("get_admin_daily_signup_growth", { p_days: days }),
    ]);

    if (summaryRes.error || growthRes.error) {
      return res.status(500).json({
        error: "Unable to load administrative metrics.",
      });
    }

    const summaryRow = Array.isArray(summaryRes.data)
      ? summaryRes.data[0] ?? null
      : null;

    return res.status(200).json({
      days,
      summary: summaryRow,
      dailyGrowth: Array.isArray(growthRes.data) ? growthRes.data : [],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error.";
    return res.status(500).json({ error: message });
  }
}
