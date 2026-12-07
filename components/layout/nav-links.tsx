"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/lib/nav";
import { useReminderCount } from "@/components/jobs/reminder-bar";
import { routeTone, toneStyle, useToneVersion } from "@/lib/palette";

export function NavLinks({ variant }: { variant: "bar" | "strip" }) {
  const pathname = usePathname();
  const due = useReminderCount();
  useToneVersion();
  return (
    <nav aria-label="Primary" className={cn(variant === "bar" ? "hidden min-w-0 items-stretch gap-0.5 overflow-x-auto md:flex [scrollbar-width:none]" : "flex gap-1 overflow-x-auto px-3 md:hidden [scrollbar-width:none]")}>
      {NAV_ITEMS.map(({ href, label }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            style={toneStyle(routeTone(href))}
            className={cn(
              "relative flex shrink-0 items-center whitespace-nowrap text-[13.5px] transition-colors", variant === "bar" ? "px-2.5" : "px-3",
              variant === "bar" ? "h-14" : "h-11",
              active ? "font-semibold text-ink" : "text-ink-soft hover:text-ink",
            )}
          >
            {label}
            {href === "/opportunities" && due > 0 ? <span aria-label={`${due} reminder${due === 1 ? "" : "s"}`} className="ml-1.5 grid min-w-[18px] place-items-center rounded-full bg-t5 px-1 text-[11px] font-semibold leading-[18px] text-white">{due}</span> : null}
            {active ? <span className="absolute inset-x-2.5 -bottom-px h-[4px] bg-tone" aria-hidden /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
