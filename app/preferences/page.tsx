"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/confirm";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { Card } from "@/components/ui/surface";
import { defaultFitPrefs, fitPrefsSchema, type FitPrefs } from "@/lib/domain/fit-prefs";
import { fitFor, formatIDR, isScored } from "@/lib/domain/fit";
import { reportError, useData } from "@/lib/data/provider";
import { parseNumber } from "@/lib/domain/parse-posting";

const uid = () => Math.random().toString(36).slice(2, 9);

/** A number field that holds free text while typing and only commits valid numbers. */
function NumField({ id, label, value, onChange, suffix, min = 0, max }: { id: string; label: string; value: number; onChange: (n: number) => void; suffix?: string; min?: number; max?: number }) {
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  if (value !== last) { setLast(value); setText(String(value)); }
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-ink-soft">{label}</label>
      <div className="flex items-center gap-2">
        <Input id={id} inputMode="decimal" value={text} onChange={(e) => {
          setText(e.target.value);
          const n = parseNumber(e.target.value.trim());
          if (n !== null && n >= min && (max === undefined || n <= max)) { setLast(n); onChange(n); }
        }} />
        {suffix ? <span className="text-xs text-ink-faint">{suffix}</span> : null}
      </div>
    </div>
  );
}

export default function PreferencesPage() {
  const { settings, updateSettings, tables } = useData();
  const confirm = useConfirm();
  const [draft, setDraft] = useState<FitPrefs>(settings.fit);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings.fit);

  const set = (patch: Partial<FitPrefs>) => setDraft((d) => ({ ...d, ...patch }));
  const total = draft.weights.role + draft.weights.salary + draft.weights.prestige + draft.weights.experience;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  // What would change: top 3 of the user's own jobs under the draft vs saved prefs.
  const preview = useMemo(() => {
    const live = tables.opportunities.filter((o) => !o.archived && isScored(o));
    const rank = (p: FitPrefs) => live.map((o) => ({ o, f: fitFor(o, p).total })).sort((a, b) => b.f - a.f).slice(0, 3);
    return { saved: rank(settings.fit), next: rank(draft), n: live.length };
  }, [tables.opportunities, settings.fit, draft]);

  async function save() {
    const parsed = fitPrefsSchema.safeParse(draft);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check your values."); return; }
    if (total <= 0) { toast.error("At least one weight must be above zero."); return; }
    if (!(draft.salary.floor <= draft.salary.target && draft.salary.target <= draft.salary.stretch)) { toast.error("Salary must run floor ≤ target ≤ stretch."); return; }
    setSaving(true);
    try { await updateSettings({ fit: parsed.data }); toast.success("Priorities saved. Rankings updated."); } catch (e) { reportError(e); } finally { setSaving(false); }
  }

  const setFam = (id: string, patch: Partial<FitPrefs["roleFamilies"][number]>) => set({ roleFamilies: draft.roleFamilies.map((f) => (f.id === id ? { ...f, ...patch } : f)) });

  return (
    <>
      <PageHeader eyebrow="Fit preferences" title="What counts as the best role"
        intro="Every score in RENAVIS comes from the settings on this page. The starting values are guesses, so change anything." />

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-12">
          {/* Weights */}
          <section className="blk blk-paper">
            <h2 className="serif text-[22px] font-medium">1. How much each criterion matters</h2>
            <p className="mb-4 mt-1 text-[13px] text-ink-soft">Drag to set relative importance. Shares are normalised, so only the proportions matter.</p>
            <div className="space-y-4">
              {(["salary", "prestige", "role", "experience"] as const).map((k) => (
                <div key={k} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-3">
                  <label htmlFor={`w-${k}`} className="text-[13px] font-medium capitalize">{k === "experience" ? "Experience" : k}</label>
                  <input id={`w-${k}`} type="range" min={0} max={100} step={5} value={draft.weights[k]} className="w-full accent-tone"
                    onChange={(e) => set({ weights: { ...draft.weights, [k]: Number(e.target.value) } })} />
                  <span className="text-right text-[13px] tabular-nums text-ink-soft">{pct(draft.weights[k])}%</span>
                </div>
              ))}
            </div>
            <div className="mt-5 grid gap-3 border-t border-line pt-4 sm:grid-cols-[1fr_9rem_9rem] sm:items-end">
              <p className="text-[13px] text-ink-soft"><span className="font-medium text-ink">Experience limit.</span> A job that asks for up to this many years scores 100. Each extra year drops the score fast. “Under 3 years” means 2.</p>
              <div><label htmlFor="exp-max" className="mb-1 block text-xs font-medium text-ink-soft">Your years</label>
                <Input id="exp-max" type="number" min={0} max={20} step={1} value={draft.experience.maxYears} onChange={(e) => set({ experience: { ...draft.experience, maxYears: Math.max(0, Number(e.target.value) || 0) } })} /></div>
              <div><label htmlFor="exp-unk" className="mb-1 block text-xs font-medium text-ink-soft">Score if not stated</label>
                <Input id="exp-unk" type="number" min={0} max={100} value={draft.experience.unknownScore} onChange={(e) => set({ experience: { ...draft.experience, unknownScore: Math.min(100, Math.max(0, Number(e.target.value) || 0)) } })} /></div>
            </div>
          </section>

          {/* Role families */}
          <section className="rule-top pt-3">
            <h2 className="serif text-[22px] font-medium">2. Which roles you want</h2>
            <p className="mb-4 mt-1 text-[13px] text-ink-soft">A job title is matched to a family by keyword (at the start of a word). Priority is how much you want that kind of role. The best match wins.</p>
            <ul className="divide-y divide-line border-y border-line">
              {draft.roleFamilies.map((f) => (
                <li key={f.id} className="grid gap-2 py-3 sm:grid-cols-[10rem_1fr_6rem_auto] sm:items-end">
                  <div><label htmlFor={`fn-${f.id}`} className="mb-1 block text-xs font-medium text-ink-soft">Name</label>
                    <Input id={`fn-${f.id}`} value={f.name} onChange={(e) => setFam(f.id, { name: e.target.value })} /></div>
                  <div><label htmlFor={`fk-${f.id}`} className="mb-1 block text-xs font-medium text-ink-soft">Keywords (comma-separated)</label>
                    <Input id={`fk-${f.id}`} defaultValue={f.keywords.join(", ")} onBlur={(e) => setFam(f.id, { keywords: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} /></div>
                  <NumField id={`fp-${f.id}`} label="Priority 0–100" value={f.priority} max={100} onChange={(n) => setFam(f.id, { priority: n })} />
                  <Button variant="ghost" size="sm" aria-label={`Remove ${f.name}`} onClick={() => set({ roleFamilies: draft.roleFamilies.filter((x) => x.id !== f.id) })}><Trash2 /></Button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-end gap-4">
              <Button variant="outline" size="sm" onClick={() => set({ roleFamilies: [...draft.roleFamilies, { id: uid(), name: "New role", keywords: ["keyword"], priority: 50 }] })}><Plus /> Add role family</Button>
              <div className="w-40"><NumField id="unmatched" label="Score if nothing matches" value={draft.unmatchedRoleScore} max={100} onChange={(n) => set({ unmatchedRoleScore: n })} /></div>
            </div>
          </section>

          {/* Salary */}
          <section className="blk blk-plate">
            <h2 className="serif text-[22px] font-medium">3. What pay is good</h2>
            <p className="mb-4 mt-1 text-[13px] text-ink-soft">Monthly, in IDR. Below the floor scores low, the target scores well, the stretch scores 100. Other currencies are converted with the rates below.</p>
            <div className="grid gap-4 sm:grid-cols-4">
              <NumField id="floor" label="Floor" value={draft.salary.floor} suffix="/mo" onChange={(n) => set({ salary: { ...draft.salary, floor: n } })} />
              <NumField id="target" label="Target" value={draft.salary.target} suffix="/mo" onChange={(n) => set({ salary: { ...draft.salary, target: n } })} />
              <NumField id="stretch" label="Stretch" value={draft.salary.stretch} suffix="/mo" onChange={(n) => set({ salary: { ...draft.salary, stretch: n } })} />
              <NumField id="unknown-pay" label="Score if pay not stated" value={draft.salary.unknownScore} max={100} onChange={(n) => set({ salary: { ...draft.salary, unknownScore: n } })} />
            </div>
            <p className="mt-2 text-xs text-ink-soft">Now: floor {formatIDR(draft.salary.floor)}, target {formatIDR(draft.salary.target)}, stretch {formatIDR(draft.salary.stretch)} per month.</p>
            <h3 className="eyebrow mb-2 mt-5">Exchange rates to IDR (approximate, edit to current)</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {Object.entries(draft.rates).map(([cur, rate]) => (
                <div key={cur} className="flex items-end gap-1">
                  <div className="flex-1"><NumField id={`r-${cur}`} label={cur} value={rate} onChange={(n) => set({ rates: { ...draft.rates, [cur]: n } })} /></div>
                  {cur !== "IDR" ? <Button variant="ghost" size="sm" aria-label={`Remove ${cur}`} onClick={() => { const r = { ...draft.rates }; delete r[cur]; set({ rates: r }); }}><Trash2 /></Button> : null}
                </div>
              ))}
              <AddCurrency existing={Object.keys(draft.rates)} onAdd={(c) => set({ rates: { ...draft.rates, [c]: 1 } })} />
            </div>
          </section>

          {/* Prestige */}
          <section className="blk blk-paper">
            <h2 className="serif text-[22px] font-medium">4. Which organisations carry prestige</h2>
            <p className="mb-4 mt-1 text-[13px] text-ink-soft">Tier 5 is the most prestigious. An organisation name is matched as whole words, longest name first. You can also set a tier on a single job.</p>
            <div className="mb-4 w-56"><label htmlFor="unk-tier" className="mb-1 block text-xs font-medium text-ink-soft">Tier for organisations not listed</label>
              <Select id="unk-tier" value={draft.unknownOrgTier} onChange={(e) => set({ unknownOrgTier: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((t) => <option key={t} value={t}>Tier {t}</option>)}</Select></div>
            {[5, 4, 3, 2, 1].map((tier) => {
              const items = draft.orgTiers.filter((o) => o.tier === tier);
              return (
                <div key={tier} className="mb-4">
                  <h3 className="eyebrow mb-1.5">Tier {tier} <span className="text-ink-soft">({items.length})</span></h3>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((o) => (
                      <span key={o.id} className="inline-flex items-center gap-1 rounded-[4px] border border-control py-0.5 pl-2.5 pr-1 text-xs">
                        {o.pattern}
                        <button type="button" aria-label={`Remove ${o.pattern}`} className="grid size-4 place-items-center rounded-[3px] text-ink-soft hover:bg-sunken hover:text-rust" onClick={() => set({ orgTiers: draft.orgTiers.filter((x) => x.id !== o.id) })}>×</button>
                      </span>
                    ))}
                    <AddOrg tier={tier} onAdd={(pattern) => set({ orgTiers: [...draft.orgTiers, { id: uid(), pattern, tier }] })} />
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        {/* Sticky side panel */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-4">
            <p className="eyebrow mb-2">Effect on your jobs</p>
            {preview.n === 0 ? <p className="text-[13px] text-ink-soft">Add jobs and you will see how these settings change the ranking.</p> : (
              <div className="space-y-3 text-[13px]">
                <div><p className="mb-1 text-xs text-ink-soft">Saved</p><ol className="space-y-0.5">{preview.saved.map(({ o, f }) => <li key={o.id} className="flex justify-between gap-2"><span className="truncate">{o.title}</span><span className="tabular-nums text-ink-soft">{f}</span></li>)}</ol></div>
                <div><p className="mb-1 text-xs text-ink-soft">With your edits</p><ol className="space-y-0.5">{preview.next.map(({ o, f }) => <li key={o.id} className="flex justify-between gap-2"><span className="truncate">{o.title}</span><span className="font-medium tabular-nums">{f}</span></li>)}</ol></div>
              </div>
            )}
            <div className="mt-4 flex flex-col gap-2">
              <Button variant="primary" onClick={save} disabled={!dirty || saving}>{saving ? "Saving…" : dirty ? "Save changes" : "Saved"}</Button>
              <Button variant="outline" onClick={() => setDraft(settings.fit)} disabled={!dirty}>Discard edits</Button>
              <Button variant="ghost" onClick={async () => { if (await confirm({ title: "Reset every fit setting?", body: "Everything returns to the starting values.", confirmLabel: "Reset" })) setDraft(defaultFitPrefs()); }}><RotateCcw /> Reset to defaults</Button>
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}

function AddOrg({ tier, onAdd }: { tier: number; onAdd: (p: string) => void }) {
  const [v, setV] = useState("");
  const add = () => { if (v.trim()) { onAdd(v.trim()); setV(""); } };
  return (
    <form onSubmit={(e) => { e.preventDefault(); add(); }} className="inline-flex items-center gap-1">
      <Input aria-label={`Add organisation to tier ${tier}`} placeholder="Add…" value={v} onChange={(e) => setV(e.target.value)} className="h-7 w-28 text-xs" />
    </form>
  );
}

function AddCurrency({ existing, onAdd }: { existing: string[]; onAdd: (c: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); const c = v.trim().toUpperCase(); if (/^[A-Z]{3}$/.test(c) && !existing.includes(c)) { onAdd(c); setV(""); } else toast.error("Use a new 3-letter currency code."); }}>
      <label htmlFor="add-cur" className="mb-1 block text-xs font-medium text-ink-soft">Add currency</label>
      <Input id="add-cur" placeholder="e.g. JPY, then Enter" value={v} onChange={(e) => setV(e.target.value)} maxLength={3} />
    </form>
  );
}
