"use client";

import { useState } from "react";
import { ExternalLink, GripVertical, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-controls";
import { useCapture } from "@/components/capture/capture-provider";
import { FitRing } from "@/components/jobs/fit-ui";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/domain/constants";
import { formatDate, relativeDue, todayStr } from "@/lib/domain/dates";
import type { Fit } from "@/lib/domain/fit";
import { CLOSED_STATUSES, PIPELINE_COLUMNS, moveTo } from "@/lib/domain/pipeline";
import type { Opportunity } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

type Row = { opp: Opportunity; fit: Fit };

function Card({ row, cvName, onMove, onDragStart }: { row: Row; cvName?: string; onMove: (s: ApplicationStatus) => void; onDragStart: () => void }) {
  const { opp, fit } = row;
  const { openJob } = useCapture();
  return (
    <li draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", opp.id); e.dataTransfer.effectAllowed = "move"; onDragStart(); }}
      className="cursor-grab rounded-[4px] border border-line bg-surface p-2.5 active:cursor-grabbing" data-job={opp.id}>
      <div className="flex items-start gap-2">
        <GripVertical className="mt-0.5 size-3.5 shrink-0 text-ink-soft" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium leading-snug">
            {opp.url ? <a href={opp.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">{opp.title}<ExternalLink className="size-3 shrink-0 text-ink-faint" aria-hidden /></a> : opp.title}
          </p>
          <p className="text-xs text-ink-soft">{opp.organization}</p>
        </div>
        {fit.scored ? <FitRing score={fit.total} size={34} /> : null}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink-soft">
        {opp.deadline ? <span className="font-semibold text-clay">{formatDate(opp.deadline)}, {relativeDue(opp.deadline)}</span> : null}
        {[opp.followUpDate ? `Follow up ${formatDate(opp.followUpDate)}` : null, opp.minYears != null ? (opp.minYears === 0 ? "No experience needed" : `${opp.minYears}+ yr`) : null, cvName ?? null].filter(Boolean).map((t, i) => `${opp.deadline || i ? " · " : ""}${t}`).join("")}
      </p>
      <div className="mt-2 flex items-center gap-1">
        <Select aria-label={`Move ${opp.title} to`} value={opp.status} onChange={(e) => onMove(e.target.value as ApplicationStatus)} className="h-7 flex-1 text-xs">
          {APPLICATION_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Button size="sm" variant="ghost" aria-label={`Edit ${opp.title}`} onClick={() => openJob(opp)}><Pencil /></Button>
      </div>
    </li>
  );
}

/** Applications as columns. Drag a card to another column, or use the select on the card (works on a phone too). */
export function PipelineBoard({ rows }: { rows: Row[] }) {
  const { tables, update } = useData();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const cvName = (o: Opportunity) => tables.cvVersions.find((c) => c.id === o.cvVersionId)?.name;

  async function move(o: Opportunity, status: ApplicationStatus) {
    if (o.status === status) return;
    try {
      const patch = moveTo(o, status, todayStr());
      await update("opportunities", o.id, patch);
      toast.success(`Moved to ${status}.${patch.followUpDate && patch.followUpDate !== o.followUpDate ? ` Follow-up set for ${formatDate(patch.followUpDate)}.` : ""}`);
    } catch (e) { reportError(e); }
  }
  const byId = (id: string | null) => rows.find((r) => r.opp.id === id)?.opp;
  const drop = (status: ApplicationStatus) => { const o = byId(dragging); setDragging(null); setOver(null); if (o) void move(o, status); };

  const closed = rows.filter((r) => (CLOSED_STATUSES as readonly string[]).includes(r.opp.status));
  return (
    <div>
      <div className="-mx-1 overflow-x-auto pb-3">
        <div className="flex min-w-max gap-3 px-1">
          {PIPELINE_COLUMNS.map((status) => {
            const list = rows.filter((r) => r.opp.status === status);
            return (
              <section key={status} aria-label={`${status} column`}
                onDragOver={(e) => { e.preventDefault(); setOver(status); }} onDragLeave={() => setOver((o) => (o === status ? null : o))} onDrop={(e) => { e.preventDefault(); drop(status); }}
                className={cn("flex w-64 shrink-0 flex-col rounded-[4px] border-t-2 border-ink bg-sunken/70 transition-colors", over === status && "bg-sunken ring-2 ring-ink")}>
                <header className="flex items-center justify-between px-3 py-2">
                  <h3 className="serif text-[16px] font-medium text-ink">{status}</h3>
                  <span className="text-[13px] tabular-nums text-ink-soft">{list.length}</span>
                </header>
                <ul className="flex min-h-24 flex-1 flex-col gap-2 px-2 pb-2">
                  {list.length === 0 ? <li className="rounded-[4px] border border-dashed border-control px-2 py-4 text-center text-xs text-ink-soft">Drop a job here</li> : null}
                  {list.map((r) => <Card key={r.opp.id} row={r} cvName={cvName(r.opp)} onMove={(s) => void move(r.opp, s)} onDragStart={() => setDragging(r.opp.id)} />)}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
      <section aria-label="Closed applications" className="mt-6 border-t border-ink pt-3">
        <h3 className="serif mb-2 text-[18px] font-medium">Closed <span className="text-ink-soft">({closed.length})</span></h3>
        {closed.length === 0 ? <p className="text-xs text-ink-soft">Accepted, rejected, expired and withdrawn jobs appear here. Use the select on a card to move it.</p> : (
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {closed.map((r) => (
              <li key={r.opp.id} className="flex items-center justify-between gap-2 border-t border-line py-1.5">
                <span className="min-w-0 truncate text-[13px]">{r.opp.title} <span className="text-ink-soft">· {r.opp.organization}</span></span>
                <span className="shrink-0 text-xs font-medium text-ink">{r.opp.status}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-ink-soft">Closed jobs are not draggable. Reopen one by editing it and changing its status.</p>
      </section>
    </div>
  );
}
