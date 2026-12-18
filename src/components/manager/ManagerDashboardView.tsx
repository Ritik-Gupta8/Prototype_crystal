"use client";

import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Search,
  TrendingUp,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { MonthlyAiSummaryCard } from "@/components/manager/MonthlyAiSummaryCard";
import { ReviewDrawer } from "@/components/manager/ReviewDrawer";
import { ScoreBadge, TrendDelta } from "@/components/ScoreBadge";
import { AVAILABLE_MONTHS, DEFAULT_REVIEW_MONTH, formatMonthLabel } from "@/lib/months";
import {
  DEPARTMENTS,
  type AiSummaryEnvelope,
  type ManagerDashboardResponse,
  type ManagerDirectoryRow,
  type ReviewRecord,
} from "@/lib/types";

interface ManagerDashboardViewProps {
  userName: string;
}

type StatusFilter = "all" | "pending" | "reviewed";

export function ManagerDashboardView({ userName }: ManagerDashboardViewProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(DEFAULT_REVIEW_MONTH);
  const [dashboard, setDashboard] = useState<ManagerDashboardResponse | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState<boolean>(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [deptFilter, setDeptFilter] = useState<string>("all");

  const [activeRow, setActiveRow] = useState<ManagerDirectoryRow | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchDashboard = useCallback(async (month: string) => {
    try {
      const res = await fetch(`/api/manager/dashboard?month=${encodeURIComponent(month)}`);
      const data = (await res.json().catch(() => ({}))) as ManagerDashboardResponse & {
        error?: string;
      };

      if (!res.ok) {
        setDashboardError(data.error ?? "Failed to load manager dashboard.");
        return;
      }

      setDashboard(data);
    } catch {
      setDashboardError("Network error while loading dashboard.");
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitialOrMonth() {
      try {
        const res = await fetch(
          `/api/manager/dashboard?month=${encodeURIComponent(selectedMonth)}`
        );
        const data = (await res.json().catch(() => ({}))) as ManagerDashboardResponse & {
          error?: string;
        };
        if (!active) return;

        if (!res.ok) {
          setDashboardError(data.error ?? "Failed to load manager dashboard.");
          return;
        }
        setDashboard(data);
      } catch {
        if (active) setDashboardError("Network error while loading dashboard.");
      } finally {
        if (active) setLoadingDashboard(false);
      }
    }
    void loadInitialOrMonth();
    return () => {
      active = false;
    };
  }, [selectedMonth]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function handleAnalyzeMonth(forceRefresh: boolean) {
    setAiLoading(true);
    setAiError(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
      const res = await fetch("/api/ai/monthly-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          reviewMonth: selectedMonth,
          forceRefresh,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as AiSummaryEnvelope & {
        error?: string;
      };

      if (!res.ok) {
        setAiError(data.error ?? "Unable to generate AI analysis right now.");
        return;
      }

      setDashboard((prev) => (prev ? { ...prev, aiSummary: data } : prev));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAiError("AI analysis timed out after 45s. Please try again.");
      } else {
        setAiError("Network error while contacting AI summary endpoint.");
      }
    } finally {
      clearTimeout(timeoutId);
      setAiLoading(false);
    }
  }

  function handleReviewSaved(savedReview: ReviewRecord, isAiSummaryOutdated: boolean) {
    const targetName = activeRow?.employee.name ?? "employee";
    setActiveRow(null);
    setToast(`Saved ${formatMonthLabel(selectedMonth)} check-in for ${targetName}.`);

    // Refresh authoritative KPIs and update stale flag immediately
    setDashboard((prev) =>
      prev && prev.aiSummary
        ? {
            ...prev,
            aiSummary: {
              ...prev.aiSummary,
              isOutdated: isAiSummaryOutdated,
            },
          }
        : prev
    );
    void fetchDashboard(selectedMonth);
  }

  function handleOpenEmployeeByCode(code: string) {
    if (!dashboard) return;
    const match = dashboard.directory.find(
      (r) => r.employee.employee_code.toUpperCase() === code.toUpperCase()
    );
    if (match) {
      setActiveRow(match);
    }
  }

  const filteredDirectory = useMemo(() => {
    if (!dashboard) return [];
    const q = searchQuery.trim().toLowerCase();

    return dashboard.directory.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (deptFilter !== "all" && row.employee.department !== deptFilter) return false;
      if (q) {
        const hay = `${row.employee.name} ${row.employee.employee_code} ${row.employee.role_title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dashboard, searchQuery, statusFilter, deptFilter]);

  const completionPct = dashboard
    ? dashboard.totalEmployees > 0
      ? Math.round((dashboard.reviewedCount / dashboard.totalEmployees) * 100)
      : 0
    : 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <AppHeader
        role="manager"
        userName={userName}
        subtitle="Manager Console · Crystal Group Warehouse"
      />

      {toast && (
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Top Header + Month Selector */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Monthly Performance Check-Ins
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Track shift execution, complete pending check-ins, and surface team-wide
              bottlenecks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-500" />
            <label htmlFor="month-select" className="sr-only">
              Select review month
            </label>
            <select
              id="month-select"
              value={selectedMonth}
              onChange={(e) => {
                setLoadingDashboard(true);
                setDashboardError(null);
                setAiError(null);
                setSelectedMonth(e.target.value);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-xs focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-cyan-100"
            >
              {AVAILABLE_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {dashboardError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{dashboardError}</span>
          </div>
        )}

        {/* Top Summary KPI Strip */}
        {loadingDashboard && !dashboard ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : dashboard ? (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Reviewed */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Reviewed</span>
                <ClipboardCheck className="h-4 w-4 text-[#0E7490]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-bold text-slate-900 tabular-nums">
                  {dashboard.reviewedCount}{" "}
                  <span className="text-sm font-medium text-slate-400">
                    / {dashboard.totalEmployees}
                  </span>
                </p>
                <span className="text-xs font-semibold text-[#0F4C5C] tabular-nums">
                  {completionPct}%
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#0E7490] transition-all"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            {/* Pending */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Pending Check-Ins</span>
                <Clock3 className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {dashboard.pendingCount}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {dashboard.pendingCount === 0
                  ? `All ${dashboard.totalEmployees} reviews completed`
                  : "Click Pending filter below to complete"}
              </p>
            </div>

            {/* Team Avg Score */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Team Avg Score</span>
                <TrendingUp className="h-4 w-4 text-[#0E7490]" />
              </div>
              <div className="mt-2 flex items-baseline gap-2.5">
                <p className="text-2xl font-bold text-slate-900 tabular-nums">
                  {dashboard.teamAvg !== null ? dashboard.teamAvg.toFixed(1) : "—"}
                </p>
                {dashboard.teamAvg !== null && dashboard.prevTeamAvg !== null && (
                  <TrendDelta
                    delta={Number((dashboard.teamAvg - dashboard.prevTeamAvg).toFixed(2))}
                  />
                )}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                vs.{" "}
                {dashboard.prevTeamAvg !== null
                  ? `${dashboard.prevTeamAvg.toFixed(1)} in ${formatMonthLabel(
                      dashboard.previousMonth
                    )}`
                  : "prior month"}
              </p>
            </div>

            {/* Biggest Dept Shift */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Biggest Dept Shift</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                  MoM
                </span>
              </div>
              {dashboard.biggestDeptShift ? (
                <>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <p className="truncate text-base font-bold text-slate-900">
                      {dashboard.biggestDeptShift.department}
                    </p>
                    <TrendDelta delta={dashboard.biggestDeptShift.delta} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500 tabular-nums">
                    {dashboard.biggestDeptShift.previousAvg.toFixed(1)} →{" "}
                    {dashboard.biggestDeptShift.currentAvg.toFixed(1)} avg
                  </p>
                </>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  Need two consecutive months to compare department shifts.
                </p>
              )}
            </div>
          </section>
        ) : null}

        {/* Third AI Feature — Monthly Team Summary */}
        {dashboard && (
          <MonthlyAiSummaryCard
            reviewMonth={selectedMonth}
            aiSummary={dashboard.aiSummary}
            reviewedCount={dashboard.reviewedCount}
            loading={aiLoading}
            error={aiError}
            onAnalyze={handleAnalyzeMonth}
            onOpenEmployeeByCode={handleOpenEmployeeByCode}
          />
        )}

        {/* Team Directory & Filter Bar */}
        {dashboard && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Team Directory ({filteredDirectory.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Showing {formatMonthLabel(selectedMonth)} status and score trends
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                {/* Search */}
                <div className="relative flex-1 sm:w-56 sm:flex-none">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name or CG code..."
                    className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-cyan-100"
                  />
                </div>

                {/* Status Filter Pills */}
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  {(["all", "pending", "reviewed"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${
                        statusFilter === status
                          ? "bg-white text-[#0F4C5C] shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                {/* Department Dropdown */}
                <select
                  aria-label="Filter by department"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-cyan-100"
                >
                  <option value="all">All Departments</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredDirectory.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-slate-500">
                No employees match the selected filters.
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="px-5 py-3">Employee</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3 text-center">Output</th>
                        <th className="px-4 py-3 text-center">Attendance</th>
                        <th className="px-4 py-3 text-center">Teamwork</th>
                        <th className="px-4 py-3 text-center">Average</th>
                        <th className="px-4 py-3 text-center">Trend</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDirectory.map((row) => (
                        <tr
                          key={row.employee.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-slate-900">
                              {row.employee.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {row.employee.employee_code} · {row.employee.role_title}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                            {row.employee.department}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <ScoreBadge
                              score={row.currentReview?.output_quality ?? null}
                              size="sm"
                            />
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <ScoreBadge
                              score={row.currentReview?.attendance ?? null}
                              size="sm"
                            />
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <ScoreBadge
                              score={row.currentReview?.teamwork ?? null}
                              size="sm"
                            />
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <ScoreBadge score={row.currentAvg} />
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <TrendDelta delta={row.deltaFromPrev} />
                          </td>
                          <td className="px-4 py-3.5">
                            {row.status === "reviewed" ? (
                              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                Reviewed
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setActiveRow(row)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                row.status === "pending"
                                  ? "bg-[#0F4C5C] text-white hover:bg-[#0B3B47]"
                                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              {row.status === "pending" ? "Review" : "Edit"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards (~375px+) */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {filteredDirectory.map((row) => (
                    <div key={row.employee.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              {row.employee.name}
                            </p>
                            {row.status === "reviewed" ? (
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                Reviewed
                              </span>
                            ) : (
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                Pending
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {row.employee.employee_code} · {row.employee.department} ·{" "}
                            {row.employee.role_title}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <ScoreBadge score={row.currentAvg} size="sm" />
                          <TrendDelta delta={row.deltaFromPrev} />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ScoreBadge
                            label="Out"
                            score={row.currentReview?.output_quality ?? null}
                            size="sm"
                          />
                          <ScoreBadge
                            label="Att"
                            score={row.currentReview?.attendance ?? null}
                            size="sm"
                          />
                          <ScoreBadge
                            label="Team"
                            score={row.currentReview?.teamwork ?? null}
                            size="sm"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveRow(row)}
                          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                            row.status === "pending"
                              ? "bg-[#0F4C5C] text-white"
                              : "border border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          {row.status === "pending" ? "Review" : "Edit"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}
      </main>

      <ReviewDrawer
        row={activeRow}
        reviewMonth={selectedMonth}
        onClose={() => setActiveRow(null)}
        onSaved={handleReviewSaved}
      />
    </div>
  );
}
