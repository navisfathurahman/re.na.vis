import { differenceInCalendarDays, parseISO } from "date-fns";
import { AWAITING_REPLY_STATUSES, PRE_APPLICATION_STATUSES } from "./constants";
import type { Opportunity } from "./schemas";

export type Reminder = {
  id: string;
  kind: "deadline" | "followup";
  opp: Opportunity;
  /** Days from today: 0 = today, 1 = tomorrow, negative = already past (follow-ups only). */
  days: number;
  level: "today" | "urgent" | "soon";
};

const inList = (list: readonly string[], v: string) => list.includes(v);

/**
 * What needs attention now, from saved jobs only.
 *  - deadline: a job you have not applied to yet, closing within `horizon` days (today counts)
 *  - followup: a job waiting for a reply whose follow-up date is today or earlier
 * Archived jobs are ignored. Most urgent first.
 */
export function remindersFor(opps: Opportunity[], today: string, horizon = 3): Reminder[] {
  const t = parseISO(today);
  const out: Reminder[] = [];
  for (const opp of opps) {
    if (opp.archived) continue;
    if (inList(PRE_APPLICATION_STATUSES, opp.status) && opp.deadline) {
      const days = differenceInCalendarDays(parseISO(opp.deadline), t);
      if (days >= 0 && days <= horizon) out.push({ id: `d-${opp.id}`, kind: "deadline", opp, days, level: days === 0 ? "today" : days === 1 ? "urgent" : "soon" });
    }
    if (inList(AWAITING_REPLY_STATUSES, opp.status) && opp.followUpDate) {
      const days = differenceInCalendarDays(parseISO(opp.followUpDate), t);
      if (days <= 0) out.push({ id: `f-${opp.id}`, kind: "followup", opp, days, level: "today" });
    }
  }
  return out.sort((a, b) => a.days - b.days || (a.kind === b.kind ? 0 : a.kind === "deadline" ? -1 : 1));
}

export function describeReminder(r: Reminder): string {
  if (r.kind === "followup") return r.days === 0 ? "follow up today" : `follow-up was due ${-r.days} day${r.days === -1 ? "" : "s"} ago`;
  return r.days === 0 ? "deadline today" : r.days === 1 ? "deadline tomorrow" : `deadline in ${r.days} days`;
}
