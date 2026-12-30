import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HardDrive,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";
import Logo from "@/components/Logo";
import { Container } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return "/account";
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/account";
}

function getAppOrigin(): string {
  // Always redirect back to the current origin (Production, Preview, or localhost)
  // so Preview deployments do not redirect callbacks to Production.
  return window.location.origin;
}

export default function LoginPage() {
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading, authConfigured, configError } = useAuth();

  const nextPath = sanitizeNextPath(searchParams.get("next"));

  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!loading && user) {
      navigate(nextPath, { replace: true });
    }
  }, [loading, user, navigate, nextPath]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      const callbackUrl = `${getAppOrigin()}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: trimmedEmail,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: callbackUrl,
        },
      });

      if (otpError) {
        if (/rate limit|too many|429|security purposes/i.test(otpError.message)) {
          setError(
            "Too many code requests in a short time. Please wait a minute before requesting another email code."
          );
        } else {
          setError(otpError.message);
        }
        return;
      }

      setEmail(trimmedEmail);
      setOtp("");
      setStep("otp");
      setResendCooldown(60);
      setInfo(
        "We sent a numeric verification code to your email. Enter the 6-digit code below (or click the verification link in the email)."
      );
    } catch {
      setError("Unable to send verification code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const cleanToken = otp.replace(/\s+/g, "");
    if (cleanToken.length < 6) {
      setError("Please enter the 6-digit code from your email.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: cleanToken,
        type: "email",
      });

      if (verifyError) {
        setOtp("");
        if (/expired/i.test(verifyError.message)) {
          setError(
            "That verification code has expired. Click 'Resend verification code' below for a fresh code."
          );
        } else if (/invalid|token/i.test(verifyError.message)) {
          setError(
            "Invalid verification code. Please double-check the digits or request a new code."
          );
        } else {
          setError(verifyError.message);
        }
        return;
      }

      navigate(nextPath, { replace: true });
    } catch {
      setError("Verification failed. Please request a fresh code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!supabase) return;
    setError(null);
    setInfo(null);
    setGoogleLoading(true);

    try {
      const callbackUrl = `${getAppOrigin()}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (oauthError) {
        if (/provider is not enabled|unsupported provider/i.test(oauthError.message)) {
          setError(
            "Google sign-in is currently being finalized. Please use passwordless Email OTP below — it works right away."
          );
        } else {
          setError(oauthError.message);
        }
        setGoogleLoading(false);
      }
    } catch {
      setError("Unable to start Google sign-in. Please use Email OTP below.");
      setGoogleLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#fbfaf8] text-ink-950">
      {/* subtle brand ambient backdrop */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="hero-grid-bg absolute inset-0" />
        <div className="absolute -top-40 left-1/2 h-[480px] w-[760px] -translate-x-1/2 rounded-full bg-snap-200/35 blur-[130px]" />
      </div>

      <header className="border-b border-ink-950/[0.06] bg-[#fbfaf8]/80 backdrop-blur-xl">
        <Container className="flex h-16 items-center justify-between">
          <Link to="/" aria-label="SnapNotes home" className="rounded-md">
            <Logo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] font-medium text-ink-800/80 transition-colors hover:bg-ink-950/[0.05] hover:text-ink-950"
          >
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
        </Container>
      </header>

      <main className="py-14 sm:py-20">
        <Container className="max-w-md">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="surface-card rounded-3xl p-6 sm:p-8"
          >
            <div className="text-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-snap-50 px-3 py-1 text-[12px] font-semibold text-snap-700 ring-1 ring-snap-200/70">
                <ShieldCheck className="h-3.5 w-3.5" /> Free, passwordless account
              </span>
              <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink-950 sm:text-[1.75rem]">
                Sign in to SnapNotes
              </h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-800/65">
                Sign in or create your free account in seconds. No password required.
              </p>
            </div>

            {!authConfigured ? (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-[13.5px] text-amber-900">
                <p className="font-semibold">Authentication is not configured yet.</p>
                <p className="mt-1 text-amber-800/80">
                  {configError ?? "Missing Supabase configuration."}
                </p>
              </div>
            ) : (
              <div className="mt-7 space-y-5">
                {/* Google OAuth */}
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading || submitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-ink-950/12 bg-white px-5 text-[14.5px] font-medium text-ink-950 shadow-xs transition-all hover:border-ink-950/25 hover:bg-ink-950/[0.02] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <GoogleMark />
                  {googleLoading ? "Redirecting to Google…" : "Continue with Google"}
                </button>

                <div className="relative flex items-center gap-3">
                  <span className="h-px flex-1 bg-ink-950/[0.08]" />
                  <span className="text-[12px] font-medium uppercase tracking-wider text-ink-800/40">
                    or email code
                  </span>
                  <span className="h-px flex-1 bg-ink-950/[0.08]" />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-[13.5px] leading-relaxed text-red-800"
                  >
                    {error}
                  </div>
                )}

                {info && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-[13.5px] leading-relaxed text-emerald-900"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{info}</span>
                  </div>
                )}

                {step === "email" ? (
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="mb-1.5 block text-[13px] font-medium text-ink-900"
                      >
                        Email address
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-800/40" />
                        <input
                          id="login-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="h-11 w-full rounded-xl border border-ink-950/12 bg-white pl-10 pr-4 text-[14.5px] text-ink-950 placeholder:text-ink-800/35 focus:border-snap-500 focus:outline-none focus:ring-2 focus:ring-snap-500/20"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || googleLoading}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink-950 px-5 text-[14.5px] font-medium text-white shadow-[0_8px_24px_-16px_rgba(11,11,13,0.6)] transition-all hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? "Sending code…" : "Send verification code"}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="login-otp"
                          className="text-[13px] font-medium text-ink-900"
                        >
                          6-digit verification code
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setStep("email");
                            setOtp("");
                            setError(null);
                            setInfo(null);
                          }}
                          className="text-[12px] font-medium text-snap-600 hover:text-snap-700"
                        >
                          Change email
                        </button>
                      </div>
                      <p className="mb-2 text-[12.5px] text-ink-800/55">
                        Sent to <span className="font-medium text-ink-900">{email}</span>
                      </p>
                      <div className="relative">
                        <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-800/40" />
                        <input
                          id="login-otp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={8}
                          required
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                          placeholder="123456"
                          className="h-11 w-full rounded-xl border border-ink-950/12 bg-white pl-10 pr-4 font-mono text-[16px] tracking-[0.25em] text-ink-950 placeholder:tracking-normal placeholder:text-ink-800/35 focus:border-snap-500 focus:outline-none focus:ring-2 focus:ring-snap-500/20"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink-950 px-5 text-[14.5px] font-medium text-white transition-all hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? "Verifying…" : "Verify & continue"}
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      disabled={resendCooldown > 0 || submitting}
                      onClick={(e) => void handleSendOtp(e)}
                      className="w-full text-center text-[13px] font-medium text-ink-800/65 transition-colors hover:text-ink-950 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {resendCooldown > 0
                        ? `Resend code in ${resendCooldown}s`
                        : "Resend verification code"}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Local-first privacy guarantee */}
            <div className="mt-7 rounded-2xl border border-ink-950/[0.06] bg-ink-950/[0.025] p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-ink-950 text-snap-300">
                  <HardDrive className="h-4 w-4" />
                </span>
                <div className="text-[12.5px] leading-relaxed text-ink-800/70">
                  <p className="font-semibold text-ink-950">Local-first by design</p>
                  <p className="mt-0.5">
                    Your screenshots, notes, YouTube URLs, timestamps, and exports
                    stay exclusively on your device — never uploaded to our servers.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </Container>
      </main>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.29a12 12 0 0 0 0 10.8l3.99-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l3.99 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}
