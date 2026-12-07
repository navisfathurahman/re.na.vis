import type { CvEntry, Opportunity } from "./schemas";

/** Order in which sections appear on the page. Contact is the header. */
const ORDER = ["Contact", "Summary", "Experience", "Projects", "Education", "Skills", "Certifications", "Other"] as const;
type Section = (typeof ORDER)[number];

/** How many entries of each kind make the cut. Contact, Summary and Skills are not trimmed. */
const LIMIT: Partial<Record<Section, number>> = { Summary: 1, Experience: 5, Projects: 3, Education: 3, Certifications: 4, Other: 3 };
const MAX_BULLETS: Partial<Record<Section, number>> = { Experience: 4, Projects: 3 };

const STOP = new Set(["the", "and", "for", "with", "you", "your", "our", "are", "will", "have", "has", "from", "that", "this", "work", "role", "team", "experience", "years", "year", "ability", "skills", "skill", "strong", "knowledge", "dan", "yang", "untuk", "dengan", "atau", "pada", "dari", "dalam", "kami", "anda", "sebagai"]);

const words = (s: string) => [...new Set((s.toLowerCase().match(/[\p{L}\p{N}+#]{3,}/gu) ?? []).filter((w) => !STOP.has(w)))];
const entryText = (e: Pick<CvEntry, "title" | "organization" | "bullets" | "keywords">) => [e.title, e.organization ?? "", ...e.bullets, ...e.keywords].join(" \n ").toLowerCase();

export type JobTerms = { words: string[]; phrases: string[] };
/** What the posting asks for: the words in its title, skills and notes, and the skills as whole phrases. */
export function jobTerms(job: Pick<Opportunity, "title" | "requiredSkills" | "notes">): JobTerms {
  const phrases = [...new Set((job.requiredSkills ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean))];
  return { words: words([job.title, ...phrases, job.notes ?? ""].join(" ")), phrases };
}

/** Distinct job words found in the text, plus 3 for each whole required-skill phrase. */
export function scoreText(text: string, t: JobTerms): { score: number; matched: string[] } {
  const low = text.toLowerCase();
  const have = new Set(words(low));
  const matched = t.words.filter((w) => have.has(w));
  const phraseHits = t.phrases.filter((p) => low.includes(p)).length;
  return { score: matched.length + phraseHits * 3, matched };
}

export type TailoredEntry = { entry: CvEntry; bullets: string[]; score: number; matched: string[] };
export type Tailored = {
  sections: { section: Section; entries: TailoredEntry[] }[];
  /** Words from the posting that appear in the entries that were kept. */
  matchedWords: string[];
  /** Skills the posting lists that appear nowhere in your CV content. Add them only if they are true. */
  missingSkills: string[];
};

/**
 * Picks the entries and bullets that fit a posting best and keeps your own wording. Nothing is written, shortened or
 * invented. Chosen entries stay in the order you entered them.
 */
export function tailorCv(entries: CvEntry[], job: Pick<Opportunity, "title" | "requiredSkills" | "notes">): Tailored {
  const terms = jobTerms(job);
  const live = entries.filter((e) => e.include).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const matchedWords = new Set<string>();
  const sections: Tailored["sections"] = [];
  for (const section of ORDER) {
    const all = live.filter((e) => e.section === section);
    if (!all.length) continue;
    const scored = all.map((entry, i) => ({ entry, i, ...scoreText(entryText(entry), terms) }));
    const limit = LIMIT[section];
    const keep = limit ? [...scored].sort((a, b) => b.score - a.score || a.i - b.i).slice(0, limit).sort((a, b) => a.i - b.i) : scored;
    sections.push({
      section,
      entries: keep.map((k) => {
        const maxB = MAX_BULLETS[section];
        let bullets = k.entry.bullets;
        if (maxB && bullets.length > maxB) {
          const rank = bullets.map((text, idx) => ({ text, idx, s: scoreText(text, terms).score }));
          bullets = rank.sort((a, b) => b.s - a.s || a.idx - b.idx).slice(0, maxB).sort((a, b) => a.idx - b.idx).map((r) => r.text);
        }
        k.matched.forEach((w) => matchedWords.add(w));
        return { entry: k.entry, bullets, score: k.score, matched: k.matched };
      }),
    });
  }
  const everything = live.map(entryText).join(" \n ");
  const missingSkills = terms.phrases.filter((p) => !everything.includes(p));
  return { sections, matchedWords: [...matchedWords], missingSkills };
}

const head = (t: TailoredEntry) => [t.entry.title, t.entry.organization].filter(Boolean).join(" · ") + (t.entry.period ? `  (${t.entry.period})` : "");

export function cvToText(t: Tailored): string {
  const out: string[] = [];
  for (const { section, entries } of t.sections) {
    if (section === "Contact") {
      entries.forEach((e, i) => { out.push(e.entry.title.toUpperCase(), ...e.entry.bullets); if (i < entries.length - 1) out.push(""); });
      out.push("");
      continue;
    }
    out.push(section.toUpperCase());
    for (const e of entries) {
      if (section === "Summary") { out.push(...e.entry.bullets); continue; }
      if (section === "Skills") { out.push(`${e.entry.title}: ${e.entry.bullets.join(", ")}`); continue; }
      out.push(head(e), ...e.bullets.map((b) => `- ${b}`));
    }
    out.push("");
  }
  return out.join("\n").trim() + "\n";
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A plain, print-ready page. Opens in Word and prints to PDF from any browser. */
export function cvToHtml(t: Tailored, title: string): string {
  const parts: string[] = [];
  for (const { section, entries } of t.sections) {
    if (section === "Contact") {
      entries.forEach((e) => parts.push(`<header><h1>${esc(e.entry.title)}</h1>${e.entry.bullets.length ? `<p class="contact">${e.entry.bullets.map(esc).join(" · ")}</p>` : ""}</header>`));
      continue;
    }
    parts.push(`<section><h2>${section}</h2>`);
    for (const e of entries) {
      if (section === "Summary") { parts.push(...e.entry.bullets.map((b) => `<p>${esc(b)}</p>`)); continue; }
      if (section === "Skills") { parts.push(`<p><b>${esc(e.entry.title)}:</b> ${e.entry.bullets.map(esc).join(", ")}</p>`); continue; }
      parts.push(`<div class="entry"><p class="row"><b>${esc(e.entry.title)}</b>${e.entry.organization ? ` · ${esc(e.entry.organization)}` : ""}<span class="period">${esc(e.entry.period ?? "")}</span></p>${e.bullets.length ? `<ul>${e.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}</div>`);
    }
    parts.push("</section>");
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font:11pt/1.4 Georgia,'Times New Roman',serif;color:#111;max-width:760px;margin:32px auto;padding:0 24px}
h1{font-size:22pt;margin:0 0 2px}h2{font-size:11pt;letter-spacing:.12em;text-transform:uppercase;border-bottom:1px solid #999;padding-bottom:2px;margin:18px 0 6px}
.contact{margin:0 0 4px;color:#444}.entry{margin:0 0 8px}.row{margin:0;display:flex;justify-content:space-between;gap:12px}.period{color:#555;white-space:nowrap}
ul{margin:3px 0 0;padding-left:18px}li{margin:1px 0}p{margin:0 0 4px}
@media print{body{margin:0;max-width:none}}
</style></head><body>${parts.join("\n")}</body></html>`;
}
