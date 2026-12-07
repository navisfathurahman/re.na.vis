"use client";

import { useRef, useState } from "react";
import { Paperclip, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { TabBar } from "@/components/ui/tab-bar";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { EmptyState } from "@/components/ui/surface";
import { cvStats } from "@/lib/domain/cv-stats";
import { CV_KINDS, type Attachment, type CvVersion } from "@/lib/domain/schemas";
import { formatDate } from "@/lib/domain/dates";
import { MAX_FILE_BYTES, deleteFile, formatBytes, newFileId, putFile } from "@/lib/data/files";
import { useBlobUrl } from "@/lib/data/use-blob-url";
import { reportError, useData } from "@/lib/data/provider";
import { ContentManager } from "@/components/cv/content-manager";
import { CvGenerator } from "@/components/cv/generator";

type Draft = { name: string; kind: (typeof CV_KINDS)[number]; roleFocus: string; link: string; notes: string; attachment?: Attachment };
const blank: Draft = { name: "", kind: "CV", roleFocus: "", link: "", notes: "" };

function FileLink({ a }: { a: Attachment }) {
  const url = useBlobUrl(a.id);
  return url
    ? <a href={url} download={a.name} target="_blank" rel="noreferrer" className="flex max-w-full items-center gap-1 text-[13px] font-medium text-ink hover:underline"><Paperclip className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{a.name}</span><span className="shrink-0 font-normal text-ink-faint">· {formatBytes(a.size)}</span></a>
    : <span className="block break-words text-[13px] text-ink-soft"><Paperclip className="mr-1 inline size-3.5" aria-hidden />{a.name} <span className="text-ink-faint">· file not found in this browser</span></span>;
}

function Editor({ editing, onDone }: { editing?: CvVersion; onDone: () => void }) {
  const { create, update } = useData();
  const [d, setD] = useState<Draft>(editing ? { name: editing.name, kind: editing.kind, roleFocus: editing.roleFocus ?? "", link: editing.link ?? "", notes: editing.notes ?? "", attachment: editing.attachment } : blank);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const originalFile = editing?.attachment?.id;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const dropUnsaved = async () => { if (d.attachment && d.attachment.id !== originalFile) await deleteFile(d.attachment.id).catch(() => undefined); };

  async function pick(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_FILE_BYTES) { toast.error(`“${f.name}” is larger than ${formatBytes(MAX_FILE_BYTES)}.`); return; }
    setBusy(true);
    try {
      const id = newFileId();
      await putFile(id, f);
      set("attachment", { id, name: f.name, size: f.size, type: f.type || "application/octet-stream" });
    } catch (e) { reportError(e); } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }
  async function removeFile() { await dropUnsaved(); set("attachment", undefined); }
  async function cancel() { await dropUnsaved(); onDone(); }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!d.name.trim()) { setErr("Name this version"); return; }
    setErr("");
    const input = { name: d.name.trim(), kind: d.kind, roleFocus: d.roleFocus.trim() || undefined, link: d.link.trim() || undefined, notes: d.notes.trim() || undefined, attachment: d.attachment };
    try {
      if (editing) {
        await update("cvVersions", editing.id, input);
        if (originalFile && originalFile !== d.attachment?.id) await deleteFile(originalFile).catch(() => undefined);
      } else await create("cvVersions", input);
      toast.success(editing ? "Saved" : "Version added");
      onDone();
    } catch (er) { reportError(er); }
  }

  return (
    <form onSubmit={save} aria-label={editing ? "Edit version" : "New version"} className="grid gap-4 rounded-[4px] border border-control p-5 sm:grid-cols-2">
      <Field label="Name" htmlFor="cv-name" error={err} className="sm:col-span-2"><Input id="cv-name" value={d.name} onChange={(e) => set("name", e.target.value)} placeholder="CV – Communications v3" autoFocus /></Field>
      <Field label="Type" htmlFor="cv-kind"><Select id="cv-kind" value={d.kind} onChange={(e) => set("kind", e.target.value as Draft["kind"])}>{CV_KINDS.map((k) => <option key={k}>{k}</option>)}</Select></Field>
      <Field label="Tuned for (role type)" htmlFor="cv-focus"><Input id="cv-focus" value={d.roleFocus} onChange={(e) => set("roleFocus", e.target.value)} placeholder="Analyst, Communications, Grants…" /></Field>
      <Field label="Link (Drive, site)" htmlFor="cv-link" className="sm:col-span-2"><Input id="cv-link" type="url" value={d.link} onChange={(e) => set("link", e.target.value)} placeholder="https://…" /></Field>
      <Field label="Notes" htmlFor="cv-notes" hint="What changed in this version, what it emphasises." className="sm:col-span-2"><Textarea id="cv-notes" rows={2} value={d.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
      <div className="sm:col-span-2">
        <p className="mb-1.5 text-xs font-medium text-ink-soft">File (optional)</p>
        {d.attachment ? (
          <div className="flex items-center gap-2"><FileLink a={d.attachment} /><Button type="button" size="sm" variant="ghost" aria-label="Remove file" className="hover:text-rust" onClick={() => void removeFile()}><X /></Button></div>
        ) : (
          <>
            <input ref={fileRef} type="file" className="sr-only" aria-label="Choose a file" onChange={(e) => void pick(e.target.files?.[0])} />
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}><Paperclip /> {busy ? "Saving…" : "Attach a file"}</Button>
            <p className="mt-1.5 text-xs text-ink-faint">PDF or Word, up to {formatBytes(MAX_FILE_BYTES)}. It stays in this browser only, not in backups.</p>
          </>
        )}
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit">{editing ? "Save changes" : "Add version"}</Button>
        <Button type="button" variant="ghost" onClick={() => void cancel()}>Cancel</Button>
      </div>
    </form>
  );
}

function VersionsTab() {
  const { tables, remove } = useData();
  const confirm = useConfirm();
  const [mode, setMode] = useState<"none" | "new" | string>("none");
  const list = [...tables.cvVersions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  async function del(v: CvVersion) {
    const linked = tables.opportunities.filter((o) => o.cvVersionId === v.id).length;
    const ok = await confirm({ title: `Delete “${v.name}”?`, body: `${linked ? `${linked} job${linked === 1 ? " is" : "s are"} linked to it; they stay, but lose the link. ` : ""}${v.attachment ? "The attached file is deleted too. " : ""}This cannot be undone.` });
    if (!ok) return;
    try {
      if (v.attachment) await deleteFile(v.attachment.id).catch(() => undefined);
      await remove("cvVersions", v.id);
      toast.success("Deleted");
    } catch (e) { reportError(e); }
  }

  return (
    <>
      {mode === "new" ? <div className="mb-6"><Editor onDone={() => setMode("none")} /></div> : mode === "none" ? <div className="mb-5"><Button onClick={() => setMode("new")}><Plus /> New version</Button></div> : null}
      {list.length === 0 && mode !== "new" ? (
        <div className="border-y border-line py-4"><EmptyState title="No versions yet" body="Add your current CV first. When you save a job, you can pick which version you sent, and this page then shows which one gets replies." action={<Button size="sm" onClick={() => setMode("new")}><Plus /> Add a version</Button>} /></div>
      ) : (
        <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2 [&>li]:min-w-0">
          {list.map((v) => {
            const s = cvStats(tables.opportunities, v.id);
            return (
              <li key={v.id}>
                {mode === v.id ? <Editor editing={v} onDone={() => setMode("none")} /> : (
                  <div className="h-full border-t-[1.5px] border-ink pt-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="eyebrow !text-ink-soft">{v.kind}{v.roleFocus ? ` · ${v.roleFocus}` : ""}</p>
                        <h2 className="serif mt-0.5 text-[20px] font-medium"><span className="truncate">{v.name}</span></h2>
                        <p className="text-[13px] text-ink-soft">Added {formatDate(v.createdAt.slice(0, 10))}</p>
                      </div>
                      <div className="flex shrink-0">
                        <Button size="sm" variant="ghost" aria-label={`Edit ${v.name}`} onClick={() => setMode(v.id)}><Pencil /></Button>
                        <Button size="sm" variant="ghost" aria-label={`Delete ${v.name}`} className="hover:text-rust" onClick={() => void del(v)}><Trash2 /></Button>
                      </div>
                    </div>
                    {v.notes ? <p className="mt-2 text-[13px] text-ink-soft">{v.notes}</p> : null}
                    <div className="mt-3 space-y-1">
                      {v.attachment ? <div><FileLink a={v.attachment} /></div> : null}
                      {v.link ? <div><a href={v.link} target="_blank" rel="noopener noreferrer" className="text-[13px] text-ocean hover:underline">Open link</a></div> : null}
                    </div>
                    <p className="mt-4 border-t border-line pt-3 text-[13px] text-ink-soft" aria-label={`Results for ${v.name}`}>
                      {s.linked === 0 ? "Not linked to any job yet." : `${s.linked} linked · ${s.sent} sent · ${s.positive} moved forward · ${s.rejected} rejected`}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

const TABS = [["versions", "Versions"], ["content", "Content"], ["generate", "Generate"]] as const;

export default function CvPage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("versions");
  return (
    <>
      <PageHeader eyebrow="Career" title="CV & Portfolio" intro="Keep your versions, the real content behind them, and make a CV tailored to a job. Counts come only from jobs you link." />
      <TabBar value={tab} onChange={setTab} items={TABS} label="CV sections" />
      {tab === "versions" ? <VersionsTab /> : tab === "content" ? <ContentManager /> : <CvGenerator />}
    </>
  );
}
