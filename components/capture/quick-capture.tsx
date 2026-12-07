"use client";

import { BookmarkPlus, Briefcase, Sprout, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCapture, type CaptureKind } from "./capture-provider";

const ACTIONS: { kind: CaptureKind; label: string; icon: LucideIcon; primary?: boolean }[] = [
  { kind: "job", label: "Add Job", icon: Briefcase, primary: true },
  { kind: "skill", label: "Add Skill", icon: Sprout },
  { kind: "resource", label: "Save Resource", icon: BookmarkPlus },
];

export function QuickCapture() {
  const { open } = useCapture();
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="group" aria-label="Quick capture">
      {ACTIONS.map(({ kind, label, icon: Icon, primary }) => (
        <Button key={kind} variant={primary ? "primary" : "outline"} onClick={() => open(kind)} className="justify-start sm:justify-center">
          <Icon /> {label}
        </Button>
      ))}
    </div>
  );
}
