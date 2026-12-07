"use client";

import Link from "next/link";
import { ArrowUpRight, ExternalLink, Plus } from "lucide-react";
import { Block } from "@/components/ui/surface";
import { Button } from "@/components/ui/button";
import { useCapture } from "@/components/capture/capture-provider";
import { FitRing } from "@/components/jobs/fit-ui";
import { CLOSED_STATUSES } from "@/lib/domain/constants";
import { formatDate, relativeDue } from "@/lib/domain/dates";
import { rankOpportunities } from "@/lib/domain/fit";
import { useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

/** Each rank has its own banner shape and its own offset, so the three read as a stepped list instead of three copies. */
const SHAPE = [
  "rounded-[6px_6px_6px_44px] border border-navy bg-navy p-6 text-white sm:p-7",
  "blk blk-plate on-soft lg:mr-16",
  "blk blk-paper lg:ml-16",
] as const;

/** The three open opportunities that fit best right now, ranked by the user's own priorities. Nothing here is invented: the order is the fit engine's. */
export function TopThree() {
  const { tables, settings } = useData();
  const { openJob } = useCapture();
  const ranked = rankOpportunities(tables.opportunities, settings.fit)
    .filter((r) => !r.opp.archived && !(CLOSED_STATUSES as readonly string[]).includes(r.opp.status))
    .slice(0, 3);

  return (
    <Block variant="open" title="Top 3 opportunities" eyebrow="Best fit right now" href="/opportunities" hrefLabel="Full ranking">
      {ranked.length === 0 ? (
        <div className={cn(SHAPE[0], "fn-fade-in")}>
          <h3 className="serif text-2xl font-medium">Add a job and RENAVIS will rank it for you</h3>
          <p className="mt-2 max-w-xl text-[14px]">
            Every job you add is classified by role, scored on role, salary, prestige and experience using your priorities, and the best three are pinned here.
          </p>
          <Button className="mt-4 border-white/60 bg-transparent text-white hover:bg-white/10" onClick={() => openJob()}>
            Add your first job
          </Button>
        </div>
      ) : (
        <ol className="space-y-4">
          {ranked.map(({ opp, fit }, i) => {
            const dark = i === 0;
            const meta = [fit.role.match.family?.name ?? "Other role", fit.level, opp.status, opp.country, opp.workArrangement].filter(Boolean).join(" · ");
            const ghost = dark ? "border-white/60 bg-transparent text-white hover:bg-white/10" : "";
            return (
              <li key={opp.id} className={cn(SHAPE[i], "fn-fade-in flex items-start gap-4 sm:items-center sm:gap-6")}>
                <span className={cn("display shrink-0 leading-none tabular-nums", dark ? "text-[44px] text-white sm:text-[64px]" : "text-[36px] text-ink sm:text-[48px]")} aria-hidden>
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
                <div className="min-w-0 flex-1">
                  <h3 className={cn("serif font-medium leading-tight", dark ? "text-[26px]" : "text-[21px]")}>{opp.title}</h3>
                  <p className={cn("mt-0.5 text-[14px]", dark ? "text-white" : "text-ink-soft")}>{opp.organization}</p>
                  <p className={cn("mt-2 text-[13px]", dark ? "text-white" : "text-ink-soft")}>{meta}</p>
                  <p className={cn("mt-1 text-[13px] font-medium", dark ? "text-white" : "text-ink")}>
                    {opp.deadline ? `Deadline ${formatDate(opp.deadline)} (${relativeDue(opp.deadline)})` : "No deadline saved"}
                  </p>
                  {fit.reasons[0] ? <p className={cn("mt-2 hidden text-[12.5px] sm:block", dark ? "text-white" : "text-ink-soft")}>{fit.reasons[0]}</p> : null}
                </div>
                <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-3">
                  <FitRing score={fit.total} size={dark ? 72 : 60} onDark={dark} />
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    {opp.url ? (
                      <Button asChild size="sm" variant="outline" className={ghost}>
                        <a href={opp.url} target="_blank" rel="noopener noreferrer">
                          Posting <ExternalLink />
                        </a>
                      </Button>
                    ) : null}
                    <Button size="sm" variant="outline" className={ghost} onClick={() => openJob(opp)}>
                      Details <ArrowUpRight />
                    </Button>
                  </div>
                </div>
                </div>
              </li>
            );
          })}
          {ranked.length < 3
            ? Array.from({ length: 3 - ranked.length }, (_, k) => (
                <li key={`slot${k}`} className="blk blk-slot flex items-center gap-5 sm:gap-6">
                  <span className="display shrink-0 text-[48px] leading-none text-ink-faint" aria-hidden>{ranked.length + k + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium">This place is open</p>
                    <p className="text-[13px] text-ink-soft">Save another job and the best three fill these banners.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openJob()}>
                    <Plus /> Add job
                  </Button>
                </li>
              ))
            : null}
        </ol>
      )}
      <p className="mt-3 text-[12px] text-ink-soft">
        Ranked by your own priorities. <Link href="/preferences" className="underline underline-offset-4 hover:text-ink">Change priorities</Link>
      </p>
    </Block>
  );
}
