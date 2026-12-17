"use client";

import { AlertCircle, CalendarClock, Clock, MessageSquareText } from "lucide-react";
import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppHeader } from "@/components/AppHeader";
import { ScoreBadge, TrendDelta } from "@/components/ScoreBadge";
import { formatMonthLabel, formatTimestamp } from "@/lib/months";
import type { EmployeeTimelineResponse } from "@/lib/types";

interface EmployeeDashboardViewProps {
  initialName: string;
}

export function EmployeeDashboardView({ initialName }: EmployeeDashboardViewProps) {
  const [data, setData] = useState<EmployeeTimelineResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadTimeline() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/employee/timeline");
        const json = (await res.json().catch(() => ({}))) as EmployeeTimelineResponse & {
          error?: string;
        };
        if (!active) return;

        if (!res.ok) {
          setError(json.error ?? "Unable to load your performance timeline.");
          return;
        }
        setData(json);
      } catch {
        if (active) setError("Network error while loading your timeline.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadTimeline();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <AppHeader
        role="employee"
        userName={data?.employee.name ?? initialName}
        subtitle={
          data
            ? `${data.employee.employee_code} · ${data.employee.department} · ${data.employee.role_title}`
            : "Personal Check-In Timeline"
        }
      />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        ) : data ? (
          <>
            {/* Employee Identity Banner */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {data.employee.employee_code}
                    </span>
                    <span className="rounded border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-xs font-medium text-[#0E7490]">
                      {data.employee.department}
                    </span>
                  </div>
                  <h1 className="mt-1.5 text-xl font-bold text-slate-900 sm:text-2xl">
                    {data.employee.name}
                  </h1>
                  <p className="text-sm text-slate-600">{data.employee.role_title}</p>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Latest Average</p>
                    <div className="mt-1 flex items-center gap-2">
                      <ScoreBadge score={data.latestAverage} />
                      <TrendDelta delta={data.deltaFromPrevious} />
                    </div>
                  </div>
                </div>
              </div>

              {data.latestScores && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <ScoreBadge
                    label="Output Quality"
                    score={data.latestScores.outputQuality}
                  />
                  <ScoreBadge label="Attendance" score={data.latestScores.attendance} />
                  <ScoreBadge label="Teamwork" score={data.latestScores.teamwork} />
                </div>
              )}
            </section>

            {/* 4-Month Trend Chart */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  4-Month Dimension Trend
                </h2>
                <p className="text-xs text-slate-500">
                  Monthly ratings (1–5) across Output Quality, Attendance, and Teamwork
                </p>
              </div>

              {data.chartSeries.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Not enough check-ins yet to plot your trend.
                </p>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={data.chartSeries}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12, fill: "#64748B" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                      />
                      <YAxis
                        domain={[1, 5]}
                        ticks={[1, 2, 3, 4, 5]}
                        tick={{ fontSize: 12, fill: "#64748B" }}
                        axisLine={{ stroke: "#E2E8F0" }}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "10px",
                          borderColor: "#E2E8F0",
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Line
                        type="monotone"
                        dataKey="outputQuality"
                        name="Output Quality"
                        stroke="#0F4C5C"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="attendance"
                        name="Attendance"
                        stroke="#0E7490"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="teamwork"
                        name="Teamwork"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Monthly Feedback Timeline */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquareText className="h-4 w-4 text-[#0E7490]" />
                <h2 className="text-base font-semibold text-slate-900">
                  Monthly Feedback Timeline
                </h2>
              </div>

              {!data.hasCurrentMonthReview && (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
                  <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-semibold">
                      {formatMonthLabel(data.currentMonth)} — Check-in pending for this
                      month
                    </p>
                    <p className="mt-0.5 text-xs text-amber-800">
                      Your supervisor hasn&apos;t submitted this month&apos;s check-in yet.
                      Previous months are listed below.
                    </p>
                  </div>
                </div>
              )}

              {data.timeline.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No monthly check-ins have been recorded yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {data.timeline.map((item) => (
                    <article
                      key={item.reviewMonth}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">
                            {item.monthLabel}
                          </h3>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                            <Clock className="h-3 w-3" />
                            <span>Updated {formatTimestamp(item.updatedAt)}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500">Average</span>
                          <ScoreBadge score={item.average} />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <ScoreBadge
                          label="Output Quality"
                          score={item.outputQuality}
                          size="sm"
                        />
                        <ScoreBadge
                          label="Attendance"
                          score={item.attendance}
                          size="sm"
                        />
                        <ScoreBadge label="Teamwork" score={item.teamwork} size="sm" />
                      </div>

                      <p className="mt-3.5 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                        {item.comment}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
