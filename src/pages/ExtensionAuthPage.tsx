import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  HardDrive,
  Puzzle,
  ShieldCheck,
} from "lucide-react";
import Logo from "@/components/Logo";
import { Container } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

const CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;
const STATE_RE = /^[A-Za-z0-9._-]{8,128}$/;
const EXTENSION_ID_RE = /^[a-p]{32}$/;
const CHROMIUM_REDIRECT_RE = /^https:\/\/[a-p]{32}\.chromiumapp\.org(\/.*)?$/;

type ChromeRuntimeApi = {
  runtime?: {
    sendMessage?: (
      extensionId: string,
      message: unknown,
      callback?: (response: unknown) => void
    ) => void;
    lastError?: { message?: string };
  };
};

export default function ExtensionAuthPage() {
  const [searchParams] = useSearchParams();
  const { user, session, refreshProfile } = useAuth();

  const codeChallenge = (searchParams.get("code_challenge") ?? "").trim();
  const state = (searchParams.get("state") ?? "").trim();
  const redirectUri = (searchParams.get("redirect_uri") ?? "").trim();
  const extensionIdParam = (
    searchParams.get("extension_id") ??
    import.meta.env.VITE_EXTENSION_ID ??
    ""
  ).trim();

  const paramsValid = useMemo(
    () => CHALLENGE_RE.test(codeChallenge) && STATE_RE.test(state),
    [codeChallenge, state]
  );

  const safeRedirectUri = CHROMIUM_REDIRECT_RE.test(redirectUri)
    ? redirectUri
    : null;
  const safeExtensionId = EXTENSION_ID_RE.test(extensionIdParam)
    ? extensionIdParam
    : null;

  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [handoffCode, setHandoffCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [sentAutomatically, setSentAutomatically] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleAuthorizeExtension = async () => {
    if (!session?.access_token || !paramsValid) return;
    setError(null);
    setConnecting(true);

    try {
      const res = await fetch("/api/auth/extension-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ codeChallenge, state }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        code?: string;
        state?: string;
        expiresAt?: string;
        error?: string;
      };

      if (!res.ok || !payload.code) {
        setError(
          payload.error ?? "Unable to generate a one-time connection code."
        );
        return;
      }

      const code = payload.code;
      setHandoffCode(code);
      setExpiresAt(payload.expiresAt ?? null);

      // Delivery 1: Chromium launchWebAuthFlow callback (only opaque code + state, NEVER tokens)
      if (safeRedirectUri) {
        const target = new URL(safeRedirectUri);
        target.searchParams.set("code", code);
        target.searchParams.set("state", state);
        window.location.assign(target.toString());
        return;
      }

      // Delivery 2: externally_connectable direct extension message (only opaque code + state)
      const chromeApi = (window as unknown as { chrome?: ChromeRuntimeApi })
        .chrome;
      if (safeExtensionId && chromeApi?.runtime?.sendMessage) {
        chromeApi.runtime.sendMessage(
          safeExtensionId,
          { type: "SNAPNOTES_AUTH_CODE", code, state },
          () => {
            if (!chromeApi.runtime?.lastError) {
              setSentAutomatically(true);
              void refreshProfile();
            }
          }
        );
      }
    } catch {
      setError("Network error while connecting your extension. Please retry.");
    } finally {
      setConnecting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!handoffCode) return;
    try {
      await navigator.clipboard.writeText(handoffCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#fbfaf8] text-ink-950">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="hero-grid-bg absolute inset-0 opacity-60" />
        <div className="absolute -top-36 left-1/2 h-[440px] w-[700px] -translate-x-1/2 rounded-full bg-snap-200/35 blur-[130px]" />
      </div>

      <header className="border-b border-ink-950/[0.06] bg-[#fbfaf8]/80 backdrop-blur-xl">
        <Container className="flex h-16 items-center justify-between">
          <Link to="/" aria-label="SnapNotes home" className="rounded-md">
            <Logo />
          </Link>
          <Link
            to="/account"
            className="text-[14px] font-medium text-ink-800/75 hover:text-ink-950"
          >
            Account
          </Link>
        </Container>
      </header>

      <main className="py-14 sm:py-20">
        <Container className="max-w-md">
          <div className="surface-card rounded-3xl p-6 sm:p-8">
            <div className="text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-ink-950 text-snap-300">
                <Puzzle className="h-6 w-6" />
              </span>
              <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink-950">
                Connect SnapNotes Extension
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-800/65">
                Link your Chromium browser extension using a short-lived,
                single-use PKCE authorization code.
              </p>
            </div>

            {!paramsValid ? (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-[13.5px] text-amber-900">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div>
                    <p className="font-semibold">
                      Start sign-in from the SnapNotes extension
                    </p>
                    <p className="mt-1 text-amber-900/80">
                      This page requires a valid PKCE{" "}
                      <code className="font-mono text-[12px]">code_challenge</code>{" "}
                      and <code className="font-mono text-[12px]">state</code>{" "}
                      generated by the browser extension.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl border border-ink-950/[0.07] bg-white/80 p-4 text-[13.5px]">
                  <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-800/45">
                    Signing in as
                  </p>
                  <p className="mt-1 font-semibold text-ink-950">{user?.email}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[12px] text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {user?.email_confirmed_at
                      ? "Verified account"
                      : "Email verification required"}
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13.5px] text-red-800"
                  >
                    {error}
                  </div>
                )}

                {!handoffCode ? (
                  <button
                    type="button"
                    onClick={() => void handleAuthorizeExtension()}
                    disabled={connecting || !user?.email_confirmed_at}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink-950 px-5 text-[14.5px] font-medium text-white transition-all hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {connecting
                      ? "Generating secure code…"
                      : "Authorize SnapNotes Extension"}
                  </button>
                ) : (
                  <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {sentAutomatically
                        ? "Connected to SnapNotes Extension!"
                        : "One-time code ready (expires in 2 minutes)"}
                    </div>

                    {!sentAutomatically && (
                      <>
                        <p className="text-[12.5px] leading-relaxed text-emerald-900/75">
                          Paste this single-use code into the SnapNotes
                          extension to finish connecting.
                        </p>
                        <div className="flex items-center gap-2">
                          <code className="flex-1 truncate rounded-xl border border-emerald-300/70 bg-white px-3 py-2 font-mono text-[12px] text-ink-950">
                            {handoffCode}
                          </code>
                          <button
                            type="button"
                            onClick={() => void handleCopyCode()}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink-950 px-3 text-[12.5px] font-medium text-white hover:bg-ink-800"
                          >
                            {copied ? (
                              <>
                                <Check className="h-3.5 w-3.5" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" /> Copy
                              </>
                            )}
                          </button>
                        </div>
                        {expiresAt && (
                          <p className="text-[11.5px] text-emerald-900/60">
                            Expires at {new Date(expiresAt).toLocaleTimeString()}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 rounded-2xl border border-ink-950/[0.06] bg-ink-950/[0.025] p-4">
              <div className="flex items-start gap-3">
                <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-snap-600" />
                <p className="text-[12.5px] leading-relaxed text-ink-800/70">
                  Connecting your account preserves all existing local notes and
                  screenshots. No study content is ever uploaded.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
}
