"use client";

import { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/confirm";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { Cell } from "@/components/ui/inline-edit";
import { Block, EmptyState } from "@/components/ui/surface";
import { cashflowSummary, emergencyFund } from "@/lib/domain/finance";
import { groupMoney, formatRupiah, parseMoney } from "@/lib/domain/money";
import type { Saving } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

function Row({ s, index }: { s: Saving; index: number }) {
  const { update, remove, tables } = useData();
  const confirm = useConfirm();
  const pct = s.targetAmount > 0 ? Math.min(100, Math.round((s.savedAmount / s.targetAmount) * 100)) : 0;
  const reached = s.targetAmount > 0 && s.savedAmount >= s.targetAmount;
  const venture = s.ventureId ? tables.ventures.find((v) => v.id === s.ventureId) : undefined;
  const save = async (patch: Partial<Saving>) => { try { await update("savings", s.id, patch); return true; } catch (e) { reportError(e); return false; } };
  const money = (field: "targetAmount" | "savedAmount") => async (raw: string) => {
    const n = parseMoney(raw);
    if (n === null) { toast.error(`“${raw}” is not an amount. Try 5000000, 5.000.000 or 5jt.`); return false; }
    return save({ [field]: n });
  };
  return (
    <tr className="border-t border-line">
      <td className="w-8 pl-3 text-xs text-ink-soft">{index + 1}</td>
      <td className="min-w-48">
        <Cell label={`Saving goal ${index + 1}`} value={s.name} onCommit={(v) => { if (!v.trim()) { toast.error("A goal needs a name."); return false; } return save({ name: v.trim() }); }} />
        {s.kind === "emergency" || venture ? <p className="px-2 pb-1 text-[12px] text-ink-soft">{[s.kind === "emergency" ? "Counts as your emergency fund" : null, venture ? `For ${venture.name}` : null].filter(Boolean).join(" · ")}</p> : null}
      </td>
      <td className="w-40"><Cell label={`Target amount for ${s.name}`} align="right" value={groupMoney(s.targetAmount)} onCommit={money("targetAmount")} /></td>
      <td className="w-40"><Cell label={`Saved so far for ${s.name}`} align="right" value={groupMoney(s.savedAmount)} onCommit={money("savedAmount")} /></td>
      <td className="w-36 px-2 text-right text-[13px] tabular-nums text-ink-soft">{reached ? "Reached" : groupMoney(Math.max(0, s.targetAmount - s.savedAmount))}</td>
      <td className="w-40 px-2">
        <div className="flex items-center gap-2">
          <div className="h-[3px] flex-1 overflow-hidden bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${s.name} progress`}>
            <div className={cn("h-full", reached ? "bg-ocean" : "bg-tone")} style={{ width: `${pct}%` }} />
          </div>
          <span className="w-9 text-right text-xs tabular-nums text-ink-soft">{reached ? <Check className="ml-auto size-3.5 text-ocean" aria-label="Reached" /> : `${pct}%`}</span>
        </div>
      </td>
      <td className="w-44"><Cell label={`Target date for ${s.name}`} type="date" value={s.targetDate ?? ""} onCommit={(v) => void save({ targetDate: v || undefined })} /></td>
      <td className="w-10 pr-2">
        <Button size="sm" variant="ghost" aria-label={`Delete ${s.name}`} className="hover:text-rust" onClick={async () => { if (await confirm({ title: `Delete “${s.name}”?` })) { try { await remove("savings", s.id); } catch (e) { reportError(e); } } }}><Trash2 /></Button>
      </td>
    </tr>
  );
}

function AddRow() {
  const { create } = useData();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  async function add() {
    if (!name.trim()) { toast.error("Write what you are saving for."); return; }
    const t = target.trim() === "" ? 0 : parseMoney(target);
    if (t === null) { toast.error(`“${target}” is not an amount. Try 5000000, 5.000.000 or 5jt.`); return; }
    try { await create("savings", { name, targetAmount: t, savedAmount: 0 }); setName(""); setTarget(""); } catch (e) { reportError(e); }
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex flex-wrap items-end gap-2 border-t border-line py-4">
      <div className="min-w-48 flex-1">
        <label htmlFor="sv-name" className="mb-1 block text-xs font-medium text-ink-soft">Saving for</label>
        <Input id="sv-name" placeholder="e.g. Laptop, S2 tuition, venture equipment" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="w-44">
        <label htmlFor="sv-target" className="mb-1 block text-xs font-medium text-ink-soft">Target (Rp)</label>
        <Input id="sv-target" inputMode="decimal" placeholder="e.g. 15jt or 15.000.000" value={target} onChange={(e) => setTarget(e.target.value)} />
      </div>
      <Button type="submit" variant="primary"><Plus /> Add goal</Button>
    </form>
  );
}

/** The emergency fund: target = monthly expenses x months you choose, saved = the savings row marked as emergency. */
function EmergencyBlock() {
  const { tables, settings, create, update, updateSettings } = useData();
  const monthly = cashflowSummary(tables.cashflows).expense;
  const fundRow = tables.savings.find((s) => s.kind === "emergency");
  const fund = emergencyFund(monthly, settings.emergencyMonths, fundRow);
  const others = tables.savings.filter((s) => s.kind !== "emergency");
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); } catch (e) { reportError(e); } };

  return (
    <Block variant="plate" title="Emergency fund" eyebrow="Safety first" note="Money set aside so a bad month does not become a debt." className="mb-10 lg:max-w-3xl">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <label htmlFor="em-months" className="mb-1 block text-xs font-medium text-ink-soft">Months of expenses to cover</label>
          <Select id="em-months" value={String(settings.emergencyMonths)} onChange={(e) => void run(() => updateSettings({ emergencyMonths: Number(e.target.value) }))} className="w-28">
            {[3, 6, 9, 12, 18, 24].map((m) => <option key={m} value={m}>{m} months</option>)}
          </Select>
        </div>
        <p className="max-w-sm pb-2 text-[13px] text-ink-soft">You choose the number. Many people aim for three to six months, more if income is irregular.</p>
      </div>

      {monthly === 0 ? (
        <p className="mt-4 text-[14px] text-ink">No monthly expenses entered yet, so there is no target to work out. Add them in Income &amp; expenses.</p>
      ) : (
        <p className="mt-4 text-[14px] text-ink">
          Your expenses come to {formatRupiah(monthly)} a month, so {fund.months} months is a target of <span className="font-semibold">{formatRupiah(fund.target)}</span>.
        </p>
      )}

      {fundRow ? (
        <div className="mt-3 space-y-2">
          <div className="h-[6px] overflow-hidden bg-line" role="progressbar" aria-valuenow={fund.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Emergency fund progress">
            <div className="h-full bg-tone" style={{ width: `${fund.pct}%` }} />
          </div>
          <p className="text-[13.5px] text-ink-soft">
            {formatRupiah(fund.saved)} saved{fund.monthsCovered !== null ? `, which covers ${fund.monthsCovered} ${fund.monthsCovered === 1 ? "month" : "months"} of expenses` : ""}{monthly > 0 ? ` (${fund.pct}% of the target)` : ""}.
          </p>
          {fund.target > 0 && fundRow.targetAmount !== fund.target ? (
            <Button size="sm" onClick={() => void run(() => update("savings", fundRow.id, { targetAmount: fund.target }))}>Set the row’s target to {formatRupiah(fund.target)}</Button>
          ) : null}
          <p className="text-[12.5px] text-ink-soft">Update how much is saved in the table below, on the row called “{fundRow.name}”.</p>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <Button variant="primary" onClick={() => void run(() => create("savings", { name: "Emergency fund", kind: "emergency", targetAmount: fund.target, savedAmount: 0 }))}><Plus /> Start an emergency fund</Button>
          {others.length > 0 ? (
            <Select aria-label="Use an existing saving as the emergency fund" value="" onChange={(e) => { const id = e.target.value; if (id) void run(() => update("savings", id, { kind: "emergency" })); }} className="w-64">
              <option value="">Or use one you already have…</option>
              {others.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          ) : null}
        </div>
      )}
    </Block>
  );
}

export function SavingsTab() {
  const { tables } = useData();
  const rows = [...tables.savings].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const target = rows.reduce((n, r) => n + r.targetAmount, 0);
  const saved = rows.reduce((n, r) => n + r.savedAmount, 0);
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  return (
    <>
      <EmergencyBlock />
      <div className="blk blk-paper !p-0 overflow-hidden">
        {rows.length === 0 ? (
          <div className="py-5"><EmptyState title="No savings goals yet" body="Add the first one below, for example what you are saving for and how much it needs." /></div>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <caption className="sr-only">Savings goals. Click any cell to change it; it saves when you leave the cell.</caption>
              <thead>
                <tr className="text-xs text-ink-soft">
                  <th className="w-8 py-2.5 pl-3 font-medium">#</th>
                  <th className="px-2 font-medium">Saving for</th>
                  <th className="px-2 text-right font-medium">Target (Rp)</th>
                  <th className="px-2 text-right font-medium">Saved (Rp)</th>
                  <th className="px-2 text-right font-medium">Remaining (Rp)</th>
                  <th className="px-2 font-medium">Progress</th>
                  <th className="px-2 font-medium">Target date</th>
                  <th className="w-10"><span className="sr-only">Delete</span></th>
                </tr>
              </thead>
              <tbody>{rows.map((s, i) => <Row key={s.id} s={s} index={i} />)}</tbody>
              <tfoot>
                <tr className="border-t border-ink text-[14px] font-semibold">
                  <td />
                  <td className="px-4 py-2.5">Total</td>
                  <td className="px-4 text-right tabular-nums">{groupMoney(target)}</td>
                  <td className="px-4 text-right tabular-nums">{groupMoney(saved)}</td>
                  <td className="px-4 text-right tabular-nums">{groupMoney(Math.max(0, target - saved))}</td>
                  <td className="px-2 text-xs tabular-nums text-ink-soft">{pct}%</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <AddRow />
      </div>
      {rows.length > 0 ? <p className="blk blk-plate mt-8 max-w-md text-[14px] text-ink lg:ml-auto">Altogether you have saved {formatRupiah(saved)} of {formatRupiah(target)}.</p> : null}
    </>
  );
}
