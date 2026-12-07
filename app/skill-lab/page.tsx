"use client";

import { useState } from "react";
import { NotebookPen, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { useCapture } from "@/components/capture/capture-provider";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { JourneyDialog } from "@/components/skills/journey-dialog";
import { SkillDashboard } from "@/components/skills/skill-dashboard";
import { SkillIcon } from "@/components/skills/skill-icon";
import { Input } from "@/components/ui/form-controls";
import { Block, EmptyState } from "@/components/ui/surface";
import { PROFICIENCY_LEVELS, SKILL_CATEGORIES, SKILL_CLASSIFICATION_LABEL, type SkillCategory } from "@/lib/domain/constants";
import type { Skill } from "@/lib/domain/schemas";
import { reportError, useData } from "@/lib/data/provider";

const GROUPS: Record<SkillCategory, { title: string; hint: string; example: string }> = {
  "Hard skill": { title: "Hard skills", hint: "Things you can do and show: tools, methods, techniques.", example: "e.g. Excel, GIS, policy analysis" },
  "Soft skill": { title: "Soft skills", hint: "How you work with people and problems.", example: "e.g. Public speaking, negotiation" },
  Knowledge: { title: "Knowledge", hint: "Subjects and fields you know or want to know.", example: "e.g. Carbon markets, adaptation finance" },
};

function QuickAdd({ category }: { category: SkillCategory }) {
  const { create, tables } = useData();
  const [v, setV] = useState("");
  async function add() {
    const name = v.trim();
    if (!name) return;
    if (tables.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      toast.error(`“${name}” is already in your Skill Lab.`);
      return;
    }
    try {
      await create("skills", { name, category });
      setV("");
    } catch (e) {
      reportError(e);
    }
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex gap-2 pb-3">
      <Input aria-label={`Add to ${GROUPS[category].title}`} placeholder={GROUPS[category].example} value={v} onChange={(e) => setV(e.target.value)} />
      <Button type="submit" variant="primary" aria-label={`Add ${GROUPS[category].title}`} disabled={!v.trim()}><Plus /></Button>
    </form>
  );
}

function SkillRow({ skill, onJourney }: { skill: Skill; onJourney: (s: Skill) => void }) {
  const { remove, tables } = useData();
  const confirm = useConfirm();
  const entries = tables.skillLogs.filter((l) => l.skillId === skill.id).length;
  const { openSkill } = useCapture();
  async function del() {
    const ok = await confirm({ title: `Delete “${skill.name}”?`, body: entries > 0 ? `Its ${entries} journey ${entries === 1 ? "entry" : "entries"} and attached files are deleted too. This cannot be undone.` : "This cannot be undone." });
    if (!ok) return;
    try { await remove("skills", skill.id); toast.success("Skill deleted"); } catch (e) { reportError(e); }
  }
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-2">
        <SkillIcon name={skill.name} icon={skill.icon} image={skill.image} />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium">{skill.name}</p>
          <p className="mt-0.5 text-[12.5px] text-ink-soft">
            {[SKILL_CLASSIFICATION_LABEL[skill.classification], skill.currentProficiency ? PROFICIENCY_LEVELS[skill.currentProficiency - 1] : "Not rated", entries > 0 ? `${entries} ${entries === 1 ? "entry" : "entries"}` : null].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex shrink-0">
          <Button size="sm" variant="ghost" aria-label={`Journey for ${skill.name}`} onClick={() => onJourney(skill)}><NotebookPen /></Button>
          <Button size="sm" variant="ghost" aria-label={`Edit ${skill.name}`} onClick={() => openSkill({ editing: skill })}><Pencil /></Button>
          <Button size="sm" variant="ghost" aria-label={`Delete ${skill.name}`} className="hover:text-rust" onClick={del}><Trash2 /></Button>
        </div>
      </div>
      {skill.notes ? <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">{skill.notes}</p> : null}
    </li>
  );
}

export default function SkillLabPage() {
  const { tables } = useData();
  const { openSkill } = useCapture();
  const [journey, setJourney] = useState<{ skillId: string; date?: string } | null>(null);
  const journeySkill = journey ? tables.skills.find((s) => s.id === journey.skillId) ?? null : null;
  return (
    <>
      <PageHeader
        eyebrow="Skill Lab"
        title="Your skills"
        intro="You enter every skill yourself. Nothing is pre-filled and nothing is rated for you."
        actions={<Button variant="primary" onClick={() => openSkill()}><Plus /> Add skill</Button>}
      />
      <SkillDashboard onOpen={(s, date) => setJourney({ skillId: s.id, date })} />
      <div className="mt-14 grid items-start gap-x-8 gap-y-12 lg:grid-cols-12">
        {SKILL_CATEGORIES.map((c, i) => {
          const skills = tables.skills.filter((s) => s.category === c).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          const shape = [
            { variant: "paper" as const, cls: "lg:col-span-7" },
            { variant: "plate" as const, cls: "lg:col-span-5 lg:mt-14" },
            { variant: "folder" as const, cls: "lg:col-span-8 lg:col-start-3" },
          ][i % 3]!;
          return (
            <Block key={c} variant={shape.variant} className={shape.cls} title={`${GROUPS[c].title} (${skills.length})`} note={GROUPS[c].hint}>
              <QuickAdd category={c} />
              {skills.length === 0 ? (
                <div className="py-3"><EmptyState title={`No ${GROUPS[c].title.toLowerCase()} yet`} body="Type one above and press Enter." /></div>
              ) : (
                <ul className="divide-y divide-line border-t border-line">{skills.map((s) => <SkillRow key={s.id} skill={s} onJourney={(sk) => setJourney({ skillId: sk.id })} />)}</ul>
              )}
            </Block>
          );
        })}
      </div>
      <JourneyDialog skill={journeySkill} initialDate={journey?.date} onClose={() => setJourney(null)} />
    </>
  );
}
