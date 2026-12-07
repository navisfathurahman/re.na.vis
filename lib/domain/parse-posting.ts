/**
 * Heuristic reader for pasted job-posting text. It is deliberately simple pattern matching,
 * NOT AI extraction: it proposes values, the user reviews them. Anything it cannot find is left blank.
 */

export type ParsedPosting = {
  title?: string;
  organization?: string;
  url?: string;
  country?: string;
  workArrangement?: "Remote" | "Hybrid" | "On-site";
  employmentType?: string;
  salary?: { min: number; max: number | null; currency: string; period: "month" | "year"; note?: string };
  deadline?: string; // YYYY-MM-DD
  /** Minimum years of experience the text asks for. */
  minYears?: number;
  /** Human labels of what was found, for the "please check" message. */
  found: string[];
};

const CUR_MAP: Record<string, string> = { idr: "IDR", "rp": "IDR", "rp.": "IDR", usd: "USD", "us$": "USD", $: "USD", eur: "EUR", "€": "EUR", gbp: "GBP", "£": "GBP", sgd: "SGD", "s$": "SGD", aud: "AUD", "a$": "AUD" };
const MULT: Record<string, number> = { k: 1e3, m: 1e6, mn: 1e6, million: 1e6, juta: 1e6, jt: 1e6 };

/** "15.000.000" / "15,000,000" → 15000000; "1.5" → 1.5. */
export function parseNumber(raw: string): number | null {
  const s = raw.trim().replace(/[.,]$/, "");
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return Number(s.replace(/[.,]/g, ""));
  if (/^\d+[.,]\d{1,2}$/.test(s)) return Number(s.replace(",", "."));
  if (/^\d+$/.test(s)) return Number(s);
  return null;
}

const CUR = "(IDR|Rp\\.?|USD|US\\$|\\$|EUR|€|GBP|£|SGD|S\\$|AUD|A\\$)";
const NUM = "(\\d[\\d.,]*)";
const MUL = "(k|mn|million|juta|jt|m)?";
const PERIOD = "(?:\\s*(?:USD|IDR|EUR|GBP|SGD|AUD)\\b)?(?:\\s*(?:/|per|a|each|\\s)\\s*(month|monthly|mo|bulan|year|yearly|annum|annual|p\\.a\\.|hour|hourly|hr|jam)\\b)?";
const SALARY_CUR = new RegExp(`${CUR}\\s*${NUM}\\s*${MUL}\\b(?:\\s*(?:-|–|—|to|sampai|s/d)\\s*${CUR}?\\s*${NUM}\\s*${MUL}\\b)?${PERIOD}`, "i");
const SALARY_JUTA = new RegExp(`${NUM}\\s*(?:-|–|—|to|sampai|s/d)\\s*${NUM}\\s*(juta|jt|million)\\s*(?:rupiah|idr)?${PERIOD}`, "i");

function applyMult(n: number | null, m?: string) {
  if (n === null) return null;
  return m ? n * (MULT[m.toLowerCase()] ?? 1) : n;
}

function parseSalary(text: string): ParsedPosting["salary"] | undefined {
  let currency: string | undefined, a: number | null = null, b: number | null = null, periodWord: string | undefined;

  const m = text.match(SALARY_CUR);
  if (m) {
    currency = CUR_MAP[m[1]!.toLowerCase()];
    const ma = m[3], mb = m[6];
    a = parseNumber(m[2]!);
    b = m[5] ? parseNumber(m[5]) : null;
    // "12–18 juta": share the multiplier if the first number has none.
    const mult = ma ?? mb;
    a = applyMult(a, mult);
    b = applyMult(b, mb ?? ma);
    periodWord = m[7];
  } else {
    const j = text.match(SALARY_JUTA);
    if (j) {
      currency = "IDR";
      a = applyMult(parseNumber(j[1]!), j[3]);
      b = applyMult(parseNumber(j[2]!), j[3]);
      periodWord = j[4];
    }
  }
  const p = (periodWord ?? "").toLowerCase();
  const hourly = /hour|hr|jam/.test(p);
  if (!currency || a === null || (!hourly && a < 100)) return undefined;
  if (b !== null && b < a) b = null;

  let period: "month" | "year" = /year|annum|annual|p\.a\./.test(p) ? "year" : "month";
  let note: string | undefined;
  if (hourly) {
    // Hourly pay → approximate monthly at 160 hours.
    a *= 160;
    if (b !== null) b *= 160;
    period = "month";
    note = "Hourly rate converted at 160 hours/month.";
  } else if (!p && currency !== "IDR" && a >= 20_000) {
    period = "year"; // e.g. "£45,000" with no period: almost certainly annual
    note = "Period not stated, assumed per year.";
  }
  return { min: a, max: b, currency, period, note };
}

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, januari: 1, feb: 2, february: 2, februari: 2, mar: 3, march: 3, maret: 3, apr: 4, april: 4,
  may: 5, mei: 5, jun: 6, june: 6, juni: 6, jul: 7, july: 7, juli: 7, aug: 8, august: 8, agu: 8, agustus: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, okt: 10, oktober: 10, nov: 11, november: 11, dec: 12, december: 12, des: 12, desember: 12,
};
const pad = (n: number) => String(n).padStart(2, "0");
const valid = (y: number, m: number, d: number) => y >= 2024 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31;

export function parseDateLoose(s: string): string | undefined {
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m && valid(+m[1]!, +m[2]!, +m[3]!)) return `${m[1]}-${pad(+m[2]!)}-${pad(+m[3]!)}`;
  m = s.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})/);
  if (m && MONTHS[m[2]!.toLowerCase()] && valid(+m[3]!, MONTHS[m[2]!.toLowerCase()]!, +m[1]!)) return `${m[3]}-${pad(MONTHS[m[2]!.toLowerCase()]!)}-${pad(+m[1]!)}`;
  m = s.match(/([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/);
  if (m && MONTHS[m[1]!.toLowerCase()] && valid(+m[3]!, MONTHS[m[1]!.toLowerCase()]!, +m[2]!)) return `${m[3]}-${pad(MONTHS[m[1]!.toLowerCase()]!)}-${pad(+m[2]!)}`;
  // DD/MM/YYYY (day first, as used in Indonesia)
  m = s.match(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (m && valid(+m[3]!, +m[2]!, +m[1]!)) return `${m[3]}-${pad(+m[2]!)}-${pad(+m[1]!)}`;
  return undefined;
}

const INDONESIA = /\b(indonesia|jakarta|bandung|bogor|surabaya|yogyakarta|jogja|bali|medan|padang|sumatera|sumatra|semarang|makassar|jayapura)\b/i;

/**
 * Years of experience a posting asks for at minimum. Reads phrases like "minimum 3 years",
 * "at least 2 (two) years", "1-3 years" (takes the lower number), "5+ years" and "fresh graduate".
 * Returns undefined when nothing clear is found. Looks only at the text it is given.
 */
const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
export function extractMinYears(text: string): number | undefined {
  const t = text.toLowerCase().replace(/\s+/g, " ");
  const found: number[] = [];
  const num = (x: string) => (/^\d+$/.test(x) ? Number(x) : WORD_NUM[x]);
  const re = /(?:minimum(?: of)?|at least|min\.?|minimal|setidaknya|paling sedikit)?\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:\((?:one|two|three|four|five|six|seven|eight|nine|ten)\))?\s*(?:-|–|to|sampai|hingga)?\s*(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)?\s*\+?\s*(?:\(\w+\)\s*)?(?:years?|yrs?|tahun)\b(?:'|’)?\s*(?:of\s+)?(?:(?:relevant|professional|work|working|full-time|progressively responsible)\s+)*(?:experience|pengalaman|work|in)?/g;
  for (const m of t.matchAll(re)) {
    const a = num(m[1]!);
    if (a === undefined || a > 30) continue;
    const ctx = t.slice(Math.max(0, m.index! - 40), m.index! + m[0].length + 40);
    if (!/(experience|pengalaman|exp\b|working|bekerja)/.test(ctx)) continue;
    found.push(a);
  }
  if (found.length) return Math.min(...found);
  if (/\b(fresh graduates?|freshgrad|no experience required|entry[- ]level|lulusan baru)\b/.test(t)) return 0;
  return undefined;
}

export function parsePosting(text: string): ParsedPosting {
  const out: ParsedPosting = { found: [] };
  const t = text.replace(/\r/g, "");
  const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);

  const url = t.match(/https?:\/\/[^\s)>\]]+/);
  if (url) { out.url = url[0].replace(/[.,;]+$/, ""); out.found.push("URL"); }

  // Title / organisation from labelled lines, else the first short line ("Title at Org" or "Title - Org").
  const labelled = (re: RegExp) => lines.map((l) => l.match(re)?.[1]?.trim()).find(Boolean);
  let title = labelled(/^(?:job\s*title|position|role|posisi)\s*[:\-–]\s*(.+)$/i);
  let org = labelled(/^(?:organi[sz]ation|company|employer|perusahaan)\s*[:\-–]\s*(.+)$/i);
  if (!title && lines[0] && lines[0].length <= 120) {
    const first = lines[0];
    const split = first.match(/^(.+?)\s+(?:at|@|—|–| - | \| )\s+(.+)$/i);
    if (split) { title = split[1]!.trim(); org ??= split[2]!.trim(); } else title = first;
  }
  if (title) { out.title = title.slice(0, 200); out.found.push("title"); }
  if (org) { out.organization = org.slice(0, 200); out.found.push("organisation"); }

  const lower = t.toLowerCase();
  if (/\bhybrid\b|office[- ]flex/.test(lower)) out.workArrangement = "Hybrid";
  else if (/\bremote\b|work from home|\bwfh\b|home[- ]based|telecommut/.test(lower)) out.workArrangement = "Remote";
  else if (/\bon-?site\b|in[- ]office|work from office|\bwfo\b/.test(lower)) out.workArrangement = "On-site";
  if (out.workArrangement) out.found.push("work arrangement");

  const emp = lower.match(/\b(full[- ]time|part[- ]time|fixed[- ]term|permanent|consultan(?:t|cy)|contractor|contract|internship|freelance)\b/);
  if (emp) { out.employmentType = emp[1]!.replace(/\s+/g, " ").replace(/^./, (c) => c.toUpperCase()); out.found.push("employment type"); }

  if (INDONESIA.test(t)) { out.country = "Indonesia"; out.found.push("country"); }

  const sal = parseSalary(t);
  if (sal) { out.salary = sal; out.found.push("salary"); }

  const yrs = extractMinYears(t);
  if (yrs !== undefined) { out.minYears = yrs; out.found.push("experience"); }

  const dl = t.match(/(?:application\s+)?(?:deadline|closing date|closes?(?:\s+on)?|apply\s+(?:by|before)|batas\s+(?:akhir\s+)?(?:pendaftaran|lamaran))\s*[:\-–]?\s*([^\n]{0,40})/i);
  if (dl) {
    const d = parseDateLoose(dl[1]!);
    if (d) { out.deadline = d; out.found.push("deadline"); }
  }
  return out;
}


/** Host → organisation, for hosts that are an organisation's own careers site. Anything else is left blank. */
const HOST_ORG: [RegExp, string][] = [
  [/(^|\.)wri\.org$/, "WRI Indonesia"],
  [/(^|\.)giz\.de$/, "GIZ"],
  [/(^|\.)gggi\.org$/, "GGGI"],
  [/(^|\.)greenpeace\.org$/, "Greenpeace"],
  [/(^|\.)wwf\.(id|org)$/, "WWF"],
  [/(^|\.)undp\.org$/, "UNDP"],
  [/(^|\.)climatepolicyinitiative\.org$/, "Climate Policy Initiative"],
  [/(^|\.)iesr\.or\.id$/, "IESR"],
  [/(^|\.)sei\.org$/, "SEI"],
  [/(^|\.)ember-climate\.org$/, "Ember"],
  [/(^|\.)drawdown\.org$/, "Project Drawdown"],
  [/(^|\.)ekonomimembumi\.co$/, "Koalisi Ekonomi Membumi"],
  [/(^|\.)neweconomics\.org$/, "New Economics Foundation"],
  [/(^|\.)weall\.org$/, "Wellbeing Economy Alliance"],
  [/(^|\.)doughnuteconomics\.org$/, "Doughnut Economics Action Lab"],
  [/(^|\.)celios\.co\.id$/, "CELIOS"],
];

export type ParsedLink = { url: string; host: string; organization?: string; title?: string };

/**
 * Reads only the link itself. The app cannot open the page (browsers block that), so it never
 * invents anything: the organisation is filled only for known careers sites, and the title only
 * when the last part of the path looks like words ("climate-policy-analyst").
 */
export function parseLink(raw: string): ParsedLink | null {
  const text = raw.trim();
  if (!text) return null;
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
  const host = u.hostname.replace(/^www\./, "");
  const organization = HOST_ORG.find(([re]) => re.test(host))?.[1];
  const last = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() ?? "").replace(/\.(html?|php|pdf)$/i, "");
  const words = last.split(/[-_+]/).filter((w) => /^[a-z]{2,}$/i.test(w));
  // "kadin-net-zero-hub-lead-2026-jr100466" → drop the trailing id/year parts.
  const cleaned = last.split(/[-_+]/).filter((w) => /^[a-z]+$/i.test(w) && !/^(jr|id|job|jobs|vacancy|view|node)$/i.test(w));
  const SMALL = new Set(["and", "of", "for", "the", "to", "in", "at", "on", "dan", "untuk"]);
  const parts = cleaned.filter((w, i) => !(i === 0 && /^dicari$/i.test(w)));
  const title = words.length >= 2 && parts.length >= 2 ? parts.map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w[0]!.toUpperCase() + w.slice(1))).join(" ") : undefined;
  return { url: u.toString(), host, organization, title };
}
