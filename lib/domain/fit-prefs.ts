import { z } from "zod";

/**
 * Everything the fit engine needs, all user-editable (Fit preferences page).
 * The defaults below are STARTING POINTS, not facts: weights, role priorities, salary bands,
 * exchange rates and prestige tiers are judgement calls the user is expected to change.
 */

export const roleFamilySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Name the role family").max(60),
  keywords: z.array(z.string().trim().min(1)).min(1, "Add at least one keyword"),
  /** 0–100: how much you want this kind of role. */
  priority: z.number().min(0).max(100),
});

export const orgTierSchema = z.object({
  id: z.string().min(1),
  pattern: z.string().trim().min(1, "Add an organisation name"),
  /** 1 (low) – 5 (most prestigious). */
  tier: z.number().int().min(1).max(5),
});

export const fitPrefsSchema = z.object({
  /** Relative importance of each criterion. Normalised when scoring, so they need not sum to 100. */
  weights: z.object({
    role: z.number().min(0).max(100),
    salary: z.number().min(0).max(100),
    prestige: z.number().min(0).max(100),
    /** Added later; older saved settings get the default. */
    experience: z.number().min(0).max(100).default(25),
  }),
  /** Experience you can offer. A job asking for more years than this scores lower. */
  experience: z
    .object({
      /** "Under 3 years" means at most 2. */
      maxYears: z.number().min(0).max(20).default(2),
      /** Score used when a posting does not state the years. */
      unknownScore: z.number().min(0).max(100).default(50),
    })
    .default({ maxYears: 2, unknownScore: 50 }),
  roleFamilies: z.array(roleFamilySchema),
  /** Role score for titles that match no family. */
  unmatchedRoleScore: z.number().min(0).max(100),
  /** Monthly take-home targets in IDR. Below floor scores < 40; target ≈ 80; stretch = 100. */
  salary: z.object({
    floor: z.number().min(0),
    target: z.number().min(0),
    stretch: z.number().min(0),
    /** Score used when a posting does not state pay. */
    unknownScore: z.number().min(0).max(100),
  }),
  /** Currency → IDR. Approximate; edit to current rates. */
  rates: z.record(z.string(), z.number().positive()),
  orgTiers: z.array(orgTierSchema),
  unknownOrgTier: z.number().int().min(1).max(5),
});

export type FitPrefs = z.infer<typeof fitPrefsSchema>;
export type RoleFamily = z.infer<typeof roleFamilySchema>;
export type OrgTier = z.infer<typeof orgTierSchema>;

const fam = (id: string, name: string, priority: number, keywords: string[]): RoleFamily => ({ id, name, priority, keywords });

/** Added in a later version, so older saved settings get it through addFitExtras(). */
export const ALT_ECONOMICS_FAMILY: RoleFamily = fam("alt-economics", "Alternative economics", 70, ["degrowth", "post-growth", "postgrowth", "doughnut", "wellbeing economy", "regenerative", "bioeconomy", "just transition", "new economics", "solidarity economy"]);

/** Starting guesses for newer organisations. Change them on the Priorities page. */
const EXTRA_ORG_TIERS: { pattern: string; tier: number }[] = [
  { pattern: "Palladium", tier: 3 },
  { pattern: "Prospera", tier: 3 },
  { pattern: "ICGD", tier: 3 },
  { pattern: "Indonesia Climate and Growth Dialogue", tier: 3 },
  { pattern: "Koalisi Ekonomi Membumi", tier: 3 },
  { pattern: "Doughnut Economics Action Lab", tier: 3 },
  { pattern: "Wellbeing Economy Alliance", tier: 3 },
  { pattern: "New Economics Foundation", tier: 3 },
  { pattern: "80,000 Hours", tier: 3 },
];

/** Adds the "Alternative economics" family and the newer organisation tiers to saved settings, without touching anything the user changed. */
export function addFitExtras(fit: FitPrefs): FitPrefs {
  const hasFamily = fit.roleFamilies.some((f) => f.id === ALT_ECONOMICS_FAMILY.id);
  const known = new Set(fit.orgTiers.map((o) => o.pattern.toLowerCase()));
  const missing = EXTRA_ORG_TIERS.filter((o) => !known.has(o.pattern.toLowerCase()));
  if (hasFamily && missing.length === 0) return fit;
  return {
    ...fit,
    roleFamilies: hasFamily ? fit.roleFamilies : [...fit.roleFamilies, ALT_ECONOMICS_FAMILY],
    orgTiers: [...fit.orgTiers, ...missing.map((o) => ({ id: `x-${o.pattern.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, tier: o.tier, pattern: o.pattern }))],
  };
}

let n = 0;
const org = (tier: number, ...patterns: string[]): OrgTier[] => patterns.map((pattern) => ({ id: `o${++n}`, pattern, tier }));

export function defaultFitPrefs(): FitPrefs {
  n = 0;
  return {
    // Order stated by the user: 1 salary, 2 prestige, 3 role.
    weights: { salary: 45, prestige: 30, role: 25, experience: 25 },
    experience: { maxYears: 2, unknownScore: 50 },
    roleFamilies: [
      fam("analyst", "Analyst", 100, ["analyst", "analytics"]),
      fam("research", "Research", 100, ["research", "researcher", "scientist", "economist"]),
      fam("policy", "Policy", 80, ["policy", "policies", "advisor", "adviser"]),
      fam("climate-finance", "Climate finance", 75, ["climate finance", "green finance", "sustainable finance", "carbon"]),
      fam("program", "Program / project", 65, ["program", "programme", "project", "coordinator", "associate"]),
      fam("grants", "Grants", 65, ["grant", "grants", "proposal", "fundraising", "donor"]),
      fam("comms", "Communications", 60, ["communication", "communications", "content", "media", "advocacy", "campaign"]),
      ALT_ECONOMICS_FAMILY,
    ],
    unmatchedRoleScore: 20,
    salary: { floor: 8_000_000, target: 15_000_000, stretch: 30_000_000, unknownScore: 50 },
    rates: { IDR: 1, USD: 16_500, EUR: 19_000, GBP: 22_000, SGD: 12_500, AUD: 10_800 },
    orgTiers: [
      ...org(5, "World Bank", "United Nations", "UNDP", "UNEP", "UNFCCC", "UNICEF", "FAO", "Asian Development Bank", "ADB", "Green Climate Fund", "Global Environment Facility", "IPCC", "OECD", "IMF"),
      ...org(4, "World Resources Institute", "WRI", "WWF", "Conservation International", "The Nature Conservancy", "IUCN", "CIFOR", "ICRAF", "GIZ", "Climate Policy Initiative", "CPI", "IISD", "Stockholm Environment Institute", "SEI", "ClimateWorks", "Climate Analytics", "NewClimate Institute", "E3G", "Ember", "Bloomberg Philanthropies", "Bezos Earth Fund", "Rockefeller Foundation", "Chatham House", "Brookings", "McKinsey", "BCG", "Bain", "National University of Singapore"),
      ...org(3, "IESR", "GGGI", "Plan International", "Climate Bonds Initiative", "Project Drawdown", "RECOFTC", "Cowater", "Deloitte", "PwC", "EY", "KPMG", "BRIN", "Bappenas", "Universitas Indonesia", "Institut Teknologi Bandung", "ITB", "Universitas Gadjah Mada", "UGM", "IPB", "KEHATI", "CELIOS"),
    ],
    unknownOrgTier: 2,
  };
}
