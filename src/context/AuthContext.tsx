import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigError,
  type ProfileRow,
} from "@/lib/supabase";

export type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  loading: boolean;
  isAdmin: boolean;
  adminChecked: boolean;
  authConfigured: boolean;
  configError: string | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminChecked, setAdminChecked] = useState<boolean>(false);

  const fetchProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, created_at, updated_at, first_activated_at")
      .eq("id", userId)
      .maybeSingle();

    if (!error && data) {
      setProfile(data);
    } else if (error && import.meta.env.DEV) {
      console.warn("[SnapNotes] Could not load profile:", error.message);
    }
  }, []);

  const checkAdminStatus = useCallback(async (accessToken: string) => {
    try {
      const res = await fetch("/api/admin/status", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (res.ok) {
        const payload = (await res.json()) as { isAdmin?: boolean };
        setIsAdmin(Boolean(payload.isAdmin));
      } else {
        setIsAdmin(false);
      }
    } catch {
      setIsAdmin(false);
    } finally {
      setAdminChecked(true);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      setAdminChecked(true);
      return;
    }

    let active = true;

    const hydrate = async (nextSession: Session | null) => {
      if (!active) return;
      setSession(nextSession);

      if (nextSession?.user) {
        await Promise.all([
          fetchProfile(nextSession.user.id),
          checkAdminStatus(nextSession.access_token),
        ]);
      } else {
        setProfile(null);
        setIsAdmin(false);
        setAdminChecked(true);
      }

      if (active) {
        setLoading(false);
      }
    };

    supabase.auth
      .getSession()
      .then(({ data }) => hydrate(data.session))
      .catch(() => {
        if (active) {
          setLoading(false);
          setAdminChecked(true);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void hydrate(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile, checkAdminStatus]);

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
      await fetchProfile(session.user.id);
    }
  }, [session, fetchProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setAdminChecked(true);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      isAdmin,
      adminChecked,
      authConfigured: isSupabaseConfigured,
      configError: supabaseConfigError,
      refreshProfile,
      signOut,
    }),
    [
      session,
      profile,
      loading,
      isAdmin,
      adminChecked,
      refreshProfile,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
