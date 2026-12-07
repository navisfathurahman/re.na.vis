"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/confirm";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { Cell } from "@/components/ui/inline-edit";
import { Block, EmptyState } from "@/components/ui/surface";
import { cashflowSummary, expenseByCategory, monthlyAmount } from "@/lib/domain/finance";
import { groupMoney, formatRupiah, parseMoney } from "@/lib/domain/money";
import type { Cashflow } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

const NOT_AMOUNT = (raw: string) => `“${raw}” is not an amount. Try 5000000, 5.000.000 or 5jt.`;

function Line({ c }: { c: Cashflow }) {
  const { update, remove } = useData();
  const confirm = useConfirm();
  const save = async (patch: Partial<Cashflow>) => { try { await update("cashflows", c.id, patch); return true; } catch (e) { reportError(e); return false; } };
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0 border-t border-line py-1.5 sm:grid-cols-[minmax(0,1.3fr)_6.5rem_6rem_minmax(0,1fr)_2.25rem]">
      <Cell label={`Name of ${c.kind} line`} value={c.name} onCommit={(v) => { if (!v.trim()) { toast.error("A line needs a name."); return false; } return save({ name: v.trim() }); }} />
      <Cell label={`Amount for ${c.name}`} align="right" value={groupMoney(c.amount)} onCommit={(v) => { const n = parseMoney(v); if (n === null) { toast.error(NOT_AMOUNT(v)); return false; } return save({ amount: n }); }} className="col-start-1 sm:col-start-auto" />
      <Select aria-label={`How often ${c.name} comes`} value={c.period} onChange={(e) => void save({ period: e.target.value as Cashflow["period"] })} className="h-9 border-transparent bg-transparent text-[13px] hover:border-control"><option value="month">monthly</option><option value="year">yearly</option></Select>
      <Cell label={`Category of ${c.name}`} value={c.category ?? ""} placeholder="Category" onCommit={(v) => void save({ category: v })} className="hidden sm:block" />
      <Button size="sm" variant="ghost" aria-label={`Delete ${c.name}`} className="row-start-1 col-start-2 hover:text-rust sm:row-start-auto sm:col-start-auto" onClick={async () => { if (await confirm({ title: `Delete “${c.name}”?` })) { try { await remove("cashflows", c.id); } catch (e) { reportError(e); } } }}><Trash2 /></Button>
    </li>
  );
}

function AddLine({ kind }: { kind: Cashflow["kind"] }) {
  const { create } = useData();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [period, setPeriod] = useState<"month" | "year">("month");
  async function add() {
    if (!name.trim()) { toast.error(kind === "income" ? "Write where the money comes from." : "Write what the money goes to."); return; }
    const n = amount.trim() === "" ? 0 : parseMoney(amount);
    if (n === null) { toast.error(NOT_AMOUNT(amount)); return; }
    try { await create("cashflows", { name, kind, amount: n, period }); setName(""); setAmount(""); } catch (e) { reportError(e); }
  }
  const id = `cf-${kind}`;
  return (
    <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="mt-3 flex flex-wrap items-end gap-2 border-t border-ink pt-3">
      <div className="min-w-40 flex-1">
        <label htmlFor={`${id}-name`} className="mb-1 block text-xs font-medium text-ink-soft">{kind === "income" ? "Income from" : "Expense for"}</label>
        <Input id={`${id}-name`} placeholder={kind === "income" ? "e.g. Salary, freelance" : "e.g. Rent, food, transport"} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="w-36">
        <label htmlFor={`${id}-amt`} className="mb-1 block text-xs font-medium text-ink-soft">Amount (Rp)</label>
        <Input id={`${id}-amt`} inputMode="decimal" placeholder="e.g. 5jt" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div>
        <label htmlFor={`${id}-per`} className="mb-1 block text-xs font-medium text-ink-soft">Every</label>
        <Select id={`${id}-per`} value={period} onChange={(e) => setPeriod(e.target.value as "month" | "year")}><option value="month">month</option><option value="year">year</option></Select>
      </div>
      <Button type="submit" variant="primary"><Plus /> Add</Button>
    </form>
  );
}

function Lines({ kind, items }: { kind: Cashflow["kind"]; items: Cashflow[] }) {
  const total = Math.round(items.reduce((n, c) => n + monthlyAmount(c), 0));
  return (
    <>
      {items.length === 0 ? (
        <EmptyState title={kind === "income" ? "No income entered" : "No expenses entered"} body={kind === "income" ? "Add what comes in, such as salary or freelance work." : "Add what goes out each month, such as rent, food and transport."} />
      ) : (
        <ul aria-label={kind === "income" ? "Income lines" : "Expense lines"}>
          {items.map((c) => <Line key={c.id} c={c} />)}
          <li className="flex justify-between border-t border-ink pt-2 text-[14px] font-semibold"><span>Per month</span><span className="tabular-nums">{formatRupiah(total)}</span></li>
        </ul>
      )}
      <AddLine kind={kind} />
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "bad" }) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className={cn("display mt-1 text-[1.7rem] font-medium tabular-nums leading-none", tone === "bad" && "text-rust")}>{value}</dd>
    </div>
  );
}

export function CashflowTab() {
  const { tables } = useData();
  const items = [...tables.cashflows].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const income = items.filter((c) => c.kind === "income");
  const expense = items.filter((c) => c.kind === "expense");
  const sum = cashflowSummary(items);
  const cats = expenseByCategory(items);
  const max = Math.max(1, ...cats.map((c) => c.monthly));
  return (
    <>
      {items.length > 0 ? (
        <dl className="mb-10 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5 sm:grid-cols-4">
          <Stat label="Income a month" value={formatRupiah(sum.income)} />
          <Stat label="Expenses a month" value={formatRupiah(sum.expense)} />
          <Stat label={sum.net < 0 ? "Short each month" : "Left each month"} value={formatRupiah(Math.abs(sum.net))} tone={sum.net < 0 ? "bad" : undefined} />
          <Stat label="Share you keep" value={sum.savingsRate === null ? "No income yet" : `${sum.savingsRate}%`} />
        </dl>
      ) : null}
      <div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-12">
        <Block variant="paper" title="Income" note="Yearly amounts are shown as a monthly share in the totals." className="lg:col-span-6"><Lines kind="income" items={income} /></Block>
        <Block variant="plate" title="Expenses" className="lg:col-span-6 lg:mt-10"><Lines kind="expense" items={expense} /></Block>
      </div>
      {cats.length > 0 ? (
        <Block variant="open" title="Where the money goes" eyebrow="Expenses by category" note="Give an expense a category and it is grouped here." className="mt-12 lg:max-w-3xl">
          <ul className="space-y-2.5">
            {cats.map((c) => (
              <li key={c.category} className="grid grid-cols-[8rem_minmax(0,1fr)_8rem] items-center gap-3 text-[13.5px] sm:grid-cols-[10rem_minmax(0,1fr)_9rem]">
                <span className="truncate">{c.category}</span>
                <span className="h-[6px] bg-line" aria-hidden><span className="block h-full bg-tone" style={{ width: `${Math.round((c.monthly / max) * 100)}%` }} /></span>
                <span className="text-right tabular-nums text-ink-soft">{formatRupiah(c.monthly)}<span className="sr-only"> a month</span></span>
              </li>
            ))}
          </ul>
        </Block>
      ) : null}
    </>
  );
}
