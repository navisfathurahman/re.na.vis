"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { EmptyState } from "@/components/ui/surface";
import { CV_SECTIONS, type CvEntry } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";
import { cn } from "@/lib/utils";

type Draft = { section: (typeof CV_SECTIONS)[number]; title: string; organization: string; period: string; bullets: string; keywords: string; include: boolean };
const blank: Draft = { section: "Experience", title: "", organization: "", period: "", bullets: "", keywords: "", include: true };
const HINT: Record<string, { title: string; bullets: string }> = {
  Contact: { title: "Your full name", bullets: "Email, phone, city, LinkedIn: one per line" },
  Summary: { title: "Summary", bullets: "Two or three sentences about you, in your own words" },
  Experience: { title: "Job title", bullets: "What you did and achieved: one line each" },
  Projects: { title: "Project name", bullets: "What it was and what came out of it: one line each" },
  Education: { title: "Degree or programme", bullets: "Thesis, honours, relevant courses: one per line" },
  Skills: { title: "Group, e.g. Tools", bullets: "The skills in this group: one per line" },
  Certifications: { title: "Certificate name", bullets: "Issuer, year, anything useful: one per line" },
  Other: { title: "Heading", bullets: "Lines: one each" },
};
const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

function EntryForm({ editing, onDone }: { editing?: CvEntry; onDone: () => void }) {
  const { create, update } = useData();
  const [d, setD] = useState<Draft>(editing ? { section: editing.section, title: editing.title, organization: editing.organization ?? "", period: editing.period ?? "", bullets: editing.bullets.join("\n"), keywords: editing.keywords.join(", "), include: editing.include } : blank);
  const [err, setErr] = useState("");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const h = HINT[d.section]!;
  const plain = d.section === "Contact" || d.section === "Summary" || d.section === "Skills";

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!d.title.trim()) { setErr("Give it a title"); return; }
    setErr("");
    const input = { section: d.section, title: d.title.trim(), organization: d.organization.trim() || undefined, period: d.period.trim() || undefined, bullets: lines(d.bullets), keywords: d.keywords.split(",").map((k) => k.trim()).filter(Boolean), include: d.include };
    try {
      if (editing) await update("cvEntries", editing.id, input); else await create("cvEntries", input);
      toast.success(editing ? "Saved" : "Added");
      onDone();
    } catch (er) { reportError(er); }
  }

  return (
    <form onSubmit={save} aria-label={editing ? "Edit CV entry" : "New CV entry"} className="grid gap-4 rounded-[4px] border border-control bg-surface p-5 sm:grid-cols-2">
      <Field label="Section" htmlFor="ce-section"><Select id="ce-section" value={d.section} onChange={(e) => set("section", e.target.value as Draft["section"])}>{CV_SECTIONS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
      <Field label="Title" htmlFor="ce-title" error={err}><Input id="ce-title" autoFocus value={d.title} onChange={(e) => set("title", e.target.value)} placeholder={h.title} /></Field>
      {!plain ? <Field label="Organisation" htmlFor="ce-org"><Input id="ce-org" value={d.organization} onChange={(e) => set("organization", e.target.value)} /></Field> : null}
      {!plain ? <Field label="Period" htmlFor="ce-period"><Input id="ce-period" value={d.period} onChange={(e) => set("period", e.target.value)} placeholder="Jan 2024 – Present" /></Field> : null}
      <Field label="Lines" htmlFor="ce-bullets" hint={h.bullets} className="sm:col-span-2"><Textarea id="ce-bullets" rows={5} value={d.bullets} onChange={(e) => set("bullets", e.target.value)} /></Field>
      {!plain ? <Field label="Extra match words" htmlFor="ce-kw" hint="Comma-separated. Words that should match jobs even if the lines do not say them, e.g. tools or topics." className="sm:col-span-2"><Input id="ce-kw" value={d.keywords} onChange={(e) => set("keywords", e.target.value)} /></Field> : null}
      <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={d.include} onChange={(e) => set("include", e.target.checked)} className="size-4 accent-tone" /> Use this in generated CVs</label>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit">{editing ? "Save changes" : "Add entry"}</Button>
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

/** The real material the generator draws from. Everything here is written by you. */
export function ContentManager() {
  const { tables, update, remove } = useData();
  const confirm = useConfirm();
  const [mode, setMode] = useState<"none" | "new" | string>("none");
  const sorted = [...tables.cvEntries].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  async function del(e: CvEntry) {
    if (!(await confirm({ title: `Delete “${e.title}”?`, body: "It will no longer appear in generated CVs. This cannot be undone." }))) return;
    try { await remove("cvEntries", e.id); toast.success("Deleted"); } catch (er) { reportError(er); }
  }

  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-[13.5px] text-ink-soft">Type or paste your real CV here, one piece at a time: your name and contact, a short summary, each job, degree, project and skill group. The generator only picks and orders these pieces for a job. It never writes new lines or adds experience you did not enter.</p>
      {mode === "new" ? <EntryForm onDone={() => setMode("none")} /> : <div><Button onClick={() => setMode("new")}><Plus /> Add entry</Button></div>}
      {sorted.length === 0 && mode !== "new" ? (
        <div className="border-y border-line py-4"><EmptyState title="No CV content yet" body="Start with Contact (your name and email), then a Summary, then your jobs and education." /></div>
      ) : (
        CV_SECTIONS.map((sec) => {
          const list = sorted.filter((e) => e.section === sec);
          if (!list.length) return null;
          return (
            <section key={sec} aria-label={`${sec} entries`}>
              <h3 className="serif mb-2 border-t-[1.5px] border-ink pt-3 text-[22px] font-medium">{sec} <span className="text-ink-soft">({list.length})</span></h3>
              <ul className="grid gap-x-10 md:grid-cols-2 [&>li]:min-w-0">
                {list.map((e) => (
                  <li key={e.id}>
                    {mode === e.id ? <EntryForm editing={e} onDone={() => setMode("none")} /> : (
                      <div className={cn("h-full border-t border-line py-3", !e.include && "opacity-60")}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium">{e.title}</p>
                            {e.organization || e.period ? <p className="truncate text-xs text-ink-soft">{[e.organization, e.period].filter(Boolean).join(" · ")}</p> : null}
                          </div>
                          <div className="flex shrink-0">
                            <Button size="sm" variant="ghost" aria-label={`Edit ${e.title}`} onClick={() => setMode(e.id)}><Pencil /></Button>
                            <Button size="sm" variant="ghost" aria-label={`Delete ${e.title}`} className="hover:text-rust" onClick={() => void del(e)}><Trash2 /></Button>
                          </div>
                        </div>
                        {e.bullets.length ? <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[12.5px] text-ink-soft">{e.bullets.slice(0, 3).map((b, i) => <li key={i}>{b}</li>)}{e.bullets.length > 3 ? <li className="list-none text-ink-faint">+{e.bullets.length - 3} more lines</li> : null}</ul> : null}
                        <label className="mt-3 flex items-center gap-2 text-xs text-ink-soft">
                          <input type="checkbox" checked={e.include} aria-label={`Use ${e.title} in generated CVs`} onChange={(ev) => void update("cvEntries", e.id, { include: ev.target.checked }).catch(reportError)} className="size-3.5 accent-tone" />
                          Use in generated CVs {!e.include ? <span className="font-medium">(left out)</span> : null}
                        </label>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
