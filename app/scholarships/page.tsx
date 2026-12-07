"use client";

import { useMemo, useState } from "react";
import { BookmarkPlus, Check, ChevronDown, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { formatDate, todayStr } from "@/lib/domain/dates";
import { SCHOLARSHIPS, SCHOLARSHIPS_CHECKED, phaseOf, trackDeadline, type Basis, type Phase, type Scholarship } from "@/lib/domain/scholarships";
import { reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

const BASIS: Record<Basis, string> = { official: "from the provider", reported: "as reported", pattern: "pattern" };
const ORDER: Record<Phase["kind"], number> = { open: 0, upcoming: 1, varies: 2, closed: 3 };

function Entry({ s, tracked, onTrack, today, index }: { s: Scholarship; tracked: boolean; onTrack: (s: Scholarship) => void; today: string; index: number }) {
  const [open, setOpen] = useState(false);
  const phase = phaseOf(s, today);
  return (
    <li className={cn(
      "blk grid gap-x-8 gap-y-2 md:grid-cols-[11rem_minmax(0,1fr)]",
      phase.kind === "open" ? "blk-plate" : "blk-paper",
      index % 2 === 1 && "lg:ml-16",
      phase.kind === "closed" && "opacity-80",
    )}>
      <div className="md:pt-1">
        <p className={cn("text-[14px] font-semibold", phase.kind === "open" ? "text-ocean" : phase.kind === "closed" ? "text-ink-soft" : "text-ink")}>{phase.text}</p>
        <p className="text-[13px] text-ink-soft">{s.destination}</p>
      </div>
      <div className="min-w-0 max-w-3xl">
        <h2 className="serif text-[23px] font-medium leading-snug">{s.name}</h2>
        <p className="text-[13px] text-ink-soft">{s.provider} · {s.level}</p>
        <p className="mt-2 text-[14px] leading-relaxed">{s.summary}</p>

        {s.windows.length ? (
          <ul className="mt-3 space-y-1 text-[13px]" aria-label={`Published dates for ${s.name}`}>
            {s.windows.map((w) => (
              <li key={w.label} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{w.label}:</span>
                <span className="tabular-nums">{w.opens ? `${formatDate(w.opens)} to ` : "until "}{formatDate(w.closes)}</span>
                <span className="text-ink-soft">({BASIS[w.basis]})</span>
              </li>
            ))}
          </ul>
        ) : null}
        {s.expected ? <p className="mt-2 text-[13px] leading-relaxed text-ink-soft"><span className="font-semibold text-ink">What to expect: </span>{s.expected}</p> : null}

        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-ocean underline underline-offset-4">
          <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden /> Rules and sources
        </button>
        {open ? (
          <div className="mt-2 space-y-3 border-t border-line pt-3 text-[13px]">
            <div>
              <p className="eyebrow mb-1 !text-ink">Rules confirmed on a page</p>
              <ul className="list-disc space-y-1 pl-4 leading-relaxed">{s.rules.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            {s.gaps ? <div><p className="eyebrow mb-1 !text-ink">Not confirmed</p><p className="leading-relaxed text-ink-soft">{s.gaps}</p></div> : null}
            <div>
              <p className="eyebrow mb-1 !text-ink">Pages read on {SCHOLARSHIPS_CHECKED}</p>
              <ul className="space-y-1">{s.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1 break-words text-ocean hover:underline"><ExternalLink className="mt-0.5 size-3 shrink-0" aria-hidden />{x.label}</a></li>)}</ul>
            </div>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button asChild size="sm" variant="outline"><a href={s.officialUrl} target="_blank" rel="noreferrer"><ExternalLink /> Official page</a></Button>
          {tracked
            ? <span className="inline-flex items-center gap-1 text-[13px] font-medium text-ocean"><Check className="size-3.5" aria-hidden /> Tracked in Opportunities</span>
            : <Button size="sm" variant="primary" onClick={() => onTrack(s)} aria-label={`Track ${s.name}`}><BookmarkPlus /> Track it</Button>}
        </div>
      </div>
    </li>
  );
}

/** Scholarships worth knowing about, with dates that were read from real pages and say where they came from. */
export default function ScholarshipsPage() {
  const { tables, create } = useData();
  const today = todayStr();
  const sorted = useMemo(() => [...SCHOLARSHIPS].sort((a, b) => ORDER[phaseOf(a, today).kind] - ORDER[phaseOf(b, today).kind]), [today]);
  const trackedUrls = useMemo(() => new Set(tables.opportunities.filter((o) => o.category === "Scholarship").map((o) => o.url)), [tables.opportunities]);
  const open = sorted.filter((s) => phaseOf(s, today).kind === "open").length;

  async function track(s: Scholarship) {
    try {
      await create("opportunities", {
        title: s.name, organization: s.provider, url: s.officialUrl, category: "Scholarship", country: s.destination, scope: "international",
        deadline: trackDeadline(s, today), status: "Saved",
        notes: `${s.summary} Dates checked ${SCHOLARSHIPS_CHECKED}; confirm them on the official page.`,
      });
      toast.success("Added to Opportunities, in your pipeline");
    } catch (e) { reportError(e); }
  }

  return (
    <>
      <PageHeader
        eyebrow="Scholarships"
        title="Study abroad and funding"
        intro={`${open ? `${open} open now. ` : "None open right now. "}Dates below were read from real pages on ${SCHOLARSHIPS_CHECKED}. Each says where it came from. Guesses from earlier years are marked as a pattern, never as a date.`}
      />
      <p className="mb-2 max-w-3xl text-[13.5px] leading-relaxed text-ink-soft">
        “Track it” puts a scholarship in your Opportunities pipeline (with its closing date while one is open), so reminders and the CV tracker work for it too. Rules change every year, so always confirm on the official page before you apply.
      </p>
      <ul className="space-y-8" aria-label="Scholarships">
        {sorted.map((s, i) => <Entry key={s.id} index={i} s={s} today={today} tracked={trackedUrls.has(s.officialUrl)} onTrack={(x) => void track(x)} />)}
      </ul>
    </>
  );
}
