import { differenceInCalendarDays, parseISO } from "date-fns";

/**
 * Scholarship facts read on 4 Dec 2026. Only dates and rules found on a page are written here, and each entry says
 * where they came from. "official" = the provider's own page; "reported" = a news or university page that quotes it;
 * "pattern" = a guess from earlier years, never a promise. Rules change: open the official page before you apply.
 */
export const SCHOLARSHIPS_CHECKED = "4 Dec 2026";

export type Basis = "official" | "reported" | "pattern";
export type Window = { label: string; opens?: string; closes: string; basis: Basis };
export type Source = { label: string; url: string };

export type Scholarship = {
  id: string;
  name: string;
  provider: string;
  /** Where you would study. */
  destination: string;
  level: string;
  /** One or two plain sentences in our own words. */
  summary: string;
  /** Only rules confirmed on a page. */
  rules: string[];
  /** Dates that were published. */
  windows: Window[];
  /** What to expect next, when nothing is open. Always marked as a pattern. */
  expected?: string;
  /** What was not confirmed. */
  gaps?: string;
  officialUrl: string;
  sources: Source[];
};

export const SCHOLARSHIPS: Scholarship[] = [
  {
    id: "fulbright-master",
    name: "Fulbright Master's Scholarship",
    provider: "AMINEF (Fulbright Indonesia)",
    destination: "United States",
    level: "Master's (1 to 2 years); a separate PhD scholarship exists",
    summary: "Fulbright funds Indonesians to study a master's in the US. This is the only major scholarship in this list that is open for applications today.",
    rules: [
      "You must show a strong commitment to return to Indonesia after the programme and make an impact there.",
      "People who already receive another scholarship at the time of application are not eligible.",
      "At the time of applying, only a TOEFL ITP, IELTS or Duolingo score is asked for.",
      "Benefits listed include the round-trip flight, J-1 visa, a settling-in and equipment allowance and a return travel allowance.",
      "Recommenders send their letters through the application system.",
    ],
    windows: [{ label: "Master's and PhD application", closes: "2027-02-15", basis: "official" }],
    gaps: "The date it opened was not stated on the pages read. AMINEF's own timeline says the deadline is 15 Feb each year and \"may be subject to change\". Its timeline then lists screening in March–April, interviews in May and the shortlist in June–July.",
    officialUrl: "https://www.aminef.or.id/grants-for-indonesians/fulbright-programs/scholarship/",
    sources: [
      { label: "AMINEF: Fulbright Master's Degree Scholarship", url: "https://www.aminef.or.id/grants-for-indonesians/fulbright-programs/scholarship/" },
      { label: "Katadata, 4 Nov 2026: open until 15 Feb 2027 23:59", url: "https://katadata.co.id/lifestyle/varia/6ae91e25bfff5/beasiswa-fulbright-s2-s3-dibuka-hingga-februari-2027-cek-link-dan-syaratnya" },
    ],
  },
  {
    id: "lpdp",
    name: "LPDP Scholarship (S2 / S3)",
    provider: "LPDP, Ministry of Finance",
    destination: "Indonesia or abroad",
    level: "Master's and doctorate",
    summary: "The Indonesian government's education fund. It runs in two rounds a year. The 2027 registration has not been announced.",
    rules: [
      "Applications are made online through LPDP's integrated registration portal and cost nothing.",
      "A recommendation letter is a required document.",
      "The age limit is counted on 31 December of the registration year. The exact limit for S2 and S3 is in the LPDP guidebook.",
    ],
    windows: [
      { label: "2026 round 1 registration", opens: "2026-01-22", closes: "2026-02-23", basis: "reported" },
      { label: "2026 co-funding programmes with partner universities", opens: "2026-10-28", closes: "2026-12-01", basis: "reported" },
    ],
    expected: "Registration for 2027 was not announced when the pages were read (7 and 14 Nov 2026). One news site expects round 1 to open around the end of January 2027, going by last year's pattern. That is a guess, not an LPDP date.",
    gaps: "The 2026 round 2 results are due on 30 Nov 2026. The 2027 schedule, the age limits and the new priority fields were not confirmed from LPDP's own pages.",
    officialUrl: "https://lpdp.kemenkeu.go.id/",
    sources: [
      { label: "Journalarta, 7 Nov 2026: LPDP 2027 not yet announced", url: "https://journalarta.com/news/2026/11/07/beasiswa-lpdp-2027/" },
      { label: "Akurat, 14 Nov 2026: results and expected 2027 timing", url: "https://www.akurat.co/pendidikan/906867/hasil-seleksi-lpdp-gelombang-2-tahun-2026-diumumkan-kapan" },
      { label: "IDP: 2026 round 1 dates", url: "https://ielts.idp.com/indonesia/about/news-and-articles/article-lpdp-scholarship" },
      { label: "Pojoksatu: 2026 co-funding programmes", url: "https://pojoksatu.id/edugov/7-beasiswa-lpdp-co-funding-2026-dibuka-hingga-1-desember-s2-dan-s3-ke-jepang-irlandia-as-australia-dan-jerman" },
    ],
  },
  {
    id: "chevening",
    name: "Chevening Scholarship",
    provider: "UK Government (FCDO)",
    destination: "United Kingdom",
    level: "One-year master's",
    summary: "A fully funded one-year master's in the UK for people with work experience who plan to go home. The 2027–28 round closed on 6 October 2026.",
    rules: [
      "At least two years of work experience after your undergraduate degree, which Chevening counts as 2,800 hours.",
      "An undergraduate degree that qualifies you for a UK master's. You must have finished it at least two years before the deadline.",
      "You commit to return to Indonesia for at least two years after the scholarship ends.",
    ],
    windows: [{ label: "2027–28 applications", opens: "2026-08-04", closes: "2026-10-06", basis: "official" }],
    expected: "Chevening's own timeline: results from mid-June 2027, the university-offer deadline is 8 July 2027 and studies start in September or October 2027. The 2028–29 round is not announced. Applications opened in August and closed in autumn in the last cycles, so plan for the same, but check the page.",
    officialUrl: "https://www.chevening.org/scholarship/indonesia/",
    sources: [
      { label: "Chevening in Indonesia", url: "https://www.chevening.org/scholarship/indonesia/" },
      { label: "Chevening: eligibility", url: "https://www.chevening.org/scholarships/eligibility/" },
      { label: "Chevening: application timeline", url: "https://www.chevening.org/scholarships/application-timeline/" },
    ],
  },
  {
    id: "australia-awards",
    name: "Australia Awards (Indonesia)",
    provider: "Australian Government (DFAT), with LPDP for one stream",
    destination: "Australia",
    level: "Master's and PhD",
    summary: "Fully funded study in Australia. There are several streams: the general Australia Awards Scholarships, the joint LPDP–Australia Awards stream, and special streams (Garuda for educators, maritime security).",
    rules: [
      "The LPDP–Australia Awards 2027 intake prioritised fields linked to the Indonesian government's Asta Cita agenda: advanced materials and manufacturing, digitalisation, downstreaming and industrialisation, energy, food security, health and maritime studies.",
      "Garuda Scholarships are for Indonesian educators and education leaders (a master's in education or related fields).",
      "Maritime security awards need an endorsement from your government agency.",
    ],
    windows: [
      { label: "Australia Awards Scholarships, study from 2027", opens: "2026-02-01", closes: "2026-04-30", basis: "official" },
      { label: "LPDP–Australia Awards, study from 2027", opens: "2026-04-02", closes: "2026-05-04", basis: "official" },
    ],
    expected: "The round for study from 2028 is not announced. This year's general round ran about three months from 1 February. Watch australiaawardsindonesia.org from January.",
    officialUrl: "https://australiaawardsindonesia.org/",
    sources: [
      { label: "Australian Embassy: Australia Awards open 1 Feb", url: "https://indonesia.embassy.gov.au/jakt/MR26_006.html" },
      { label: "Australian Embassy: LPDP–Australia Awards 2027 intake", url: "https://indonesia.embassy.gov.au/jakt/MR26_018.html" },
      { label: "Australia Awards Indonesia: LPDP stream dates", url: "https://australiaawardsindonesia.org/content/1000276/12/lpdp-australia-awards-scholarships?sub=true" },
      { label: "DFAT: Maritime Security awards from 2027", url: "https://www.dfat.gov.au/sites/default/files/australia-awards-amss-information-for-intake.pdf" },
    ],
  },
  {
    id: "daad",
    name: "DAAD (EPOS and Helmut-Schmidt)",
    provider: "German Academic Exchange Service (DAAD)",
    destination: "Germany",
    level: "Master's",
    summary: "Two DAAD routes fit policy and development work: EPOS, for development-related master's courses, and the Helmut-Schmidt Programme for public policy and good governance.",
    rules: [
      "EPOS asks for at least two years of work experience, and applicants must come from a developing country on the DAC list.",
      "EPOS deadlines depend on each course, so you apply to a specific course.",
      "The Helmut-Schmidt Programme 2027 intake closed on 31 July 2026.",
      "A third-party guide lists a monthly stipend of 992 euros for the master's schemes. Confirm the amount with DAAD.",
    ],
    windows: [{ label: "Helmut-Schmidt Programme, 2027 intake", closes: "2026-07-31", basis: "reported" }],
    expected: "DAAD Indonesia's own window for EPOS and Helmut-Schmidt is around June to July, so the next round would be mid-2027. This is last year's pattern, not an announcement.",
    gaps: "The deadline for each EPOS course was not collected. Open the DAAD EPOS page and read the course you want.",
    officialUrl: "https://www.daad.de/epos",
    sources: [
      { label: "DAAD EPOS", url: "https://www.daad.de/epos" },
      { label: "DAAD deadlines for the 2027/28 intake (PDF)", url: "https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/deadlines_2027_28.pdf" },
      { label: "ITS: DAAD scholarships 2027 database", url: "https://www.its.ac.id/international/2026/07/24/daad-scholarships-2027-database/" },
      { label: "Catch That Scholarship: Germany for Indonesians", url: "https://catchthatscholarship.com/blog/germany-scholarships-for-indonesian-students/" },
    ],
  },
  {
    id: "erasmus-mundus",
    name: "Erasmus Mundus Joint Masters",
    provider: "European Union (Erasmus+)",
    destination: "Europe (two or more countries)",
    level: "Master's (1 to 2 years)",
    summary: "There is no single application. Each joint master's, run by a group of universities, has its own page, its own deadline and its own scholarships. The EU selected 37 new ones for the 2027 intake.",
    rules: ["You apply straight to the programme you choose, not to one central portal.", "Open the official Erasmus+ catalogue to see each programme's own rules."],
    windows: [],
    expected: "Most programmes take applications from about October to January or February for study starting in autumn 2027. Some may still be open now. That timing comes from guides, so read each programme's page.",
    gaps: "No single deadline exists. Check the catalogue and filter by topic, for example development, policy, energy or sustainability.",
    officialUrl: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters",
    sources: [
      { label: "Erasmus+: Erasmus Mundus Joint Masters", url: "https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters" },
      { label: "Erasmus+: 37 new masters open for students in autumn 2026", url: "https://erasmus-plus.ec.europa.eu/node/5906" },
    ],
  },
  {
    id: "manaaki",
    name: "Manaaki New Zealand Scholarships",
    provider: "New Zealand Government (MFAT)",
    destination: "New Zealand",
    level: "Postgraduate (master's and PhD) and other levels",
    summary: "New Zealand's government scholarship. It has an official partnership with Indonesia's higher-education ministry. The 2027 intake round closed on 10 April 2026.",
    rules: ["Applicants must intend to return to their home country after the course.", "The Indonesian ministry published a notice about the 2027 intake on 10 March 2026."],
    windows: [{ label: "2027 intake", opens: "2026-03-01", closes: "2026-04-10", basis: "reported" }],
    expected: "The next round is expected to open around March 2027, going by this year. One guide says Indonesia can close earlier than the stated date because of demand. Treat that as a reason to apply early, not as a rule.",
    officialUrl: "https://kemdiktisaintek.go.id/announcement/article/pembukaan-manaaki-new-zealand-scholarship-programme-intake-2027",
    sources: [
      { label: "Kemdiktisaintek: Manaaki intake 2027", url: "https://kemdiktisaintek.go.id/announcement/article/pembukaan-manaaki-new-zealand-scholarship-programme-intake-2027" },
      { label: "University of Otago: 2026 round dates", url: "https://www.otago.ac.nz/international/future-students/international-scholarships/manaaki-scholarships.html" },
      { label: "Massey University: application dates", url: "https://www.massey.ac.nz/study/scholarships-and-awards/manaaki-new-zealand-scholarships/" },
    ],
  },
];

export type Phase =
  | { kind: "open"; text: string; daysLeft: number; closes: string }
  | { kind: "upcoming"; text: string; opens: string }
  | { kind: "closed"; text: string; closed: string }
  | { kind: "varies"; text: string };

/** Where a scholarship stands today, from its published dates only. */
export function phaseOf(s: Pick<Scholarship, "windows" | "expected">, today: string): Phase {
  const t = parseISO(today);
  const live = [...s.windows].filter((w) => w.closes >= today).sort((a, b) => a.closes.localeCompare(b.closes));
  const next = live[0];
  if (next) {
    if (next.opens && next.opens > today) return { kind: "upcoming", text: `Opens ${next.opens}`, opens: next.opens };
    const d = differenceInCalendarDays(parseISO(next.closes), t);
    return { kind: "open", text: d === 0 ? "Closes today" : `Open, closes in ${d} ${d === 1 ? "day" : "days"}`, daysLeft: d, closes: next.closes };
  }
  const last = [...s.windows].sort((a, b) => b.closes.localeCompare(a.closes))[0];
  if (last) return { kind: "closed", text: "Closed for now", closed: last.closes };
  return { kind: "varies", text: s.expected ? "Dates vary" : "No dates" };
}

/** What to put in the deadline field when you track it: the date it closes while open, otherwise nothing. */
export function trackDeadline(s: Pick<Scholarship, "windows" | "expected">, today: string): string | undefined {
  const p = phaseOf(s, today);
  return p.kind === "open" ? p.closes : p.kind === "upcoming" ? [...s.windows].find((w) => w.opens === p.opens)?.closes : undefined;
}
