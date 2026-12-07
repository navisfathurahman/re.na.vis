"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/confirm";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { Cell } from "@/components/ui/inline-edit";
import { Block, EmptyState } from "@/components/ui/surface";
import { MILESTONE_CATEGORIES } from "@/lib/domain/constants";
import { formatDate, relativeDue, todayStr } from "@/lib/domain/dates";
import { milestoneState, sortMilestones } from "@/lib/domain/roadmap";
import type { Milestone } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

function Item({ m }: { m: Milestone }) {
  const { update, remove } = useData();
  const confirm = useConfirm();
  const state = milestoneState(m, todayStr());
  const save = async (patch: Partial<Milestone>) => { try { await update("milestones", m.id, patch); return true; } catch (e) { reportError(e); return false; } };
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 border-t border-line py-1.5 sm:grid-cols-[auto_minmax(0,1fr)_7.5rem_10.5rem_auto]">
      <input type="checkbox" aria-label={`Reached: ${m.title}`} checked={m.done} onChange={() => void save({ done: !m.done, doneDate: m.done ? undefined : todayStr() })} className="ml-1 size-4 accent-[var(--tone)]" />
      <div className="min-w-0">
        <Cell label="Milestone" value={m.title} className={cn(m.done && "text-ink-soft line-through")} onCommit={(v) => { if (!v.trim()) { toast.error("A milestone needs a name."); return false; } return save({ title: v.trim() }); }} />
        <p className={cn("px-2 text-[12.5px]", state === "overdue" ? "font-medium text-rust" : "text-ink-soft")}>
          {state === "done" ? `Reached${m.doneDate ? ` on ${formatDate(m.doneDate)}` : ""}` : state === "overdue" ? `Overdue, was ${formatDate(m.targetDate)}` : state === "upcoming" ? `${formatDate(m.targetDate)}, ${relativeDue(m.targetDate!)}` : "No date"}
        </p>
      </div>
      <Select aria-label={`Category of ${m.title}`} value={m.category} onChange={(e) => void save({ category: e.target.value as Milestone["category"] })} className="hidden h-9 border-transparent bg-transparent text-[13px] hover:border-control sm:block">{MILESTONE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select>
      <Cell label={`Target date of ${m.title}`} type="date" value={m.targetDate ?? ""} onCommit={(v) => void save({ targetDate: v || undefined })} className="hidden sm:block" />
      <Button size="sm" variant="ghost" aria-label={`Delete ${m.title}`} className="hover:text-rust" onClick={async () => { if (await confirm({ title: `Delete “${m.title}”?` })) { try { await remove("milestones", m.id); } catch (e) { reportError(e); } } }}><Trash2 /></Button>
    </li>
  );
}

function AddMilestone() {
  const { create } = useData();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Milestone["category"]>("Career");
  const [date, setDate] = useState("");
  async function add() {
    if (!title.trim()) { toast.error("Name the milestone first."); return; }
    try { await create("milestones", { title, category, targetDate: date || undefined, done: false }); setTitle(""); setDate(""); } catch (e) { reportError(e); }
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="mt-4 flex flex-wrap items-end gap-2 border-t border-ink pt-3">
      <div className="min-w-48 flex-1"><label htmlFor="ms-t" className="mb-1 block text-xs font-medium text-ink-soft">Milestone</label><Input id="ms-t" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Publish my first paper" /></div>
      <div><label htmlFor="ms-c" className="mb-1 block text-xs font-medium text-ink-soft">Category</label><Select id="ms-c" value={category} onChange={(e) => setCategory(e.target.value as Milestone["category"])}>{MILESTONE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></div>
      <div><label htmlFor="ms-d" className="mb-1 block text-xs font-medium text-ink-soft">Date (optional)</label><Input id="ms-d" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      <Button type="submit" variant="primary"><Plus /> Add milestone</Button>
    </form>
  );
}

export function Milestones() {
  const { tables } = useData();
  const list = sortMilestones(tables.milestones);
  const done = list.filter((m) => m.done).length;
  return (
    <Block variant="paper" title="Milestones" eyebrow="Moments you are working toward" note={list.length ? `${done} of ${list.length} reached` : undefined} className="lg:max-w-4xl">
      {list.length === 0 ? <EmptyState title="No milestones yet" body="Write down the moments that would mark real progress, with a date if you have one." /> : <ul aria-label="Milestones">{list.map((m) => <Item key={m.id} m={m} />)}</ul>}
      <AddMilestone />
    </Block>
  );
}
