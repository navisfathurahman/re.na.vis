import { addDays, parseISO } from "date-fns";
import { toDateStr } from "./dates";
import type { Skill, SkillLog } from "./schemas";

/** Consecutive days, ending today (or yesterday if today has nothing yet), with at least one entry. */
export function currentStreak(logs: Pick<SkillLog, "date">[], today: string): number {
  const days = new Set(logs.map((l) => l.date));
  let d = parseISO(today);
  if (!days.has(toDateStr(d))) d = addDays(d, -1);
  let n = 0;
  while (days.has(toDateStr(d))) { n++; d = addDays(d, -1); }
  return n;
}

export type DayBar = { date: string; minutes: number; entries: number };

/** The last `days` days ending on `today`, oldest first. */
export function recentDays(logs: Pick<SkillLog, "date" | "minutes">[], today: string, days = 14): DayBar[] {
  const end = parseISO(today);
  const out: DayBar[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = toDateStr(addDays(end, -i));
    const of = logs.filter((l) => l.date === date);
    out.push({ date, minutes: of.reduce((a, l) => a + (l.minutes ?? 0), 0), entries: of.length });
  }
  return out;
}

export function lastLogDate(logs: Pick<SkillLog, "skillId" | "date">[], skillId: string): string | undefined {
  let best: string | undefined;
  for (const l of logs) if (l.skillId === skillId && (!best || l.date > best)) best = l.date;
  return best;
}

/** Skills still being built or wanted that have had no entry for `staleDays` days (or ever). */
export function needsAttention(skills: Skill[], logs: Pick<SkillLog, "skillId" | "date">[], today: string, staleDays = 14): { skill: Skill; last?: string }[] {
  const cutoff = toDateStr(addDays(parseISO(today), -staleDays));
  return skills
    .filter((s) => s.classification !== "existing")
    .map((skill) => ({ skill, last: lastLogDate(logs, skill.id) }))
    .filter((x) => !x.last || x.last < cutoff)
    .sort((a, b) => (a.last ?? "").localeCompare(b.last ?? ""));
}

export const totalMinutes = (logs: Pick<SkillLog, "minutes">[]) => logs.reduce((a, l) => a + (l.minutes ?? 0), 0);

export function formatMinutes(m: number): string {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}
