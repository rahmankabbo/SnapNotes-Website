import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import Logo from "@/components/Logo";
import { Container } from "@/components/ui";
import { supabase } from "@/lib/supabase";

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return "/account";
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/account";
}

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const completeAuth = async () => {
      if (!supabase) {
        if (active) setError("Authentication is not configured.");
        return;
      }

      const nextPath = sanitizeNextPath(searchParams.get("next"));
      const authError =
        searchParams.get("error_description") ?? searchParams.get("error");
      if (authError) {
        if (active) setError(authError);
        return;
      }

      // First check if detectSessionInUrl already completed the PKCE exchange
      const { data: existing } = await supabase.auth.getSession();
      if (existing.session) {
        if (active) navigate(nextPath, { replace: true });
        return;
      }

      const code = searchParams.get("code");
      if (code) {
        const { error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          // Re-check session in case of concurrent exchange in StrictMode
          const { data: retry } = await supabase.auth.getSession();
          if (retry.session) {
            if (active) navigate(nextPath, { replace: true });
            return;
          }
          if (active) setError(exchangeError.message);
          return;
        }
        if (active) navigate(nextPath, { replace: true });
        return;
      }

      if (active) {
        setError("Missing authentication callback parameters. Please try signing in again.");
      }
    };

    void completeAuth();
    return () => {
      active = false;
    };
  }, [navigate, searchParams]);

  return (
    <div className="grid min-h-screen place-items-center bg-[#fbfaf8] px-5">
      <Container className="max-w-md">
        <div className="surface-card rounded-3xl p-8 text-center">
          <div className="flex justify-center">
            <Logo />
          </div>

          {error ? (
            <div className="mt-6 space-y-4">
              <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-red-50 text-red-600">
                <AlertCircle className="h-5 w-5" />
              </div>
              <h1 className="font-display text-xl font-semibold text-ink-950">
                Sign-in could not be completed
              </h1>
              <p className="text-[14px] leading-relaxed text-ink-800/65">{error}</p>
              <Link
                to="/login"
                className="inline-flex h-10 items-center justify-center rounded-full bg-ink-950 px-5 text-[14px] font-medium text-white transition-colors hover:bg-ink-800"
              >
                Back to sign in
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-ink-950/15 border-t-snap-500" />
              <h1 className="font-display text-lg font-semibold text-ink-950">
                Completing sign-in…
              </h1>
              <p className="text-[13.5px] text-ink-800/55">
                Verifying your secure session. You will be redirected automatically.
              </p>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
}
