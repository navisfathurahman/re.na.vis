import { addDays, addMonths, addWeeks, format, parseISO } from "date-fns";
import type { Priority } from "./constants";
import type { Step, Task } from "./schemas";

/** Higher number = more urgent. */
export const PRIORITY_RANK: Record<Priority, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };

export type QuickAdd = {
  title: string;
  priority?: Priority;
  tags: string[];
  dueDate?: string;
  estimateMin?: number;
  recurrence?: "daily" | "weekly" | "monthly";
};

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const ID_DAYS: Record<string, number> = { minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6 };
const toStr = (d: Date) => format(d, "yyyy-MM-dd");

/**
 * Quick-add shorthand, typed right inside the task title:
 *   !high  !low  !critical  !med      priority  (also !tinggi / !rendah)
 *   #job #cv                          tags
 *   @today @tomorrow @besok @fri @+3  the day (also @2026-12-20)
 *   30m  1h  1.5h  ~45m               time you expect it to take
 *   *daily *weekly *monthly           repeats
 * Whatever is left is the title. Unknown words are never guessed at: they stay in the title.
 */
export function parseQuickAdd(raw: string, today: string): QuickAdd {
  const out: QuickAdd = { title: "", tags: [] };
  const base = parseISO(today);
  const keep: string[] = [];
  for (const word of raw.trim().split(/\s+/)) {
    const w = word.toLowerCase();
    let m: RegExpMatchArray | null;
    if ((m = w.match(/^!(critical|crit|c|high|h|tinggi|med|medium|m|low|l|rendah)$/))) {
      const k = m[1]!;
      out.priority = /^c/.test(k) ? "Critical" : /^(h|tinggi)/.test(k) ? "High" : /^(l|rendah)/.test(k) ? "Low" : "Medium";
    } else if ((m = word.match(/^#([\p{L}\p{N}_-]{1,30})$/u))) {
      if (!out.tags.includes(m[1]!)) out.tags.push(m[1]!);
    } else if (w === "@today" || w === "@hariini") out.dueDate = today;
    else if (w === "@tomorrow" || w === "@besok") out.dueDate = toStr(addDays(base, 1));
    else if ((m = w.match(/^@\+(\d{1,3})$/))) out.dueDate = toStr(addDays(base, Number(m[1])));
    else if ((m = w.match(/^@(\d{4}-\d{2}-\d{2})$/))) out.dueDate = m[1];
    else if ((m = w.match(/^@([a-z]+)$/)) && (DAYS.includes(m[1]!.slice(0, 3)) || m[1]! in ID_DAYS)) {
      const target = m[1]! in ID_DAYS ? ID_DAYS[m[1]!]! : DAYS.indexOf(m[1]!.slice(0, 3));
      const ahead = ((target - base.getDay() + 7) % 7) || 7; // always the next one, never today
      out.dueDate = toStr(addDays(base, ahead));
    } else if ((m = w.match(/^~?(\d+(?:\.\d+)?)(m|min|h|jam)$/))) {
      const v = Number(m[1]);
      const mins = Math.round(m[2] === "m" || m[2] === "min" ? v : v * 60);
      if (mins > 0 && mins <= 1440) out.estimateMin = mins; else keep.push(word);
    } else if ((m = w.match(/^\*(daily|weekly|monthly)$/))) out.recurrence = m[1] as QuickAdd["recurrence"];
    else keep.push(word);
  }
  out.title = keep.join(" ").trim();
  return out;
}

/** The date a repeating task comes back on, counted from the day it was due (or today if undated). */
export function nextDue(from: string, recurrence: Task["recurrence"]): string | undefined {
  if (recurrence === "none") return undefined;
  const d = parseISO(from);
  return toStr(recurrence === "daily" ? addDays(d, 1) : recurrence === "weekly" ? addWeeks(d, 1) : addMonths(d, 1));
}

/** Most urgent first, then earliest day, then oldest. */
export function byUrgency(a: Pick<Task, "priority" | "dueDate" | "createdAt">, b: Pick<Task, "priority" | "dueDate" | "createdAt">) {
  return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || (a.dueDate ?? "").localeCompare(b.dueDate ?? "") || a.createdAt.localeCompare(b.createdAt);
}

export const stepProgress = (steps: Step[] | undefined) => {
  const list = steps ?? [];
  const done = list.filter((s) => s.done).length;
  return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
};

export function formatEstimate(min: number | null | undefined): string {
  if (!min) return "";
  const h = Math.floor(min / 60), m = min % 60;
  return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
}

/** Total minutes still planned among open tasks. */
export const plannedMinutes = (tasks: Pick<Task, "estimateMin">[]) => tasks.reduce((a, t) => a + (t.estimateMin ?? 0), 0);

export const newStepId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Open tasks whose day has passed. */
export const overdue = (tasks: Pick<Task, "status" | "dueDate">[], today: string) => tasks.filter((t) => t.status !== "Completed" && !!t.dueDate && t.dueDate < today);

/**
 * Days in a row, ending today (or yesterday, if nothing is done yet today), with at least one finished task.
 * `doneDays` are the YYYY-MM-DD days on which something was completed.
 */
export function streak(doneDays: Iterable<string>, today: string): number {
  const set = new Set(doneDays);
  let d = parseISO(today);
  if (!set.has(toStr(d))) d = addDays(d, -1);
  let n = 0;
  while (set.has(toStr(d))) { n++; d = addDays(d, -1); }
  return n;
}

/** The copy that appears when a repeating task is finished: same details, next day, steps unticked. */
export function nextOccurrence(t: Task, from: string) {
  const due = nextDue(from, t.recurrence);
  if (!due) return null;
  return {
    title: t.title, description: t.description, dueDate: due, priority: t.priority, status: "To Do" as const, category: t.category, tags: t.tags,
    projectId: t.projectId, opportunityId: t.opportunityId, skillId: t.skillId, recurrence: t.recurrence, estimateMin: t.estimateMin,
    subtasks: (t.subtasks ?? []).map((s) => ({ ...s, done: false })),
  };
}
