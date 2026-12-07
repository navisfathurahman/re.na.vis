import { parseISO, differenceInCalendarDays } from "date-fns";
import type { Special } from "./schemas";

/** Where a special project stands against its date. Pure, so it can be tested. */
export type SpecialCountdown = { kind: "none" } | { kind: "future" | "today" | "past"; days: number; label: string };

export function countdown(targetDate: string | undefined, today: string): SpecialCountdown {
  if (!targetDate) return { kind: "none" };
  const n = differenceInCalendarDays(parseISO(targetDate), parseISO(today));
  if (n === 0) return { kind: "today", days: 0, label: "Today is the day" };
  if (n > 0) {
    if (n >= 60) return { kind: "future", days: n, label: `${n} days to go (about ${Math.round(n / 30.4)} months)` };
    return { kind: "future", days: n, label: `${n} ${n === 1 ? "day" : "days"} to go` };
  }
  return { kind: "past", days: -n, label: `${-n} ${n === -1 ? "day" : "days"} past the date` };
}

/** Open projects first (soonest date first, undated last), finished ones at the end. */
export function sortSpecials(list: Special[]): Special[] {
  return [...list].sort((a, b) => Number(a.done) - Number(b.done) || (a.targetDate ?? "9999-99-99").localeCompare(b.targetDate ?? "9999-99-99") || a.createdAt.localeCompare(b.createdAt));
}
