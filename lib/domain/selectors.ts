import {
  AWAITING_REPLY_STATUSES,
  PIPELINE_STAGES,
  PRE_APPLICATION_STATUSES,
  type ApplicationStatus,
} from "./constants";
import { daysUntil, todayStr } from "./dates";
import type { Opportunity, Project, Skill, Task } from "./schemas";

const byNewest = <T extends { createdAt: string }>(a: T, b: T) => b.createdAt.localeCompare(a.createdAt);
const includes = (list: readonly string[], v: string) => list.includes(v);

/** Active = not archived. Closed pipeline statuses still exist but do not clutter the homepage. */
export const activeOpportunities = (o: Opportunity[]) => o.filter((x) => !x.archived);

export const recentOpportunities = (o: Opportunity[], n = 5) =>
  activeOpportunities(o).filter((x) => !["Expired", "Withdrawn", "Rejected"].includes(x.status)).sort(byNewest).slice(0, n);

/** Deadlines still actionable (not yet applied), nearest first. Overdue ones are kept and flagged. */
export const upcomingOpportunityDeadlines = (o: Opportunity[], withinDays = 30) =>
  activeOpportunities(o)
    .filter((x) => x.deadline && includes(PRE_APPLICATION_STATUSES, x.status) && daysUntil(x.deadline) <= withinDays)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));

export const followUps = (o: Opportunity[], withinDays = 7) =>
  activeOpportunities(o)
    .filter((x) => x.followUpDate && includes(AWAITING_REPLY_STATUSES, x.status) && daysUntil(x.followUpDate) <= withinDays)
    .sort((a, b) => a.followUpDate!.localeCompare(b.followUpDate!));

export function pipelineCounts(o: Opportunity[]) {
  const counts = Object.fromEntries(PIPELINE_STAGES.map((s) => [s, 0])) as Record<ApplicationStatus, number>;
  for (const x of activeOpportunities(o)) if (x.status in counts) counts[x.status]++;
  return PIPELINE_STAGES.map((stage) => ({ stage, count: counts[stage] }));
}

const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 } as const;
const openTask = (t: Task) => t.status !== "Completed";

/** Tasks due today or overdue. */
export const todayTasks = (t: Task[]) =>
  t
    .filter((x) => openTask(x) && x.dueDate && x.dueDate <= todayStr())
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

export const upcomingTasks = (t: Task[], withinDays = 14) =>
  t
    .filter((x) => openTask(x) && x.dueDate && x.dueDate > todayStr() && daysUntil(x.dueDate) <= withinDays)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));

export const ongoingProjects = (projects: Project[], tasks: Task[]) =>
  projects
    .filter((p) => p.status === "Active")
    .map((p) => ({ project: p, open: tasks.filter((t) => t.projectId === p.id && openTask(t)).length, total: tasks.filter((t) => t.projectId === p.id).length }))
    .sort((a, b) => b.open - a.open);

export const skillsInProgress = (s: Skill[]) => s.filter((x) => x.classification === "strengthen");

export const recentResources = <T extends { createdAt: string }>(r: T[], n = 5) => [...r].sort(byNewest).slice(0, n);
