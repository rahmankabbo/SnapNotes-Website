import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import HomePage from "@/pages/HomePage";
import LoginPage from "@/pages/LoginPage";
import AuthCallbackPage from "@/pages/AuthCallbackPage";
import AccountPage from "@/pages/AccountPage";
import ExtensionAuthPage from "@/pages/ExtensionAuthPage";
import { AdminRoute, ProtectedRoute } from "@/components/ProtectedRoute";

// Lazy-loaded so normal visitors never download Admin Dashboard code
const AdminDashboardPage = lazy(() => import("@/pages/AdminDashboardPage"));

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route
        path="/account"
        element={
          <ProtectedRoute>
            <AccountPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/extension-auth"
        element={
          <ProtectedRoute>
            <ExtensionAuthPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <AdminRoute>
            <Suspense
              fallback={
                <div className="grid min-h-screen place-items-center bg-[#fbfaf8] px-5">
                  <div className="rounded-full border border-ink-950/[0.08] bg-white px-5 py-3 text-sm font-medium text-ink-800 shadow-sm">
                    Loading admin dashboard…
                  </div>
                </div>
              }
            >
              <AdminDashboardPage />
            </Suspense>
          </AdminRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
