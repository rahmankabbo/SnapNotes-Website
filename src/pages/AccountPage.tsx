import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  HardDrive,
  LogOut,
  Mail,
  Shield,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import { Container } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export default function AccountPage() {
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const { user, session, profile, isAdmin, signOut } = useAuth();

  const [loggingOut, setLoggingOut] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isEmailVerified = Boolean(user?.email_confirmed_at);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut();
      navigate("/", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!session?.access_token) return;
    if (deleteConfirmText.trim() !== "DELETE") {
      setDeleteError('Please type "DELETE" to confirm account deletion.');
      return;
    }

    setDeleteError(null);
    setDeleting(true);

    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ confirmation: "DELETE" }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        deleted?: boolean;
      };

      if (!res.ok || !payload.deleted) {
        setDeleteError(
          payload.error ?? "Unable to delete your account right now."
        );
        return;
      }

      await signOut();
      navigate("/", { replace: true });
    } catch {
      setDeleteError("Network error while deleting account. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#fbfaf8] text-ink-950">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="hero-grid-bg absolute inset-0 opacity-60" />
        <div className="absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-snap-200/30 blur-[130px]" />
      </div>

      <header className="border-b border-ink-950/[0.06] bg-[#fbfaf8]/80 backdrop-blur-xl">
        <Container className="flex h-16 items-center justify-between">
          <Link to="/" aria-label="SnapNotes home" className="rounded-md">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-snap-50 px-3.5 text-[13.5px] font-semibold text-snap-700 ring-1 ring-snap-200/80 transition-colors hover:bg-snap-100"
              >
                <Shield className="h-3.5 w-3.5" /> Admin
              </Link>
            )}
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium text-ink-800/80 transition-colors hover:bg-ink-950/[0.05] hover:text-ink-950"
            >
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
          </div>
        </Container>
      </header>

      <main className="py-12 sm:py-16">
        <Container className="max-w-2xl space-y-6">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.16em] text-snap-600">
              Account
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink-950">
              Your SnapNotes Account
            </h1>
            <p className="mt-2 text-[15px] text-ink-800/65">
              Minimal identity details only — all study notes, screenshots, and
              YouTube timestamps stay strictly on your local device.
            </p>
          </motion.div>

          {/* Profile card */}
          <section className="surface-card rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-950/[0.07] pb-5">
              <div className="flex items-center gap-3.5">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink-950 text-snap-300">
                  <Mail className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[12px] font-medium uppercase tracking-wide text-ink-800/45">
                    Email address
                  </p>
                  <p className="text-[16px] font-semibold text-ink-950">
                    {user?.email ?? "Unknown"}
                  </p>
                </div>
              </div>

              <span
                className={
                  isEmailVerified
                    ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700 ring-1 ring-emerald-200"
                    : "inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[12px] font-semibold text-amber-800 ring-1 ring-amber-200"
                }
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isEmailVerified ? "Verified email" : "Pending verification"}
              </span>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-ink-950/[0.06] bg-white/80 p-4">
                <dt className="flex items-center gap-2 text-[12px] font-medium text-ink-800/50">
                  <Calendar className="h-3.5 w-3.5 text-snap-500" />
                  Account created
                </dt>
                <dd className="mt-1.5 text-[14.5px] font-semibold text-ink-950">
                  {formatDate(profile?.created_at ?? user?.created_at)}
                </dd>
              </div>

              <div className="rounded-2xl border border-ink-950/[0.06] bg-white/80 p-4">
                <dt className="flex items-center gap-2 text-[12px] font-medium text-ink-800/50">
                  <Sparkles className="h-3.5 w-3.5 text-snap-500" />
                  First extension activation
                </dt>
                <dd className="mt-1.5 text-[14.5px] font-semibold text-ink-950">
                  {profile?.first_activated_at
                    ? formatDate(profile.first_activated_at)
                    : "Not activated yet"}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ink-950/[0.07] pt-5">
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-ink-950/12 bg-white px-5 text-[14px] font-medium text-ink-900 transition-colors hover:border-ink-950/25 hover:bg-ink-950/[0.03] disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? "Signing out…" : "Log out"}
              </button>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-ink-950 px-5 text-[14px] font-medium text-white transition-colors hover:bg-ink-800"
                >
                  <Shield className="h-4 w-4 text-snap-300" />
                  Open Admin Dashboard
                </Link>
              )}
            </div>
          </section>

          {/* Privacy Assurance */}
          <section className="rounded-3xl border border-ink-950/[0.07] bg-white/75 p-6">
            <div className="flex items-start gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink-950 text-snap-300">
                <HardDrive className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-[15.5px] font-semibold text-ink-950">
                  Your study content never leaves your device
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-ink-800/65">
                  SnapNotes does not sync or upload your screenshots, notes,
                  YouTube URLs, video titles, timestamps, or exported documents.
                  Logging out or deleting this account removes only your cloud
                  account record — your locally saved browser notes remain under
                  your control.
                </p>
              </div>
            </div>
          </section>

          {/* Danger zone */}
          <section className="rounded-3xl border border-red-200/80 bg-red-50/40 p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-[15.5px] font-semibold text-red-900">
                  Delete account
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-red-900/70">
                  Permanently delete your SnapNotes account and profile metadata
                  from our database. This action cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText("");
                  setDeleteError(null);
                  setDeleteModalOpen(true);
                }}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-red-300 bg-white px-5 text-[14px] font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white"
              >
                <Trash2 className="h-4 w-4" />
                Delete account
              </button>
            </div>
          </section>
        </Container>
      </main>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {deleteModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-ink-950/50 px-5 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
          >
            <motion.div
              initial={reduce ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-md rounded-3xl border border-ink-950/10 bg-white p-6 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-red-50 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  aria-label="Close modal"
                  className="grid h-8 w-8 place-items-center rounded-full text-ink-800/60 hover:bg-ink-950/[0.06]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h3
                id="delete-account-title"
                className="mt-4 font-display text-xl font-semibold text-ink-950"
              >
                Permanently delete your account?
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-800/65">
                This permanently removes your email and account record for{" "}
                <span className="font-semibold text-ink-950">{user?.email}</span>{" "}
                from SnapNotes. Your local browser notes and screenshots will
                remain untouched on your device.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="delete-confirm-input"
                  className="mb-1.5 block text-[13px] font-medium text-ink-900"
                >
                  Type <span className="font-mono font-bold text-red-700">DELETE</span> to confirm
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                  className="h-11 w-full rounded-xl border border-ink-950/15 bg-white px-3.5 font-mono text-[14px] text-ink-950 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>

              {deleteError && (
                <p role="alert" className="mt-3 text-[13px] font-medium text-red-700">
                  {deleteError}
                </p>
              )}

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  disabled={deleting}
                  className="inline-flex h-10 items-center rounded-full border border-ink-950/12 px-4 text-[14px] font-medium text-ink-900 hover:bg-ink-950/[0.04]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteAccount()}
                  disabled={deleting || deleteConfirmText.trim() !== "DELETE"}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-red-600 px-5 text-[14px] font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleting ? "Deleting…" : "Delete permanently"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
