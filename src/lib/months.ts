export const DEFAULT_REVIEW_MONTH = "2026-12-01";

export const AVAILABLE_MONTHS = [
  "2026-12-01",
  "2026-11-01",
  "2026-10-01",
  "2026-09-01",
] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function isValidMonthKey(month: string): boolean {
  if (!/^\d{4}-\d{2}-01$/.test(month)) return false;
  const [, m] = month.split("-").map(Number);
  return m >= 1 && m <= 12;
}

export function getOffsetMonth(month: string, deltaMonths: number): string {
  const [yearStr, monthStr] = month.split("-");
  const date = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1 + deltaMonths, 1));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export function getPreviousMonth(month: string): string {
  return getOffsetMonth(month, -1);
}

export function getMonthWindow(month: string, priorCount = 2): string[] {
  const months: string[] = [month];
  for (let i = 1; i <= priorCount; i += 1) {
    months.push(getOffsetMonth(month, -i));
  }
  return months;
}

export function formatMonthLabel(month: string): string {
  const [yearStr, monthStr] = month.split("-");
  const idx = Number(monthStr) - 1;
  const name = MONTH_NAMES[idx] ?? monthStr;
  return `${name} ${yearStr}`;
}

export function formatShortMonthLabel(month: string): string {
  const [yearStr, monthStr] = month.split("-");
  const idx = Number(monthStr) - 1;
  const name = SHORT_MONTH_NAMES[idx] ?? monthStr;
  return `${name} '${yearStr.slice(2)}`;
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
