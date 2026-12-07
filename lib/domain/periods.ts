import { addMonths, addWeeks, addYears, endOfISOWeek, format, getISOWeek, getISOWeekYear, startOfISOWeek } from "date-fns";
import type { GOAL_PERIODS } from "./schemas";

export type Period = (typeof GOAL_PERIODS)[number];
const pad = (n: number) => String(n).padStart(2, "0");

/** Key stored on a goal. Weeks are ISO weeks (Monday to Sunday). */
export function periodKey(period: Period, d: Date): string {
  if (period === "year") return format(d, "yyyy");
  if (period === "month") return format(d, "yyyy-MM");
  return `${getISOWeekYear(d)}-W${pad(getISOWeek(d))}`;
}

export function periodLabel(period: Period, d: Date): string {
  if (period === "year") return format(d, "yyyy");
  if (period === "month") return format(d, "MMMM yyyy");
  const a = startOfISOWeek(d), b = endOfISOWeek(d);
  const range = a.getMonth() === b.getMonth() ? `${format(a, "d")}–${format(b, "d MMM")}` : `${format(a, "d MMM")} – ${format(b, "d MMM")}`;
  return `Week ${getISOWeek(d)} · ${range}`;
}

export function shiftPeriod(period: Period, d: Date, by: number): Date {
  return period === "year" ? addYears(d, by) : period === "month" ? addMonths(d, by) : addWeeks(d, by);
}

export const isCurrentPeriod = (period: Period, d: Date) => periodKey(period, d) === periodKey(period, new Date());
