"use client";

import { useState } from "react";
import { Copy, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { Cell, SavedText } from "@/components/ui/inline-edit";
import { Block } from "@/components/ui/surface";
import { reportError, useData } from "@/lib/data/provider";
import type { Settings } from "@/lib/domain/schemas";

/** Plain text of the profile as typed, ready to paste somewhere else. */
export function profileText(s: Pick<Settings, "displayName" | "headline" | "about" | "profileLinks">) {
  return [s.displayName, s.headline, s.about, s.profileLinks.map((l) => `${l.label}: ${l.url}`).join("\n")].map((x) => x?.trim()).filter(Boolean).join("\n\n");
}

export function Professional() {
  const { settings, updateSettings } = useData();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const save = async (patch: Partial<Settings>) => { try { await updateSettings(patch); return true; } catch (e) { reportError(e); return false; } };
  const empty = !settings.headline && !settings.about && settings.profileLinks.length === 0;
  async function addLink() {
    if (!label.trim() || !url.trim()) { toast.error("A link needs a label and an address."); return; }
    if (!/^https?:\/\/\S+\.\S+/.test(url.trim())) { toast.error("Start the address with http:// or https://"); return; }
    if (await save({ profileLinks: [...settings.profileLinks, { label: label.trim(), url: url.trim() }] })) { setLabel(""); setUrl(""); }
  }
  return (
    <div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-12">
      <Block variant="paper" title="Professional profile" eyebrow="How you describe yourself" note="Kept in this browser. Write it once, copy it wherever you need it." className="lg:col-span-7">
        <div className="space-y-4">
          <div>
            <p className="mb-1 text-xs font-medium text-ink-soft">Name</p>
            <Cell label="Name" value={settings.displayName ?? ""} placeholder="Your name" onCommit={(v) => save({ displayName: v.trim() })} className="max-w-sm border-control" />
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-ink-soft">Headline, one line</p>
            <Cell label="Headline" value={settings.headline} placeholder="e.g. Product designer moving into education marketing" onCommit={(v) => save({ headline: v.trim() })} className="border-control" />
          </div>
          <SavedText label="About" rows={6} value={settings.about} onSave={(v) => void save({ about: v })} placeholder="Two or three short paragraphs: what you do, what you are good at, what you are looking for." />
        </div>
      </Block>

      <div className="space-y-10 lg:col-span-5 lg:mt-10">
        <Block variant="plate" title="Links">
          {settings.profileLinks.length === 0 ? <p className="text-[13.5px] text-ink-soft">No links yet. Add a portfolio, LinkedIn page or anything you want to share.</p> : (
            <ul className="divide-y divide-line">
              {settings.profileLinks.map((l, i) => (
                <li key={`${l.url}-${i}`} className="flex items-center justify-between gap-2 py-1.5 text-[14px]">
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-ocean underline underline-offset-4">{l.label}</a>
                  <Button size="sm" variant="ghost" aria-label={`Remove ${l.label}`} className="hover:text-rust" onClick={() => void save({ profileLinks: settings.profileLinks.filter((_, j) => j !== i) })}><X /></Button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={(e) => { e.preventDefault(); void addLink(); }} className="mt-3 grid gap-2 border-t border-ink pt-3">
            <div><label htmlFor="pl-l" className="mb-1 block text-xs font-medium text-ink-soft">Label</label><Input id="pl-l" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Portfolio" /></div>
            <div><label htmlFor="pl-u" className="mb-1 block text-xs font-medium text-ink-soft">Address</label><Input id="pl-u" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></div>
            <Button type="submit" className="justify-self-start"><Plus /> Add link</Button>
          </form>
        </Block>

        <div>
          <Button disabled={empty} onClick={async () => { try { await navigator.clipboard.writeText(profileText(settings)); toast.success("Profile copied as text"); } catch { toast.error("Your browser would not let me copy. Select the text and copy it by hand."); } }}><Copy /> Copy profile as text</Button>
          {empty ? <p className="mt-2 text-[12.5px] text-ink-soft">Fill in a headline, about text or a link first.</p> : null}
        </div>
      </div>
    </div>
  );
}
