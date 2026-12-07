import { z } from "zod";
import { defaultFitPrefs, fitPrefsSchema } from "./fit-prefs";
import {
  APPLICATION_STATUSES,
  CAREER_PHASES,
  CASHFLOW_KINDS,
  LEARNING_STATUSES,
  MILESTONE_CATEGORIES,
  OPPORTUNITY_CATEGORIES,
  PRIORITIES,
  PROJECT_STATUSES,
  READING_STATUSES,
  RESOURCE_TYPES,
  SKILL_CATEGORIES,
  SKILL_CLASSIFICATIONS,
  TASK_STATUSES,
  VENTURE_STAGES,
  WORK_ARRANGEMENTS,
} from "./constants";

/** ISO calendar date, "YYYY-MM-DD". Empty string is treated as "not set". */
export const dateStr = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date")
  .or(z.literal(""))
  .optional()
  .transform((v) => (v ? v : undefined));

export const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https?:\/\/\S+\.\S+/.test(v), "Enter a full URL starting with http:// or https://")
  .optional()
  .transform((v) => (v ? v : undefined));

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

const tags = z.array(z.string().trim().min(1)).default([]);

export const baseFields = {
  id: z.string(),
  userId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
};

/* ── Projects ─────────────────────────────────────────────── */
export const projectInputSchema = z.object({
  name: z.string().trim().min(1, "Give the project a name").max(120),
  description: optionalText,
  status: z.enum(PROJECT_STATUSES).default("Active"),
});

/* ── Tasks ────────────────────────────────────────────────── */
/** A small step inside a task or a goal. */
export const stepSchema = z.object({ id: z.string(), title: z.string().trim().min(1).max(200), done: z.boolean().default(false) });
export type Step = z.output<typeof stepSchema>;

export const taskInputSchema = z.object({
  title: z.string().trim().min(1, "A task needs a title").max(200),
  description: optionalText,
  dueDate: dateStr,
  priority: z.enum(PRIORITIES).default("Medium"),
  status: z.enum(TASK_STATUSES).default("To Do"),
  category: optionalText,
  tags,
  projectId: z.string().optional(),
  opportunityId: z.string().optional(),
  skillId: z.string().optional(),
  recurrence: z.enum(["none", "daily", "weekly", "monthly"]).default("none"),
  completedAt: z.string().optional(),
  /** Minutes you expect it to take. null = not set. */
  estimateMin: z.number().int().min(0).max(1440).nullable().default(null),
  /** Small steps inside the task. */
  subtasks: z.array(stepSchema).default([]),
});

/* ── Opportunities ────────────────────────────────────────── */
export const opportunityInputSchema = z.object({
  title: z.string().trim().min(1, "Add the position or opportunity title").max(200),
  organization: z.string().trim().min(1, "Add the organisation").max(200),
  organizationWebsite: optionalUrl,
  url: optionalUrl,
  category: z.enum(OPPORTUNITY_CATEGORIES).default("Full-time job"),
  location: optionalText,
  country: optionalText,
  workArrangement: z.enum(WORK_ARRANGEMENTS).optional(),
  employmentType: optionalText,
  compensation: optionalText,
  /** Structured pay, used by the fit engine. null = not stated. */
  salaryMin: z.number().min(0).nullable().default(null),
  salaryMax: z.number().min(0).nullable().default(null),
  salaryCurrency: z.string().trim().min(1).default("IDR"),
  salaryPeriod: z.enum(["month", "year"]).default("month"),
  /** Years of experience the posting asks for at minimum. null = not stated, 0 = fresh graduates welcome. */
  minYears: z.number().min(0).max(30).nullable().default(null),
  /** Which CV or portfolio version was sent for this job (id of a cvVersions row). */
  cvVersionId: z.string().optional(),
  /** Manual prestige tier (1–5) overriding the organisation list. */
  prestigeTier: z.number().int().min(1).max(5).nullable().default(null),
  /** Manual role-family id overriding automatic classification. */
  roleFamilyId: z.string().optional(),
  deadline: dateStr,
  description: optionalText,
  requiredQualifications: optionalText,
  requiredSkills: tags,
  notes: optionalText,
  priority: z.enum(PRIORITIES).default("Medium"),
  status: z.enum(APPLICATION_STATUSES).default("Saved"),
  followUpDate: dateStr,
  archived: z.boolean().default(false),
  /** "domestic" = Indonesia-based, "international" = abroad / international remote. Derived from country when possible. */
  scope: z.enum(["domestic", "international"]).default("domestic"),
});

/* ── Skills ───────────────────────────────────────────────── */
const proficiency = z.number().int().min(1).max(5).nullable().default(null);

export const skillInputSchema = z.object({
  name: z.string().trim().min(1, "Name the skill").max(120),
  // Older backups used other category names; anything unrecognised becomes "Hard skill".
  category: z.preprocess((v) => ((SKILL_CATEGORIES as readonly string[]).includes(v as string) ? v : "Hard skill"), z.enum(SKILL_CATEGORIES)).default("Hard skill"),
  classification: z.enum(SKILL_CLASSIFICATIONS).default("existing"),
  description: optionalText,
  /** null = not assessed yet. Proficiency is only ever set by the user. */
  currentProficiency: proficiency,
  targetProficiency: proficiency,
  learningStatus: z.enum(LEARNING_STATUSES).default("Planned"),
  estimatedHours: z.number().min(0).nullable().default(null),
  actualHours: z.number().min(0).default(0),
  learningDeadline: dateStr,
  /** Why this skill is on the list, e.g. which CV experience supports it. */
  basis: optionalText,
  notes: optionalText,
  evidenceLinks: z.array(z.string()).default([]),
  /** An emoji that stands for the skill. Chosen by you; empty = none. */
  icon: optionalText,
  /** A picture of your own for the skill (stored in browser file storage; only its name is kept here). */
  image: z.object({ id: z.string(), name: z.string(), size: z.number().min(0), type: z.string().default("") }).optional(),
});

/* ── Knowledge resources ──────────────────────────────────── */
export const resourceInputSchema = z.object({
  title: z.string().trim().min(1, "Add a title").max(240),
  url: optionalUrl,
  author: optionalText,
  publicationDate: dateStr,
  type: z.enum(RESOURCE_TYPES).default("Report"),
  topic: optionalText,
  tags,
  summary: optionalText,
  notes: optionalText,
  readingStatus: z.enum(READING_STATUSES).default("To Read"),
  /** A named shelf you put it on, e.g. "Climate finance". One per resource. */
  collection: optionalText,
  skillIds: z.array(z.string()).default([]),
  opportunityIds: z.array(z.string()).default([]),
});

/* ── Settings (one row per user) ──────────────────────────── */
export const settingsSchema = z.object({
  homeMode: z.enum(["opportunity", "task"]).default("opportunity"),
  /** "manual" pins the mode: auto-switch never overrides it. */
  homeModeSource: z.enum(["manual", "auto"]).default("manual"),
  autoSwitch: z.boolean().default(false),
  careerPhase: z.enum(CAREER_PHASES).default("Job Seeking"),
  targetRoles: z.array(z.string()).default([]),
  /** Your long-term direction in your own words. */
  vision: z.string().default(""),
  /** Professional profile: a one-line headline, a short about text and links you choose to keep. */
  headline: z.string().default(""),
  about: z.string().default(""),
  profileLinks: z.array(z.object({ label: z.string().trim().min(1).max(40), url: z.string().trim().min(1).max(300) })).default([]),
  /** Used only to show which age band of the roadmap you are in. */
  birthDate: dateStr,
  /** How many months of expenses the emergency fund should cover. Your choice. */
  emergencyMonths: z.number().min(1).max(60).default(6),
  displayName: z.string().trim().min(1).max(80).default("Fathurahman Navis"),
  fit: fitPrefsSchema.default(() => defaultFitPrefs()),
  seededAt: z.string().optional(),
  /** Set once the old CV-based starter skills have been cleared. */
  skillLabResetAt: z.string().optional(),
  /** Set once the newer role family and organisation tiers were merged into saved settings. */
  fitExtrasAt: z.string().optional(),
});

export type ProjectInput = z.input<typeof projectInputSchema>;

/** A target for a year, month or week. Weeks are capped at 3 (see GOAL_LIMITS). */
export const GOAL_PERIODS = ["year", "month", "week"] as const;
export const GOAL_LIMITS = { week: 3 } as const;
export const goalInputSchema = z.object({
  title: z.string().trim().min(1, "Write the target").max(200),
  period: z.enum(GOAL_PERIODS),
  /** "2026", "2026-12" or "2026-W49" (ISO week, Monday start). */
  periodKey: z.string().min(4),
  done: z.boolean().default(false),
  notes: optionalText,
  /** Milestones inside the goal. Progress is how many are done. */
  steps: z.array(stepSchema).default([]),
});

/** A special project for a special moment (e.g. a project for the year you turn 25). Same shape as a goal, but with an occasion and a date. */
export const specialInputSchema = z.object({
  title: z.string().trim().min(1, "Name the project").max(160),
  /** The moment it is for, in your words: "Turning 25", "Wedding", "First book". */
  occasion: optionalText,
  /** The day it should be ready by. */
  targetDate: dateStr,
  /** Why it matters / what done looks like. */
  vision: optionalText,
  /** An emoji for the card. */
  icon: optionalText,
  done: z.boolean().default(false),
  steps: z.array(stepSchema).default([]),
});

/** A savings goal. Amounts are whole IDR. */
export const savingInputSchema = z.object({
  name: z.string().trim().min(1, "Name what you are saving for").max(160),
  targetAmount: z.number().min(0).default(0),
  savedAmount: z.number().min(0).default(0),
  targetDate: dateStr,
  notes: optionalText,
  /** "emergency" marks the one savings row that counts as the emergency fund. */
  kind: z.enum(["goal", "emergency"]).default("goal"),
  /** The venture this saving pays for, if any. */
  ventureId: z.string().optional(),
});

/** One recurring income or expense line. Yearly amounts are shown per month too. */
export const cashflowInputSchema = z.object({
  name: z.string().trim().min(1, "Name this line").max(120),
  kind: z.enum(CASHFLOW_KINDS),
  amount: z.number().min(0).default(0),
  period: z.enum(["month", "year"]).default("month"),
  category: optionalText,
  notes: optionalText,
});

/** A venture idea with what it needs and who is in it. */
export const ventureInputSchema = z.object({
  name: z.string().trim().min(1, "Name the venture").max(160),
  idea: optionalText,
  stage: z.enum(VENTURE_STAGES).default("Idea"),
  capital: z.array(z.object({ id: z.string(), item: z.string().trim().min(1).max(160), amount: z.number().min(0).default(0) })).default([]),
  partners: z.array(z.object({ id: z.string(), name: z.string().trim().min(1).max(120), role: z.string().trim().max(120).optional(), notes: z.string().trim().max(300).optional() })).default([]),
  targetDate: dateStr,
  notes: optionalText,
});

/** One age band of the roadmap, e.g. 25 to 28 with a theme and a few steps. */
export const roadmapInputSchema = z
  .object({
    ageFrom: z.number().int().min(10).max(100),
    ageTo: z.number().int().min(10).max(100),
    theme: z.string().trim().min(1, "Give this band a theme").max(120),
    focus: optionalText,
    steps: z.array(stepSchema).default([]),
  })
  .refine((v) => v.ageTo >= v.ageFrom, { message: "The end age cannot be before the start age", path: ["ageTo"] });

/** A milestone you want to reach, with a date if you have one. */
export const milestoneInputSchema = z.object({
  title: z.string().trim().min(1, "Name the milestone").max(200),
  category: z.enum(MILESTONE_CATEGORIES).default("Career"),
  targetDate: dateStr,
  done: z.boolean().default(false),
  doneDate: dateStr,
  notes: optionalText,
});

/* ── Skill journey ────────────────────────────────────────── */
export const BLOCK_TYPES = ["text", "h", "bullet", "number", "todo", "toggle"] as const;
export const blockSchema = z.object({
  id: z.string(),
  type: z.enum(BLOCK_TYPES).default("text"),
  text: z.string().default(""),
  checked: z.boolean().optional(),
  open: z.boolean().optional(),
  /** Hidden text inside a toggle block. */
  body: z.string().optional(),
});
export const attachmentSchema = z.object({ id: z.string(), name: z.string(), size: z.number().min(0), type: z.string().default("") });

/** One diary entry for one skill on one day. Files themselves live in browser file storage; only their names are kept here. */
export const skillLogInputSchema = z.object({
  skillId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date"),
  /** null = not stated. */
  minutes: z.number().int().min(0).max(1440).nullable().default(null),
  blocks: z.array(blockSchema).default([]),
  attachments: z.array(attachmentSchema).default([]),
});

/** A quote the user added themselves. The built-in ones live in quotes.ts. */
export const quoteInputSchema = z.object({
  text: z.string().trim().min(1, "Write the quote").max(600),
  author: z.string().trim().min(1, "Who said it?").max(100),
  source: optionalText,
  /** A topic you choose, so quotes can be filtered. */
  category: optionalText,
});
/** A CV, portfolio or cover-letter version you keep. The file itself lives in browser file storage; only its name is kept here. */
export const CV_KINDS = ["CV", "Portfolio", "Cover letter", "Other"] as const;
export const cvVersionInputSchema = z.object({
  name: z.string().trim().min(1, "Name this version").max(120),
  kind: z.enum(CV_KINDS).default("CV"),
  /** What kind of role it is tuned for, in your words (e.g. Analyst, Communications, Grants). */
  roleFocus: optionalText,
  link: optionalUrl,
  notes: optionalText,
  attachment: attachmentSchema.optional(),
});
/** One piece of your real CV: a job, a degree, a project, a skills line. The generator only picks and orders these; it never writes new ones. */
export const CV_SECTIONS = ["Contact", "Summary", "Experience", "Projects", "Education", "Skills", "Certifications", "Other"] as const;
export const cvEntryInputSchema = z.object({
  section: z.enum(CV_SECTIONS).default("Experience"),
  /** Role, degree, project name, skill group, or your name for Contact. */
  title: z.string().trim().min(1, "Give it a title").max(160),
  organization: optionalText,
  /** Free text, e.g. "Jan 2024 – Present". */
  period: optionalText,
  /** One line each. */
  bullets: z.array(z.string().trim().min(1)).default([]),
  /** Extra words that should make this entry match a job, e.g. tools or topics not written in the bullets. */
  keywords: tags,
  /** Untick to keep the entry but leave it out of every generated CV. */
  include: z.boolean().default(true),
});
export type GoalInput = z.input<typeof goalInputSchema>;
export type SpecialInput = z.input<typeof specialInputSchema>;
export type SavingInput = z.input<typeof savingInputSchema>;
export type CashflowInput = z.input<typeof cashflowInputSchema>;
export type VentureInput = z.input<typeof ventureInputSchema>;
export type RoadmapInput = z.input<typeof roadmapInputSchema>;
export type MilestoneInput = z.input<typeof milestoneInputSchema>;
export type TaskInput = z.input<typeof taskInputSchema>;
export type OpportunityInput = z.input<typeof opportunityInputSchema>;
export type SkillInput = z.input<typeof skillInputSchema>;
export type ResourceInput = z.input<typeof resourceInputSchema>;

type Base = { id: string; userId: string; createdAt: string; updatedAt: string };
export type Project = Base & z.output<typeof projectInputSchema>;
export type Task = Base & z.output<typeof taskInputSchema>;
export type Opportunity = Base & z.output<typeof opportunityInputSchema>;
export type Skill = Base & z.output<typeof skillInputSchema>;
export type Resource = Base & z.output<typeof resourceInputSchema>;
export type Goal = Base & z.output<typeof goalInputSchema>;
export type Special = Base & z.output<typeof specialInputSchema>;
export type Saving = Base & z.output<typeof savingInputSchema>;
export type Cashflow = Base & z.output<typeof cashflowInputSchema>;
export type Venture = Base & z.output<typeof ventureInputSchema>;
export type RoadmapBand = Base & z.output<typeof roadmapInputSchema>;
export type Milestone = Base & z.output<typeof milestoneInputSchema>;
export type Block = z.output<typeof blockSchema>;
export type Attachment = z.output<typeof attachmentSchema>;
export type SkillLog = Base & z.output<typeof skillLogInputSchema>;
export type Quote = Base & z.output<typeof quoteInputSchema>;
export type CvVersion = Base & z.output<typeof cvVersionInputSchema>;
export type CvEntry = Base & z.output<typeof cvEntryInputSchema>;
export type Settings = z.output<typeof settingsSchema>;

export const TABLES = ["projects", "tasks", "opportunities", "skills", "resources", "goals", "savings", "skillLogs", "quotes", "cvVersions", "cvEntries", "specials", "cashflows", "ventures", "roadmap", "milestones"] as const;
export type TableName = (typeof TABLES)[number];

export type RowOf = {
  projects: Project;
  tasks: Task;
  opportunities: Opportunity;
  skills: Skill;
  resources: Resource;
  goals: Goal;
  savings: Saving;
  skillLogs: SkillLog;
  quotes: Quote;
  cvVersions: CvVersion;
  cvEntries: CvEntry;
  specials: Special;
  cashflows: Cashflow;
  ventures: Venture;
  roadmap: RoadmapBand;
  milestones: Milestone;
};

export const inputSchemas = {
  projects: projectInputSchema,
  tasks: taskInputSchema,
  opportunities: opportunityInputSchema,
  skills: skillInputSchema,
  resources: resourceInputSchema,
  goals: goalInputSchema,
  savings: savingInputSchema,
  skillLogs: skillLogInputSchema,
  quotes: quoteInputSchema,
  cvVersions: cvVersionInputSchema,
  cvEntries: cvEntryInputSchema,
  specials: specialInputSchema,
  cashflows: cashflowInputSchema,
  ventures: ventureInputSchema,
  roadmap: roadmapInputSchema,
  milestones: milestoneInputSchema,
} as const;
