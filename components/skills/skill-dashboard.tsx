"use client";

import { useMemo, useState } from "react";
import { addDays, format, parseISO } from "date-fns";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/surface";
import { blocksText } from "@/lib/domain/blocks";
import { SKILL_CATEGORIES } from "@/lib/domain/constants";
import { formatDate, toDateStr, todayStr } from "@/lib/domain/dates";
import type { Skill } from "@/lib/domain/schemas";
import { currentStreak, formatMinutes, needsAttention, recentDays, totalMinutes } from "@/lib/domain/skill-stats";
import { useData } from "@/lib/data/provider";
import { SkillIcon } from "./skill-icon";
import { cn } from "@/lib/utils";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="lg:pl-6 lg:first:pl-0">
      <p className="flex items-baseline gap-2"><span className="display text-[40px] tabular-nums text-ink">{value}</span><span className="text-[14px] font-medium text-ink">{label}</span></p>
      {sub ? <p className="text-[12.5px] text-ink-soft">{sub}</p> : null}
    </div>
  );
}

/** Tracking view: what you did today, how steady you have been, and which skills are being neglected. */
export function SkillDashboard({ onOpen }: { onOpen: (skill: Skill, date?: string) => void }) {
  const { tables } = useData();
  const today = todayStr();
  const [pick, setPick] = useState("");
  const skillById = useMemo(() => new Map(tables.skills.map((s) => [s.id, s])), [tables.skills]);
  const logs = useMemo(() => tables.skillLogs.filter((l) => skillById.has(l.skillId)), [tables.skillLogs, skillById]);

  const todays = logs.filter((l) => l.date === today);
  const weekStart = toDateStr(addDays(parseISO(today), -6));
  const week = logs.filter((l) => l.date >= weekStart);
  const bars = recentDays(logs, today, 14);
  const peak = Math.max(1, ...bars.map((b) => (b.minutes > 0 ? b.minutes : b.entries * 20)));
  const streak = currentStreak(logs, today);
  const attention = needsAttention(tables.skills, logs, today).slice(0, 5);
  const monthStart = toDateStr(addDays(parseISO(today), -29));
  const balance = SKILL_CATEGORIES.map((c) => ({ c, n: logs.filter((l) => l.date >= monthStart && skillById.get(l.skillId)?.category === c).length }));
  const balanceMax = Math.max(1, ...balance.map((b) => b.n));
  const chosen = skillById.get(pick) ?? tables.skills[0];

  if (tables.skills.length === 0) {
    return <div className="mb-5 border-y border-line py-4"><EmptyState title="Nothing to track yet" body="Add your first skill below. Then every skill gets its own journey calendar, and this dashboard fills up as you write entries." /></div>;
  }

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-2 items-start gap-x-8 gap-y-5 lg:grid-cols-4 lg:[&>*:nth-child(2)]:mt-6 lg:[&>*:nth-child(4)]:mt-9">
        <Stat label="today" value={String(todays.length)} sub={todays.length ? `${todays.length === 1 ? "entry" : "entries"} written` : "nothing logged yet"} />
        <Stat label="this week" value={String(week.length)} sub={totalMinutes(week) ? formatMinutes(totalMinutes(week)) : "entries in the last 7 days"} />
        <Stat label={streak === 1 ? "day streak" : "days streak"} value={String(streak)} sub={streak ? "days in a row" : "log something today"} />
        <Stat label="skills" value={String(tables.skills.length)} sub={`${new Set(logs.map((l) => l.skillId)).size} with a journey`} />
      </div>

      <div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-12">
        <section className="blk blk-paper lg:col-span-7">
          <header className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow !text-tone-ink">Today · {format(parseISO(today), "EEE d MMM")}</p>
              <h2 className="serif text-[22px] font-medium leading-tight">What I did today</h2>
            </div>
            <div className="flex items-center gap-2">
              <select aria-label="Skill to log" value={chosen?.id ?? ""} onChange={(e) => setPick(e.target.value)} className="h-8 max-w-40 rounded-[4px] border border-control bg-transparent px-2 text-[13px]">
                {tables.skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <Button size="sm" variant="primary" disabled={!chosen} onClick={() => chosen && onOpen(chosen, today)}><Plus /> Log</Button>
            </div>
          </header>
          {todays.length === 0 ? (
            <EmptyState title="Nothing logged today" body="Pick a skill above and press Log to write what you practised, read or learned." />
          ) : (
            <ul className="divide-y divide-line">
              {todays.map((l) => {
                const s = skillById.get(l.skillId)!;
                return (
                  <li key={l.id}>
                    <button type="button" onClick={() => onOpen(s, today)} className="flex w-full items-start gap-3 py-3 text-left hover:bg-sunken/60">
                      <SkillIcon name={s.name} icon={s.icon} image={s.image} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium">{s.name}</span>
                        <span className="line-clamp-2 text-[12.5px] text-ink-soft">{blocksText(l.blocks) || (l.attachments.length ? `${l.attachments.length} file(s) attached` : "No text")}</span>
                      </span>
                      {l.minutes ? <span className="shrink-0 text-xs tabular-nums text-ink-soft">{formatMinutes(l.minutes)}</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="blk blk-plate lg:col-span-5 lg:mt-12">
          <div>
            <h2 className="serif mb-3 text-[22px] font-medium leading-tight">Last 14 days</h2>
            <div className="flex h-24 items-end gap-1" role="img" aria-label={`Activity over the last 14 days: ${bars.filter((b) => b.entries).length} active days`}>
              {bars.map((b) => {
                const v = b.minutes > 0 ? b.minutes : b.entries * 20;
                return (
                  <div key={b.date} className="flex h-full flex-1 flex-col justify-end" title={`${formatDate(b.date)}: ${b.entries} ${b.entries === 1 ? "entry" : "entries"}${b.minutes ? `, ${formatMinutes(b.minutes)}` : ""}`}>
                    <div className={cn("w-full", b.entries ? (b.date === today ? "bg-ink" : "bg-tone") : "bg-line")} style={{ height: `${b.entries ? Math.max(12, (v / peak) * 100) : 4}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="mt-1 flex justify-between text-xs text-ink-soft"><span>{format(parseISO(bars[0]!.date), "d MMM")}</span><span>today</span></div>

            <p className="eyebrow mb-1.5 mt-5 !text-ink">Balance, last 30 days</p>
            <ul className="space-y-1.5">
              {balance.map(({ c, n }) => (
                <li key={c} className="flex items-center gap-2 text-[12.5px]">
                  <span className="w-20 shrink-0 text-ink-soft">{c}</span>
                  <span className="h-[3px] flex-1 bg-line"><span className="block h-full bg-tone" style={{ width: `${(n / balanceMax) * 100}%` }} /></span>
                  <span className="w-5 text-right tabular-nums text-ink-soft">{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {attention.length > 0 ? (
        <section className="blk blk-slot max-w-2xl lg:ml-14">
          <h2 className="serif mb-0.5 text-[20px] font-medium">Needs attention</h2>
          <p className="mb-2 text-[12.5px] text-ink-soft">Skills you want to build, with no entry for 14 days.</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
            {attention.map(({ skill, last }) => (
              <li key={skill.id}>
                <button type="button" onClick={() => onOpen(skill, today)} className="text-[13.5px] underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                  {skill.icon ? `${skill.icon} ` : ""}{skill.name} <span className="text-ink-soft">({last ? `last ${formatDate(last)}` : "never logged"})</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
