"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TabBar } from "@/components/ui/tab-bar";
import { CashflowTab } from "@/components/finance/cashflow-tab";
import { SavingsTab } from "@/components/finance/savings-tab";
import { VenturesTab } from "@/components/finance/ventures-tab";

const TABS = [["savings", "Savings & emergency fund"], ["cashflow", "Income & expenses"], ["ventures", "Ventures"]] as const;

export default function FinancePage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("savings");
  return (
    <>
      <PageHeader eyebrow="Finance & Venture" title="Money and ventures" intro="What you earn and spend, what you are saving for, and what a venture would need. Everything here is typed in by you, nothing is estimated." />
      <TabBar value={tab} onChange={setTab} items={TABS} label="Finance sections" />
      {tab === "cashflow" ? <CashflowTab /> : tab === "ventures" ? <VenturesTab /> : <SavingsTab />}
    </>
  );
}
