import { differenceInCalendarDays, parseISO } from "date-fns";
import type { Milestone, RoadmapBand } from "./schemas";

/** Whole years between a birth date and a day. null when there is no birth date. */
export function ageOn(birthDate: string | undefined, day: string): number | null {
  if (!birthDate) return null;
  const b = parseISO(birthDate);
  const d = parseISO(day);
  let age = d.getFullYear() - b.getFullYear();
  if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) age--;
  return age >= 0 ? age : null;
}

/** Bands from the youngest start age up. */
export const sortBands = (bands: RoadmapBand[]) => [...bands].sort((a, b) => a.ageFrom - b.ageFrom || a.ageTo - b.ageTo || a.createdAt.localeCompare(b.createdAt));

/** The band the age falls in. If bands overlap, the one that starts last wins (the more specific stage). */
export function currentBand(bands: RoadmapBand[], age: number | null): RoadmapBand | undefined {
  if (age === null) return undefined;
  return sortBands(bands).filter((b) => b.ageFrom <= age && age <= b.ageTo).at(-1);
}

/** Two bands that share an age, so the owner can be told about it. */
export function overlappingBands(bands: RoadmapBand[]): [RoadmapBand, RoadmapBand][] {
  const s = sortBands(bands);
  const out: [RoadmapBand, RoadmapBand][] = [];
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (s[j]!.ageFrom <= s[i]!.ageTo) out.push([s[i]!, s[j]!]);
  return out;
}

export type MilestoneState = "done" | "overdue" | "upcoming" | "undated";

export function milestoneState(m: Pick<Milestone, "done" | "targetDate">, today: string): MilestoneState {
  if (m.done) return "done";
  if (!m.targetDate) return "undated";
  return differenceInCalendarDays(parseISO(m.targetDate), parseISO(today)) < 0 ? "overdue" : "upcoming";
}

/** Open ones by date (undated last), finished ones at the end, newest finish first. */
export function sortMilestones(list: Milestone[]): Milestone[] {
  const open = list.filter((m) => !m.done).sort((a, b) => (a.targetDate ?? "9999-99-99").localeCompare(b.targetDate ?? "9999-99-99") || a.createdAt.localeCompare(b.createdAt));
  const done = list.filter((m) => m.done).sort((a, b) => (b.doneDate ?? "").localeCompare(a.doneDate ?? "") || b.createdAt.localeCompare(a.createdAt));
  return [...open, ...done];
}
