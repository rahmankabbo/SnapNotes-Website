import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import Logo from "@/components/Logo";
import { Container } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/utils/cn";

type AdminMetricsSummary = {
  report_timezone: string;
  report_date: string;
  total_registered_accounts: number;
  total_verified_accounts: number;
  unique_activated_accounts: number;
  todays_verified_signups: number;
  last_7_days_verified_signups: number;
  last_30_days_verified_signups: number;
};

type DailyGrowthRow = {
  report_date: string;
  verified_signups: number;
  new_activations: number;
  cumulative_verified_accounts: number;
};

type MetricsResponse = {
  days: number;
  summary: AdminMetricsSummary | null;
  dailyGrowth: DailyGrowthRow[];
};

const DAY_OPTIONS = [7, 14, 30, 90] as const;

export default function AdminDashboardPage() {
  const { session, user } = useAuth();
  const [days, setDays] = useState<(typeof DAY_OPTIONS)[number]>(30);
  const [data, setData] = useState<MetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    if (!session?.access_token) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/metrics?days=${days}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const payload = (await res.json().catch(() => ({}))) as MetricsResponse & {
        error?: string;
      };

      if (!res.ok) {
        setError(payload.error ?? "Unable to load admin metrics.");
        setData(null);
        return;
      }

      setData(payload);
    } catch {
      setError("Network error while loading metrics.");
    } finally {
      setLoading(false);
    }
  }, [session?.access_token, days]);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const summary = data?.summary;
  const growth = data?.dailyGrowth ?? [];

  const maxDailySignups = useMemo(
    () => Math.max(1, ...growth.map((r) => Number(r.verified_signups) || 0)),
    [growth]
  );

  const activationRate = useMemo(() => {
    if (!summary || summary.total_verified_accounts === 0) return "0%";
    const pct =
      (summary.unique_activated_accounts / summary.total_verified_accounts) *
      100;
    return `${pct.toFixed(1)}%`;
  }, [summary]);

  return (
    <div className="relative min-h-screen bg-[#fbfaf8] text-ink-950">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="hero-grid-bg absolute inset-0 opacity-50" />
      </div>

      <header className="border-b border-ink-950/[0.06] bg-[#fbfaf8]/85 backdrop-blur-xl">
        <Container className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" aria-label="SnapNotes home" className="rounded-md">
              <Logo />
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-950 px-2.5 py-0.5 text-[11px] font-semibold text-snap-300">
              <Shield className="h-3 w-3" /> Private Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/account"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium text-ink-800/80 hover:bg-ink-950/[0.05] hover:text-ink-950"
            >
              <ArrowLeft className="h-4 w-4" /> Account
            </Link>
          </div>
        </Container>
      </header>

      <main className="py-10 sm:py-14">
        <Container className="space-y-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.16em] text-snap-600">
                Aggregate Metrics · Asia/Dhaka
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-ink-950">
                SnapNotes Admin Dashboard
              </h1>
              <p className="mt-1 text-[14px] text-ink-800/60">
                Signed in as{" "}
                <span className="font-medium text-ink-900">{user?.email}</span>
                {summary?.report_date ? ` · Reporting date: ${summary.report_date}` : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Date range"
                className="inline-flex rounded-full border border-ink-950/10 bg-white p-1"
              >
                {DAY_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={cn(
                      "rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors",
                      days === d
                        ? "bg-ink-950 text-white"
                        : "text-ink-800/65 hover:text-ink-950"
                    )}
                  >
                    {d}d
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void loadMetrics()}
                disabled={loading}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink-950/12 bg-white px-4 text-[13px] font-medium text-ink-900 hover:border-ink-950/25 disabled:opacity-60"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                Refresh
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-[14px] text-red-800"
            >
              {error}
            </div>
          )}

          {/* KPI Grid */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              icon={Users}
              label="Total Registered Users"
              value={summary?.total_registered_accounts}
              loading={loading}
              hint="Active auth.users accounts"
            />
            <MetricCard
              icon={CheckCircle2}
              label="Verified Users"
              value={summary?.total_verified_accounts}
              loading={loading}
              hint="Email-confirmed accounts"
            />
            <MetricCard
              icon={Sparkles}
              label="Unique Activated Users"
              value={summary?.unique_activated_accounts}
              loading={loading}
              hint={`Verified extension activations (${activationRate} of verified)`}
              accent
            />
            <MetricCard
              icon={Activity}
              label="Today's Verified Signups"
              value={summary?.todays_verified_signups}
              loading={loading}
              hint="Current Asia/Dhaka calendar day"
            />
            <MetricCard
              icon={CalendarDays}
              label="Last 7 Days Verified Signups"
              value={summary?.last_7_days_verified_signups}
              loading={loading}
              hint="Rolling 7 Asia/Dhaka calendar days"
            />
            <MetricCard
              icon={TrendingUp}
              label="Last 30 Days Verified Signups"
              value={summary?.last_30_days_verified_signups}
              loading={loading}
              hint="Rolling 30 Asia/Dhaka calendar days"
            />
          </section>

          {/* Daily Growth Bar Visualization */}
          <section className="surface-card rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink-950">
                  Daily Verified Signups ({days} days)
                </h2>
                <p className="text-[13px] text-ink-800/55">
                  Grouped by Asia/Dhaka calendar day (UTC+06:00). Privacy-safe
                  aggregate counts only.
                </p>
              </div>
              {growth.length > 0 && (
                <p className="text-[13px] font-medium text-ink-800/70">
                  Cumulative verified:{" "}
                  <span className="font-semibold tabular-nums text-ink-950">
                    {growth[growth.length - 1]?.cumulative_verified_accounts ?? 0}
                  </span>
                </p>
              )}
            </div>

            <div className="mt-6 flex h-44 items-end gap-1.5 overflow-x-auto pb-2">
              {loading && growth.length === 0 ? (
                <div className="grid h-full w-full place-items-center text-sm text-ink-800/45">
                  Loading growth chart…
                </div>
              ) : (
                growth.map((row) => {
                  const val = Number(row.verified_signups) || 0;
                  const pct = Math.max(4, Math.round((val / maxDailySignups) * 100));
                  return (
                    <div
                      key={row.report_date}
                      className="group relative flex h-full min-w-[10px] flex-1 flex-col items-center justify-end"
                      title={`${row.report_date}: ${val} verified signups, ${row.new_activations} activations, ${row.cumulative_verified_accounts} cumulative`}
                    >
                      <div
                        className={cn(
                          "w-full rounded-t-md transition-all",
                          val > 0
                            ? "bg-snap-500 group-hover:bg-snap-600"
                            : "bg-ink-950/[0.08]"
                        )}
                        style={{ height: `${val > 0 ? pct : 4}%` }}
                      />
                    </div>
                  );
                })
              )}
            </div>

            {/* Compact table of recent days */}
            <div className="mt-6 overflow-x-auto rounded-2xl border border-ink-950/[0.07] bg-white">
              <table className="w-full text-left text-[13.5px]">
                <thead className="border-b border-ink-950/[0.06] bg-ink-950/[0.02] text-[12px] uppercase tracking-wide text-ink-800/50">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date (Asia/Dhaka)</th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Verified Signups
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      New Activations
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Cumulative Verified
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-950/[0.05] tabular-nums">
                  {[...growth].reverse().slice(0, 14).map((row) => (
                    <tr key={row.report_date} className="hover:bg-ink-950/[0.015]">
                      <td className="px-4 py-2.5 font-medium text-ink-900">
                        {row.report_date}
                      </td>
                      <td className="px-4 py-2.5 text-right text-ink-900">
                        {row.verified_signups}
                      </td>
                      <td className="px-4 py-2.5 text-right text-snap-700 font-medium">
                        {row.new_activations}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-ink-950">
                        {row.cumulative_verified_accounts}
                      </td>
                    </tr>
                  ))}
                  {!loading && growth.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-6 text-center text-ink-800/50"
                      >
                        No reporting rows available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </Container>
      </main>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
  loading,
  accent = false,
}: {
  icon: typeof Users;
  label: string;
  value: number | undefined;
  hint: string;
  loading: boolean;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "surface-card rounded-2xl p-5",
        accent && "ring-1 ring-inset ring-snap-300/70"
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-ink-800/65">{label}</p>
        <span
          className={cn(
            "grid h-9 w-9 place-items-center rounded-xl",
            accent
              ? "bg-snap-500 text-white"
              : "bg-ink-950/[0.05] text-ink-800"
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold tabular-nums tracking-tight text-ink-950">
        {loading && value === undefined ? "…" : (value ?? 0).toLocaleString()}
      </p>
      <p className="mt-1 text-[12px] text-ink-800/50">{hint}</p>
    </div>
  );
}
