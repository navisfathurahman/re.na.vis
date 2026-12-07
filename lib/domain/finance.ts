import type { Cashflow, Saving, Venture } from "./schemas";

/** The monthly value of a line: yearly amounts are spread over twelve months. */
export const monthlyAmount = (c: Pick<Cashflow, "amount" | "period">) => (c.period === "year" ? c.amount / 12 : c.amount);

export type CashflowSummary = {
  income: number;
  expense: number;
  /** Income minus expenses per month. Can be negative. */
  net: number;
  /** net / income, as a whole percent. null while there is no income to compare with. */
  savingsRate: number | null;
};

export function cashflowSummary(items: Cashflow[]): CashflowSummary {
  const sum = (kind: Cashflow["kind"]) => items.filter((c) => c.kind === kind).reduce((n, c) => n + monthlyAmount(c), 0);
  const income = Math.round(sum("income"));
  const expense = Math.round(sum("expense"));
  return { income, expense, net: income - expense, savingsRate: income > 0 ? Math.round(((income - expense) / income) * 100) : null };
}

/** Expense lines grouped by their category (uncategorised ones last), biggest first. */
export function expenseByCategory(items: Cashflow[]): { category: string; monthly: number }[] {
  const m = new Map<string, number>();
  for (const c of items) if (c.kind === "expense") m.set(c.category || "Uncategorised", (m.get(c.category || "Uncategorised") ?? 0) + monthlyAmount(c));
  return [...m.entries()].map(([category, monthly]) => ({ category, monthly: Math.round(monthly) })).sort((a, b) => (a.category === "Uncategorised" ? 1 : b.category === "Uncategorised" ? -1 : b.monthly - a.monthly));
}

export type EmergencyFund = {
  months: number;
  /** Monthly expenses times the months you chose. */
  target: number;
  saved: number;
  /** How many months of expenses the saved amount covers. null while no expenses are entered. */
  monthsCovered: number | null;
  pct: number;
};

/** `fund` is the savings row marked as the emergency fund, if there is one. */
export function emergencyFund(monthlyExpense: number, months: number, fund: Saving | undefined): EmergencyFund {
  const target = Math.round(monthlyExpense * months);
  const saved = fund?.savedAmount ?? 0;
  return {
    months,
    target,
    saved,
    monthsCovered: monthlyExpense > 0 ? Math.round((saved / monthlyExpense) * 10) / 10 : null,
    pct: target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0,
  };
}

export type VentureFunding = {
  capitalNeeded: number;
  /** Saved so far in the savings rows pointed at this venture. */
  saved: number;
  /** Target amounts of those savings rows. */
  planned: number;
  /** What is still missing from savings: needed minus saved, never below zero. */
  gap: number;
  pct: number;
  linked: Saving[];
};

export function ventureFunding(v: Pick<Venture, "id" | "capital">, savings: Saving[]): VentureFunding {
  const linked = savings.filter((s) => s.ventureId === v.id);
  const capitalNeeded = v.capital.reduce((n, c) => n + c.amount, 0);
  const saved = linked.reduce((n, s) => n + s.savedAmount, 0);
  const planned = linked.reduce((n, s) => n + s.targetAmount, 0);
  return { capitalNeeded, saved, planned, gap: Math.max(0, capitalNeeded - saved), pct: capitalNeeded > 0 ? Math.min(100, Math.round((saved / capitalNeeded) * 100)) : 0, linked };
}
