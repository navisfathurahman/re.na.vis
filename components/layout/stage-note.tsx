/** Honest note on a page where a planned part does not exist yet. Plain text, no box. */
export function StageNote({ stage, children }: { stage: number; children: React.ReactNode }) {
  return (
    <p className="mb-8 max-w-2xl border-t border-line pt-3 text-[13px] leading-relaxed text-ink-soft">
      <span className="font-medium text-ink">Not built yet (planned for stage {stage}).</span> {children}
    </p>
  );
}
