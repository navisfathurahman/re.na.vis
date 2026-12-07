"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { todayStr } from "@/lib/domain/dates";
import { FILTERS, STORIES, STORIES_CHECKED, countFor, storiesFor, storyOfTheDay, type Story, type StoryTag } from "@/lib/domain/stories";
import { cn } from "@/lib/utils";

const TAG_LABEL: Record<StoryTag, string> = { entp7w8: "ENTP + 7w8", minang: "Minang", adhd: "ADHD", entp: "ENTP", "7w8": "7w8", fiction: "Fictional" };

function StoryBody({ story }: { story: Story }) {
  return (
    <div className="mt-3 max-w-2xl space-y-2.5">
      {story.story.map((p, i) => <p key={i} className="text-[14px] leading-relaxed text-ink-soft">{p}</p>)}
      {story.label ? <p className="text-[12.5px] leading-snug text-ink-soft"><span className="font-semibold text-ink">About the label: </span>{story.label}</p> : null}
      <div>
        <p className="eyebrow mb-1">Sources, read {STORIES_CHECKED}</p>
        <ul className="space-y-0.5">
          {story.sources.map((s) => (
            <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] text-ocean underline underline-offset-4">{s.label}<ExternalLink className="size-3" aria-hidden /></a></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ReadToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-ocean underline underline-offset-4">
      {open ? "Hide the story" : "Read the story"}
      <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
    </button>
  );
}

const tagLine = (s: Story) => [s.kind === "fiction" ? "Fictional" : null, ...s.tags.filter((t) => t !== "fiction").map((t) => TAG_LABEL[t])].filter(Boolean).join(" · ");

/** Today's story is the lead: large, with the lesson set as a pull-quote. */
function Lead({ story, open, onToggle }: { story: Story; open: boolean; onToggle: () => void }) {
  return (
    <section className="blk blk-plate lg:max-w-4xl" aria-label="Today's story">
      <p className="eyebrow !text-tone-ink">Today&apos;s story</p>
      <h2 className="display mt-1 text-[2rem] font-medium text-ink sm:text-[2.4rem]">{story.name}</h2>
      <p className="mt-1 text-[14px] text-ink-soft">{story.line}{tagLine(story) ? ` · ${tagLine(story)}` : ""}</p>
      <p className="serif mt-5 max-w-2xl text-[21px] italic leading-snug text-ink">{story.lesson}</p>
      <ReadToggle open={open} onToggle={onToggle} />
      {open ? <StoryBody story={story} /> : null}
    </section>
  );
}

function Entry({ story, open, onToggle }: { story: Story; open: boolean; onToggle: () => void }) {
  return (
    <li className="py-4 first:pt-0">
      <h3 className="serif text-[19px] font-medium leading-tight text-ink">{story.name}</h3>
      <p className="mt-0.5 text-[13px] text-ink-soft">{story.line}{tagLine(story) ? ` · ${tagLine(story)}` : ""}</p>
      <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-ink">{story.lesson}</p>
      <ReadToggle open={open} onToggle={onToggle} />
      {open ? <StoryBody story={story} /> : null}
    </li>
  );
}

export function Stories() {
  const [filter, setFilter] = useState<"all" | StoryTag>("entp7w8");
  const [openId, setOpenId] = useState<string | null>(null);
  const today = todayStr();
  const daily = useMemo(() => storyOfTheDay(today), [today]);
  const list = useMemo(() => storiesFor(filter), [filter]);
  const hint = FILTERS.find((f) => f.id === filter)?.hint;
  const toggle = (id: string) => setOpenId((cur) => (cur === id ? null : id));

  return (
    <div className="space-y-12">
      <p className="max-w-2xl text-[14.5px] leading-relaxed text-ink-soft">
        People whose paths look a bit like yours. Read them when you doubt yourself. The stories are short and in our own words; the full sources are one click away.
      </p>

      {daily ? <Lead story={daily} open={openId === `daily-${daily.id}`} onToggle={() => toggle(`daily-${daily.id}`)} /> : null}

      <section aria-label="All stories">
        <div className="mb-1 flex flex-wrap gap-x-5 gap-y-1 border-b border-line" role="group" aria-label="Story filters">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
              className={cn("-mb-px border-b-[3px] pb-2 text-[13.5px] transition-colors", filter === f.id ? "border-tone font-semibold text-ink" : "border-transparent text-ink-soft hover:text-ink")}>
              {f.label} <span className="tabular-nums text-ink-soft">{countFor(f.id)}</span>
            </button>
          ))}
        </div>
        {hint ? <p className="mb-5 mt-2 text-[12.5px] text-ink-soft">{hint}</p> : null}
        <ul className="divide-y divide-line">
          {list.map((s) => <Entry key={s.id} story={s} open={openId === s.id} onToggle={() => toggle(s.id)} />)}
        </ul>
        {list.length === 0 ? <p className="text-[13px] text-ink-soft">Nothing in this group yet.</p> : null}
      </section>

      <section className="max-w-2xl border-t border-ink pt-3">
        <h2 className="serif text-[18px] font-medium text-ink">Read this before you trust the labels</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-ink-soft">
          <li>ENTP and 7w8 are guesses made by fans on public sites. The people themselves almost never said so. Use them as a mirror, not as proof.</li>
          <li>ADHD is only shown for people who said it about themselves in public. Nobody is labelled from the outside.</li>
          <li>personality-database.com could not be opened when this was written, so ENTP lists came from jobcannon.io and boo.world instead.</li>
          <li>Success stories skip the luck, money and people that helped. The point is the pattern, not a promise.</li>
        </ul>
        <p className="mt-2 text-[12.5px] text-ink-soft">{STORIES.length} stories, read {STORIES_CHECKED}.</p>
      </section>
    </div>
  );
}
