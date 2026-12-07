"use client";

import { format } from "date-fns";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { QuickCapture } from "@/components/capture/quick-capture";
import { TopThree } from "@/components/home/top-three";
import { FollowUps, PipelineSummary, RecentOpportunities, RecentResources, SkillProgress, UpcomingDeadlines } from "@/components/home/sections";
import { BackupReminder } from "@/components/layout/backup-reminder";
import { WeekRibbon } from "@/components/home/visuals";
import { ReminderBar } from "@/components/jobs/reminder-bar";

type Slot = { key: string; node: ReactNode; cls: string };

/** Twelve columns, cut differently on every row (7/5, 5/7, 8/4) so the eye zigzags instead of reading two columns. Offsets break the shared top edge. */
const LAYOUT: Slot[] = [
  { key: "pipeline", cls: "lg:col-span-7", node: <PipelineSummary variant="folder" /> },
  { key: "deadlines", cls: "lg:col-span-5 lg:mt-10", node: <UpcomingDeadlines variant="pinned" /> },
  { key: "recent-opps", cls: "lg:col-span-5", node: <RecentOpportunities variant="paper" /> },
  { key: "follow-ups", cls: "lg:col-span-7 lg:mt-14", node: <FollowUps variant="open" /> },
  { key: "skills", cls: "lg:col-span-4 lg:mt-6", node: <SkillProgress variant="paper" /> },
  { key: "resources", cls: "lg:col-span-8", node: <RecentResources variant="folder" /> },
];

export default function HomePage() {
  return (
    <>
      <PageHeader eyebrow="Opportunities first" title={format(new Date(), "EEEE, d MMMM")} />
      <div className="mb-12"><TopThree /></div>
      <ReminderBar className="mb-8" />
      <BackupReminder className="mb-6" />
      <div className="mb-14">
        <QuickCapture />
      </div>
      <div className="mb-16"><WeekRibbon /></div>
      <div className="grid gap-x-8 gap-y-12 lg:grid-cols-12 lg:items-start lg:gap-y-10">
        {LAYOUT.map((s) => <div key={s.key} className={s.cls}>{s.node}</div>)}
      </div>
    </>
  );
}
