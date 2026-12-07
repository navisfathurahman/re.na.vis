import { addDays, format, parseISO, startOfWeek } from "date-fns";
import { AWAITING_REPLY_STATUSES, PRE_APPLICATION_STATUSES } from "./constants";
import type { Opportunity, Skill, SkillLog, Task } from "./schemas";

const fmt = (d: Date) => format(d, "yyyy-MM-dd");
/** Local calendar day of an ISO timestamp. */
const dayOf = (iso: string) => fmt(new Date(iso));

/** The Monday of the week that holds `date`. */
export const weekStart = (date: string) => fmt(startOfWeek(parseISO(date), { weekStartsOn: 1 }));
export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => fmt(addDays(parseISO(start), i)));
export const shiftWeek = (start: string, n: number) => fmt(addDays(parseISO(start), n * 7));
export const weekLabel = (start: string) => {
  const a = parseISO(start), b = addDays(a, 6);
  return a.getMonth() === b.getMonth() ? `${format(a, "d")}–${format(b, "d MMM yyyy")}` : `${format(a, "d MMM")} – ${format(b, "d MMM yyyy")}`;
};

export type WeekReview = {
  start: string; end: string;
  done: Task[];
  /** Open tasks that were due during this week, on a day that has already passed. */
  slipped: Task[];
  /** Open tasks due in the week after. */
  nextTasks: Task[];
  skillDays: number;
  skillMinutes: number;
  /** Skill name → minutes (0 when no minutes were noted) */
  bySkill: { name: string; entries: number; minutes: number }[];
  jobsAdded: Opportunity[];
  /** Jobs not yet applied to, closing in the week after. */
  deadlinesNext: Opportunity[];
  /** Jobs waiting for a reply with a follow-up date up to the end of the week after. */
  followUpsNext: Opportunity[];
};

/** Everything here is counted from what you saved. Nothing is estimated. */
export function buildWeeklyReview(d: { tasks: Task[]; opportunities: Opportunity[]; skillLogs: SkillLog[]; skills: Skill[] }, start: string, today: string): WeekReview {
  const end = fmt(addDays(parseISO(start), 6));
  const nextStart = fmt(addDays(parseISO(start), 7)), nextEnd = fmt(addDays(parseISO(start), 13));
  const inWeek = (day: string) => day >= start && day <= end;
  const open = d.tasks.filter((t) => t.status !== "Completed");
  const logs = d.skillLogs.filter((l) => inWeek(l.date));
  const per = new Map<string, { entries: number; minutes: number }>();
  for (const l of logs) { const p = per.get(l.skillId) ?? { entries: 0, minutes: 0 }; p.entries++; p.minutes += l.minutes ?? 0; per.set(l.skillId, p); }
  const live = d.opportunities.filter((o) => !o.archived);
  return {
    start, end,
    done: d.tasks.filter((t) => t.status === "Completed" && inWeek(dayOf(t.completedAt ?? t.updatedAt))),
    slipped: open.filter((t) => t.dueDate && inWeek(t.dueDate) && t.dueDate < today),
    nextTasks: open.filter((t) => t.dueDate && t.dueDate >= nextStart && t.dueDate <= nextEnd),
    skillDays: new Set(logs.map((l) => l.date)).size,
    skillMinutes: logs.reduce((a, l) => a + (l.minutes ?? 0), 0),
    bySkill: [...per.entries()].map(([id, v]) => ({ name: d.skills.find((s) => s.id === id)?.name ?? "Deleted skill", ...v })).sort((a, b) => b.minutes - a.minutes || b.entries - a.entries),
    jobsAdded: live.filter((o) => inWeek(dayOf(o.createdAt))),
    deadlinesNext: live.filter((o) => (PRE_APPLICATION_STATUSES as readonly string[]).includes(o.status) && !!o.deadline && o.deadline >= nextStart && o.deadline <= nextEnd),
    followUpsNext: live.filter((o) => (AWAITING_REPLY_STATUSES as readonly string[]).includes(o.status) && !!o.followUpDate && o.followUpDate <= nextEnd),
  };
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** The review as plain text you can paste into a note or a message. */
export function reviewText(r: WeekReview): string {
  const L: string[] = [`Weekly review · ${weekLabel(r.start)}`, ""];
  L.push(`Tasks finished: ${r.done.length}`);
  r.done.slice(0, 15).forEach((t) => L.push(`  ✓ ${t.title}`));
  if (r.slipped.length) { L.push(`Still open from this week: ${r.slipped.length}`); r.slipped.slice(0, 10).forEach((t) => L.push(`  • ${t.title}`)); }
  L.push("", r.skillDays ? `Skill journey: ${plural(r.skillDays, "day")}${r.skillMinutes ? `, ${r.skillMinutes} min noted` : ""}` : "Skill journey: no entries");
  r.bySkill.forEach((s) => L.push(`  • ${s.name}: ${plural(s.entries, "entry").replace("entrys", "entries")}${s.minutes ? `, ${s.minutes} min` : ""}`));
  L.push("", `Jobs saved: ${r.jobsAdded.length}`);
  r.jobsAdded.slice(0, 10).forEach((o) => L.push(`  • ${o.title} · ${o.organization}`));
  L.push("", "Next week");
  L.push(`  Tasks dated: ${r.nextTasks.length}`);
  r.deadlinesNext.forEach((o) => L.push(`  Deadline ${o.deadline}: ${o.title} · ${o.organization}`));
  r.followUpsNext.forEach((o) => L.push(`  Follow up by ${o.followUpDate}: ${o.title} · ${o.organization}`));
  return L.join("\n");
}
