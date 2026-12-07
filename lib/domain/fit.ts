import type { Opportunity } from "./schemas";
import type { FitPrefs, RoleFamily } from "./fit-prefs";

/**
 * Fit engine: classify a job, score it on three criteria, and combine with the user's weights.
 *
 *   Fit = Σ (criterion score 0–100 × normalised weight)
 *
 *  role      = priority of the best-matching role family (or the "unmatched" score)
 *  salary    = piecewise-linear against the user's floor / target / stretch (monthly IDR)
 *  prestige  = organisation tier 1–5 → 20…100
 *  experience= 100 when the years asked are within what you offer, then drops fast (new priority: under 3 years)
 *
 * Nothing here is learned or hidden: every number traces back to a setting the user can edit.
 */

/** Categories where role / salary / prestige are meaningful. Others (grants, conferences…) are not scored. */
export const SCORED_CATEGORIES = [
  "Full-time job",
  "Part-time job",
  "International remote job",
  "Internship",
  "Fellowship",
  "Research collaboration",
] as const;

export const isScored = (o: Pick<Opportunity, "category">) => (SCORED_CATEGORIES as readonly string[]).includes(o.category);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const keywordRe = (kw: string) => new RegExp(`(^|[^a-z0-9])${esc(kw.toLowerCase())}`, "i");

export type RoleMatch = { family: RoleFamily | null; keyword?: string; manual: boolean };

/** Highest-priority family with at least one keyword in the title; ties → more hits → earlier in the list. */
export function classifyRole(title: string, families: RoleFamily[], overrideId?: string): RoleMatch {
  if (overrideId) {
    const f = families.find((x) => x.id === overrideId);
    if (f) return { family: f, manual: true };
  }
  let best: { family: RoleFamily; hits: number; keyword: string } | null = null;
  for (const f of families) {
    const hitKws = f.keywords.filter((k) => keywordRe(k).test(title));
    if (hitKws.length === 0) continue;
    if (!best || f.priority > best.family.priority || (f.priority === best.family.priority && hitKws.length > best.hits)) {
      best = { family: f, hits: hitKws.length, keyword: hitKws[0]! };
    }
  }
  return best ? { family: best.family, keyword: best.keyword, manual: false } : { family: null, manual: false };
}

export type Level = "Intern" | "Entry" | "Mid" | "Senior" | "Lead";
export function classifyLevel(title: string): Level {
  const t = title.toLowerCase();
  if (/\b(intern|internship|magang)\b/.test(t)) return "Intern";
  if (/\b(director|head of|chief|principal|vice president|vp)\b/.test(t)) return "Lead";
  if (/\b(senior|sr\.?|lead|manager|specialist lead)\b/.test(t)) return "Senior";
  if (/\b(junior|jr\.?|assistant|entry)\b/.test(t)) return "Entry";
  return "Mid";
}

/** Monthly pay in IDR using the midpoint of the stated range. null = not stated or currency unknown. */
export function monthlyIDR(o: Pick<Opportunity, "salaryMin" | "salaryMax" | "salaryCurrency" | "salaryPeriod">, prefs: FitPrefs): number | null {
  const vals = [o.salaryMin, o.salaryMax].filter((v): v is number => typeof v === "number" && v > 0);
  if (vals.length === 0) return null;
  const rate = prefs.rates[o.salaryCurrency.toUpperCase()];
  if (!rate) return null;
  const mid = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Math.round((mid * rate) / (o.salaryPeriod === "year" ? 12 : 1));
}

export function salaryScore(idr: number | null, prefs: FitPrefs): { score: number; known: boolean } {
  const { floor, target, stretch, unknownScore } = prefs.salary;
  if (idr === null) return { score: unknownScore, known: false };
  if (idr <= 0) return { score: 0, known: true };
  const f = Math.max(floor, 1);
  const t = Math.max(target, f + 1);
  const x = Math.max(stretch, t + 1);
  let s: number;
  if (idr < f) s = 40 * (idr / f);
  else if (idr < t) s = 40 + 40 * ((idr - f) / (t - f));
  else if (idr < x) s = 80 + 20 * ((idr - t) / (x - t));
  else s = 100;
  return { score: Math.round(s), known: true };
}

export type PrestigeMatch = { tier: number; source: "override" | "list" | "default"; matched?: string };
export function prestigeOf(o: Pick<Opportunity, "organization" | "prestigeTier">, prefs: FitPrefs): PrestigeMatch {
  if (o.prestigeTier) return { tier: o.prestigeTier, source: "override" };
  let best: { pattern: string; tier: number } | null = null;
  for (const e of prefs.orgTiers) {
    const re = new RegExp(`(^|[^a-z0-9])${esc(e.pattern.toLowerCase())}($|[^a-z0-9])`, "i");
    if (!re.test(o.organization)) continue;
    // Prefer the most specific (longest) pattern; on equal length the higher tier.
    if (!best || e.pattern.length > best.pattern.length || (e.pattern.length === best.pattern.length && e.tier > best.tier)) best = e;
  }
  return best ? { tier: best.tier, source: "list", matched: best.pattern } : { tier: prefs.unknownOrgTier, source: "default" };
}

export const prestigeScore = (tier: number) => tier * 20;

/** Score for the years of experience a job asks for. null = not stated. */
export function experienceScore(minYears: number | null | undefined, prefs: FitPrefs): { score: number; known: boolean } {
  const { maxYears, unknownScore } = prefs.experience;
  if (minYears === null || minYears === undefined) return { score: unknownScore, known: false };
  const over = minYears - maxYears;
  if (over <= 0) return { score: 100, known: true };
  return { score: over <= 1 ? 60 : over <= 2 ? 35 : over <= 3 ? 15 : 0, known: true };
}

export type Fit = {
  scored: boolean;
  total: number;
  role: { score: number; match: RoleMatch };
  salary: { score: number; known: boolean; monthly: number | null };
  prestige: { score: number } & PrestigeMatch;
  experience: { score: number; known: boolean; minYears: number | null };
  level: Level;
  weights: { role: number; salary: number; prestige: number; experience: number }; // normalised to fractions
  /** Short, plain reasons, strongest first. Also flags guesses. */
  reasons: string[];
};

export function fitFor(o: Opportunity, prefs: FitPrefs): Fit {
  const match = classifyRole(o.title, prefs.roleFamilies, o.roleFamilyId);
  const roleScore = match.family ? match.family.priority : prefs.unmatchedRoleScore;
  const monthly = monthlyIDR(o, prefs);
  const sal = salaryScore(monthly, prefs);
  const pres = prestigeOf(o, prefs);
  const presScore = prestigeScore(pres.tier);

  const exp = experienceScore(o.minYears, prefs);

  const w = prefs.weights;
  const sum = w.role + w.salary + w.prestige + w.experience || 1;
  const nw = { role: w.role / sum, salary: w.salary / sum, prestige: w.prestige / sum, experience: w.experience / sum };
  const total = Math.round(roleScore * nw.role + sal.score * nw.salary + presScore * nw.prestige + exp.score * nw.experience);

  const reasons: string[] = [];
  reasons.push(
    match.family
      ? `Role: ${match.family.name}${match.manual ? " (set by you)" : ` (matched “${match.keyword}”)`}, priority ${match.family.priority}.`
      : `Role: no family matched, using the unmatched score of ${prefs.unmatchedRoleScore}.`,
  );
  reasons.push(
    sal.known
      ? `Salary: about Rp ${(monthly! / 1_000_000).toFixed(1)}M/month vs your target Rp ${(prefs.salary.target / 1_000_000).toFixed(0)}M.`
      : `Salary not stated: assumed ${prefs.salary.unknownScore}, so this score is an estimate.`,
  );
  reasons.push(
    pres.source === "default"
      ? `Prestige: organisation not in your list, assumed tier ${pres.tier}. Add it to refine.`
      : `Prestige: tier ${pres.tier}${pres.source === "list" ? ` (${pres.matched})` : " (set by you)"}.`,
  );

  reasons.push(
    exp.known
      ? o.minYears! <= prefs.experience.maxYears
        ? `Experience: asks for ${o.minYears === 0 ? "no experience" : `${o.minYears} year${o.minYears === 1 ? "" : "s"}`}, within your ${prefs.experience.maxYears}.`
        : `Experience: asks for ${o.minYears} years, more than the ${prefs.experience.maxYears} you set.`
      : `Experience not stated: assumed ${prefs.experience.unknownScore}, so this score is an estimate.`,
  );

  return {
    scored: isScored(o),
    total,
    role: { score: roleScore, match },
    salary: { ...sal, monthly },
    prestige: { score: presScore, ...pres },
    experience: { ...exp, minYears: o.minYears ?? null },
    level: classifyLevel(o.title),
    weights: nw,
    reasons,
  };
}

export type Ranked = { opp: Opportunity; fit: Fit };

/** Scored, active, still-open opportunities ranked by fit. Ties break on deadline, then newest. */
export function rankOpportunities(opps: Opportunity[], prefs: FitPrefs): Ranked[] {
  return opps
    .filter((o) => !o.archived && isScored(o))
    .map((opp) => ({ opp, fit: fitFor(opp, prefs) }))
    .sort((a, b) => b.fit.total - a.fit.total || (a.opp.deadline ?? "9999").localeCompare(b.opp.deadline ?? "9999") || b.opp.createdAt.localeCompare(a.opp.createdAt));
}

/** Statuses that can still be acted on (candidates for "recommended next"). */
export const OPEN_FOR_RECOMMENDATION = ["Saved", "Researching", "Preparing"] as const;

export function formatIDR(n: number) {
  return n >= 1_000_000 ? `Rp ${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M` : `Rp ${n.toLocaleString("en-US")}`;
}
