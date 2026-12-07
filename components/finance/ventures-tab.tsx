"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/confirm";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { Cell, SavedText } from "@/components/ui/inline-edit";
import { Block, EmptyState } from "@/components/ui/surface";
import { VENTURE_STAGES } from "@/lib/domain/constants";
import { formatDate } from "@/lib/domain/dates";
import { ventureFunding } from "@/lib/domain/finance";
import { groupMoney, formatRupiah, parseMoney } from "@/lib/domain/money";
import type { Venture } from "@/lib/domain/schemas";
import { newId, reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

function AddVenture() {
  const { create } = useData();
  const [name, setName] = useState("");
  const [idea, setIdea] = useState("");
  async function add() {
    if (!name.trim()) { toast.error("Give the venture a name."); return; }
    try { await create("ventures", { name, idea, stage: "Idea", capital: [], partners: [] }); setName(""); setIdea(""); } catch (e) { reportError(e); }
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="blk blk-slot grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
      <div>
        <label htmlFor="vn-name" className="mb-1 block text-xs font-medium text-ink-soft">New venture idea</label>
        <Input id="vn-name" placeholder="e.g. Climate data newsletter" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label htmlFor="vn-idea" className="mb-1 block text-xs font-medium text-ink-soft">One line on what it is (optional)</label>
        <Input id="vn-idea" placeholder="Who is it for, and what do they get?" value={idea} onChange={(e) => setIdea(e.target.value)} />
      </div>
      <Button type="submit" variant="primary"><Plus /> Add idea</Button>
    </form>
  );
}

function Funding({ v }: { v: Venture }) {
  const { tables, create, update } = useData();
  const f = ventureFunding(v, tables.savings);
  const free = tables.savings.filter((s) => !s.ventureId && s.kind !== "emergency");
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); } catch (e) { reportError(e); } };
  return (
    <div>
      <h4 className="eyebrow mb-2">Funding from your savings</h4>
      {f.capitalNeeded === 0 ? (
        <p className="text-[13.5px] text-ink-soft">List what it needs under “Capital needed” and the gap shows here.</p>
      ) : (
        <>
          <p className="text-[14px] text-ink">
            Needs <span className="font-semibold">{formatRupiah(f.capitalNeeded)}</span>. {f.linked.length === 0 ? "No saving is linked yet." : `${formatRupiah(f.saved)} saved so far.`}{" "}
            {f.gap > 0 ? <>Still missing <span className="font-semibold">{formatRupiah(f.gap)}</span>.</> : <span className="font-semibold text-ocean">Fully funded.</span>}
          </p>
          <div className="mt-2 h-[6px] overflow-hidden bg-line" role="progressbar" aria-valuenow={f.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${v.name} funding`}>
            <div className={cn("h-full", f.gap === 0 ? "bg-ocean" : "bg-tone")} style={{ width: `${f.pct}%` }} />
          </div>
        </>
      )}
      {f.linked.length > 0 ? (
        <ul className="mt-3 divide-y divide-line text-[13.5px]">
          {f.linked.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-1.5">
              <span className="min-w-0 truncate">{s.name} <span className="text-ink-soft">· {formatRupiah(s.savedAmount)} of {formatRupiah(s.targetAmount)}</span></span>
              <button type="button" onClick={() => void run(() => update("savings", s.id, { ventureId: undefined }))} className="shrink-0 text-[12.5px] text-ink-soft underline underline-offset-4 hover:text-rust" aria-label={`Unlink ${s.name} from ${v.name}`}>Unlink</button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {free.length > 0 ? (
          <Select aria-label={`Link a saving to ${v.name}`} value="" onChange={(e) => { const id = e.target.value; if (id) void run(() => update("savings", id, { ventureId: v.id })); }} className="w-56">
            <option value="">Link a saving…</option>
            {free.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        ) : null}
        <Button size="sm" onClick={() => void run(() => create("savings", { name: `${v.name} capital`, targetAmount: f.capitalNeeded, savedAmount: 0, ventureId: v.id }))}><Plus /> New saving for this</Button>
      </div>
    </div>
  );
}

function Capital({ v }: { v: Venture }) {
  const { update } = useData();
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const save = async (capital: Venture["capital"]) => { try { await update("ventures", v.id, { capital }); return true; } catch (e) { reportError(e); return false; } };
  const total = v.capital.reduce((n, c) => n + c.amount, 0);
  async function add() {
    if (!item.trim()) { toast.error("Write what the money is for."); return; }
    const n = amount.trim() === "" ? 0 : parseMoney(amount);
    if (n === null) { toast.error(`“${amount}” is not an amount. Try 5000000, 5.000.000 or 5jt.`); return; }
    if (await save([...v.capital, { id: newId(), item: item.trim(), amount: n }])) { setItem(""); setAmount(""); }
  }
  return (
    <div>
      <h4 className="eyebrow mb-2">Capital needed</h4>
      {v.capital.length === 0 ? <p className="text-[13.5px] text-ink-soft">Nothing listed yet. Equipment, licences, first stock, a month of running costs.</p> : (
        <ul>
          {v.capital.map((c) => (
            <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_8rem_2.25rem] items-center gap-1 border-t border-line">
              <Cell label={`Capital item`} value={c.item} onCommit={(t) => { if (!t.trim()) { toast.error("An item needs a name."); return false; } return save(v.capital.map((x) => (x.id === c.id ? { ...x, item: t.trim() } : x))); }} />
              <Cell label={`Amount for ${c.item}`} align="right" value={groupMoney(c.amount)} onCommit={(t) => { const n = parseMoney(t); if (n === null) { toast.error(`“${t}” is not an amount.`); return false; } return save(v.capital.map((x) => (x.id === c.id ? { ...x, amount: n } : x))); }} />
              <Button size="sm" variant="ghost" aria-label={`Remove ${c.item}`} className="hover:text-rust" onClick={() => void save(v.capital.filter((x) => x.id !== c.id))}><X /></Button>
            </li>
          ))}
          <li className="flex justify-between border-t border-ink pt-1.5 text-[14px] font-semibold"><span>Total</span><span className="tabular-nums">{formatRupiah(total)}</span></li>
        </ul>
      )}
      <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="mt-3 flex flex-wrap items-end gap-2">
        <div className="min-w-32 flex-1"><label htmlFor={`cap-${v.id}`} className="mb-1 block text-xs font-medium text-ink-soft">Item</label><Input id={`cap-${v.id}`} value={item} onChange={(e) => setItem(e.target.value)} placeholder="e.g. Camera" /></div>
        <div className="w-32"><label htmlFor={`capa-${v.id}`} className="mb-1 block text-xs font-medium text-ink-soft">Amount (Rp)</label><Input id={`capa-${v.id}`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 8jt" /></div>
        <Button type="submit"><Plus /> Add</Button>
      </form>
    </div>
  );
}

function Partners({ v }: { v: Venture }) {
  const { update } = useData();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const save = async (partners: Venture["partners"]) => { try { await update("ventures", v.id, { partners }); return true; } catch (e) { reportError(e); return false; } };
  async function add() {
    if (!name.trim()) { toast.error("Write the partner’s name."); return; }
    if (await save([...v.partners, { id: newId(), name: name.trim(), role: role.trim() || undefined }])) { setName(""); setRole(""); }
  }
  return (
    <div>
      <h4 className="eyebrow mb-2">Partners</h4>
      {v.partners.length === 0 ? <p className="text-[13.5px] text-ink-soft">Nobody yet. Add co-founders, mentors or suppliers you would work with.</p> : (
        <ul>
          {v.partners.map((p) => (
            <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.25rem] items-center gap-1 border-t border-line">
              <Cell label="Partner name" value={p.name} onCommit={(t) => { if (!t.trim()) { toast.error("A partner needs a name."); return false; } return save(v.partners.map((x) => (x.id === p.id ? { ...x, name: t.trim() } : x))); }} />
              <Cell label={`Role of ${p.name}`} value={p.role ?? ""} placeholder="Role" onCommit={(t) => save(v.partners.map((x) => (x.id === p.id ? { ...x, role: t.trim() || undefined } : x)))} />
              <Button size="sm" variant="ghost" aria-label={`Remove ${p.name}`} className="hover:text-rust" onClick={() => void save(v.partners.filter((x) => x.id !== p.id))}><X /></Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="mt-3 flex flex-wrap items-end gap-2">
        <div className="min-w-32 flex-1"><label htmlFor={`pn-${v.id}`} className="mb-1 block text-xs font-medium text-ink-soft">Name</label><Input id={`pn-${v.id}`} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="min-w-32 flex-1"><label htmlFor={`pr-${v.id}`} className="mb-1 block text-xs font-medium text-ink-soft">Role</label><Input id={`pr-${v.id}`} value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Designer" /></div>
        <Button type="submit"><Plus /> Add</Button>
      </form>
    </div>
  );
}

function VentureCard({ v, index }: { v: Venture; index: number }) {
  const { update, remove } = useData();
  const confirm = useConfirm();
  const save = async (patch: Partial<Venture>) => { try { await update("ventures", v.id, patch); return true; } catch (e) { reportError(e); return false; } };
  return (
    <Block variant={index % 2 ? "paper" : "folder"} title={v.name} eyebrow={v.stage} className={index % 2 ? "lg:ml-12" : "lg:mr-12"}
      controls={<Select aria-label={`Stage of ${v.name}`} value={v.stage} onChange={(e) => void save({ stage: e.target.value as Venture["stage"] })} className="h-8 w-auto text-[13px]">{VENTURE_STAGES.map((s) => <option key={s}>{s}</option>)}</Select>}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 lg:grid-cols-2">
        <div className="space-y-4 lg:col-span-2">
          <p className="-mb-3 text-xs font-medium text-ink-soft">Name</p>
          <Cell label="Venture name" value={v.name} onCommit={(t) => { if (!t.trim()) { toast.error("A venture needs a name."); return false; } return save({ name: t.trim() }); }} className="max-w-md font-medium" />
          <SavedText label="The idea" value={v.idea ?? ""} onSave={(t) => void save({ idea: t })} rows={2} placeholder="Who is it for, what do they get, why you?" />
        </div>
        <Capital v={v} />
        <Funding v={v} />
        <Partners v={v} />
        <div className="space-y-4">
          <div>
            <label htmlFor={`vd-${v.id}`} className="mb-1 block text-xs font-medium text-ink-soft">Aim to start by{v.targetDate ? ` (${formatDate(v.targetDate)})` : ""}</label>
            <Input id={`vd-${v.id}`} type="date" value={v.targetDate ?? ""} onChange={(e) => void save({ targetDate: e.target.value || undefined })} className="max-w-48" />
          </div>
          <SavedText label="Notes" value={v.notes ?? ""} onSave={(t) => void save({ notes: t })} rows={3} placeholder="Risks, what to test first, next step" />
        </div>
        <div className="lg:col-span-2">
          <Button variant="ghost" size="sm" className="hover:text-rust" onClick={async () => { if (await confirm({ title: `Delete “${v.name}”?`, body: "Its savings stay, they just stop pointing at it.", danger: true })) { try { await remove("ventures", v.id); } catch (e) { reportError(e); } } }}><Trash2 /> Delete venture</Button>
        </div>
      </div>
    </Block>
  );
}

export function VenturesTab() {
  const { tables } = useData();
  const list = [...tables.ventures].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return (
    <div className="space-y-12">
      {list.length === 0 ? (
        <div className="blk blk-paper lg:max-w-2xl"><EmptyState title="No venture ideas yet" body="Write an idea down, then list what it needs and who would join. Link a saving to see how far off the money is." /></div>
      ) : list.map((v, i) => <VentureCard key={v.id} v={v} index={i} />)}
      <AddVenture />
    </div>
  );
}
