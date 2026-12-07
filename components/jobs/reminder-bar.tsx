"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { useCapture } from "@/components/capture/capture-provider";
import { todayStr } from "@/lib/domain/dates";
import { describeReminder, remindersFor } from "@/lib/domain/reminders";
import { toneStyle } from "@/lib/palette";
import { useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

const TONE = { today: 5, urgent: 2, soon: 1 } as const;

/** Count for the nav badge. */
export function useReminderCount() {
  const { tables, status } = useData();
  return useMemo(() => (status === "ready" ? remindersFor(tables.opportunities, todayStr()).length : 0), [tables.opportunities, status]);
}

/** Deadlines in the next 3 days and follow-ups that are due. These show only inside the app; nothing is sent to your phone or email. */
export function ReminderBar({ className }: { className?: string }) {
  const { tables } = useData();
  const { openJob } = useCapture();
  const today = todayStr();
  const list = useMemo(() => remindersFor(tables.opportunities, today), [tables.opportunities, today]);
  if (list.length === 0) return null;

  return (
    <section aria-label="Reminders" className={cn("border-y border-ink py-3", className)}>
      <h2 className="serif mb-1 text-[18px] font-medium text-ink">Needs attention <span className="tabular-nums text-ink-soft">({list.length})</span></h2>
      <ul className="divide-y divide-line">
        {list.map((r) => (
          <li key={r.id} style={toneStyle(TONE[r.level])} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <span className="w-36 shrink-0 text-[12.5px] font-semibold text-tone-ink">{describeReminder(r)}</span>
            <span className="min-w-0 flex-1 text-[13px]"><span className="font-medium">{r.opp.title}</span> <span className="text-ink-soft">· {r.opp.organization}</span></span>
            <Button size="sm" variant="ghost" onClick={() => openJob(r.opp)}>Open</Button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-ink-soft">Shown here only. The app does not send notifications to your phone or email.</p>
    </section>
  );
}
