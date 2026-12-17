"use client";

import { AlertCircle, CheckCircle2, Clock, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { getScoreTone, ScoreBadge } from "@/components/ScoreBadge";
import { computeReviewAverage } from "@/lib/analytics";
import { formatMonthLabel, formatShortMonthLabel, formatTimestamp } from "@/lib/months";
import type { ManagerDirectoryRow, ReviewRecord } from "@/lib/types";

interface ReviewDrawerProps {
  row: ManagerDirectoryRow | null;
  reviewMonth: string;
  onClose: () => void;
  onSaved: (savedReview: ReviewRecord, isAiSummaryOutdated: boolean) => void;
}

const SCORE_DIMENSIONS = [
  {
    key: "outputQuality",
    label: "Output Quality",
    hint: "Accuracy, cold-chain discipline, pallet/manifest quality",
  },
  {
    key: "attendance",
    label: "Attendance",
    hint: "Shift punctuality, unplanned absences, handover readiness",
  },
  {
    key: "teamwork",
    label: "Teamwork",
    hint: "Cross-shift handoffs, safety coordination, peer support",
  },
] as const;

export function ReviewDrawer({
  row,
  reviewMonth,
  onClose,
  onSaved,
}: ReviewDrawerProps) {
  if (!row) return null;

  return (
    <ReviewDrawerForm
      key={`${row.employee.id}-${reviewMonth}-${row.currentReview?.updated_at ?? "new"}`}
      row={row}
      reviewMonth={reviewMonth}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function ReviewDrawerForm({
  row,
  reviewMonth,
  onClose,
  onSaved,
}: {
  row: ManagerDirectoryRow;
  reviewMonth: string;
  onClose: () => void;
  onSaved: (savedReview: ReviewRecord, isAiSummaryOutdated: boolean) => void;
}) {
  const [outputQuality, setOutputQuality] = useState<number>(
    row.currentReview?.output_quality ?? 4
  );
  const [attendance, setAttendance] = useState<number>(
    row.currentReview?.attendance ?? 4
  );
  const [teamwork, setTeamwork] = useState<number>(
    row.currentReview?.teamwork ?? 4
  );
  const [comment, setComment] = useState<string>(row.currentReview?.comment ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, onClose]);

  const liveAvg = Number(((outputQuality + attendance + teamwork) / 3).toFixed(1));
  const trimmedLength = comment.trim().length;

  function getScoreValue(key: (typeof SCORE_DIMENSIONS)[number]["key"]): number {
    if (key === "outputQuality") return outputQuality;
    if (key === "attendance") return attendance;
    return teamwork;
  }

  function setScoreValue(key: (typeof SCORE_DIMENSIONS)[number]["key"], val: number) {
    if (key === "outputQuality") setOutputQuality(val);
    else if (key === "attendance") setAttendance(val);
    else setTeamwork(val);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!row) return;
    if (trimmedLength === 0) {
      setError("Please add a brief written note before saving.");
      return;
    }

    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: row.employee.id,
          reviewMonth,
          outputQuality,
          attendance,
          teamwork,
          comment: comment.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        review?: ReviewRecord;
        isAiSummaryOutdated?: boolean;
      };

      if (!res.ok || !data.review) {
        setError(data.error ?? "Unable to save review right now.");
        return;
      }

      onSaved(data.review, Boolean(data.isAiSummaryOutdated));
    } catch {
      setError("Network error while saving review. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-drawer-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="flex h-full w-full flex-col bg-white shadow-2xl sm:max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                {row.employee.employee_code}
              </span>
              <span className="rounded bg-cyan-50 px-2 py-0.5 text-xs font-medium text-[#0E7490]">
                {row.employee.department}
              </span>
            </div>
            <h2
              id="review-drawer-title"
              className="mt-1.5 truncate text-lg font-semibold text-slate-900"
            >
              {row.employee.name}
            </h2>
            <p className="text-xs text-slate-500">
              {row.employee.role_title} · Check-in for {formatMonthLabel(reviewMonth)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close review drawer"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex-1 space-y-6 px-5 py-5">
            {/* Previous 2 Months Context */}
            <section className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <Clock className="h-3.5 w-3.5 text-[#0E7490]" />
                <span>Previous 2 Months Context</span>
              </div>
              {row.priorReviews.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No prior check-ins recorded before {formatMonthLabel(reviewMonth)}.
                </p>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {row.priorReviews.map((prev) => (
                    <div
                      key={prev.id}
                      className="rounded-lg border border-slate-200/80 bg-white p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700">
                          {formatShortMonthLabel(prev.review_month)}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-500">
                            O:{prev.output_quality} · A:{prev.attendance} · T:{prev.teamwork}
                          </span>
                          <ScoreBadge score={computeReviewAverage(prev)} size="sm" />
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {prev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 1-5 Thumb-Friendly Score Pills */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Monthly Ratings (1–5)
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Average</span>
                  <ScoreBadge score={liveAvg} />
                </div>
              </div>

              {SCORE_DIMENSIONS.map((dim) => {
                const currentVal = getScoreValue(dim.key);
                return (
                  <div
                    key={dim.key}
                    className="rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">
                        {dim.label}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {currentVal} / 5
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{dim.hint}</p>
                    <div
                      className="mt-3 grid grid-cols-5 gap-2"
                      role="radiogroup"
                      aria-label={dim.label}
                    >
                      {[1, 2, 3, 4, 5].map((value) => {
                        const active = currentVal === value;
                        const activeClasses = getScoreTone(value).pillActive;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setScoreValue(dim.key, value)}
                            className={`flex h-11 items-center justify-center rounded-lg border text-sm font-semibold transition ${
                              active
                                ? activeClasses
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                            }`}
                          >
                            {value}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Written Feedback */}
            <section>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="review-comment"
                  className="text-sm font-semibold text-slate-900"
                >
                  Supervisor Observation &amp; Feedback
                </label>
                <span
                  className={`text-xs ${
                    trimmedLength === 0 ? "text-amber-600" : "text-slate-400"
                  }`}
                >
                  {trimmedLength} / 2000
                </span>
              </div>
              <textarea
                id="review-comment"
                rows={4}
                maxLength={2000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Note concrete shift observations, wins, delays, or follow-ups..."
                className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-cyan-100"
                required
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Required. Visible to the employee on their personal timeline and used for
                monthly operational pattern synthesis.
              </p>
            </section>

            {row.currentReview && (
              <p className="text-xs text-slate-400">
                Last saved {formatTimestamp(row.currentReview.updated_at)}
              </p>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || trimmedLength === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F4C5C] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0B3B47] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{saving ? "Saving..." : "Save Review"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
