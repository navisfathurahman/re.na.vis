/**
 * Openings found and read on 4 Dec 2026. Each deadline comes from the posting itself.
 * Postings can close early, so always confirm on the page. Nothing here is a guess:
 * where a detail could not be confirmed it says so.
 */
export type Lead = {
  id: string;
  title: string;
  organization: string;
  url: string;
  country: string;
  workArrangement?: "Hybrid" | "Remote" | "On-site";
  employmentType?: string;
  /** YYYY-MM-DD, only when stated in the posting. */
  deadline?: string;
  category: "Full-time job" | "Contract / consultancy" | "Internship";
  /** Minimum years of experience, only when the posting states a number. */
  minYears?: number;
  /** The posting itself is titled Junior, Associate-level or a trainee post, even if it gives no number. */
  entryLevel?: boolean;
  checked: string;
  note: string;
};

export const LEADS_CHECKED = "4 Dec 2026";

export const LEADS: Lead[] = [
  {
    id: "giz-hub-junior-eta", title: "Junior Energy Transition Advisor (Energy Hub)", organization: "GIZ", country: "Indonesia", employmentType: "Junior advisor (national position)",
    url: "https://www.giz.de/en/regions/asia/indonesia/jobs", deadline: "2026-12-11", category: "Full-time job", entryLevel: true, checked: LEADS_CHECKED,
    note: "Jakarta. The only opening found that is titled Junior. The posting does not state a number of years, so read the requirements before you apply. Apply by email to recruitment-indo@giz.de. If the page no longer lists it, the PDF may have moved.",
  },
  {
    id: "undp-pa-papua-maluku", title: "Project Associate (Papua-Maluku)", organization: "UNDP", country: "Indonesia", employmentType: "Service contract, 6 months (Indonesian nationals only)",
    url: "https://estm.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/38330", deadline: "2026-12-05", category: "Full-time job", minYears: 3, checked: LEADS_CHECKED,
    note: "Asks for 3 years with a bachelor's degree (6 years with secondary education), so it is right at the edge of your limit. Closes tomorrow. Listed on unvacancies.org as well.",
  },
  {
    id: "wri-kadin-hub-lead", title: "KADIN Net Zero Hub Lead", organization: "WRI Indonesia", country: "Indonesia", workArrangement: "Hybrid", employmentType: "Fixed-term, 6 months",
    url: "https://www.wri.org/careers/jobs/kadin-net-zero-hub-lead-2026-jr100466", deadline: "2026-12-09", category: "Full-time job", minYears: 4, checked: LEADS_CHECKED,
    note: "Jakarta, 8 office days a month. Asks for 4+ years of experience, so it is a stretch. WRI may close early if many people apply.",
  },
  {
    id: "giz-jet-advisor", title: "Advisor on JET Institutionalization", organization: "GIZ", country: "Indonesia", employmentType: "Advisor (national position)",
    url: "https://www.giz.de/en/regions/asia/indonesia/jobs", deadline: "2026-12-07", category: "Full-time job", checked: LEADS_CHECKED,
    note: "Jakarta, project FANTASTIC. Needs a master's degree and extensive just-energy-transition policy experience, so it is a stretch. Apply by email to recruitment-indo@giz.de.",
  },
  {
    id: "undp-climate-finance-expert", title: "Climate Finance Resource Mobilization and Pipeline Development Expert", organization: "UNDP", country: "Indonesia", employmentType: "National consultant, 120 working days",
    url: "https://procurement-notices.undp.org/view_negotiation.cfm?nego_id=51995", deadline: "2026-12-07", category: "Contract / consultancy", checked: LEADS_CHECKED,
    note: "An expert-level consultancy in climate finance, so it is a stretch, but the topic is one of your interests. The years asked were not read; check the notice. Submit through the UNDP portal.",
  },
  {
    id: "iix-copywriter", title: "Consultant – Copywriter for Impact Assessment Platforms", organization: "Impact Investment Exchange (IIX)", country: "Indonesia", workArrangement: "Remote", employmentType: "Consultancy",
    url: "https://climatebase.org/job/73469883/call-for-consultant---copy-writer-for-impact-assessment-platforms", category: "Contract / consultancy", checked: LEADS_CHECKED,
    note: "Mid-level, remote from Indonesia. No deadline is stated, and job sites show different posting ages, so check that it is still open. Writing role, close to communications.",
  },
  {
    id: "ekomarin-research-intern", title: "Research Intern (marine and fisheries policy)", organization: "Ekologi Maritim Indonesia (EKOMARIN)", country: "Indonesia", workArrangement: "Remote", employmentType: "Internship, 3 months, extendable",
    url: "https://kerja-ngo.com/ekologi-maritim-indonesia-job-vacancy-internship-program-jakarta/", deadline: "2026-12-04", category: "Internship", entryLevel: true, checked: LEADS_CHECKED,
    note: "Open to fresh graduates from any major. Closes today. The posting says internships are generally unpaid; it lists an internet allowance of Rp750,000 a month and a transport allowance. Send a cover letter and CV to komunikasi@ekomarin.id with the subject Internship Program.",
  },
  {
    id: "cips-communications-officer", title: "Communications Officer", organization: "Center for Indonesian Policy Studies (CIPS)", country: "Indonesia", employmentType: "Full-time",
    url: "https://www.cips-indonesia.org/communications-officer", category: "Full-time job", minYears: 2, checked: LEADS_CHECKED,
    note: "Jakarta think tank. Asks for 2 years in media, social media or outreach, so it is within your limit. The page shows an Apply button but no closing date, so confirm it is still open. Needs a cover letter, CV and writing sample, all in English.",
  },
  {
    id: "wcs-gis-analyst", title: "Conservation Data and GIS Analyst", organization: "Wildlife Conservation Society – Program Indonesia", country: "Indonesia", workArrangement: "On-site",
    url: "https://kerja-ngo.com/wildlife-conservation-society-program-indonesia-job-vacancy-conservation-data-gis-analyst-banda-aceh/", deadline: "2026-12-08", category: "Full-time job", minYears: 3, checked: LEADS_CHECKED,
    note: "Banda Aceh. Asks for 3 years in conservation or natural resource management, plus GIS or data work, so it is at the edge of your limit. Email a cover letter and CV to idrecruitment@wcs.org with the subject Conservation Data and GIS Analyst_(your name).",
  },
  {
    id: "bless-creative-coordinator", title: "Creative Coordinator", organization: "BLESS (Bumi Lestari Ekosistem Sejahtera)", country: "Indonesia", workArrangement: "On-site", employmentType: "Full-time",
    url: "https://id.epicareer.com/job/25014269-creative-coordinator", category: "Full-time job", minYears: 3, checked: LEADS_CHECKED,
    note: "Jakarta. BLESS is a new non-profit working on restorative and regenerative economic alternatives to extractive industries. The posting asks for at least 3 years in social media content or creative copywriting, so it is at the edge of your limit. The page shows no closing date and no way to apply, and it may be old, so check that it is still live on Epicareer before you spend time on it.",
  },
  {
    id: "dtglobal-kinetik-energy-policy", title: "Energy Policy Specialist (KINETIK)", organization: "DT Global", country: "Indonesia", employmentType: "Contract type not stated in the posting",
    url: "https://kerja-ngo.com/dt-global-kinetik-project-job-vacancy-energy-policy-specialist-jakarta-indonesia/", deadline: "2026-12-11", category: "Contract / consultancy", minYears: 5, checked: LEADS_CHECKED,
    note: "Jakarta, Australia-Indonesia climate partnership. Asks for 5 years and a postgraduate degree, so it is a stretch. Indonesian nationals only. Apply by 11 Dec, 17:00 WIB, with a written answer to each selection criterion.",
  },
  {
    id: "yki-climate-change-specialist", title: "Climate Change Specialist (code BEAM-CCS)", organization: "Yayasan Konservasi Indonesia", country: "Indonesia",
    url: "https://kerja-ngo.com/yayasan-konservasi-indonesia-job-vacancy-climate-change-specialist-jakarta/", deadline: "2026-12-16", category: "Full-time job", minYears: 7, checked: LEADS_CHECKED,
    note: "Jakarta. Asks for 7 years and prefers a master's degree, so it is a stretch for now, but it shows the kind of role to grow toward. Email a CV and cover letter to indonesia.hrd@konservasi-id.org.",
  },
];

/** Junior-titled leads and ones that state years at or under the limit first, then the ones that do not say, then the rest. */
export function sortLeads(list: Lead[], maxYears: number): Lead[] {
  const rank = (l: Lead) => (l.entryLevel || (l.minYears !== undefined && l.minYears <= maxYears) ? 0 : l.minYears === undefined ? 1 : 2);
  return [...list].sort((a, b) => rank(a) - rank(b));
}

/** A lead whose stated deadline has passed is shown as closed. */
export const isClosed = (l: Pick<Lead, "deadline">, today: string) => !!l.deadline && l.deadline < today;
