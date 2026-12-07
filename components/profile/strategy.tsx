"use client";

import Link from "next/link";
import { PageColours } from "@/components/layout/page-colours";
import { Input, Select } from "@/components/ui/form-controls";
import { SavedText } from "@/components/ui/inline-edit";
import { Block } from "@/components/ui/surface";
import { CAREER_PHASES } from "@/lib/domain/constants";
import { reportError, useData } from "@/lib/data/provider";
import type { Settings } from "@/lib/domain/schemas";

export function Strategy() {
  const { settings, updateSettings } = useData();
  const save = async (patch: Partial<Settings>) => { try { await updateSettings(patch); } catch (e) { reportError(e); } };
  return (
    <div className="grid items-start gap-x-8 gap-y-12 lg:grid-cols-12">
      <Block variant="paper" title="Career vision" eyebrow="Where you are heading" note="Write it in your own words. Nothing here is generated." className="lg:col-span-8">
        <SavedText label="Your vision" rows={6} value={settings.vision} onSave={(v) => void save({ vision: v })} placeholder="Where do you want your work and life to be in ten years, and what would make it worth it?" />
      </Block>

      <Block variant="plate" title="Right now" className="lg:col-span-4 lg:mt-12">
        <div className="space-y-4">
          <div>
            <label htmlFor="cp" className="mb-1 block text-xs font-medium text-ink-soft">Current career phase</label>
            <Select id="cp" value={settings.careerPhase} onChange={(e) => void save({ careerPhase: e.target.value as Settings["careerPhase"] })}>{CAREER_PHASES.map((p) => <option key={p}>{p}</option>)}</Select>
          </div>
          <div>
            <label htmlFor="tr" className="mb-1 block text-xs font-medium text-ink-soft">Target roles (separate with commas)</label>
            <Input id="tr" key={settings.targetRoles.join("|")} defaultValue={settings.targetRoles.join(", ")} onBlur={(e) => { const next = e.target.value.split(",").map((t) => t.trim()).filter(Boolean); if (next.join("|") !== settings.targetRoles.join("|")) void save({ targetRoles: next }); }} />
          </div>
          <p className="text-[13px] text-ink-soft">Role, salary and prestige weights have their own page. <Link href="/preferences" className="font-medium text-ocean underline underline-offset-4">Open fit preferences</Link></p>
        </div>
      </Block>

      <PageColours className="lg:col-span-8 lg:col-start-3" />
    </div>
  );
}
