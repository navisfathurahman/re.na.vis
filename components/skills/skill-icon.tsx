"use client";

import { useRef, useState } from "react";
import { ImagePlus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { EMOJI_GROUPS, searchEmoji } from "@/lib/domain/emoji";
import type { Attachment } from "@/lib/domain/schemas";
import { MAX_FILE_BYTES, formatBytes, newFileId, putFile, shrinkImage } from "@/lib/data/files";
import { useBlobUrl } from "@/lib/data/use-blob-url";
import { reportError } from "@/lib/data/provider";
import { toneFor } from "@/lib/palette";
import { cn } from "@/lib/utils";

const SIZES = { sm: "size-7 text-[15px]", md: "size-9 text-[19px]", lg: "size-12 text-[26px]" } as const;

/** The picture, emoji, or first letter that stands for a skill. */
export function SkillIcon({ name, icon, image, size = "md", className }: { name: string; icon?: string; image?: Attachment; size?: keyof typeof SIZES; className?: string }) {
  const url = useBlobUrl(image?.id);
  const box = cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-line bg-tone-soft font-medium text-tone-ink", SIZES[size], className);
  if (image && url) return <span className={box} style={toneFor(name)}><img src={url} alt="" className="size-full object-cover" /></span>;
  if (icon) return <span className={box} style={toneFor(name)} aria-hidden>{icon}</span>;
  return <span className={box} style={toneFor(name)} aria-hidden>{name.trim().charAt(0).toUpperCase() || "?"}</span>;
}

export type IconValue = { icon?: string; image?: Attachment };

/** Searchable emoji library (350+) plus an option to attach your own picture. */
export function IconPicker({ name, value, onChange }: { name: string; value: IconValue; onChange: (v: IconValue) => void }) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState(EMOJI_GROUPS[0]!.id);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const list = searchEmoji(q, group);

  async function pick(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_FILE_BYTES) { toast.error(`“${f.name}” is larger than ${formatBytes(MAX_FILE_BYTES)}.`); return; }
    setBusy(true);
    try {
      const blob = await shrinkImage(f, 240);
      const id = newFileId();
      await putFile(id, blob);
      onChange({ icon: undefined, image: { id, name: f.name, size: blob.size, type: blob.type } });
    } catch (e) { reportError(e); } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  return (
    <div className="rounded-md border border-line bg-paper p-3">
      <div className="mb-2 flex items-center gap-3">
        <SkillIcon name={name || "Skill"} icon={value.icon} image={value.image} size="lg" />
        <div className="min-w-0 flex-1 text-xs text-ink-soft">
          {value.image ? <span className="block truncate">Your picture: {value.image.name}</span> : value.icon ? <span>Emoji picked: {value.icon}</span> : <span>No icon yet. Pick an emoji below or use your own picture.</span>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Upload a picture for this skill" onChange={(e) => void pick(e.target.files?.[0])} />
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}><ImagePlus /> {busy ? "Adding…" : "Picture"}</Button>
        {value.icon || value.image ? <Button type="button" size="sm" variant="ghost" aria-label="Remove icon" onClick={() => onChange({})}><X /></Button> : null}
      </div>
      <div className="relative mb-2">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint" aria-hidden />
        <Input aria-label="Search icons" placeholder="Search: climate, data, speak, money…" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 pl-8 text-xs" />
      </div>
      {!q.trim() ? (
        <div className="mb-2 flex flex-wrap gap-1" role="tablist" aria-label="Icon groups">
          {EMOJI_GROUPS.map((g) => (
            <button key={g.id} type="button" role="tab" aria-selected={group === g.id} onClick={() => setGroup(g.id)}
              className={cn("rounded-[4px] border px-2.5 py-0.5 text-xs", group === g.id ? "border-ink bg-ink text-paper" : "border-control bg-surface text-ink-soft hover:bg-sunken")}>{g.label}</button>
          ))}
        </div>
      ) : null}
      {list.length === 0 ? <p className="py-3 text-center text-xs text-ink-faint">No icon matches “{q}”. Try another word, or use your own picture.</p> : (
        <ul className="grid max-h-44 grid-cols-8 gap-1 overflow-y-auto sm:grid-cols-10" aria-label="Icons">
          {list.map((e) => (
            <li key={e.emoji + e.group}>
              <button type="button" title={e.words} aria-label={`Use ${e.emoji} ${e.words.split(" ")[0] ?? ""}`} aria-pressed={value.icon === e.emoji}
                onClick={() => onChange({ icon: e.emoji, image: undefined })}
                className={cn("flex size-8 w-full items-center justify-center rounded-md text-[18px] hover:bg-sunken", value.icon === e.emoji && "bg-accent-soft ring-1 ring-accent")}>{e.emoji}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
