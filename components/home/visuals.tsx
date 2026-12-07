"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { useMemo } from "react";
import { Block } from "@/components/ui/surface";
import { AWAITING_REPLY_STATUSES, PRE_APPLICATION_STATUSES } from "@/lib/domain/constants";
import { daysUntil, todayStr } from "@/lib/domain/dates";
import { weekDays, weekStart } from "@/lib/domain/weekly";
import { useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

/* ── This week, seven days, counted from what is saved ───────────────────── */
/** Seven days with a mark for each thing that falls on them: diamond = application deadline, circle = follow-up. */
export function WeekRibbon() {
  const { tables } = useData();
  const today = todayStr();
  const days = weekDays(weekStart(today));
  const byDay = useMemo(() => {
    const m: Record<string, { deadlines: number; followUps: number }> = {};
    for (const d of days) m[d] = { deadlines: 0, followUps: 0 };
    for (const o of tables.opportunities) {
      if (o.archived) continue;
      if (o.deadline && m[o.deadline] && (PRE_APPLICATION_STATUSES as readonly string[]).includes(o.status)) m[o.deadline]!.deadlines++;
      if (o.followUpDate && m[o.followUpDate] && (AWAITING_REPLY_STATUSES as readonly string[]).includes(o.status)) m[o.followUpDate]!.followUps++;
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tables.opportunities, today]);
  const anything = days.some((d) => byDay[d]!.deadlines + byDay[d]!.followUps > 0);

  return (
    <Block variant="open" title="This week" href="/opportunities" hrefLabel="Open opportunities">
      <ol className="grid grid-cols-7 items-start gap-1.5 sm:gap-2" aria-label="This week">
        {days.map((d) => {
          const c = byDay[d]!;
          const isToday = d === today;
          const weekend = [0, 6].includes(parseISO(d).getDay());
          const parts = [c.deadlines && `${c.deadlines} ${c.deadlines === 1 ? "deadline" : "deadlines"}`, c.followUps && `${c.followUps} ${c.followUps === 1 ? "follow-up" : "follow-ups"}`].filter(Boolean);
          const label = `${format(parseISO(d), "EEEE d MMMM")}${isToday ? ", today" : ""}: ${parts.length ? parts.join(", ") : "nothing planned"}`;
          return (
            <li key={d} data-day={d} className={cn(isToday && "md:-mt-3")}>
              <Link
                href="/opportunities"
                aria-label={label}
                aria-current={isToday ? "date" : undefined}
                className={cn(
                  "block min-h-[6.25rem] rounded-[4px] px-1.5 pb-3 pt-2 transition-colors sm:px-3 sm:pt-2.5",
                  isToday ? "on-soft bg-tone-soft md:min-h-[8.25rem] md:rounded-[4px_22px_4px_4px]" : weekend ? "on-soft bg-sunken/70 hover:bg-sunken" : "border border-line-strong bg-surface hover:border-ink",
                )}
              >
                <span className="block text-[11px] font-medium text-ink-soft sm:text-[12px]">{format(parseISO(d), "EEE")}</span>
                <span className="display block text-[24px] tabular-nums text-ink sm:text-[34px]">{format(parseISO(d), "d")}</span>
                <span className="mt-2 flex flex-wrap gap-1" aria-hidden>
                  {Array.from({ length: Math.min(c.deadlines, 4) }, (_, i) => <i key={`d${i}`} className="size-2 rotate-45 border-[1.5px] border-ink bg-tone" />)}
                  {Array.from({ length: Math.min(c.followUps, 4) }, (_, i) => <i key={`f${i}`} className="size-2 rounded-full border-[1.5px] border-ink" />)}
                </span>
                {isToday ? <span className="mt-2 block text-[11px] font-semibold text-ink">Today</span> : null}
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-ink-soft" aria-hidden={!anything}>
        <span className="inline-flex items-center gap-1.5"><i className="size-2 rotate-45 border-[1.5px] border-ink bg-tone" /> deadline</span>
        <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full border-[1.5px] border-ink" /> follow-up</span>
        {anything ? null : <span>Nothing is dated this week yet.</span>}
      </p>
    </Block>
  );
}

/* ── Pipeline as a path with one stop per stage ─────────────────────────── */
/** One stop per stage; the stop grows with how many applications sit there. Empty stages stay as hollow rings, so the path is visible before anything is saved. */
export function PipelineTrack({ counts }: { counts: { stage: string; count: number }[] }) {
  const total = counts.reduce((n, c) => n + c.count, 0);
  return (
    <div className="relative" role="group" aria-label={`Application pipeline: ${total} active`}>
      <span className="absolute left-[7%] right-[7%] top-[26px] hidden h-[2px] bg-line-strong lg:block" aria-hidden />
      <ol className="relative grid grid-cols-4 gap-x-1 gap-y-5 lg:grid-cols-7">
        {counts.map(({ stage, count }) => {
          const d = count === 0 ? 14 : Math.round(Math.min(52, 20 + Math.sqrt(count) * 13));
          return (
            <li key={stage} className="flex min-w-0 flex-col items-center text-center">
              <span className="flex h-[52px] items-center justify-center" aria-hidden>
                <i
                  className={cn("block rounded-full border-[1.5px]", count === 0 ? "border-control bg-surface" : "border-ink bg-tone")}
                  style={{ width: d, height: d }}
                />
              </span>
              <span className={cn("display mt-1 text-[26px] tabular-nums", count === 0 ? "text-ink-faint" : "text-ink")}>{count}</span>
              <span className="text-[11px] leading-tight text-ink-soft">{stage}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ── Next 30 days on one line ───────────────────────────────────────────── */
const SPAN = 30;
/** A thirty-day axis from today. Dates sit where they fall; anything later stays in the list below. Overdue dates stack at the left edge. */
export function DeadlineLine({ dates }: { dates: { date: string; title: string }[] }) {
  const shown = dates.filter((d) => daysUntil(d.date) <= SPAN);
  const ticks = [{ n: 0, t: "today" }, { n: 7, t: "1 wk" }, { n: 14, t: "2 wk" }, { n: 21, t: "3 wk" }, { n: 30, t: "30 d" }];
  const pos = (n: number) => `${(Math.min(SPAN, Math.max(0, n)) / SPAN) * 100}%`;
  return (
    <div role="img" aria-label={`Next 30 days: ${shown.length ? `${shown.length} ${shown.length === 1 ? "date" : "dates"} on the line` : "nothing on the line"}`} className="mb-4 mt-1 select-none">
      <div className="relative mx-2 h-12">
        <span className="absolute inset-x-0 top-[22px] h-[2px] bg-control" aria-hidden />
        {ticks.map((t) => <span key={t.n} className="absolute top-[18px] h-[10px] w-[2px] -translate-x-1/2 bg-control" style={{ left: pos(t.n) }} aria-hidden />)}
        <span className="absolute top-[14px] size-[18px] -translate-x-1/2 rounded-full border-[1.5px] border-ink bg-surface" style={{ left: pos(0) }} aria-hidden />
        {shown.map((d, i) => {
          const n = daysUntil(d.date);
          return (
            <span key={`${d.date}${i}`} className="absolute top-[14px] -translate-x-1/2" style={{ left: pos(n) }} title={`${d.title}, ${format(parseISO(d.date), "d MMM")}`} aria-hidden>
              <i className={cn("block size-[18px] rotate-45 border-[1.5px] border-ink", n < 0 ? "bg-rust" : "bg-tone")} />
            </span>
          );
        })}
      </div>
      <div className="relative mx-2 h-4 text-[11px] text-ink-soft" aria-hidden>
        {ticks.map((t, i) => (
          <span key={t.n} className={cn("absolute whitespace-nowrap", i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: pos(t.n) }}>{t.t}</span>
        ))}
      </div>
    </div>
  );
}

/* ── Proficiency as five dots: filled = now, ring = target ──────────────── */
export function ProfDots({ current, target, name }: { current?: number | null; target?: number | null; name: string }) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`${name}: level ${current ?? 0} of 5${target ? `, aiming for ${target}` : ""}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={cn("block size-2.5 rounded-full border-[1.5px] border-ink", current && n <= current ? "bg-ink" : target && n <= target ? "bg-tone" : "bg-transparent")} />
      ))}
    </span>
  );
}
