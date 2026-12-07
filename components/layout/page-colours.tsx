"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COLOURABLE_PAGES, TONE_COUNT, ROUTE_TONE, getToneOverrides, setToneOverride, toneStyle, useToneVersion } from "@/lib/palette";
import { cn } from "@/lib/utils";

const NAMES = ["Sunshine", "Carrot", "Forest", "Kiwi", "Tomato"];

/** One accent colour per page. */
export function PageColours({ className }: { className?: string }) {
  useToneVersion();
  const picked = getToneOverrides();
  return (
    <section className={cn("blk blk-paper", className)} aria-label="Page colours">
      <h2 className="serif text-[22px] font-medium">Page colours</h2>
      <p className="mb-3 text-[13px] text-ink-soft">Each page has one accent colour: its tab underline, the short bar on every section line, and its checkboxes. Saved in this browser.</p>
      <ul className="divide-y divide-line">
        {COLOURABLE_PAGES.map(({ path, label }) => {
          const current = picked[path] ?? ROUTE_TONE[path] ?? 1;
          return (
            <li key={path} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="text-[13.5px] font-medium">{label}</span>
              <div className="flex items-center gap-1.5" role="group" aria-label={`Colour for ${label}`}>
                {Array.from({ length: TONE_COUNT }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" style={toneStyle(n)} aria-label={`${label}: ${NAMES[n - 1]}`} aria-pressed={current === n} title={NAMES[n - 1]}
                    onClick={() => setToneOverride(path, n)}
                    className={cn("grid size-7 place-items-center rounded-full border-2 bg-tone transition-transform hover:scale-110", current === n ? "border-ink" : "border-transparent")}>
                    {current === n ? <Check className="size-3.5 text-white drop-shadow" aria-hidden /> : null}
                  </button>
                ))}
                <Button size="sm" variant="ghost" disabled={picked[path] === undefined} onClick={() => setToneOverride(path, null)} aria-label={`Reset colour for ${label}`}>Reset</Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
