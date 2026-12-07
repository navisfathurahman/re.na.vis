"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { Block, EmptyState } from "@/components/ui/surface";
import { useCapture } from "@/components/capture/capture-provider";
import { ResourceRow } from "@/components/library/resource-row";
import { READING_STATUSES, RESOURCE_TYPES } from "@/lib/domain/constants";
import { NO_FILTER, UNSHELVED, distinct, filterResources, groupByCollection, isFiltering, type LibraryFilter } from "@/lib/domain/library";
import { useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

const SIDE = ["lg:mr-14", "lg:ml-14", "lg:mr-6 lg:ml-6"];

export default function LibraryPage() {
  const { tables } = useData();
  const { open } = useCapture();
  const [f, setF] = useState<LibraryFilter>(NO_FILTER);
  const set = (patch: Partial<LibraryFilter>) => setF((x) => ({ ...x, ...patch }));

  const all = tables.resources;
  const shown = useMemo(() => filterResources(all, f), [all, f]);
  const shelves = useMemo(() => distinct(all, (r) => r.collection), [all]);
  const topics = useMemo(() => distinct(all, (r) => r.topic), [all]);
  const groups = useMemo(() => groupByCollection(shown), [shown]);
  const hasUnshelved = all.some((r) => !r.collection);

  return (
    <>
      <PageHeader
        eyebrow="Knowledge Library"
        title="Library"
        intro="Papers, reports and courses you saved. Put them on shelves, write what you took from them, and link them to the skills and jobs they help."
        actions={<Button variant="primary" onClick={() => open("resource")}><Plus /> Save a resource</Button>}
      />

      {all.length === 0 ? (
        <div className="blk blk-paper lg:ml-10 lg:max-w-4xl">
          <EmptyState title="Library is empty" body="Save a paper, report or course to start your repository. Then you can search it, shelve it and link it to a skill or a job." action={<Button variant="primary" onClick={() => open("resource")}><Plus /> Save the first one</Button>} />
        </div>
      ) : (
        <>
          <form role="search" aria-label="Search the library" onSubmit={(e) => e.preventDefault()} className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
              <Input aria-label="Search title, author, topic, tags, summary and notes" placeholder="Search title, tags, notes…" value={f.q} onChange={(e) => set({ q: e.target.value })} className="pl-9" />
            </div>
            <Select aria-label="Filter by type" value={f.type} onChange={(e) => set({ type: e.target.value })}><option value="">All types</option>{RESOURCE_TYPES.map((t) => <option key={t}>{t}</option>)}</Select>
            <Select aria-label="Filter by reading status" value={f.status} onChange={(e) => set({ status: e.target.value })}><option value="">Any status</option>{READING_STATUSES.map((t) => <option key={t}>{t}</option>)}</Select>
            <Select aria-label="Filter by shelf" value={f.collection} onChange={(e) => set({ collection: e.target.value })}><option value="">All shelves</option>{shelves.map((t) => <option key={t}>{t}</option>)}{hasUnshelved && shelves.length > 0 ? <option>{UNSHELVED}</option> : null}</Select>
            <Select aria-label="Filter by topic" value={f.topic} onChange={(e) => set({ topic: e.target.value })}><option value="">All topics</option>{topics.map((t) => <option key={t}>{t}</option>)}</Select>
          </form>
          <p className="mb-12 flex items-center gap-3 text-[13px] text-ink-soft" role="status">
            {isFiltering(f) ? `Showing ${shown.length} of ${all.length}` : `${all.length} ${all.length === 1 ? "resource" : "resources"}${shelves.length ? ` on ${shelves.length} ${shelves.length === 1 ? "shelf" : "shelves"}` : ""}`}
            {isFiltering(f) ? <button type="button" onClick={() => setF(NO_FILTER)} className="underline underline-offset-4 hover:text-ink">Clear filters</button> : null}
          </p>

          {shown.length === 0 ? (
            <div className="blk blk-slot lg:max-w-xl"><EmptyState title="Nothing matches" body="Try fewer words, or clear the filters." action={<Button onClick={() => setF(NO_FILTER)}>Clear filters</Button>} /></div>
          ) : (
            <div className="space-y-12">
              {groups.map((g, i) => (
                <Block key={g.name} variant={g.name === UNSHELVED ? "open" : "folder"} title={g.name} eyebrow={g.name === UNSHELVED ? undefined : "Shelf"} note={`${g.items.length} ${g.items.length === 1 ? "item" : "items"}`} className={cn(SIDE[i % SIDE.length])}>
                  <ul className="divide-y divide-line">{g.items.map((r) => <ResourceRow key={r.id} r={r} shelves={shelves} />)}</ul>
                </Block>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
