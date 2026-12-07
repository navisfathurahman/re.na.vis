"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import {
  PROFICIENCY_LEVELS,
  READING_STATUSES,
  RESOURCE_TYPES,
  SKILL_CATEGORIES,
  SKILL_CLASSIFICATIONS,
  SKILL_CLASSIFICATION_LABEL,
} from "@/lib/domain/constants";
import { optionalUrl, type Skill } from "@/lib/domain/schemas";
import type { SkillCategory } from "@/lib/domain/constants";
import { reportError, useData } from "@/lib/data/provider";
import { deleteFile } from "@/lib/data/files";
import { IconPicker, type IconValue } from "@/components/skills/skill-icon";

type FormProps = { onDone: () => void };

export function Actions({ submitting, label, onCancel }: { submitting: boolean; label: string; onCancel: () => void }) {
  return (
    <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
      <Button variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" variant="primary" disabled={submitting}>
        {submitting ? "Saving…" : label}
      </Button>
    </div>
  );
}

const OptionList = ({ values }: { values: readonly string[] }) => (
  <>
    {values.map((v) => (
      <option key={v} value={v}>
        {v}
      </option>
    ))}
  </>
);

/* ── Skill ───────────────────────────────────────────────── */
const skillForm = z.object({
  name: z.string().trim().min(1, "Name the skill").max(120),
  category: z.enum(SKILL_CATEGORIES),
  classification: z.enum(SKILL_CLASSIFICATIONS),
  /** "" = not rated. Only you set this. */
  level: z.enum(["", "1", "2", "3", "4", "5"]),
  notes: z.string().optional(),
});

export function SkillForm({ onDone, editing, defaultCategory }: FormProps & { editing?: Skill; defaultCategory?: SkillCategory }) {
  const { create, update, tables } = useData();
  const [dupe, setDupe] = useState<string | null>(null);
  const [look, setLook] = useState<IconValue>({ icon: editing?.icon, image: editing?.image });
  const originalImage = editing?.image?.id;
  /** A picture added in this form but never saved is deleted again, so it does not pile up in browser storage. */
  const dropUnsaved = async (keep?: string) => { if (look.image && look.image.id !== originalImage && look.image.id !== keep) await deleteFile(look.image.id).catch(() => undefined); };
  const changeLook = async (next: IconValue) => { await dropUnsaved(next.image?.id); setLook(next); };
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof skillForm>, unknown, z.output<typeof skillForm>>({
    resolver: zodResolver(skillForm),
    defaultValues: {
      name: editing?.name ?? "",
      category: editing?.category ?? defaultCategory ?? "Hard skill",
      classification: editing?.classification ?? "existing",
      level: editing?.currentProficiency ? (String(editing.currentProficiency) as "1") : "",
      notes: editing?.notes ?? "",
    },
  });

  async function onSubmit(v: z.output<typeof skillForm>) {
    if (tables.skills.some((s) => s.id !== editing?.id && s.name.toLowerCase() === v.name.toLowerCase())) {
      setDupe(`“${v.name}” is already in your Skill Lab.`);
      return;
    }
    const payload = { name: v.name, category: v.category, classification: v.classification, currentProficiency: v.level ? Number(v.level) : null, notes: v.notes, icon: look.icon, image: look.image };
    try {
      if (editing) await update("skills", editing.id, payload);
      else await create("skills", payload);
      if (originalImage && look.image?.id !== originalImage) await deleteFile(originalImage).catch(() => undefined);
      toast.success(editing ? "Skill updated" : "Skill added");
      onDone();
    } catch (e) {
      reportError(e);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
        <Field label="Skill" htmlFor="s-name" error={errors.name?.message ?? dupe ?? undefined} className="sm:col-span-2">
          <Input id="s-name" autoFocus placeholder="e.g. Policy analysis" {...register("name", { onChange: () => setDupe(null) })} />
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-[13px] font-medium">Icon</p>
          <IconPicker name={watch("name") ?? ""} value={look} onChange={(v) => void changeLook(v)} />
        </div>
        <Field label="Type" htmlFor="s-cat">
          <Select id="s-cat" {...register("category")}>
            <OptionList values={SKILL_CATEGORIES} />
          </Select>
        </Field>
        <Field label="Where you are with it" htmlFor="s-class">
          <Select id="s-class" {...register("classification")}>
            {SKILL_CLASSIFICATIONS.map((c) => (
              <option key={c} value={c}>
                {SKILL_CLASSIFICATION_LABEL[c]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Your level" htmlFor="s-level" hint="Optional. You decide; nothing is rated for you." className="sm:col-span-2">
          <Select id="s-level" {...register("level")}>
            <option value="">Not rated</option>
            {PROFICIENCY_LEVELS.map((l, i) => (
              <option key={l} value={i + 1}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Notes" htmlFor="s-notes" className="sm:col-span-2">
          <Textarea id="s-notes" rows={3} placeholder="Where you used it, a course, a link…" {...register("notes")} />
        </Field>
      </div>
      <Actions submitting={isSubmitting} label={editing ? "Save changes" : "Add skill"} onCancel={() => { void dropUnsaved().then(onDone); }} />
    </form>
  );
}

/* ── Resource ────────────────────────────────────────────── */
const resourceForm = z.object({
  title: z.string().trim().min(1, "Add a title").max(240),
  url: optionalUrl,
  type: z.enum(RESOURCE_TYPES),
  topic: z.string().trim().max(120).optional(),
  collection: z.string().trim().max(80).optional(),
  readingStatus: z.enum(READING_STATUSES),
});

export function ResourceForm({ onDone }: FormProps) {
  const { create, tables } = useData();
  const shelves = [...new Set(tables.resources.map((r) => r.collection).filter((c): c is string => !!c))].sort();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof resourceForm>, unknown, z.output<typeof resourceForm>>({
    resolver: zodResolver(resourceForm),
    defaultValues: { title: "", url: "", type: "Report", topic: "", readingStatus: "To Read" },
  });

  async function onSubmit(v: z.output<typeof resourceForm>) {
    try {
      await create("resources", { ...v, topic: v.topic || undefined, collection: v.collection || undefined });
      toast.success("Resource saved");
      onDone();
    } catch (e) {
      reportError(e);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
        <Field label="URL" htmlFor="r-url" error={errors.url?.message} className="sm:col-span-2">
          <Input id="r-url" inputMode="url" placeholder="https://" {...register("url")} />
        </Field>
        <Field label="Title" htmlFor="r-title" error={errors.title?.message} className="sm:col-span-2">
          <Input id="r-title" autoFocus {...register("title")} />
        </Field>
        <Field label="Type" htmlFor="r-type">
          <Select id="r-type" {...register("type")}>
            <OptionList values={RESOURCE_TYPES} />
          </Select>
        </Field>
        <Field label="Reading status" htmlFor="r-status">
          <Select id="r-status" {...register("readingStatus")}>
            <OptionList values={READING_STATUSES} />
          </Select>
        </Field>
        <Field label="Topic" htmlFor="r-topic">
          <Input id="r-topic" placeholder="e.g. Nature-based Solutions" {...register("topic")} />
        </Field>
        <Field label="Shelf (optional)" htmlFor="r-shelf" hint="Resources on the same shelf sit together in the Library.">
          <Input id="r-shelf" list="r-shelves" placeholder="e.g. Climate finance" {...register("collection")} />
          <datalist id="r-shelves">{shelves.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
      </div>
      <Actions submitting={isSubmitting} label="Save resource" onCancel={onDone} />
    </form>
  );
}
