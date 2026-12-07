"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, format, getDay, parseISO, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { BlockEditor } from "@/components/skills/block-editor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/form-controls";
import { blocksEmpty, blocksText, newBlock, tidy } from "@/lib/domain/blocks";
import { formatDate, toDateStr, todayStr } from "@/lib/domain/dates";
import type { Attachment, Block, Skill, SkillLog } from "@/lib/domain/schemas";
import { currentStreak, formatMinutes, totalMinutes } from "@/lib/domain/skill-stats";
import { reportError, useData } from "@/lib/data/provider";
import { MAX_FILE_BYTES, deleteFile, formatBytes, newFileId, putFile } from "@/lib/data/files";
import { useBlobUrl } from "@/lib/data/use-blob-url";
import { cn } from "@/lib/utils";

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

function AttachmentChip({ a, onRemove }: { a: Attachment; onRemove: () => void }) {
  const isImage = a.type.startsWith("image/");
  const url = useBlobUrl(a.id);
  return (
    <li className="flex items-center gap-2.5 rounded-md border border-line bg-surface px-2.5 py-2">
      {isImage && url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={a.name} className="size-10 shrink-0 rounded object-cover" />
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded bg-ocean-soft text-ocean"><Paperclip className="size-4" /></span>
      )}
      <div className="min-w-0 flex-1">
        {url ? (
          <a href={url} download={a.name} target="_blank" rel="noreferrer" className="block truncate text-[13px] font-medium text-ink hover:underline">{a.name}</a>
        ) : (
          <span className="block truncate text-[13px] font-medium text-ink-soft">{a.name}</span>
        )}
        <span className="text-[11px] text-ink-faint">{formatBytes(a.size)}{url ? "" : " · file not found in this browser"}</span>
      </div>
      <Button size="sm" variant="ghost" aria-label={`Remove ${a.name}`} className="hover:text-rust" onClick={onRemove}><X /></Button>
    </li>
  );
}

/** The editor for one day's entry. Remounts when the date changes, saves by itself shortly after you stop typing. */
function EntryEditor({ skill, date, existing }: { skill: Skill; date: string; existing?: SkillLog }) {
  const { create, update, remove } = useData();
  const [blocks, setBlocks] = useState<Block[]>(existing?.blocks.length ? existing.blocks : [newBlock()]);
  const [minutes, setMinutes] = useState(existing?.minutes != null ? String(existing.minutes) : "");
  const [attachments, setAttachments] = useState<Attachment[]>(existing?.attachments ?? []);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">(existing ? "saved" : "idle");
  const fileRef = useRef<HTMLInputElement>(null);

  const logId = useRef<string | null>(existing?.id ?? null);
  const latest = useRef({ blocks, minutes, attachments });
  const dirty = useRef(false);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(() => {
    // Saves run one after another so a slow first create can never be followed by a second create.
    chain.current = chain.current.then(async () => {
      if (!dirty.current) return;
      dirty.current = false;
      const { blocks: b, minutes: m, attachments: at } = latest.current;
      const tidied = tidy(b);
      const mins = m.trim() === "" ? null : Math.max(0, Math.min(1440, Math.round(Number(m))));
      const empty = blocksEmpty(tidied) && at.length === 0 && (mins === null || Number.isNaN(mins));
      try {
        if (empty) {
          if (logId.current) { await remove("skillLogs", logId.current); logId.current = null; }
        } else {
          const body = { skillId: skill.id, date, minutes: mins !== null && !Number.isNaN(mins) ? mins : null, blocks: tidied, attachments: at };
          if (logId.current) await update("skillLogs", logId.current, body);
          else logId.current = (await create("skillLogs", body)).id;
        }
        setSaved("saved");
      } catch (e) { setSaved("idle"); reportError(e, "Could not save this entry."); }
    });
    return chain.current;
  }, [create, update, remove, skill.id, date]);

  const touch = () => {
    dirty.current = true;
    setSaved("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), 700);
  };

  // Leaving this day (or closing the dialog) saves what is pending.
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); if (dirty.current) void save(); }, [save]);

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const added: Attachment[] = [];
    for (const f of Array.from(files)) {
      if (f.size > MAX_FILE_BYTES) { toast.error(`“${f.name}” is larger than ${formatBytes(MAX_FILE_BYTES)}.`); continue; }
      try {
        const id = newFileId();
        await putFile(id, f);
        added.push({ id, name: f.name, size: f.size, type: f.type });
      } catch (e) { reportError(e, `Could not store “${f.name}”.`); }
    }
    if (added.length) { setAttachments((a) => [...a, ...added]); latest.current = { ...latest.current, attachments: [...latest.current.attachments, ...added] }; touch(); }
    if (fileRef.current) fileRef.current.value = "";
  }

  async function removeAttachment(a: Attachment) {
    await deleteFile(a.id).catch(() => undefined);
    setAttachments((x) => x.filter((y) => y.id !== a.id));
    latest.current = { ...latest.current, attachments: latest.current.attachments.filter((y) => y.id !== a.id) };
    touch();
  }

  return (
    <div className="space-y-4">
      <div className="min-h-40 rounded-[4px] border border-line bg-surface p-3 focus-within:border-ocean">
        <BlockEditor blocks={blocks} onChange={(b) => { setBlocks(b); latest.current = { ...latest.current, blocks: b }; touch(); }} />
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <label className="block">
          <span className="eyebrow mb-1 block">Time spent (min)</span>
          <Input aria-label="Minutes spent" inputMode="numeric" className="w-28" placeholder="optional" value={minutes} onChange={(e) => { const v = e.target.value.replace(/[^\d]/g, "").slice(0, 4); setMinutes(v); latest.current = { ...latest.current, minutes: v }; touch(); }} />
        </label>
        <div className="flex gap-1.5">
          {[15, 30, 60].map((m) => (
            <Button key={m} size="sm" variant="outline" onClick={() => { setMinutes(String(m)); latest.current = { ...latest.current, minutes: String(m) }; touch(); }}>{m}</Button>
          ))}
        </div>
        <p className="ml-auto text-xs text-ink-faint" aria-live="polite">{saved === "saving" ? "Saving…" : saved === "saved" ? "Saved in this browser" : ""}</p>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="eyebrow">Files</p>
          <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}><Paperclip /> Attach files</Button>
          <input ref={fileRef} type="file" multiple className="sr-only" aria-label="Attach files" onChange={(e) => void addFiles(e.target.files)} />
        </div>
        {attachments.length === 0 ? <p className="text-[13px] text-ink-faint">Photos, PDFs, certificates, anything up to {formatBytes(MAX_FILE_BYTES)} each. They stay in this browser only.</p> : (
          <ul className="grid gap-2 sm:grid-cols-2">{attachments.map((a) => <AttachmentChip key={a.id} a={a} onRemove={() => void removeAttachment(a)} />)}</ul>
        )}
      </div>
    </div>
  );
}

export function JourneyDialog({ skill, onClose, initialDate }: { skill: Skill | null; onClose: () => void; initialDate?: string }) {
  return (
    <Dialog open={!!skill} onOpenChange={(o) => { if (!o) onClose(); }}>
      {skill ? <JourneyBody key={skill.id} skill={skill} initialDate={initialDate} /> : null}
    </Dialog>
  );
}

function JourneyBody({ skill, initialDate }: { skill: Skill; initialDate?: string }) {
  const { tables } = useData();
  const today = todayStr();
  const [date, setDate] = useState(initialDate ?? today);
  const [month, setMonth] = useState(startOfMonth(parseISO(initialDate ?? today)));
  const logs = useMemo(() => tables.skillLogs.filter((l) => l.skillId === skill.id), [tables.skillLogs, skill.id]);
  const byDate = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);
  const existing = byDate.get(date);

  const days = eachDayOfInterval({ start: month, end: endOfMonth(month) });
  const lead = (getDay(month) + 6) % 7; // Monday first
  const recent = logs.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const streak = currentStreak(logs, today);

  return (
    <DialogContent title={`${skill.name} · journey`} description="One entry per day. Write what you did, learned or felt, and attach proof." className="max-w-4xl">
      <div className="grid gap-5 p-5 md:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <Button size="sm" variant="ghost" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button>
              <p className="text-[13px] font-medium" aria-live="polite">{format(month, "MMMM yyyy")}</p>
              <Button size="sm" variant="ghost" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label="Journey calendar">
              {WEEK.map((w, i) => <span key={i} className="pb-1 text-[11px] text-ink-faint">{w}</span>)}
              {Array.from({ length: lead }).map((_, i) => <span key={`l${i}`} />)}
              {days.map((d) => {
                const ds = toDateStr(d);
                const has = byDate.has(ds);
                const sel = ds === date;
                return (
                  <button key={ds} type="button" aria-label={`${formatDate(ds)}${has ? ", has an entry" : ""}`} aria-pressed={sel} onClick={() => setDate(ds)}
                    className={cn("relative grid aspect-square place-items-center rounded-md text-[12.5px] tabular-nums transition-colors", sel ? "bg-navy text-white" : "hover:bg-sunken", ds === today && !sel && "ring-1 ring-accent")}>
                    {format(d, "d")}
                    {has ? <span className={cn("absolute bottom-0.5 size-1 rounded-full", sel ? "bg-white" : "bg-accent")} /> : null}
                  </button>
                );
              })}
            </div>
            <Button size="sm" variant="ghost" className="mt-1 w-full" onClick={() => { setDate(today); setMonth(startOfMonth(parseISO(today))); }}>Go to today</Button>
          </div>

          <div className="border-t border-line pt-3 text-[13px]">
            <div>
              <p className="font-medium text-ink">{streak > 0 ? `${streak}-day streak` : "No streak yet"}</p>
              <p className="text-xs text-ink-soft">{logs.length} {logs.length === 1 ? "entry" : "entries"}{totalMinutes(logs) ? ` · ${formatMinutes(totalMinutes(logs))}` : ""}</p>
            </div>
          </div>

          {recent.length > 0 ? (
            <div>
              <p className="eyebrow mb-1.5">Recent entries</p>
              <ul className="space-y-1">
                {recent.map((l) => (
                  <li key={l.id}>
                    <button type="button" onClick={() => { setDate(l.date); setMonth(startOfMonth(parseISO(l.date))); }} className={cn("w-full rounded-md px-2 py-1.5 text-left hover:bg-sunken", l.date === date && "bg-sunken")}>
                      <span className="block text-xs font-medium text-ink">{formatDate(l.date)}</span>
                      <span className="line-clamp-1 text-xs text-ink-soft">{blocksText(l.blocks) || (l.attachments.length ? `${l.attachments.length} file(s)` : "No text")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>

        <section aria-label="Entry" className="min-w-0">
          <h3 className="serif mb-3 text-[17px] font-medium">{date === today ? "Today" : formatDate(date)} <span className="text-sm font-normal text-ink-faint">· {format(parseISO(date), "EEEE")}</span></h3>
          <EntryEditor key={`${skill.id}:${date}`} skill={skill} date={date} existing={existing} />
        </section>
      </div>
    </DialogContent>
  );
}
