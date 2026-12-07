import { addDays, format, parseISO } from "date-fns";
import { AWAITING_REPLY_STATUSES, type ApplicationStatus } from "./constants";

/** Board columns, left to right. The four ending statuses sit in a "Closed" strip below the board. */
export const PIPELINE_COLUMNS = ["Saved", "Researching", "Preparing", "Applied", "Interview", "Assessment", "Offer"] as const satisfies readonly ApplicationStatus[];
export const CLOSED_STATUSES = ["Accepted", "Rejected", "Expired", "Withdrawn"] as const satisfies readonly ApplicationStatus[];

const awaiting = (s: ApplicationStatus) => (AWAITING_REPLY_STATUSES as readonly string[]).includes(s);

/** Days after applying that a reminder to follow up is set, when you have not set one yourself. */
export const DEFAULT_FOLLOW_UP_DAYS = 7;

/**
 * What changes on a job when it moves to another status.
 * Entering a "waiting for a reply" status sets a follow-up date a week out, unless one exists.
 * Leaving all of them clears it, so old reminders do not linger.
 */
export function moveTo(current: { status: ApplicationStatus; followUpDate?: string }, status: ApplicationStatus, today: string): { status: ApplicationStatus; followUpDate?: string } {
  if (awaiting(status)) return { status, followUpDate: current.followUpDate ?? format(addDays(parseISO(today), DEFAULT_FOLLOW_UP_DAYS), "yyyy-MM-dd") };
  return { status, followUpDate: undefined };
}
