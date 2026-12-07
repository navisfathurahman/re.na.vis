"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink, Trash2, X } from "lucide-react";
import { useConfirm } from "@/components/ui/confirm";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { SavedText } from "@/components/ui/inline-edit";
import { useCapture } from "@/components/capture/capture-provider";
import { READING_STATUSES } from "@/lib/domain/constants";
import { formatDate } from "@/lib/domain/dates";
import type { Resource } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

function Chips({ label, empty, items, options, onAdd, onRemove, onOpen }: {
  label: string; empty: string;
  items: { id: string; text: string }[]; options: { id: string; text: string }[];
  onAdd: (id: string) => void; onRemove: (id: string) => void; onOpen?: (id: string) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-ink-soft">{label}</p>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((i) => (
          <li key={i.id} className="inline-flex items-center gap-1 rounded-[4px] border border-control bg-surface pl-2 text-[13px]">
            {onOpen ? <button type="button" onClick={() => onOpen(i.id)} className="py-0.5 underline decoration-line-strong underline-offset-4 hover:decoration-ink">{i.text}</button> : <span className="py-0.5">{i.text}</span>}
            <button type="button" aria-label={`Unlink ${i.text}`} onClick={() => onRemove(i.id)} className="grid size-6 place-items-center text-ink-soft hover:text-rust"><X className="size-3.5" aria-hidden /></button>
          </li>
        ))}
        {items.length === 0 ? <li className="py-0.5 text-[13px] text-ink-soft">{empty}</li> : null}
      </ul>
      {options.length > 0 ? (
        <Select aria-label={`Add to ${label}`} value="" onChange={(e) => { if (e.target.value) onAdd(e.target.value); }} className="mt-2 max-w-xs">
          <option value="">Link one…</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.text}</option>)}
        </Select>
      ) : null}
    </div>
  );
}

export function ResourceRow({ r, shelves }: { r: Resource; shelves: string[] }) {
  const { tables, update, remove } = useData();
  const { openJob } = useCapture();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const save = async (patch: Partial<Resource>) => { try { await update("resources", r.id, patch); } catch (e) { reportError(e); } };

  const skills = tables.skills.map((s) => ({ id: s.id, text: s.name }));
  const opps = tables.opportunities.filter((o) => !o.archived).map((o) => ({ id: o.id, text: `${o.title} · ${o.organization}` }));
  const linkedSkills = skills.filter((s) => r.skillIds.includes(s.id));
  const linkedOpps = opps.filter((o) => r.opportunityIds.includes(o.id));
  const panel = `res-${r.id}`;

  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={panel} aria-label={`${open ? "Close" : "Open"} details for ${r.title}`} className="mt-0.5 grid size-8 shrink-0 place-items-center text-ink-soft hover:text-ink">
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium leading-snug">
            {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-baseline gap-1 underline decoration-line-strong underline-offset-4 hover:decoration-ink">{r.title}<ExternalLink className="size-3 self-center" aria-hidden /></a> : r.title}
          </p>
          <p className="mt-0.5 text-[13px] text-ink-soft">{[r.type, r.topic, r.author, r.publicationDate ? formatDate(r.publicationDate) : null].filter(Boolean).join(" · ")}</p>
          {r.summary && !open ? <p className="mt-1 line-clamp-2 max-w-2xl text-[13.5px] text-ink-soft">{r.summary}</p> : null}
          {(r.tags.length > 0 || linkedSkills.length > 0 || linkedOpps.length > 0) && !open ? (
            <p className="mt-1 text-[12.5px] text-ink-soft">{[...r.tags.map((t) => `#${t}`), linkedSkills.length ? `${linkedSkills.length} skill${linkedSkills.length === 1 ? "" : "s"}` : null, linkedOpps.length ? `${linkedOpps.length} job${linkedOpps.length === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ")}</p>
          ) : null}
        </div>
        <Select aria-label={`Reading status of ${r.title}`} value={r.readingStatus} onChange={(e) => void save({ readingStatus: e.target.value as Resource["readingStatus"] })} className="h-8 w-auto shrink-0 text-[13px]">
          {READING_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </Select>
      </div>

      {open ? (
        <div id={panel} className="mt-3 grid gap-4 border-t border-line pt-4 sm:ml-11 sm:grid-cols-2">
          <div className="sm:col-span-2"><SavedText label="Summary, in your own words" value={r.summary ?? ""} onSave={(v) => void save({ summary: v })} placeholder="What is this about, and what did you take from it?" /></div>
          <div className="sm:col-span-2"><SavedText label="Notes" value={r.notes ?? ""} onSave={(v) => void save({ notes: v })} rows={4} placeholder="Quotes you want to remember, questions, how you might use it" /></div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-soft" htmlFor={`${panel}-shelf`}>Shelf (collection)</label>
            <Input id={`${panel}-shelf`} list={`${panel}-shelves`} defaultValue={r.collection ?? ""} placeholder="e.g. Climate finance" onBlur={(e) => { if (e.target.value.trim() !== (r.collection ?? "")) void save({ collection: e.target.value }); }} />
            <datalist id={`${panel}-shelves`}>{shelves.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-soft" htmlFor={`${panel}-tags`}>Tags (separate with commas)</label>
            <Input id={`${panel}-tags`} defaultValue={r.tags.join(", ")} placeholder="e.g. policy, carbon" onBlur={(e) => { const next = e.target.value.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean); if (next.join("|") !== r.tags.join("|")) void save({ tags: next }); }} />
          </div>
          <Chips label="Skills this helps" empty="Not linked to a skill." items={linkedSkills} options={skills.filter((s) => !r.skillIds.includes(s.id))}
            onAdd={(id) => void save({ skillIds: [...r.skillIds, id] })} onRemove={(id) => void save({ skillIds: r.skillIds.filter((x) => x !== id) })} />
          <Chips label="Opportunities it relates to" empty="Not linked to a job." items={linkedOpps} options={opps.filter((o) => !r.opportunityIds.includes(o.id))}
            onAdd={(id) => void save({ opportunityIds: [...r.opportunityIds, id] })} onRemove={(id) => void save({ opportunityIds: r.opportunityIds.filter((x) => x !== id) })}
            onOpen={(id) => { const o = tables.opportunities.find((x) => x.id === id); if (o) openJob(o); }} />
          <div className="sm:col-span-2">
            <Button variant="ghost" size="sm" className="hover:text-rust" onClick={async () => { if (await confirm({ title: `Delete “${r.title}”?`, body: "Its notes and links go with it.", danger: true })) { try { await remove("resources", r.id); } catch (e) { reportError(e); } } }}><Trash2 /> Delete resource</Button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
