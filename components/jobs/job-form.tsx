"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ClipboardPaste, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { APPLICATION_STATUSES, AWAITING_REPLY_STATUSES, OPPORTUNITY_CATEGORIES, PRIORITIES, WORK_ARRANGEMENTS } from "@/lib/domain/constants";
import { fitFor, isScored } from "@/lib/domain/fit";
import { parseLink, parseNumber, parsePosting } from "@/lib/domain/parse-posting";
import { dateStr, opportunityInputSchema, optionalUrl, type Opportunity } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";
import { splitTags } from "@/lib/utils";
import { Actions } from "@/components/capture/capture-forms";
import { FitRing, scoreTone } from "./fit-ui";

const money = z
  .string()
  .trim()
  .refine((v) => v === "" || parseNumber(v) !== null, "Enter a number, e.g. 15000000");

const jobForm = z
  .object({
    url: optionalUrl,
    title: z.string().trim().min(1, "Add the position or opportunity title").max(200),
    organization: z.string().trim().min(1, "Add the organisation").max(200),
    category: z.enum(OPPORTUNITY_CATEGORIES),
    country: z.string().trim().optional(),
    workArrangement: z.enum([...WORK_ARRANGEMENTS, ""]),
    employmentType: z.string().trim().optional(),
    salaryMin: money,
    salaryMax: money,
    salaryCurrency: z.string().min(1),
    salaryPeriod: z.enum(["month", "year"]),
    minYears: z.string().optional(),
    cvVersionId: z.string().optional(),
    prestigeTier: z.enum(["", "1", "2", "3", "4", "5"]),
    roleFamilyId: z.string(),
    deadline: dateStr,
    priority: z.enum(PRIORITIES),
    status: z.enum(APPLICATION_STATUSES),
    followUpDate: dateStr,
    requiredSkills: z.string().optional(),
    notes: z.string().optional(),
  })
  .refine((v) => v.salaryMax === "" || v.salaryMin === "" || (parseNumber(v.salaryMax) ?? 0) >= (parseNumber(v.salaryMin) ?? 0), {
    path: ["salaryMax"],
    message: "Maximum must be at least the minimum",
  });

type In = z.input<typeof jobForm>;
type Out = z.output<typeof jobForm>;

const num = (s: string | undefined) => (s && s.trim() !== "" ? parseNumber(s.trim()) : null);
const str = (n: number | null | undefined) => (n == null ? "" : String(n));

function toPayload(v: In | Out) {
  const country = v.country?.trim();
  const international = v.category === "International remote job" || (!!country && !["indonesia", "id"].includes(country.toLowerCase()));
  return {
    title: v.title,
    organization: v.organization,
    url: v.url || undefined,
    category: v.category,
    country: country || undefined,
    workArrangement: v.workArrangement || undefined,
    employmentType: v.employmentType || undefined,
    salaryMin: num(v.salaryMin),
    salaryMax: num(v.salaryMax),
    salaryCurrency: v.salaryCurrency,
    salaryPeriod: v.salaryPeriod,
    cvVersionId: v.cvVersionId || undefined,
    minYears: v.minYears && v.minYears.trim() !== "" && Number.isFinite(Number(v.minYears)) ? Math.max(0, Number(v.minYears)) : null,
    prestigeTier: v.prestigeTier ? Number(v.prestigeTier) : null,
    roleFamilyId: v.roleFamilyId || undefined,
    deadline: v.deadline || undefined,
    priority: v.priority,
    status: v.status,
    followUpDate: (AWAITING_REPLY_STATUSES as readonly string[]).includes(v.status) ? v.followUpDate || undefined : undefined,
    requiredSkills: splitTags(v.requiredSkills),
    notes: v.notes || undefined,
    scope: international ? ("international" as const) : ("domestic" as const),
  };
}

export function JobForm({ editing, prefill, onDone }: { editing?: Opportunity; prefill?: { url?: string; title?: string; organization?: string }; onDone: () => void }) {
  const { create, update, settings, tables } = useData();
  const prefs = settings.fit;
  const [paste, setPaste] = useState("");
  const [link, setLink] = useState(prefill?.url ?? "");

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<In, unknown, Out>({
    resolver: zodResolver(jobForm),
    defaultValues: {
      url: editing?.url ?? prefill?.url ?? "",
      title: editing?.title ?? prefill?.title ?? "",
      organization: editing?.organization ?? prefill?.organization ?? "",
      category: editing?.category ?? "Full-time job",
      country: editing ? (editing.country ?? "") : "Indonesia",
      workArrangement: editing?.workArrangement ?? "",
      employmentType: editing?.employmentType ?? "",
      salaryMin: str(editing?.salaryMin),
      salaryMax: str(editing?.salaryMax),
      salaryCurrency: editing?.salaryCurrency ?? "IDR",
      salaryPeriod: editing?.salaryPeriod ?? "month",
      cvVersionId: editing?.cvVersionId ?? "",
      minYears: editing?.minYears == null ? "" : String(editing.minYears),
      prestigeTier: editing?.prestigeTier ? (String(editing.prestigeTier) as "1") : "",
      roleFamilyId: editing?.roleFamilyId ?? "",
      deadline: editing?.deadline ?? "",
      priority: editing?.priority ?? "Medium",
      status: editing?.status ?? "Saved",
      followUpDate: editing?.followUpDate ?? "",
      requiredSkills: editing?.requiredSkills.join(", ") ?? "",
      notes: editing?.notes ?? "",
    },
  });

  const values = useWatch({ control });
  const status = values.status ?? "Saved";
  const showFollowUp = (AWAITING_REPLY_STATUSES as readonly string[]).includes(status);

  // Live preview: same engine as the database, run on what is typed so far.
  const preview = (() => {
    if (!values.title?.trim() || !values.category) return null;
    const parsed = opportunityInputSchema.safeParse(toPayload({ ...(values as In), organization: values.organization || " " }));
    if (!parsed.success) return null;
    const row: Opportunity = { ...parsed.data, id: "preview", userId: "", createdAt: "", updatedAt: "" };
    return { fit: fitFor(row, prefs), scored: isScored(row) };
  })();

  function applyLink() {
    const p = parseLink(link);
    if (!p) { toast.error("That does not look like a web link."); return; }
    setValue("url", p.url, { shouldValidate: true });
    const bits = ["link"];
    if (p.organization && !values.organization?.trim()) { setValue("organization", p.organization, { shouldValidate: true }); bits.push("organisation"); }
    if (p.title && !values.title?.trim()) { setValue("title", p.title, { shouldValidate: true }); bits.push("title"); }
    toast.success(`Saved: ${bits.join(", ")}. Check them, then paste the posting text to fill the rest.`);
  }

  function readPosting() {
    if (!paste.trim()) return;
    const p = parsePosting(paste);
    if (p.title) setValue("title", p.title, { shouldValidate: true });
    if (p.organization) setValue("organization", p.organization, { shouldValidate: true });
    if (p.url) setValue("url", p.url, { shouldValidate: true });
    if (p.country) setValue("country", p.country);
    if (p.workArrangement) setValue("workArrangement", p.workArrangement);
    if (p.employmentType) setValue("employmentType", p.employmentType);
    if (p.deadline) setValue("deadline", p.deadline, { shouldValidate: true });
    if (p.minYears !== undefined) setValue("minYears", String(p.minYears));
    if (p.salary) {
      setValue("salaryMin", String(p.salary.min));
      setValue("salaryMax", p.salary.max ? String(p.salary.max) : "");
      setValue("salaryCurrency", p.salary.currency in prefs.rates ? p.salary.currency : "IDR");
      setValue("salaryPeriod", p.salary.period);
    }
    if (p.found.length === 0) toast.message("Nothing recognisable found. Fill the fields in by hand.");
    else toast.success(`Found: ${p.found.join(", ")}. Please check each one.${p.salary?.note ? " " + p.salary.note : ""}`);
  }

  async function onSubmit(v: Out) {
    try {
      const payload = toPayload(v);
      if (editing) await update("opportunities", editing.id, payload);
      else await create("opportunities", payload);
      toast.success(editing ? "Job updated" : "Job saved");
      onDone();
    } catch (e) {
      reportError(e);
    }
  }

  const currencies = Object.keys(prefs.rates);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="space-y-6 px-5 py-4">
        {!editing ? (
          <section className="rounded-md border border-dashed border-control bg-paper p-3">
            <label htmlFor="j-link" className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
              <Link2 className="size-3.5" /> Paste a link to the job (optional)
            </label>
            <div className="mt-1.5 flex gap-2">
              <Input id="j-link" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" className="bg-surface" />
              <Button size="sm" onClick={applyLink} disabled={!link.trim()}>Use link</Button>
            </div>
            <p className="mt-1.5 text-xs text-ink-faint">The app cannot open the page for you. It keeps the link, and fills the organisation or title only when the link makes them clear. Open the page, copy the posting, and paste it below.</p>
            <label htmlFor="j-paste" className="mt-3 flex items-center gap-1.5 text-xs font-medium text-ink-soft border-t border-line pt-3">
              <ClipboardPaste className="size-3.5" /> Paste the posting text (optional)
            </label>
            <Textarea id="j-paste" rows={3} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste the job ad here, then press “Read posting”." className="mt-1.5 bg-surface" />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-ink-faint">Simple pattern matching for title, pay, deadline and arrangement. Not AI. Always check the result.</p>
              <Button size="sm" onClick={readPosting} disabled={!paste.trim()}>
                Read posting
              </Button>
            </div>
          </section>
        ) : null}

        <section className="grid gap-4 sm:grid-cols-2">
          <Field label="Opportunity URL" htmlFor="j-url" error={errors.url?.message} className="sm:col-span-2">
            <Input id="j-url" inputMode="url" placeholder="https://" {...register("url")} />
          </Field>
          <Field label="Position / opportunity" htmlFor="j-title" error={errors.title?.message} className="sm:col-span-2">
            <Input id="j-title" autoFocus placeholder="e.g. Climate Research Analyst" {...register("title")} />
          </Field>
          <Field label="Organisation" htmlFor="j-org" error={errors.organization?.message}>
            <Input id="j-org" {...register("organization")} />
          </Field>
          <Field label="Category" htmlFor="j-cat">
            <Select id="j-cat" {...register("category")}>
              {OPPORTUNITY_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Country" htmlFor="j-country">
            <Input id="j-country" {...register("country")} />
          </Field>
          <Field label="Work arrangement" htmlFor="j-arr">
            <Select id="j-arr" {...register("workArrangement")}>
              <option value="">Not specified</option>
              {WORK_ARRANGEMENTS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Employment type" htmlFor="j-emp">
            <Input id="j-emp" placeholder="Full-time, consultant…" {...register("employmentType")} />
          </Field>
          <Field label="Application deadline" htmlFor="j-deadline" error={errors.deadline?.message}>
            <Input id="j-deadline" type="date" {...register("deadline")} />
          </Field>
        </section>

        <section className="space-y-3">
          <h3 className="eyebrow">Experience, pay and prestige</h3>
          <Field label="Years of experience asked (minimum)" htmlFor="j-years" hint={`Your limit is ${prefs.experience.maxYears} years. Leave empty if the posting does not say. 0 means fresh graduates are welcome.`}>
            <Input id="j-years" inputMode="decimal" placeholder="Not stated" className="max-w-40" {...register("minYears")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Salary min" htmlFor="j-smin" error={errors.salaryMin?.message}>
              <Input id="j-smin" inputMode="decimal" placeholder="Not stated" {...register("salaryMin")} />
            </Field>
            <Field label="Salary max" htmlFor="j-smax" error={errors.salaryMax?.message}>
              <Input id="j-smax" inputMode="decimal" placeholder="Optional" {...register("salaryMax")} />
            </Field>
            <Field label="Currency" htmlFor="j-cur">
              <Select id="j-cur" {...register("salaryCurrency")}>
                {currencies.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Per" htmlFor="j-per">
              <Select id="j-per" {...register("salaryPeriod")}>
                <option value="month">Month</option>
                <option value="year">Year</option>
              </Select>
            </Field>
            <Field label="Prestige tier" htmlFor="j-tier" hint="Blank = from your organisation list." className="sm:col-span-2">
              <Select id="j-tier" {...register("prestigeTier")}>
                <option value="">Automatic</option>
                {[5, 4, 3, 2, 1].map((t) => (
                  <option key={t} value={t}>
                    Tier {t}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Role family" htmlFor="j-fam" hint="Blank = classified from the title." className="sm:col-span-2">
              <Select id="j-fam" {...register("roleFamilyId")}>
                <option value="">Automatic</option>
                {prefs.roleFamilies.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <Field label="Priority" htmlFor="j-prio">
            <Select id="j-prio" {...register("priority")}>
              {PRIORITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Status" htmlFor="j-status">
            <Select id="j-status" {...register("status")}>
              {APPLICATION_STATUSES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          {showFollowUp ? (
            <Field label="Follow-up reminder" htmlFor="j-follow" error={errors.followUpDate?.message}>
              <Input id="j-follow" type="date" {...register("followUpDate")} />
            </Field>
          ) : null}
          <Field label="CV or portfolio sent" htmlFor="j-cv" hint={tables.cvVersions.length ? "Pick the version you used, so you can see which one gets replies." : "Add your CV versions on the CV & Portfolio page first."} className="sm:col-span-3">
            <Select id="j-cv" {...register("cvVersionId")}>
              <option value="">Not recorded</option>
              {tables.cvVersions.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.kind})</option>)}
            </Select>
          </Field>
          <Field label="Required skills" htmlFor="j-skills" hint="Comma-separated. Compared with your Skill Lab in Stage 3." className="sm:col-span-3">
            <Textarea id="j-skills" rows={2} placeholder="Policy analysis, GIS, grant writing" {...register("requiredSkills")} />
          </Field>
          <Field label="Notes" htmlFor="j-notes" className="sm:col-span-3">
            <Textarea id="j-notes" rows={2} {...register("notes")} />
          </Field>
        </section>
      </div>

      {/* Sticky footer: live fit + actions */}
      <div className="sticky bottom-0 border-t border-line bg-surface">
        {preview ? (
          <div className="flex items-center gap-3 border-b border-line px-5 py-2.5" aria-live="polite">
            {preview.scored ? (
              <>
                <FitRing score={preview.fit.total} size={40} />
                <p className="text-xs text-ink-soft">
                  <span className={`font-medium ${scoreTone(preview.fit.total)}`}>Fit {preview.fit.total}</span> · Role {preview.fit.role.score} ({preview.fit.role.match.family?.name ?? "no match"}) · Salary {preview.fit.salary.score}
                  {preview.fit.salary.known ? "" : " (not stated)"} · Prestige {preview.fit.prestige.score} · {preview.fit.level}
                </p>
              </>
            ) : (
              <p className="text-xs text-ink-faint">This category is not scored for fit (grants, scholarships, conferences and programs).</p>
            )}
          </div>
        ) : null}
        <Actions submitting={isSubmitting} label={editing ? "Save changes" : "Save job"} onCancel={onDone} />
      </div>
    </form>
  );
}
