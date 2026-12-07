import type { Opportunity } from "./schemas";

/** Statuses that mean the employer answered with something other than a no. */
const POSITIVE = ["Interview", "Assessment", "Offer", "Accepted"];
/** Statuses that mean the CV was actually sent. */
const SENT = ["Applied", "Interview", "Assessment", "Offer", "Accepted", "Rejected", "Withdrawn"];

export type CvStat = { sent: number; positive: number; rejected: number; linked: number };

/** For one CV version: how many linked jobs it went to, and how many moved forward. Only your own saved jobs are counted. */
export function cvStats(opps: Opportunity[], cvId: string): CvStat {
  const mine = opps.filter((o) => o.cvVersionId === cvId && !o.archived);
  return {
    linked: mine.length,
    sent: mine.filter((o) => SENT.includes(o.status)).length,
    positive: mine.filter((o) => POSITIVE.includes(o.status)).length,
    rejected: mine.filter((o) => o.status === "Rejected").length,
  };
}
