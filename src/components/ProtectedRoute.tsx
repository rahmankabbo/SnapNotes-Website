import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#fbfaf8] px-5">
        <div className="flex items-center gap-3 rounded-full border border-ink-950/[0.08] bg-white px-5 py-3 text-sm font-medium text-ink-800 shadow-sm">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-snap-500" />
          Checking your session…
        </div>
      </div>
    );
  }

  if (!user) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin, adminChecked } = useAuth();
  const location = useLocation();

  if (loading || (user && !adminChecked)) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#fbfaf8] px-5">
        <div className="flex items-center gap-3 rounded-full border border-ink-950/[0.08] bg-white px-5 py-3 text-sm font-medium text-ink-800 shadow-sm">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-snap-500" />
          Verifying administrator access…
        </div>
      </div>
    );
  }

  if (!user) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/account" replace />;
  }

  return <>{children}</>;
}
