"use client";

import {
  AlertTriangle,
  Award,
  ChevronDown,
  ChevronUp,
  Info,
  Lightbulb,
  RefreshCw,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { useState } from "react";
import { formatMonthLabel, formatTimestamp } from "@/lib/months";
import type { AiHiddenPatternItem, AiSummaryEnvelope } from "@/lib/types";

interface MonthlyAiSummaryCardProps {
  reviewMonth: string;
  aiSummary: AiSummaryEnvelope | null;
  reviewedCount: number;
  loading: boolean;
  error: string | null;
  onAnalyze: (forceRefresh: boolean) => void;
  onOpenEmployeeByCode: (employeeCode: string) => void;
}

function getPatternTag(category: AiHiddenPatternItem["category"]): {
  label: string;
  classes: string;
} {
  switch (category) {
    case "process_issue":
      return {
        label: "Process Issue",
        classes: "border-amber-200 bg-amber-50 text-amber-800",
      };
    case "individual_effort":
      return {
        label: "Individual Effort",
        classes: "border-rose-200 bg-rose-50 text-rose-800",
      };
    case "positive_trend":
      return {
        label: "Positive Trend",
        classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
      };
  }
}

export function MonthlyAiSummaryCard({
  reviewMonth,
  aiSummary,
  reviewedCount,
  loading,
  error,
  onAnalyze,
  onOpenEmployeeByCode,
}: MonthlyAiSummaryCardProps) {
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});

  function toggleQuestion(code: string) {
    setExpandedQuestions((prev) => ({ ...prev, [code]: !prev[code] }));
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-cyan-50 px-2 py-0.5 text-xs font-semibold text-[#0E7490] border border-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              AI Insights
            </span>
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Team Summary (Hidden Problems Finder)
            </h2>
            {aiSummary?.isOutdated && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                <AlertTriangle className="h-3 w-3" />
                Outdated — new reviews added since last run
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Synthesizes 3 months of scores and English/Hinglish comments for{" "}
            {formatMonthLabel(reviewMonth)} without exposing raw database IDs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAnalyze(Boolean(aiSummary))}
          disabled={loading || reviewedCount === 0}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F4C5C] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0B3B47] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>
            {loading
              ? "Analyzing..."
              : aiSummary
              ? "Refresh Analysis"
              : "Analyze This Month"}
          </span>
        </button>
      </div>

      {/* Error Alert (preserves existing cached summary below if present) */}
      {error && (
        <div
          role="alert"
          className="mx-5 mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Body */}
      <div className="p-5">
        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-16 rounded-xl bg-slate-100" />
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="h-40 rounded-xl bg-slate-100" />
              <div className="h-40 rounded-xl bg-slate-100" />
            </div>
            <div className="h-24 rounded-xl bg-slate-100" />
          </div>
        ) : !aiSummary ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-7 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-[#0E7490]" />
            <p className="mt-2 text-sm font-medium text-slate-800">
              {reviewedCount === 0
                ? "Add at least one review for this month to run AI synthesis."
                : `Ready to analyze ${reviewedCount} completed reviews for ${formatMonthLabel(
                    reviewMonth
                  )}.`}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Detects multi-month score drops, cross-team operational bottlenecks, and
              standout contributors. Results are cached in Supabase to save quota.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 1. Team Pulse */}
            <div className="rounded-xl border border-cyan-100 bg-cyan-50/50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0F4C5C]">
                1. Team Pulse
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                {aiSummary.summary.teamPulse}
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* 2. Needs Attention (Score Drops) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-rose-600" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    2. Needs Attention (Score Drops)
                  </h3>
                </div>

                {aiSummary.summary.needsAttention.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    No significant score drops flagged for this period.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {aiSummary.summary.needsAttention.map((item) => {
                      const isExpanded = Boolean(expandedQuestions[item.employeeCode]);
                      return (
                        <div
                          key={item.employeeCode}
                          className="rounded-xl border border-rose-200/80 bg-rose-50/30 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <button
                                type="button"
                                onClick={() => onOpenEmployeeByCode(item.employeeCode)}
                                className="text-left text-sm font-semibold text-[#0F4C5C] underline decoration-cyan-300 underline-offset-2 hover:text-[#0E7490]"
                              >
                                {item.name}
                              </button>
                              <p className="text-xs text-slate-500">
                                {item.employeeCode} · {item.department}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold tabular-nums">
                              <span className="text-slate-600">
                                {item.previousAvg.toFixed(1)}
                              </span>
                              <span className="text-slate-400">→</span>
                              <span className="text-rose-700">
                                {item.currentAvg.toFixed(1)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-2">
                            <span className="inline-block rounded bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                              Weakest: {item.weakestDimension}
                            </span>
                          </div>

                          <p className="mt-2 text-xs leading-relaxed text-slate-700">
                            {item.reason}
                          </p>

                          <button
                            type="button"
                            onClick={() => toggleQuestion(item.employeeCode)}
                            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0E7490] hover:text-[#0F4C5C]"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {isExpanded
                                ? "Hide 1-on-1 questions"
                                : "Suggested 1-on-1 check-in questions"}
                            </span>
                          </button>

                          {isExpanded && (
                            <ul className="mt-2 space-y-1.5 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700">
                              {item.oneOnOneQuestions.map((q, idx) => (
                                <li key={idx} className="leading-relaxed">
                                  <span className="font-semibold text-[#0F4C5C]">
                                    Q{idx + 1}:
                                  </span>{" "}
                                  {q}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Hidden Operational Patterns */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-600" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    3. Hidden Operational Patterns
                  </h3>
                </div>

                {aiSummary.summary.hiddenPatterns.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                    No recurring operational patterns detected across comments.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {aiSummary.summary.hiddenPatterns.map((pattern, idx) => {
                      const tag = getPatternTag(pattern.category);
                      return (
                        <div
                          key={`${pattern.title}-${idx}`}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${tag.classes}`}
                            >
                              {tag.label}
                            </span>
                            <span className="text-xs font-medium text-slate-500">
                              {pattern.affectedDepartment} · {pattern.mentionedByCount}{" "}
                              {pattern.mentionedByCount === 1 ? "employee" : "employees"}
                            </span>
                          </div>
                          <h4 className="mt-2 text-sm font-semibold text-slate-900">
                            {pattern.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-slate-700">
                            {pattern.evidenceSummary}
                          </p>
                          <p className="mt-2.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs text-slate-700">
                            <span className="font-semibold text-[#0F4C5C]">
                              Suggested action:
                            </span>{" "}
                            {pattern.suggestedAction}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 4. Bright Spots */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">
                  4. Bright Spots
                </h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {aiSummary.summary.brightSpots.map((spot) => (
                  <div
                    key={spot.employeeCode}
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenEmployeeByCode(spot.employeeCode)}
                          className="text-left text-sm font-semibold text-[#0F4C5C] underline decoration-emerald-300 underline-offset-2 hover:text-[#0E7490]"
                        >
                          {spot.name}
                        </button>
                        <p className="text-xs text-slate-500">
                          {spot.employeeCode} · {spot.department}
                        </p>
                      </div>
                      <span className="rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
                        {spot.currentAvg.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">
                      {spot.highlight}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Disclaimer */}
            <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>
                  AI-assisted synthesis from review history — verify details before taking
                  action.
                </span>
              </p>
              <p className="shrink-0 text-[11px] text-slate-400">
                {aiSummary.cached ? "Cached" : "Generated"} ·{" "}
                {formatTimestamp(aiSummary.generatedAt)} · {aiSummary.modelUsed}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
