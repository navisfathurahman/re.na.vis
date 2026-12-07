import { addDays, differenceInCalendarDays, format, formatDistanceToNowStrict, isValid, parseISO } from "date-fns";

/** Local calendar date as YYYY-MM-DD (not UTC, so "today" matches the user's wall clock). */
export const toDateStr = (d: Date) => format(d, "yyyy-MM-dd");
export const todayStr = () => toDateStr(new Date());
export const inDaysStr = (n: number) => toDateStr(addDays(new Date(), n));

export function daysUntil(dateStr: string): number {
  return differenceInCalendarDays(parseISO(dateStr), new Date());
}

export function formatDate(dateStr?: string) {
  if (!dateStr) return "";
  const d = parseISO(dateStr);
  return isValid(d) ? format(d, "d MMM yyyy") : "";
}

/** "Due today", "in 3 days", "2 days overdue". */
export function relativeDue(dateStr: string) {
  const n = daysUntil(dateStr);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n > 1) return `in ${n} days`;
  return `${Math.abs(n)} day${n === -1 ? "" : "s"} overdue`;
}

export function timeAgo(iso: string) {
  const d = new Date(iso);
  if (!isValid(d)) return "";
  if (Date.now() - d.getTime() < 60_000) return "just now";
  return `${formatDistanceToNowStrict(d)} ago`;
}
