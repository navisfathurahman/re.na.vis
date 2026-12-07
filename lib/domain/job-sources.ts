/**
 * Starting points for finding postings. These domains appeared in web searches on 4 Dec 2026;
 * vacancies change daily, so always open the site itself. Groups: "org" international and think-tank
 * employers, "ngo" local NGOs and programmes, "alt" alternative / post-growth economics, "board" job boards.
 */
export type JobSource = { name: string; url: string; focus: string; group: "org" | "ngo" | "alt" | "board" };

export const JOB_SOURCES: JobSource[] = [
  { group: "org", name: "WRI Indonesia", url: "https://www.wri.org/careers", focus: "Analyst, research, policy, comms; most roles are Jakarta hybrid" },
  { group: "org", name: "Climate Policy Initiative", url: "https://www.climatepolicyinitiative.org/", focus: "Climate and energy finance analysts, Jakarta" },
  { group: "org", name: "WWF-Indonesia", url: "https://www.wwf.id/", focus: "Conservation, climate and communications; see its vacancy pages" },
  { group: "org", name: "IESR", url: "https://iesr.or.id/", focus: "Energy and climate policy think tank, Jakarta" },
  { group: "org", name: "SEI Asia", url: "https://www.sei.org/people/jobs/", focus: "Research associates and fellows, adaptation and policy (Bangkok)" },
  { group: "org", name: "Ember", url: "https://ember-climate.org/careers/", focus: "Remote climate and energy policy analysts" },
  { group: "org", name: "Project Drawdown", url: "https://drawdown.org/careers", focus: "Fully remote analyst and grants roles" },
  { group: "org", name: "ClimateWorks Foundation", url: "https://apply.workable.com/climateworks-foundation-1/", focus: "Grants, program and adaptation roles, remote" },
  { group: "org", name: "Climate Finance Solutions", url: "https://job-boards.greenhouse.io/climatefinancesolutions", focus: "Grant writing and grants project management, remote" },
  { group: "ngo", name: "GGGI careers", url: "https://careers.gggi.org/", focus: "Global Green Growth Institute. Mid-level Officer / Associate grades (X7 to X9) in Jakarta come up often" },
  { group: "ngo", name: "Palladium careers", url: "https://palladium.csod.com/ux/ats/careersite/2/home?c=palladium", focus: "Indonesia project and program roles, e.g. Katalis. Also posted on AusConnect" },
  { group: "ngo", name: "ICGD via AusConnect", url: "https://ausconnect.dfat.gov.au/", focus: "Indonesia Climate and Growth Dialogue is run through Prospera. Its secretariat roles were posted here in 2025" },
  { group: "ngo", name: "Koalisi Ekonomi Membumi (Kalibrr)", url: "https://www.kalibrr.com/id-ID/c/koalisi-ekonomi-membumi/jobs", focus: "Bioeconomy coalition, Jakarta. Past roles: communication lead, MEL specialist, project manager" },
  { group: "ngo", name: "DevJobsIndo NGO jobs", url: "https://devjobsindo.org/ngo-jobs/", focus: "Lowongan NGO dan lembaga pembangunan di Indonesia, termasuk KEM" },
  { group: "ngo", name: "GIZ Indonesia jobs", url: "https://www.giz.de/en/regions/asia/indonesia/jobs", focus: "Energy Programme postings, including Junior Advisor and trainee posts. Each PDF states the years asked" },
  { group: "ngo", name: "Plan International Indonesia", url: "https://jobs.plan-international.org/", focus: "Communication, campaign and program officer roles in Jakarta" },
  { group: "ngo", name: "Kerja NGO", url: "https://kerja-ngo.com/", focus: "Lowongan NGO di Indonesia; banyak posisi officer. Baca bagian pengalaman di tiap lowongan" },
  { group: "ngo", name: "Greenpeace Indonesia", url: "https://www.greenpeace.org/indonesia/tentang-kami/bekerja-di-greenpeace/", focus: "Campaigner, comms, fundraising; Jakarta" },
  { group: "alt", name: "80,000 Hours job board", url: "https://jobs.80000hours.org/", focus: "High-impact roles worldwide, filter by policy, research or climate" },
  { group: "alt", name: "Doughnut Economics Action Lab", url: "https://doughnuteconomics.org/", focus: "Doughnut / post-growth economics; check its team and opportunities pages" },
  { group: "alt", name: "Wellbeing Economy Alliance", url: "https://weall.org/", focus: "Wellbeing-economy network; look for its jobs and opportunities page" },
  { group: "alt", name: "New Economics Foundation", url: "https://neweconomics.org/", focus: "UK think tank on alternative economics; check its jobs page" },
  { group: "alt", name: "BLESS (Bumi Lestari Ekosistem Sejahtera)", url: "https://id.epicareer.com/job/25014269-creative-coordinator", focus: "New Jakarta non-profit for restorative and regenerative economic alternatives to extractive industries. Seen on Epicareer, which lists its open roles; search the BLESS name there" },
  { group: "alt", name: "CELIOS", url: "https://celios.co.id/", focus: "Indonesian economic and legal studies think tank (green and just economy)" },
  { group: "board", name: "Impactpool", url: "https://www.impactpool.org/", focus: "UN and international organisations, including UNDP Indonesia" },
  { group: "board", name: "UNjobs", url: "https://unjobs.org/", focus: "UN system vacancies" },
  { group: "board", name: "UN Talent", url: "https://untalent.org/", focus: "Jobs by organisation, e.g. WRI in Indonesia" },
  { group: "board", name: "IISD jobs board", url: "https://community.iisd.org/jobs/", focus: "Climate and sustainability think-tank jobs worldwide" },
  { group: "board", name: "Climatebase", url: "https://climatebase.org/jobs", focus: "Climate jobs, many remote" },
  { group: "board", name: "Terra.do job board", url: "https://www.terra.do/climate-jobs/job-board/", focus: "Climate jobs, filter by country" },
  { group: "board", name: "AusConnect (DFAT)", url: "https://ausconnect.dfat.gov.au/", focus: "Australia–Indonesia programs such as Prospera" },
  { group: "board", name: "Idealist", url: "https://www.idealist.org/", focus: "Nonprofit roles, many remote worldwide" },
];
