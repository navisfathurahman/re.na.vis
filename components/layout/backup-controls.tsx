"use client";

import { useRef, useState } from "react";
import { Copy, Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/form-controls";
import { markBackedUp } from "@/lib/backup-state";
import { exportAllFiles, formatBytes, importFiles } from "@/lib/data/files";
import { reportError, useData } from "@/lib/data/provider";

/**
 * Backup lives in a dialog, not a silent download: hosted pages often block file downloads and
 * native pickers, so the backup text can always be copied and pasted instead.
 */
export function BackupDialog({ mode, onClose }: { mode: null | "export" | "import"; onClose: () => void }) {
  const { exportBackup, importBackup } = useData();
  const confirm = useConfirm();
  const [text, setText] = useState(() => (mode === "export" ? exportBackup() : ""));
  const [withFiles, setWithFiles] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function toggleFiles(on: boolean) {
    setWithFiles(on);
    setBusy(true);
    try {
      const base = JSON.parse(exportBackup()) as Record<string, unknown>;
      if (on) base.files = await exportAllFiles();
      setText(JSON.stringify(base, null, on ? 0 : 2));
    } catch (e) { setWithFiles(false); setText(exportBackup()); reportError(e, "Could not read the stored files."); }
    finally { setBusy(false); }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(text); markBackedUp(); toast.success("Backup copied"); }
    catch { toast.error("Copy was blocked. Select the text and copy it by hand."); }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `renavis-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    markBackedUp();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function restore() {
    if (!text.trim()) return;
    const ok = await confirm({ title: "Replace everything with this backup?", body: "Everything stored in this browser is replaced.", confirmLabel: "Replace", danger: true });
    if (!ok) return;
    try {
      await importBackup(text);
      const n = await importFiles((JSON.parse(text) as { files?: unknown }).files);
      toast.success(n ? `Backup restored with ${n} file${n === 1 ? "" : "s"}` : "Backup restored");
      onClose();
    } catch (e) { reportError(e, "Could not import that backup."); }
  }

  const shown = withFiles && text.length > 4000 ? `${text.slice(0, 1500)}\n… (${formatBytes(text.length)} in total; use Copy or Try file download)` : text;

  return (
    <Dialog open={mode !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      {mode ? (
        <DialogContent title={mode === "export" ? "Back up your data" : "Restore a backup"}
          description={mode === "export" ? "Copy this text and keep it somewhere safe (a note to yourself works), or try the file download. Tick the box to carry uploaded files and photos too." : "Paste a backup here, or pick a backup file."}>
          <div className="space-y-3 px-5 py-4">
            {mode === "export" ? (
              <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={withFiles} disabled={busy} onChange={(e) => void toggleFiles(e.target.checked)} className="size-4 accent-tone" /> Include uploaded files and photos {busy ? "(reading…)" : "(makes the backup much bigger)"}</label>
            ) : null}
            <Textarea aria-label="Backup text" readOnly={mode === "export"} value={mode === "export" ? shown : text} onChange={(e) => setText(e.target.value)} onFocus={(e) => mode === "export" && !withFiles && e.currentTarget.select()} className="h-56 font-mono text-xs" placeholder="Paste backup text here" />
            <div className="flex flex-wrap justify-end gap-2">
              {mode === "export" ? (
                <>
                  <Button variant="outline" disabled={busy} onClick={download}><Download /> Try file download</Button>
                  <Button variant="primary" disabled={busy} onClick={copy}><Copy /> Copy backup</Button>
                </>
              ) : (
                <>
                  <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload /> Pick file</Button>
                  <Button variant="primary" disabled={!text.trim()} onClick={restore}>Restore</Button>
                </>
              )}
            </div>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Backup file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); e.target.value = ""; }} />
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

export function BackupControls() {
  const [mode, setMode] = useState<null | "export" | "import">(null);
  return (
    <>
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" className="flex-1 justify-start px-2" onClick={() => setMode("export")}><Download /> Backup</Button>
        <Button size="sm" variant="ghost" className="flex-1 justify-start px-2" onClick={() => setMode("import")}><Upload /> Restore</Button>
      </div>
      {mode ? <BackupDialog key={mode} mode={mode} onClose={() => setMode(null)} /> : null}
    </>
  );
}
