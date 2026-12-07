"use client";

import { cn } from "@/lib/utils";

/** Text tabs for switching a view in place. The chosen one carries the page colour as an underline. */
export function TabBar<T extends string>({ value, onChange, items, label, className }: { value: T; onChange: (v: T) => void; items: readonly (readonly [T, string])[]; label: string; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("mb-8 flex flex-wrap gap-x-6 gap-y-1 border-b border-line", className)}>
      {items.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
          className={cn("-mb-px border-b-[3px] pb-2 text-[14px] transition-colors", value === id ? "border-tone font-semibold text-ink" : "border-transparent text-ink-soft hover:text-ink")}>{text}</button>
      ))}
    </div>
  );
}
