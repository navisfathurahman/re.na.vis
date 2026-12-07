"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { EmptyState, SectionCard, type BlockVariant } from "@/components/ui/surface";
import { PROFICIENCY_LEVELS } from "@/lib/domain/constants";
import { daysUntil, formatDate, relativeDue, timeAgo } from "@/lib/domain/dates";
import type { Opportunity } from "@/lib/domain/schemas";
import {
  followUps,
  pipelineCounts,
  recentOpportunities,
  recentResources,
  skillsInProgress,
  upcomingOpportunityDeadlines,
  activeOpportunities,
} from "@/lib/domain/selectors";
import { useData } from "@/lib/data/provider";
import { SketchBooks, SketchCalendar, SketchEnvelope, SketchLetter, SketchSprout } from "./art";
import { DeadlineLine, PipelineTrack, ProfDots } from "./visuals";
import { cn } from "@/lib/utils";

function ExtLink({ href, children }: { href?: string; children: React.ReactNode }) {
  if (!href) return <span>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">
      {children}
      <ExternalLink className="size-3 shrink-0 text-ink-faint" aria-hidden />
    </a>
  );
}

const Row = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <li className={cn("flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0", className)}>{children}</li>
);
const List = ({ children }: { children: React.ReactNode }) => <ul className="divide-y divide-line">{children}</ul>;

const dueTone = (dateStr: string) => {
  const n = daysUntil(dateStr);
  return n < 0 ? "text-rust" : n <= 2 ? "text-clay" : "text-ink-soft";
};

type SP = { variant?: BlockVariant; className?: string };

/* ── Opportunities ──────────────────────────────────────── */
export function RecentOpportunities({ variant, className }: SP) {
  const { tables } = useData();
  const items = recentOpportunities(tables.opportunities);
  return (
    <SectionCard title="Recently added" variant={variant} className={className} eyebrow="Opportunities" href="/opportunities">
      {items.length === 0 ? (
        <EmptyState title="No opportunities yet" art={<SketchLetter />} body="Save your first opportunity to start building your career pipeline." />
      ) : (
        <List>
          {items.map((o) => (
            <Row key={o.id}>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium">
                  <ExtLink href={o.url}>{o.title}</ExtLink>
                </p>
                <p className="truncate text-xs text-ink-soft">
                  {o.organization} · {o.category}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-xs font-medium text-ink">{o.status}</span>
                <span className="text-xs text-ink-soft">{timeAgo(o.createdAt)}</span>
              </div>
            </Row>
          ))}
        </List>
      )}
    </SectionCard>
  );
}

/** Application deadlines that are still ahead. */
export function UpcomingDeadlines({ variant, className }: SP) {
  const { tables } = useData();
  const opps = upcomingOpportunityDeadlines(tables.opportunities).map((o) => ({
    key: `o-${o.id}`,
    date: o.deadline!,
    title: o.title,
    sub: o.organization,
    kind: "Application",
    href: o.url,
  }));
  const items = opps.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);

  return (
    <SectionCard title="Upcoming deadlines" variant={variant} className={className} eyebrow="Applications" href="/opportunities">
      <DeadlineLine dates={items.map((i) => ({ date: i.date, title: i.title }))} />
      {items.length === 0 ? (
        <EmptyState
          title="No deadlines on the horizon" art={<SketchCalendar />}
          body="Add a deadline to an opportunity and it appears here until you apply."
        />
      ) : (
        <List>
          {items.map((i) => (
            <Row key={i.key}>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium">
                  <ExtLink href={i.href}>{i.title}</ExtLink>
                </p>
                <p className="truncate text-xs text-ink-soft">
                  {i.kind} · {i.sub}
                </p>
              </div>
              <div className={cn("shrink-0 text-right text-xs", dueTone(i.date))}>
                <p className="font-medium">{formatDate(i.date)}</p>
                <p>{relativeDue(i.date)}</p>
              </div>
            </Row>
          ))}
        </List>
      )}
    </SectionCard>
  );
}

export function PipelineSummary({ variant, className }: SP) {
  const { tables } = useData();
  const counts = pipelineCounts(tables.opportunities);
  const total = activeOpportunities(tables.opportunities).length;
  return (
    <SectionCard title="Application pipeline" variant={variant} className={className} eyebrow="Opportunities" href="/opportunities" >
      <PipelineTrack counts={counts} />
      {total === 0 ? (
        <div className="mt-5"><EmptyState title="Your pipeline is empty" art={<SketchLetter />} body="Save your first opportunity to start building your career pipeline." /></div>
      ) : null}
    </SectionCard>
  );
}

export function FollowUps({ variant, className }: SP) {
  const { tables } = useData();
  const items = followUps(tables.opportunities);
  return (
    <SectionCard title="Follow-ups" variant={variant} className={className} eyebrow="Reminders" href="/opportunities">
      {items.length === 0 ? (
        <EmptyState title="No follow-ups due" art={<SketchEnvelope />} body="Set a follow-up date on an application you have sent and it will surface here when it is due." />
      ) : (
        <List>
          {items.map((o: Opportunity) => (
            <Row key={o.id}>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium">{o.title}</p>
                <p className="truncate text-xs text-ink-soft">
                  {o.organization} · {o.status}
                </p>
              </div>
              <div className={cn("shrink-0 text-xs font-medium", dueTone(o.followUpDate!))}>{relativeDue(o.followUpDate!)}</div>
            </Row>
          ))}
        </List>
      )}
    </SectionCard>
  );
}

/* ── Skills & resources ─────────────────────────────────── */
export function SkillProgress({ variant, className }: SP) {
  const { tables } = useData();
  const items = skillsInProgress(tables.skills);
  return (
    <SectionCard title="Skills in progress" variant={variant} className={className} eyebrow="Skill Lab" href="/skill-lab">
      {items.length === 0 ? (
        <EmptyState title="No skills in progress" art={<SketchSprout />} body="Mark a skill as “Strengthening” in the Skill Lab to track it here." />
      ) : (
        <List>
          {items.slice(0, 5).map((s) => {
            const pct = s.estimatedHours ? Math.min(100, Math.round((s.actualHours / s.estimatedHours) * 100)) : null;
            return (
              <Row key={s.id}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{s.name}</p>
                  <div className="my-1"><ProfDots current={s.currentProficiency} target={s.targetProficiency} name={s.name} /></div>
                  <p className="text-xs text-ink-soft">
                    {s.currentProficiency ? PROFICIENCY_LEVELS[s.currentProficiency - 1] : "Not assessed"}
                    {s.targetProficiency ? ` → ${PROFICIENCY_LEVELS[s.targetProficiency - 1]}` : ""}
                  </p>
                  {pct !== null ? (
                    <div className="mt-1.5 h-[3px] overflow-hidden bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${s.name} learning hours`}>
                      <div className="h-full bg-tone" style={{ width: `${pct}%` }} />
                    </div>
                  ) : null}
                </div>
                {s.learningDeadline ? <span className="shrink-0 text-xs text-ink-soft">by {formatDate(s.learningDeadline)}</span> : null}
              </Row>
            );
          })}
        </List>
      )}
    </SectionCard>
  );
}

export function RecentResources({ variant, className }: SP) {
  const { tables } = useData();
  const items = recentResources(tables.resources);
  return (
    <SectionCard title="Recently saved" variant={variant} className={className} eyebrow="Knowledge Library" href="/library">
      {items.length === 0 ? (
        <EmptyState title="Library is empty" art={<SketchBooks />} body="Save a paper, report or course and it will appear here." />
      ) : (
        <List>
          {items.map((r) => (
            <Row key={r.id}>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium">
                  <ExtLink href={r.url}>{r.title}</ExtLink>
                </p>
                <p className="truncate text-xs text-ink-soft">{[r.type, r.topic].filter(Boolean).join(" · ")}</p>
              </div>
              <span className="shrink-0 text-xs text-ink-soft">{r.readingStatus}</span>
            </Row>
          ))}
        </List>
      )}
    </SectionCard>
  );
}

export { Link };
