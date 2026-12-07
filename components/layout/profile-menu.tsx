"use client";

import Link from "next/link";
import { ChevronDown, SlidersHorizontal, UserRound } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover-switch";
import { useData } from "@/lib/data/provider";
import { BackupControls } from "./backup-controls";
import { ThemePicker } from "./theme-picker";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export function ProfileMenu() {
  const { settings } = useData();
  const name = settings.displayName;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Profile menu, ${name}`}
          className="inline-flex h-9 items-center gap-2 rounded-[4px] border border-control pl-1.5 pr-2.5 text-[13px] font-medium text-ink transition-colors hover:border-ink hover:bg-sunken data-[state=open]:bg-sunken"
        >
          <span className="grid size-6 place-items-center rounded-full bg-tone text-[11px] font-semibold text-ink">{initials(name) || "?"}</span>
          <span className="hidden max-w-[10rem] truncate min-[1500px]:inline">{name}</span>
          <ChevronDown className="size-3.5 opacity-70" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(19rem,calc(100vw-1.5rem))] p-0">
        <div className="border-b border-line px-4 py-3.5">
          <p className="serif text-[16px] font-medium text-ink">{name}</p>
          <p className="text-xs text-ink-soft">{settings.careerPhase}</p>
        </div>
        <div className="p-1.5">
          <MenuLink href="/profile" icon={<UserRound className="size-4" />} label="My Profile" hint="Career vision, roadmap, milestones" />
          <MenuLink href="/preferences" icon={<SlidersHorizontal className="size-4" />} label="Fit preferences" hint="Priorities, roles, salary, prestige" />
        </div>
        <div className="border-t border-line"><ThemePicker /></div>
        <div className="border-t border-line px-3 py-2.5">
          <BackupControls />
          <p className="px-2 pt-1 text-[11px] leading-snug text-ink-faint">Data is saved in this browser. Export a backup now and then.</p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function MenuLink({ href, icon, label, hint }: { href: string; icon: React.ReactNode; label: string; hint: string }) {
  return (
    <Link href={href} className="flex items-start gap-3 rounded-md px-2.5 py-2 hover:bg-sunken">
      <span className="mt-0.5 text-ink-soft">{icon}</span>
      <span>
        <span className="block text-[13px] font-medium text-ink">{label}</span>
        <span className="block text-xs text-ink-soft">{hint}</span>
      </span>
    </Link>
  );
}
