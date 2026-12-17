"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

export function getScoreTone(score: number): {
  badge: string;
  text: string;
  pillActive: string;
} {
  if (score >= 4) {
    return {
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
      text: "text-emerald-700",
      pillActive: "bg-emerald-600 text-white border-emerald-600 shadow-sm",
    };
  }
  if (score >= 3) {
    return {
      badge: "bg-amber-50 text-amber-700 border-amber-200",
      text: "text-amber-700",
      pillActive: "bg-amber-500 text-white border-amber-500 shadow-sm",
    };
  }
  return {
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    text: "text-rose-700",
    pillActive: "bg-rose-600 text-white border-rose-600 shadow-sm",
  };
}

export function ScoreBadge({
  score,
  label,
  size = "md",
}: {
  score: number | null;
  label?: string;
  size?: "sm" | "md";
}) {
  if (score === null) {
    return (
      <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-500">
        {label ? `${label}: —` : "—"}
      </span>
    );
  }

  const tone = getScoreTone(score);
  const formatted = Number.isInteger(score) ? String(score) : score.toFixed(1);
  const padding = size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border font-semibold tabular-nums ${padding} ${tone.badge}`}
    >
      {label ? <span className="font-medium opacity-85">{label}</span> : null}
      <span>{formatted}</span>
    </span>
  );
}

export function TrendDelta({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <span className="text-xs text-slate-400">—</span>;
  }

  if (Math.abs(delta) < 0.05) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-slate-500 tabular-nums">
        <Minus className="h-3.5 w-3.5" />
        0.0
      </span>
    );
  }

  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
        <ArrowUpRight className="h-3.5 w-3.5" />+{delta.toFixed(1)}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-rose-700 tabular-nums">
      <ArrowDownRight className="h-3.5 w-3.5" />
      {delta.toFixed(1)}
    </span>
  );
}
