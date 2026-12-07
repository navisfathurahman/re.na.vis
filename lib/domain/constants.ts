/** Shared enumerations. Single source of truth for forms, filters and Zod schemas. */

export const OPPORTUNITY_CATEGORIES = [
  "Full-time job",
  "Part-time job",
  "International remote job",
  "Fellowship",
  "Internship",
  "Research collaboration",
  "Scholarship",
  "Grant",
  "Conference",
  "Professional program",
] as const;

export const WORK_ARRANGEMENTS = ["On-site", "Hybrid", "Remote"] as const;

export const APPLICATION_STATUSES = [
  "Saved",
  "Researching",
  "Preparing",
  "Applied",
  "Interview",
  "Assessment",
  "Offer",
  "Accepted",
  "Rejected",
  "Expired",
  "Withdrawn",
] as const;

/** Statuses where the application deadline is still actionable. */
export const PRE_APPLICATION_STATUSES = ["Saved", "Researching", "Preparing"] as const;
/** Statuses where a follow-up reminder makes sense. */
export const AWAITING_REPLY_STATUSES = ["Applied", "Interview", "Assessment"] as const;
/** Active pipeline stages shown in the home summary. */
export const PIPELINE_STAGES = [
  "Saved",
  "Researching",
  "Preparing",
  "Applied",
  "Interview",
  "Assessment",
  "Offer",
] as const;
export const CLOSED_STATUSES = ["Accepted", "Rejected", "Expired", "Withdrawn"] as const;

export const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;
export const TASK_STATUSES = ["To Do", "In Progress", "Completed"] as const;

/** The three Skill Lab groups. Skills are entered by the user. */
export const SKILL_CATEGORIES = ["Hard skill", "Soft skill", "Knowledge"] as const;

/** Initial Skill Lab grouping requested for the CV-based initialisation. */
export const SKILL_CLASSIFICATIONS = ["existing", "strengthen", "acquire"] as const;
export const SKILL_CLASSIFICATION_LABEL: Record<(typeof SKILL_CLASSIFICATIONS)[number], string> = {
  existing: "I have it",
  strengthen: "Strengthening",
  acquire: "Want to learn",
};

export const PROFICIENCY_LEVELS = ["Beginner", "Basic", "Intermediate", "Advanced", "Expert"] as const;

export const LEARNING_STATUSES = ["Planned", "Learning", "Applying", "Paused"] as const;

export const RESOURCE_TYPES = [
  "Research paper",
  "Academic article",
  "Report",
  "Policy document",
  "Case study",
  "News article",
  "Online course",
  "Video",
  "Book",
  "Personal note",
] as const;

export const READING_STATUSES = ["To Read", "Reading", "Completed", "Reference"] as const;

/** Where a venture idea stands. Chosen by the owner; nothing moves it automatically. */
export const VENTURE_STAGES = ["Idea", "Validating", "Planning", "Building", "Running", "Paused"] as const;
export const MILESTONE_CATEGORIES = ["Career", "Education", "Skills", "Finance", "Venture", "Personal"] as const;
export const CASHFLOW_KINDS = ["income", "expense"] as const;

export const CAREER_PHASES = [
  "Job Seeking",
  "Employed & Growing",
  "Studying",
  "Freelancing / Remote Working",
  "Building My Venture",
  "Independent / Leading Projects",
] as const;

export const PROJECT_STATUSES = ["Active", "On hold", "Done"] as const;

export type OpportunityCategory = (typeof OPPORTUNITY_CATEGORIES)[number];
export type WorkArrangement = (typeof WORK_ARRANGEMENTS)[number];
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type SkillCategory = (typeof SKILL_CATEGORIES)[number];
export type SkillClassification = (typeof SKILL_CLASSIFICATIONS)[number];
export type LearningStatus = (typeof LEARNING_STATUSES)[number];
export type ResourceType = (typeof RESOURCE_TYPES)[number];
export type ReadingStatus = (typeof READING_STATUSES)[number];
export type VentureStage = (typeof VENTURE_STAGES)[number];
export type MilestoneCategory = (typeof MILESTONE_CATEGORIES)[number];
export type CareerPhase = (typeof CAREER_PHASES)[number];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type HomeMode = "opportunity" | "task";

/** Which homepage mode a career phase suggests. Used only when auto-switch is on and no manual pin exists. */
export const PHASE_HOME_MODE: Record<CareerPhase, HomeMode> = {
  "Job Seeking": "opportunity",
  "Employed & Growing": "task",
  Studying: "task",
  "Freelancing / Remote Working": "opportunity",
  "Building My Venture": "task",
  "Independent / Leading Projects": "task",
};

export const HOME_MODE_LABEL: Record<HomeMode, string> = {
  opportunity: "Opportunity",
  task: "Task",
};

/**
 * Target roles for the current transition. These feed the "next career-role relevance"
 * criterion of the skill alignment score (Stage 3) and opportunity trajectory checks (Stage 5).
 * Roles are deliberately not limited to entry level: seniority is judged per opportunity.
 */
export const DEFAULT_TARGET_ROLES = [
  "Research Analyst",
  "Research Assistant",
  "Policy Analyst",
  "Climate Analyst",
  "Environmental Research Associate",
  "Program Analyst",
  "Project Associate",
  "Communication Officer (NGO)",
  "Grants Specialist",
  "Climate Finance Analyst / Officer",
] as const;
