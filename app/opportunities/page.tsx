"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Archive, ArchiveRestore, ChevronDown, ExternalLink, Pencil, Plus, SlidersHorizontal, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/confirm";
import { PageHeader } from "@/components/layout/page-header";
import { TabBar } from "@/components/ui/tab-bar";
import { StageNote } from "@/components/layout/stage-note";
import { useCapture } from "@/components/capture/capture-provider";
import { FitBars, FitRing } from "@/components/jobs/fit-ui";
import { PipelineBoard } from "@/components/jobs/pipeline-board";
import { ReminderBar } from "@/components/jobs/reminder-bar";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { EmptyState } from "@/components/ui/surface";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/domain/constants";
import { formatDate, relativeDue, todayStr } from "@/lib/domain/dates";
import { fitFor, formatIDR, type Fit } from "@/lib/domain/fit";
import { JOB_SOURCES, type JobSource } from "@/lib/domain/job-sources";
import { LEADS, LEADS_CHECKED, isClosed, sortLeads } from "@/lib/domain/leads";
import { parseLink } from "@/lib/domain/parse-posting";
import { opportunityInputSchema, type Opportunity } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

type Sort = "fit" | "experience" | "salary" | "prestige" | "role" | "deadline" | "newest";
type Row = { opp: Opportunity; fit: Fit };

const SORTS: { value: Sort; label: string }[] = [
  { value: "fit", label: "Best fit" },
  { value: "experience", label: "Fewest years asked" },
  { value: "role", label: "Role priority" },
  { value: "salary", label: "Salary" },
  { value: "prestige", label: "Prestige" },
  { value: "deadline", label: "Nearest deadline" },
  { value: "newest", label: "Newest" },
];

const SOURCE_GROUPS: { id: JobSource["group"]; title: string }[] = [
  { id: "ngo", title: "Local NGOs and programmes" },
  { id: "alt", title: "Alternative and post-growth economics" },
  { id: "org", title: "International organisations and think tanks" },
  { id: "board", title: "Job boards" },
];

const cmp = (a: number | null, b: number | null) => (b ?? -1) - (a ?? -1); // desc, nulls last

export default function OpportunitiesPage() {
  const { tables, settings, update, remove, create } = useData();
  const confirm = useConfirm();
  const { openJob } = useCapture();
  const prefs = settings.fit;

  const [q, setQ] = useState("");
  const [family, setFamily] = useState("all");
  const [scope, setScope] = useState("all");
  const [status, setStatus] = useState("all");
  const [view, setView] = useState<"active" | "archived">("active");
  const [sort, setSort] = useState<Sort>("fit");
  const [layout, setLayout] = useState<"list" | "board">("list");
  const [exp, setExp] = useState<"all" | "within" | "unknown" | "above">("all");
  const [leadsEntryOnly, setLeadsEntryOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [linkText, setLinkText] = useState("");

  const all: Row[] = useMemo(() => tables.opportunities.map((opp) => ({ opp, fit: fitFor(opp, prefs) })), [tables.opportunities, prefs]);

  const familyCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of all) {
      if (r.opp.archived !== (view === "archived") || !r.fit.scored) continue;
      const k = r.fit.role.match.family?.id ?? "other";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [all, view]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = all.filter(({ opp, fit }) => {
      if (opp.archived !== (view === "archived")) return false;
      if (scope !== "all" && opp.scope !== scope) return false;
      if (status !== "all" && opp.status !== status) return false;
      if (exp !== "all") {
        const y = opp.minYears;
        if (exp === "unknown" ? y != null : exp === "within" ? y == null || y > prefs.experience.maxYears : y == null || y <= prefs.experience.maxYears) return false;
      }
      if (family !== "all" && (!fit.scored || (fit.role.match.family?.id ?? "other") !== family)) return false;
      return !needle || `${opp.title} ${opp.organization} ${opp.country ?? ""} ${opp.requiredSkills.join(" ")}`.toLowerCase().includes(needle);
    });
    const byNew = (a: Row, b: Row) => b.opp.createdAt.localeCompare(a.opp.createdAt);
    return list.sort((a, b) => {
      switch (sort) {
        case "fit": return (b.fit.scored ? b.fit.total : -1) - (a.fit.scored ? a.fit.total : -1) || byNew(a, b);
        case "experience": return (a.opp.minYears ?? 99) - (b.opp.minYears ?? 99) || byNew(a, b);
        case "role": return b.fit.role.score - a.fit.role.score || byNew(a, b);
        case "salary": return cmp(a.fit.salary.monthly, b.fit.salary.monthly) || byNew(a, b);
        case "prestige": return b.fit.prestige.tier - a.fit.prestige.tier || byNew(a, b);
        case "deadline": return (a.opp.deadline ?? "9999").localeCompare(b.opp.deadline ?? "9999") || byNew(a, b);
        default: return byNew(a, b);
      }
    });
  }, [all, q, family, scope, status, view, sort, exp, prefs.experience.maxYears]);

  const withinCount = all.filter((r) => !r.opp.archived && r.opp.minYears != null && r.opp.minYears <= prefs.experience.maxYears).length;
  const leadList = useMemo(() => sortLeads(LEADS, prefs.experience.maxYears).filter((l) => !leadsEntryOnly || (l.entryLevel || (l.minYears !== undefined && l.minYears <= prefs.experience.maxYears))), [leadsEntryOnly, prefs.experience.maxYears]);
  const archivedCount = all.filter((r) => r.opp.archived).length;

  async function setOppStatus(o: Opportunity, s: ApplicationStatus) {
    try { await update("opportunities", o.id, { status: s }); } catch (e) { reportError(e); }
  }
  async function toggleArchive(o: Opportunity) {
    try {
      await update("opportunities", o.id, { archived: !o.archived });
      toast.success(o.archived ? "Restored" : "Archived");
    } catch (e) { reportError(e); }
  }
  async function del(o: Opportunity) {
    if (!(await confirm({ title: `Delete “${o.title}”?`, body: `${o.organization}. This cannot be undone.` }))) return;
    try { await remove("opportunities", o.id); toast.success("Deleted"); } catch (e) { reportError(e); }
  }

  async function onImport(file: File | undefined) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list: unknown[] = Array.isArray(data) ? data : Array.isArray(data?.opportunities) ? data.opportunities : [];
      if (list.length === 0) throw new Error("No jobs found. Expected a JSON array of jobs.");
      const known = new Set(tables.opportunities.map((o) => o.url).filter(Boolean));
      let added = 0, skipped = 0;
      const bad: string[] = [];
      for (const [i, item] of list.entries()) {
        const parsed = opportunityInputSchema.safeParse(item);
        if (!parsed.success) { bad.push(`#${i + 1}: ${parsed.error.issues[0]?.message ?? "invalid"}`); continue; }
        if (parsed.data.url && known.has(parsed.data.url)) { skipped++; continue; }
        await create("opportunities", parsed.data);
        if (parsed.data.url) known.add(parsed.data.url);
        added++;
      }
      toast[bad.length ? "message" : "success"](`Imported ${added}. ${skipped} duplicate${skipped === 1 ? "" : "s"} skipped.${bad.length ? ` ${bad.length} invalid: ${bad.slice(0, 2).join("; ")}` : ""}`);
    } catch (e) {
      reportError(e, "Could not import that file.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const activeTotal = all.filter((r) => !r.opp.archived).length;
  const knownUrls = useMemo(() => new Set(tables.opportunities.map((o) => o.url).filter(Boolean)), [tables.opportunities]);
  const today = todayStr();

  function addByLink() {
    const p = parseLink(linkText);
    if (!p) { toast.error("That does not look like a web link."); return; }
    if (knownUrls.has(p.url)) { toast.message("That link is already saved."); return; }
    setLinkText("");
    openJob(undefined, { url: p.url, title: p.title, organization: p.organization });
  }

  async function saveLead(id: string) {
    const l = LEADS.find((x) => x.id === id);
    if (!l) return;
    try {
      await create("opportunities", {
        title: l.title, organization: l.organization, url: l.url, country: l.country, category: l.category, workArrangement: l.workArrangement,
        employmentType: l.employmentType, deadline: l.deadline, minYears: l.minYears ?? null, notes: `${l.note} (Checked ${l.checked}.)`, status: "Saved",
      });
      toast.success("Saved to your jobs");
    } catch (e) { reportError(e); }
  }

  return (
    <>
      <PageHeader
        eyebrow="Opportunities"
        title="Job database"
        intro="Every job you add is classified, scored on your priorities and ranked. Change the priorities and the ranking changes with them."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload /> Import</Button>
            <input ref={fileRef} type="file" accept="application/json" className="sr-only" aria-label="Import jobs file" onChange={(e) => onImport(e.target.files?.[0])} />
            <Button asChild variant="outline"><Link href="/preferences"><SlidersHorizontal /> Priorities</Link></Button>
            <Button variant="primary" onClick={() => openJob()}><Plus /> Add job</Button>
          </div>
        }
      />

      <ReminderBar className="mb-5" />

      <form onSubmit={(e) => { e.preventDefault(); addByLink(); }} className="mb-8 flex flex-wrap items-center gap-2 border-y border-line py-3">
        <Input aria-label="Job link" inputMode="url" placeholder="Paste a job link to add it" value={linkText} onChange={(e) => setLinkText(e.target.value)} className="min-w-52 flex-1" />
        <Button type="submit" variant="primary" disabled={!linkText.trim()}>Add from link</Button>
        <p className="w-full text-xs text-ink-soft">The app cannot read the page itself. It saves the link and opens the form so you can paste the posting text.</p>
      </form>

      {/* Classification overview doubles as a filter */}
      <div className="mb-5 flex flex-wrap gap-x-5 gap-y-1 border-b border-line" role="group" aria-label="Filter by role family">
        {[{ id: "all", name: "All roles", n: [...familyCounts.values()].reduce((a, b) => a + b, 0) }, ...prefs.roleFamilies.map((f) => ({ id: f.id, name: f.name, n: familyCounts.get(f.id) ?? 0 })), { id: "other", name: "Other", n: familyCounts.get("other") ?? 0 }]
          .filter((f) => f.id === "all" || f.n > 0 || family === f.id)
          .map((f) => (
            <button key={f.id} type="button" aria-pressed={family === f.id} onClick={() => setFamily(f.id)}
              className={cn("-mb-px border-b-[3px] pb-2 text-[13.5px] transition-colors", family === f.id ? "border-tone font-semibold text-ink" : "border-transparent text-ink-soft hover:text-ink")}>
              {f.name} <span className="tabular-nums">{f.n}</span>
            </button>
          ))}
      </div>

      <div className="mb-5 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto_auto]">
        <Input aria-label="Search jobs" placeholder="Search title, organisation, skill…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>Sort: {s.label}</option>)}
        </Select>
        <Select aria-label="Location scope" value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="all">All locations</option><option value="domestic">Domestic</option><option value="international">International / remote</option>
        </Select>
        <Select aria-label="Status filter" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Any status</option>
          {APPLICATION_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Select aria-label="Experience filter" value={exp} onChange={(e) => setExp(e.target.value as typeof exp)}>
          <option value="all">Any experience</option>
          <option value="within">Up to {prefs.experience.maxYears} yr ({withinCount})</option>
          <option value="above">Asks for more</option>
          <option value="unknown">Years not stated</option>
        </Select>
        <Select aria-label="Active or archived" value={view} onChange={(e) => setView(e.target.value as "active" | "archived")}>
          <option value="active">Active</option><option value="archived">Archived ({archivedCount})</option>
        </Select>
      </div>

      <TabBar value={layout} onChange={setLayout} label="Layout" items={[["list", "List"], ["board", "Pipeline"]] as const} className="!mb-5" />

      {layout === "board" ? <PipelineBoard rows={rows} /> : <div>
        {rows.length === 0 ? (
          <div className="py-4">
            {activeTotal === 0 && view === "active" ? (
              <EmptyState title="No opportunities yet" body="Save your first opportunity to start building your career pipeline."
                action={<Button variant="primary" onClick={() => openJob()}><Plus /> Add job</Button>} />
            ) : (
              <EmptyState title="Nothing matches these filters" body="Clear the search or filters to see everything you have saved." />
            )}
          </div>
        ) : (
          <ol className="divide-y divide-line border-y border-line">
            {rows.map(({ opp, fit }, i) => {
              const expanded = open === opp.id;
              return (
                <li key={opp.id} className="py-5">
                  <div className="flex items-start gap-4">
                    <div className="hidden w-6 pt-2 text-right text-[13px] tabular-nums text-ink-soft sm:block">{sort === "fit" ? i + 1 : ""}</div>
                    {fit.scored ? <FitRing score={fit.total} /> : <div className="grid size-11 shrink-0 place-items-center rounded-full border border-dashed border-control text-[11px] text-ink-soft" title="Not scored for fit">n/a</div>}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="serif text-[18px] font-medium leading-snug">
                            {opp.url ? <a href={opp.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">{opp.title}<ExternalLink className="size-3 text-ink-soft" aria-hidden /></a> : opp.title}
                          </h3>
                          <p className="text-[13px] text-ink-soft">{opp.organization}{opp.country ? ` · ${opp.country}` : ""}</p>
                        </div>
                        <Select aria-label={`Status of ${opp.title}`} value={opp.status} onChange={(e) => setOppStatus(opp, e.target.value as ApplicationStatus)} className="h-8 w-auto min-w-32 text-xs">
                          {APPLICATION_STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </Select>
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                        {[
                          fit.scored ? fit.role.match.family?.name ?? "Other" : opp.category,
                          fit.scored ? fit.level : null,
                          opp.scope === "international" ? "International" : "Domestic",
                          opp.workArrangement,
                          fit.scored ? (fit.salary.known ? `${formatIDR(fit.salary.monthly!)}/mo` : "Salary not stated") : null,
                          fit.scored ? `Tier ${fit.prestige.tier}${fit.prestige.source === "default" ? "?" : ""}` : null,
                          opp.minYears != null ? (opp.minYears === 0 ? "No experience needed" : `${opp.minYears}+ yr${opp.minYears > prefs.experience.maxYears ? " (above your limit)" : ""}`) : fit.scored ? "Years not stated" : null,
                        ].filter(Boolean).join(" · ")}
                        {opp.deadline ? <> · <span className="font-semibold text-clay">Deadline {formatDate(opp.deadline)}, {relativeDue(opp.deadline)}</span></> : null}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1">
                        {fit.scored ? (
                          <Button size="sm" variant="ghost" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : opp.id)}>
                            Why {fit.total}? <ChevronDown className={cn("transition-transform", expanded && "rotate-180")} />
                          </Button>
                        ) : null}
                        <Button size="sm" variant="ghost" onClick={() => openJob(opp)}><Pencil /> Edit</Button>
                        <Button size="sm" variant="ghost" onClick={() => toggleArchive(opp)}>{opp.archived ? <ArchiveRestore /> : <Archive />}{opp.archived ? "Restore" : "Archive"}</Button>
                        <Button size="sm" variant="ghost" className="hover:text-rust" onClick={() => del(opp)}><Trash2 /> Delete</Button>
                      </div>
                      {expanded && fit.scored ? (
                        <div className="mt-3 grid gap-4 border-t border-line pt-3 sm:grid-cols-2">
                          <FitBars fit={fit} />
                          <ul className="space-y-1 text-xs text-ink-soft">{fit.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>}

      <section className="blk blk-paper mt-16 lg:mr-10" aria-labelledby="leads-h">
        <h2 id="leads-h" className="serif text-[26px] font-medium">Openings found for you</h2>
        <p className="mb-3 mt-1 max-w-2xl text-[13px] text-ink-soft">Read from the postings themselves on {LEADS_CHECKED}. Postings can close early, so confirm on the page before you apply. Openings titled Junior, or asking for {prefs.experience.maxYears} years or fewer, come first, then ones that do not say, then the rest. Most NGO and UN roles ask for more, so the first group is short.</p>
        <label className="mb-4 inline-flex items-center gap-2 text-[13px]">
          <input type="checkbox" checked={leadsEntryOnly} onChange={(e) => setLeadsEntryOnly(e.target.checked)} className="size-4 accent-tone" />
          Only junior openings or ones stating {prefs.experience.maxYears} years or fewer
        </label>
        {leadList.length === 0 ? <p className="text-[13px] text-ink-soft">No opening here is junior or states {prefs.experience.maxYears} years or fewer. Untick the box to see the rest.</p> : null}
        <ul className="divide-y divide-line border-y border-line">
          {leadList.map((l) => {
            const closed = isClosed(l, today);
            const saved = knownUrls.has(l.url);
            return (
              <li key={l.id} className={cn("py-4", closed && "opacity-60")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[15px] font-medium underline-offset-4 hover:underline">{l.title}<ExternalLink className="size-3 text-ink-soft" aria-hidden /></a>
                    <p className="text-[13px] text-ink-soft">{l.organization}</p>
                  </div>
                  <Button size="sm" variant={saved ? "ghost" : "outline"} disabled={saved || closed} onClick={() => void saveLead(l.id)}>{saved ? "Saved" : "Save"}</Button>
                </div>
                <p className="mt-1.5 text-[13px] text-ink-soft">
                  {l.deadline ? <span className={cn("font-semibold", closed ? "text-ink-soft" : "text-clay")}>{closed ? "Closed" : "Deadline"} {formatDate(l.deadline)}{closed ? "" : `, ${relativeDue(l.deadline)}`}</span> : "Deadline not stated"}
                  {[l.entryLevel ? "Junior title" : null, l.minYears !== undefined ? `${l.minYears}+ yr asked${l.minYears > prefs.experience.maxYears ? " (above your limit)" : ""}` : "Years not read", l.workArrangement, l.category].filter(Boolean).map((t) => ` · ${t}`).join("")}
                </p>
                <p className="mt-1.5 max-w-3xl text-[12.5px] leading-relaxed text-ink-soft">{l.note}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="blk blk-folder mt-24 lg:ml-12" aria-labelledby="sources-h">
        <h2 id="sources-h" className="serif text-[26px] font-medium">Where to find postings</h2>
        <p className="mb-4 mt-1 max-w-2xl text-[13px] text-ink-soft">
          RENAVIS cannot read these sites for you. Open one, copy a posting, and use <span className="font-medium text-ink">Add job → paste</span>. Links are starting points found on 4 Dec 2026. Vacancies change daily, so open the site itself.
        </p>
        {SOURCE_GROUPS.map((g) => (
          <div key={g.id} className="mb-6">
            <h3 className="eyebrow mb-1 !text-ink">{g.title}</h3>
            <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {JOB_SOURCES.filter((x: JobSource) => x.group === g.id).map((src) => (
                <a key={src.url} href={src.url} target="_blank" rel="noopener noreferrer" className="group border-t border-line py-2.5 hover:border-ink">
                  <p className="flex items-center justify-between text-[14px] font-medium group-hover:underline">{src.name}<ExternalLink className="size-3.5 text-ink-soft" aria-hidden /></p>
                  <p className="mt-0.5 text-xs text-ink-soft">{src.focus}</p>
                </a>
              ))}
            </div>
          </div>
        ))}
      </section>

      <details className="mt-8 text-[13px] text-ink-soft">
        <summary className="cursor-pointer font-medium text-ink">Bulk import format</summary>
        <p className="mt-2 max-w-2xl">Import takes a JSON file: a list of jobs. Only <code>title</code> and <code>organization</code> are required. Jobs whose URL is already saved are skipped. Example:</p>
        <pre className="mt-2 overflow-x-auto bg-sunken p-3 text-xs">{`[{ "title": "Climate Analyst", "organization": "WRI Indonesia",
   "url": "https://…", "country": "Indonesia", "workArrangement": "Hybrid",
   "salaryMin": 15000000, "salaryCurrency": "IDR", "salaryPeriod": "month",
   "deadline": "2027-01-15", "requiredSkills": ["policy analysis", "GIS"] }]`}</pre>
      </details>
      <div className="mt-8"><StageNote stage={3}>Comparing each job&apos;s required skills with your Skill Lab (have / partial / missing, match %), and follow-up reminders from a job.</StageNote></div>
    </>
  );
}
