import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

type AdminSupabaseClient = SupabaseClient;

let cachedAdminClient: AdminSupabaseClient | null = null;

export function getSupabaseUrl(): string {
  const url = (process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "").trim();
  if (!url) {
    throw new Error("Server misconfiguration: SUPABASE_URL is not set.");
  }
  return url;
}

export function hasDirectServiceRoleKey(): boolean {
  return Boolean((process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim());
}

/**
 * Proxies a privileged backend request to the Supabase Edge Function
 * (`snapnotes-backend`), where Supabase automatically injects the
 * service-role key inside the isolated Edge runtime without needing
 * SUPABASE_SERVICE_ROLE_KEY duplicated in Vercel.
 */
export async function forwardToEdgeBackend(
  req: VercelRequest,
  res: VercelResponse,
  edgeRoute: string
): Promise<void> {
  const baseUrl = getSupabaseUrl().replace(/\/+$/, "");
  const queryIndex = (req.url ?? "").indexOf("?");
  const queryString = queryIndex >= 0 ? (req.url ?? "").slice(queryIndex) : "";
  const targetUrl = `${baseUrl}/functions/v1/snapnotes-backend${edgeRoute}${queryString}`;

  const headers: Record<string, string> = {
    "x-snapnotes-actor-hash": getClientActorKey(req),
  };

  const publishableKey = (
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    process.env.SUPABASE_PUBLISHABLE_KEY ??
    ""
  ).trim();
  if (publishableKey) {
    headers.apikey = publishableKey;
  }

  if (typeof req.headers.authorization === "string" && req.headers.authorization) {
    headers.authorization = req.headers.authorization;
  }

  if (typeof req.headers.origin === "string" && req.headers.origin) {
    headers.origin = req.headers.origin;
  }

  let body: string | undefined;
  if (req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS") {
    headers["content-type"] = "application/json";
    if (typeof req.body === "string") {
      body = req.body;
    } else if (req.body && typeof req.body === "object") {
      body = JSON.stringify(req.body);
    } else {
      body = "{}";
    }
  }

  const upstream = await fetch(targetUrl, {
    method: req.method ?? "GET",
    headers,
    body,
  });

  const rlRemaining = upstream.headers.get("x-ratelimit-remaining");
  const rlReset = upstream.headers.get("x-ratelimit-reset");
  if (rlRemaining) res.setHeader("X-RateLimit-Remaining", rlRemaining);
  if (rlReset) res.setHeader("X-RateLimit-Reset", rlReset);

  const text = await upstream.text();
  try {
    const parsed = text ? JSON.parse(text) : {};
    res.status(upstream.status).json(parsed);
  } catch {
    res.status(upstream.status).json({
      error: text || `Upstream backend returned HTTP ${upstream.status}.`,
    });
  }
}

export function getSupabaseAdmin(): AdminSupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;

  const url = getSupabaseUrl();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!serviceRoleKey) {
    throw new Error(
      "Server misconfiguration: SUPABASE_SERVICE_ROLE_KEY is not set."
    );
  }

  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAdminClient;
}

export function setSecurityHeaders(res: VercelResponse): void {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
}

export function setExtensionCorsHeaders(
  req: VercelRequest,
  res: VercelResponse
): boolean {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  if (!origin) return true;

  const allowedOrigins = new Set<string>([
    "https://snap-notes-extension.vercel.app",
    "https://snap-notes-extension-git-feat-auth-backend-admin-seam8.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);

  const configuredAppUrl = (process.env.VITE_APP_URL ?? "").trim().replace(/\/+$/, "");
  if (configuredAppUrl) {
    allowedOrigins.add(configuredAppUrl);
  }

  // Allow ONLY the current exact Vercel preview deployment URL (never arbitrary *.vercel.app)
  const vercelUrl = (process.env.VERCEL_URL ?? "").trim();
  if (process.env.VERCEL_ENV === "preview" && vercelUrl && !vercelUrl.includes("/")) {
    allowedOrigins.add(`https://${vercelUrl}`);
  }

  const configuredExtIds = (process.env.ALLOWED_EXTENSION_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  let isAllowed = allowedOrigins.has(origin);

  if (!isAllowed && origin.startsWith("chrome-extension://")) {
    const extId = origin.slice("chrome-extension://".length);
    const validIdFormat = /^[a-p]{32}$/.test(extId);
    if (validIdFormat) {
      isAllowed =
        configuredExtIds.length === 0 || configuredExtIds.includes(extId);
    }
  }

  if (isAllowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return true;
  }

  return false;
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function sha256Base64Url(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("base64url");
}

export function generateOpaqueCode(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function getClientActorKey(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  const rawIp =
    typeof forwarded === "string"
      ? forwarded.split(",")[0]?.trim()
      : Array.isArray(forwarded)
        ? forwarded[0]?.trim()
        : req.socket?.remoteAddress ?? "unknown";
  return sha256Hex(`ip:${rawIp || "unknown"}`).slice(0, 32);
}

export async function enforceRateLimit(
  supabaseAdmin: AdminSupabaseClient,
  res: VercelResponse,
  routeKey: string,
  actorKey: string,
  maxRequests: number,
  windowSeconds: number
): Promise<boolean> {
  const bucketKey = sha256Hex(`rl:${routeKey}:${actorKey}`);
  const { data, error } = await supabaseAdmin.rpc("check_rate_limit", {
    p_bucket_key: bucketKey,
    p_max_requests: maxRequests,
    p_window_seconds: windowSeconds,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    // Fail open on transient rate-limit DB errors rather than breaking legitimate auth
    return true;
  }

  const row = data[0] as {
    allowed: boolean;
    remaining: number;
    reset_at: string;
  };

  res.setHeader("X-RateLimit-Remaining", String(row.remaining ?? 0));
  if (row.reset_at) {
    res.setHeader("X-RateLimit-Reset", row.reset_at);
  }

  if (!row.allowed) {
    res.status(429).json({
      error: "Too many requests. Please wait a moment and try again.",
    });
    return false;
  }

  return true;
}

export async function verifyAuthenticatedUser(
  req: VercelRequest,
  res: VercelResponse,
  supabaseAdmin: AdminSupabaseClient
): Promise<User | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid authorization token." });
    return null;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token || token.length < 20) {
    res.status(401).json({ error: "Invalid authorization token." });
    return null;
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) {
    res.status(401).json({ error: "Session expired or unauthorized." });
    return null;
  }

  return data.user;
}

export function parseJsonBody<T extends Record<string, unknown>>(
  req: VercelRequest
): T | null {
  if (!req.body) return null;
  if (typeof req.body === "object") {
    return req.body as T;
  }
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body) as T;
    } catch {
      return null;
    }
  }
  return null;
}
