"use client";

import type { ReactNode } from "react";

/** The page title: a small line of context, a large serif title, and the actions on the same baseline. The page colour is set once on the shell. */
export function PageHeader({ eyebrow, title, intro, actions }: { eyebrow?: string; title: string; intro?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 sm:mb-10">
      <div className="max-w-3xl">
        {eyebrow ? <p className="eyebrow mb-2 !text-tone-ink">{eyebrow}</p> : null}
        <h1 className="display text-[2.1rem] font-medium text-ink sm:text-[2.9rem]">{title}</h1>
        {intro ? <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft">{intro}</p> : null}
      </div>
      {actions}
    </header>
  );
}
