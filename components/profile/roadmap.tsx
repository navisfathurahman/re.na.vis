"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/confirm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { Cell, SavedText } from "@/components/ui/inline-edit";
import { Block, EmptyState } from "@/components/ui/surface";
import { todayStr } from "@/lib/domain/dates";
import { ageOn, currentBand, overlappingBands, sortBands } from "@/lib/domain/roadmap";
import type { RoadmapBand } from "@/lib/domain/schemas";
import { newId, reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

/** One bar per age band on a shared age line, so you can see how the years are spent. */
function AgeLine({ bands, age, nowId }: { bands: RoadmapBand[]; age: number | null; nowId?: string }) {
  const lo = Math.min(...bands.map((b) => b.ageFrom), age ?? Infinity);
  const hi = Math.max(...bands.map((b) => b.ageTo), age ?? -Infinity);
  const span = Math.max(1, hi - lo + 1);
  const left = (n: number) => `${((n - lo) / span) * 100}%`;
  return (
    <figure className="mb-10" aria-label="Roadmap on an age line">
      <div className="relative">
        <ul className="space-y-1.5">
          {bands.map((b) => (
            <li key={b.id} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 text-[13px] sm:grid-cols-[11rem_minmax(0,1fr)]">
              <span className={cn("truncate", b.id === nowId ? "font-semibold text-ink" : "text-ink-soft")}>{b.theme}</span>
              <span className="relative h-5 border-b border-line">
                <span className={cn("absolute inset-y-0.5 flex items-center overflow-hidden px-1.5 text-[11.5px] tabular-nums", b.id === nowId ? "bg-navy text-on-navy" : "bg-sunken text-ink-soft")} style={{ left: left(b.ageFrom), width: `calc(${(b.ageTo - b.ageFrom + 1) / span} * 100%)` }} title={`Ages ${b.ageFrom} to ${b.ageTo}`}><span className="hidden sm:inline">{b.ageFrom}–{b.ageTo}</span></span>
              </span>
            </li>
          ))}
        </ul>
        {age !== null ? (
          <div className="pointer-events-none absolute inset-y-0 right-0 left-[calc(7.5rem+0.75rem)] sm:left-[calc(11rem+0.75rem)]" aria-hidden>
            <div className="absolute inset-y-0 border-l-2 border-ink" style={{ left: `calc(${((age - lo + 0.5) / span) * 100}%)` }}>
              <span className="absolute -top-5 -translate-x-1/2 whitespace-nowrap text-[11.5px] font-semibold">You, {age}</span>
            </div>
          </div>
        ) : null}
      </div>
      <figcaption className="mt-2 pl-[calc(7.5rem+0.75rem)] text-[12px] text-ink-soft sm:pl-[calc(11rem+0.75rem)]">Ages {lo} to {hi}</figcaption>
    </figure>
  );
}

function Steps({ b }: { b: RoadmapBand }) {
  const { update } = useData();
  const [text, setText] = useState("");
  const save = async (steps: RoadmapBand["steps"]) => { try { await update("roadmap", b.id, { steps }); return true; } catch (e) { reportError(e); return false; } };
  const done = b.steps.filter((s) => s.done).length;
  return (
    <div>
      <h4 className="eyebrow mb-2">Steps{b.steps.length ? `, ${done} of ${b.steps.length} done` : ""}</h4>
      {b.steps.length === 0 ? <p className="text-[13.5px] text-ink-soft">No steps yet. Add the few things that make this stage count.</p> : (
        <ul>
          {b.steps.map((s) => (
            <li key={s.id} className="flex items-center gap-1 border-t border-line">
              <input type="checkbox" aria-label={`Done: ${s.title}`} checked={s.done} onChange={() => void save(b.steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))} className="size-4 shrink-0 accent-[var(--tone)]" />
              <Cell label="Step" value={s.title} className={cn(s.done && "text-ink-soft line-through")} onCommit={(v) => { if (!v.trim()) { toast.error("A step needs words."); return false; } return save(b.steps.map((x) => (x.id === s.id ? { ...x, title: v.trim() } : x))); }} />
              <Button size="sm" variant="ghost" aria-label={`Remove step ${s.title}`} className="hover:text-rust" onClick={() => void save(b.steps.filter((x) => x.id !== s.id))}><X /></Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) { toast.error("Write the step first."); return; } void save([...b.steps, { id: newId(), title: text.trim(), done: false }]).then((ok) => ok && setText("")); }} className="mt-2 flex gap-2">
        <Input aria-label={`New step for ${b.theme}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Lead my first project" />
        <Button type="submit"><Plus /> Add</Button>
      </form>
    </div>
  );
}

function BandCard({ b, now, index }: { b: RoadmapBand; now: boolean; index: number }) {
  const { update, remove } = useData();
  const confirm = useConfirm();
  const save = async (patch: Partial<RoadmapBand>) => { try { await update("roadmap", b.id, patch); return true; } catch (e) { reportError(e); return false; } };
  const age = (field: "ageFrom" | "ageTo") => (raw: string) => { const n = Number(raw); if (!Number.isInteger(n) || n < 10 || n > 100) { toast.error("Use a whole age between 10 and 100."); return false; } return save({ [field]: n }); };
  return (
    <Block variant={now ? "plate" : index % 2 ? "paper" : "folder"} title={b.theme} eyebrow={now ? "You are here" : `Ages ${b.ageFrom} to ${b.ageTo}`} className={cn(index % 2 ? "lg:ml-12" : "lg:mr-12", now && "on-soft")}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-5 lg:grid-cols-2">
        <div className="grid grid-cols-[5rem_5rem_minmax(0,1fr)] gap-2 lg:col-span-2">
          <div><p className="mb-1 text-xs font-medium text-ink-soft">From age</p><Cell label={`From age, ${b.theme}`} align="right" value={String(b.ageFrom)} onCommit={age("ageFrom")} className="border-control" /></div>
          <div><p className="mb-1 text-xs font-medium text-ink-soft">To age</p><Cell label={`To age, ${b.theme}`} align="right" value={String(b.ageTo)} onCommit={age("ageTo")} className="border-control" /></div>
          <div><p className="mb-1 text-xs font-medium text-ink-soft">Theme</p><Cell label={`Theme of ages ${b.ageFrom} to ${b.ageTo}`} value={b.theme} onCommit={(v) => { if (!v.trim()) { toast.error("A band needs a theme."); return false; } return save({ theme: v.trim() }); }} className="border-control" /></div>
        </div>
        <SavedText label="Focus" rows={4} value={b.focus ?? ""} onSave={(v) => void save({ focus: v })} placeholder="What matters most in these years?" />
        <Steps b={b} />
        <div className="lg:col-span-2"><Button variant="ghost" size="sm" className="hover:text-rust" onClick={async () => { if (await confirm({ title: `Delete “${b.theme}”?`, danger: true })) { try { await remove("roadmap", b.id); } catch (e) { reportError(e); } } }}><Trash2 /> Delete this band</Button></div>
      </div>
    </Block>
  );
}

function AddBand() {
  const { create } = useData();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [theme, setTheme] = useState("");
  async function add() {
    const a = Number(from), z = Number(to);
    if (!Number.isInteger(a) || !Number.isInteger(z)) { toast.error("Write both ages as whole numbers."); return; }
    try { await create("roadmap", { ageFrom: a, ageTo: z, theme, steps: [] }); setFrom(""); setTo(""); setTheme(""); } catch (e) { reportError(e); }
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="blk blk-slot grid gap-3 sm:grid-cols-[5rem_5rem_minmax(0,1fr)_auto] sm:items-end">
      <div><label htmlFor="rb-f" className="mb-1 block text-xs font-medium text-ink-soft">From age</label><Input id="rb-f" inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="25" /></div>
      <div><label htmlFor="rb-t" className="mb-1 block text-xs font-medium text-ink-soft">To age</label><Input id="rb-t" inputMode="numeric" value={to} onChange={(e) => setTo(e.target.value)} placeholder="28" /></div>
      <div><label htmlFor="rb-h" className="mb-1 block text-xs font-medium text-ink-soft">Theme of these years</label><Input id="rb-h" value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="e.g. Build skills and a name" /></div>
      <Button type="submit" variant="primary"><Plus /> Add band</Button>
    </form>
  );
}

export function Roadmap() {
  const { tables, settings, updateSettings } = useData();
  const bands = sortBands(tables.roadmap);
  const age = ageOn(settings.birthDate, todayStr());
  const now = currentBand(bands, age);
  const overlaps = overlappingBands(bands);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end gap-x-6 gap-y-2">
        <div>
          <label htmlFor="bd" className="mb-1 block text-xs font-medium text-ink-soft">Date of birth, only to show where you are on the roadmap</label>
          <Input id="bd" type="date" value={settings.birthDate ?? ""} onChange={(e) => void updateSettings({ birthDate: e.target.value || undefined }).catch(reportError)} className="w-48" />
        </div>
        <p className="pb-2 text-[13.5px] text-ink-soft" role="status">{age === null ? "Add it to see which band is yours." : now ? `You are ${age}, in “${now.theme}”.` : `You are ${age}. No band covers your age yet.`}</p>
      </div>

      {bands.length === 0 ? (
        <div className="blk blk-paper mb-10 lg:max-w-2xl"><EmptyState title="No roadmap yet" body="Split the years ahead into bands, for example 25 to 28, and give each a theme and a few steps." /></div>
      ) : (
        <>
          <AgeLine bands={bands} age={age} nowId={now?.id} />
          {overlaps.length > 0 ? <p className="mb-8 max-w-2xl text-[13.5px] text-ink" role="status">{overlaps.length === 1 ? "Two bands share an age" : `${overlaps.length} pairs of bands share an age`}: {overlaps.map(([a, b]) => `“${a.theme}” and “${b.theme}”`).join("; ")}. That is allowed; the one that starts later counts as your current band.</p> : null}
          <div className="mb-12 space-y-12">{bands.map((b, i) => <BandCard key={b.id} b={b} now={b.id === now?.id} index={i} />)}</div>
        </>
      )}
      <AddBand />
    </>
  );
}
