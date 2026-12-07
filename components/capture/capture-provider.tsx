"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { JobForm } from "@/components/jobs/job-form";
import type { Opportunity, Skill } from "@/lib/domain/schemas";
import type { SkillCategory } from "@/lib/domain/constants";
import { ResourceForm, SkillForm } from "./capture-forms";

export type CaptureKind = "job" | "skill" | "resource";

type Ctx = {
  open: (kind: CaptureKind) => void;
  /** Open the job form; pass an existing opportunity to edit it. */
  openJob: (editing?: Opportunity, prefill?: { url?: string; title?: string; organization?: string }) => void;
  /** Open the skill form; pass a skill to edit it, or a category to preselect. */
  openSkill: (opts?: { editing?: Skill; category?: SkillCategory }) => void;
};

const CaptureContext = createContext<Ctx | null>(null);

const COPY: Record<CaptureKind, { title: string; description: string }> = {
  job: { title: "Add job", description: "Paste a posting or type it in. Fit is scored as you go." },
  skill: { title: "Add skill", description: "A hard skill, a soft skill or a piece of knowledge." },
  resource: { title: "Save resource", description: "Keep a paper, report, course or note." },
};

export function CaptureProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ kind: CaptureKind; editing?: Opportunity; prefill?: { url?: string; title?: string; organization?: string }; skill?: Skill; category?: SkillCategory } | null>(null);
  const close = useCallback(() => setState(null), []);
  const open = useCallback((kind: CaptureKind) => setState({ kind }), []);
  const openJob = useCallback((editing?: Opportunity, prefill?: { url?: string; title?: string; organization?: string }) => setState({ kind: "job", editing, prefill }), []);
  const openSkill = useCallback((o?: { editing?: Skill; category?: SkillCategory }) => setState({ kind: "skill", skill: o?.editing, category: o?.category }), []);
  const value = useMemo(() => ({ open, openJob, openSkill }), [open, openJob, openSkill]);

  const copy = state ? COPY[state.kind] : null;
  return (
    <CaptureContext.Provider value={value}>
      {children}
      <Dialog open={state !== null} onOpenChange={(o) => !o && close()}>
        {state && copy ? (
          <DialogContent
            title={state.kind === "job" && state.editing ? "Edit job" : state.kind === "skill" && state.skill ? "Edit skill" : copy.title}
            description={copy.description}
            className={state.kind === "job" ? "max-w-2xl" : undefined}
          >
            {state.kind === "job" && <JobForm editing={state.editing} prefill={state.prefill} onDone={close} />}
            {state.kind === "skill" && <SkillForm onDone={close} editing={state.skill} defaultCategory={state.category} />}
            {state.kind === "resource" && <ResourceForm onDone={close} />}
          </DialogContent>
        ) : null}
      </Dialog>
    </CaptureContext.Provider>
  );
}

export function useCapture() {
  const ctx = useContext(CaptureContext);
  if (!ctx) throw new Error("useCapture must be used inside <CaptureProvider>");
  return ctx;
}
