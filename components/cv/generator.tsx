"use client";

import { useMemo, useState } from "react";
import { ClipboardCopy, Download, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form-controls";
import { EmptyState } from "@/components/ui/surface";
import { cvToHtml, cvToText, tailorCv } from "@/lib/domain/cv-tailor";
import { newFileId, putFile } from "@/lib/data/files";
import { reportError, useData } from "@/lib/data/provider";

/** Picks and orders your own CV entries for one job. Nothing is written for you. */
export function CvGenerator() {
  const { tables, create, update } = useData();
  const jobs = useMemo(() => tables.opportunities.filter((o) => !o.archived), [tables.opportunities]);
  const [jobId, setJobId] = useState("");
  const job = jobs.find((j) => j.id === jobId);
  const result = useMemo(() => (job ? tailorCv(tables.cvEntries, job) : null), [job, tables.cvEntries]);
  const text = result ? cvToText(result) : "";
  const name = job ? `CV for ${job.title} – ${job.organization}` : "";

  if (tables.cvEntries.filter((e) => e.include).length === 0) {
    return <div className="border-y border-line py-4"><EmptyState title="Add your CV content first" body="The generator can only use what you have entered. Open the “Content” tab and add your contact, a summary, your jobs and education." /></div>;
  }
  if (jobs.length === 0) {
    return <div className="border-y border-line py-4"><EmptyState title="No jobs saved yet" body="Save a job on the Opportunities page, then come back to tailor your CV for it." /></div>;
  }

  const fileName = () => `${name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "CV"}.html`;
  const html = () => (result ? cvToHtml(result, name) : "");

  async function copy() {
    try { await navigator.clipboard.writeText(text); toast.success("CV text copied"); }
    catch { toast.error("Copy was blocked. Select the preview text and copy it by hand."); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([html()], { type: "text/html" }));
    const a = document.createElement("a"); a.href = url; a.download = fileName(); a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function saveVersion() {
    if (!job) return;
    try {
      const blob = new Blob([html()], { type: "text/html" });
      const id = newFileId();
      await putFile(id, blob);
      const v = await create("cvVersions", { name, kind: "CV", roleFocus: job.title, notes: `Generated from your CV content for ${job.title} at ${job.organization}.`, attachment: { id, name: fileName(), size: blob.size, type: "text/html" } });
      if (v && typeof v === "object" && "id" in v) await update("opportunities", job.id, { cvVersionId: (v as { id: string }).id });
      toast.success("Saved as a version and linked to this job");
    } catch (e) { reportError(e); }
  }

  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-[13.5px] text-ink-soft">Choose a job. The generator keeps the entries and lines of your own CV that match the posting best, drops the rest, and leaves your wording untouched. Read it before you send it.</p>
      <Field label="Job" htmlFor="gen-job" className="max-w-xl">
        <Select id="gen-job" value={jobId} onChange={(e) => setJobId(e.target.value)}>
          <option value="">Choose a job…</option>
          {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} · {j.organization}</option>)}
        </Select>
      </Field>
      {result && job ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <section className="blk blk-paper">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="serif text-[22px] font-medium">Draft for {job.title}</h2>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => void copy()}><ClipboardCopy /> Copy text</Button>
                <Button size="sm" variant="outline" onClick={download}><Download /> Download</Button>
                <Button size="sm" onClick={() => void saveVersion()}><Save /> Save as version</Button>
              </div>
            </div>
            <pre aria-label="CV preview" className="max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-[4px] bg-sunken p-4 font-sans text-[13px] leading-relaxed">{text}</pre>
            <p className="mt-2 text-xs text-ink-soft">The download is a plain page: open it in Word, or print it to PDF from the browser.</p>
          </section>
          <aside className="space-y-8 lg:border-l lg:border-line lg:pl-6">
            <section>
              <h3 className="serif mb-1 text-[18px] font-medium">Matches the posting</h3>
              {result.matchedWords.length ? <p className="text-[13.5px] leading-relaxed">{result.matchedWords.slice(0, 16).join(" · ")}</p> : <p className="text-[13px] text-ink-soft">Nothing in your CV content matches this posting&apos;s words yet.</p>}
            </section>
            <section>
              <h3 className="serif mb-1 text-[18px] font-medium">Asked for, not in your CV</h3>
              {result.missingSkills.length ? (
                <>
                  <p className="text-[13.5px] leading-relaxed text-clay">{result.missingSkills.join(" · ")}</p>
                  <p className="mt-2 text-xs text-ink-soft">Add one to your CV content only if it is true for you. The generator will not invent it.</p>
                </>
              ) : <p className="text-[13px] text-ink-soft">{job.requiredSkills.length ? "Every skill listed for this job appears somewhere in your CV content." : "This job has no required skills saved, so only its title and notes were used."}</p>}
            </section>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
