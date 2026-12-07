"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { backupDue, daysSinceBackup } from "@/lib/backup-state";
import { useData } from "@/lib/data/provider";
import { BackupDialog } from "./backup-controls";

/**
 * A web page cannot save files by itself, so a fully automatic backup is not possible here.
 * This is the closest honest version: it notices when you have data and no recent backup, and opens the backup in one click.
 */
export function BackupReminder({ className }: { className?: string }) {
  const { tables, status } = useData();
  const [days, setDays] = useState<number | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const read = () => setDays(daysSinceBackup());
    read();
    window.addEventListener("renavis:backup", read);
    return () => window.removeEventListener("renavis:backup", read);
  }, []);
  const hasData = Object.values(tables).some((rows) => rows.length > 0);
  if (status !== "ready" || days === undefined || !hasData || dismissed || !backupDue(days)) return <>{open ? <BackupDialog mode="export" onClose={() => setOpen(false)} /> : null}</>;
  return (
    <>
      <section aria-label="Backup reminder" className={`flex flex-wrap items-center gap-3 border-y border-line py-3 ${className ?? ""}`}>
        <p className="min-w-0 flex-1 text-[13px]">{days === null ? "Your data lives only in this browser and has never been backed up." : `Your last backup was ${days} days ago.`} A copy takes a few seconds.</p>
        <Button size="sm" onClick={() => setOpen(true)}>Back up now</Button>
        <Button size="sm" variant="ghost" onClick={() => setDismissed(true)}>Later</Button>
      </section>
      {open ? <BackupDialog mode="export" onClose={() => setOpen(false)} /> : null}
    </>
  );
}
