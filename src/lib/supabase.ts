/// <reference types="vite/client" />

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type ProfileRow = {
  id: string;
  created_at: string;
  updated_at: string;
  first_activated_at: string | null;
};

/**
 * Typed Supabase database schema matching the SnapNotes database foundation.
 */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          created_at?: string;
          updated_at?: string;
          first_activated_at?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          first_activated_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type SnapNotesSupabaseClient = SupabaseClient<Database>;

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? "";
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function getConfigurationError(): string | null {
  const missing: string[] = [];

  if (!supabaseUrl) {
    missing.push("VITE_SUPABASE_URL");
  }
  if (!supabasePublishableKey) {
    missing.push("VITE_SUPABASE_PUBLISHABLE_KEY");
  }

  if (missing.length > 0) {
    return `Missing Supabase environment variable(s): ${missing.join(", ")}.`;
  }

  if (!isValidHttpUrl(supabaseUrl)) {
    return "Invalid VITE_SUPABASE_URL: expected a valid http(s) URL.";
  }

  return null;
}

export const supabaseConfigError: string | null = getConfigurationError();
export const isSupabaseConfigured: boolean = supabaseConfigError === null;

if (supabaseConfigError && import.meta.env.DEV) {
  console.warn(`[SnapNotes] Supabase client disabled: ${supabaseConfigError}`);
}

/**
 * Reusable browser Supabase client configured for PKCE, persistent sessions,
 * and automatic token refresh. Returns `null` when required environment
 * variables are missing or invalid so the website never crashes.
 */
export const supabase: SnapNotesSupabaseClient | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabasePublishableKey, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Returns the configured Supabase client, or `null` if Supabase is not configured.
 */
export function getSupabaseClient(): SnapNotesSupabaseClient | null {
  return supabase;
}

/**
 * Returns the configured Supabase client or throws a safe configuration error.
 * Intended for future auth flows that explicitly require an active client.
 */
export function requireSupabaseClient(): SnapNotesSupabaseClient {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ?? "Supabase client is not configured."
    );
  }
  return supabase;
}
