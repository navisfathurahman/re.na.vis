"use client";

import { useId, useState } from "react";
import { Input, Textarea } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";

/** An input that keeps its own text while you type and saves when you leave the cell or press Enter. */
export function Cell({ label, value, onCommit, align = "left", placeholder, type = "text", className }: { label: string; value: string; onCommit: (v: string) => boolean | void | Promise<boolean | void>; align?: "left" | "right"; placeholder?: string; type?: "text" | "date"; className?: string }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (value !== seen) { setSeen(value); setText(value); }
  // A handler that returns false means "rejected": put the saved value back.
  const commit = async () => { if (text !== value && (await onCommit(text)) === false) setText(value); };
  return (
    <Input
      aria-label={label}
      type={type}
      value={text}
      placeholder={placeholder}
      inputMode={type === "text" && align === "right" ? "decimal" : undefined}
      onChange={(e) => { setText(e.target.value); if (type === "date") onCommit(e.target.value); }}
      onBlur={() => { if (type === "text") void commit(); }}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setText(value); }}
      className={cn("h-9 border-transparent bg-transparent px-2 hover:border-control focus:border-ink", align === "right" && "text-right tabular-nums", className)}
    />
  );
}

/** A labelled text box that keeps its own text while you type and saves when you leave it. */
export function SavedText({ label, value, onSave, rows = 3, placeholder }: { label: string; value: string; onSave: (v: string) => void; rows?: number; placeholder?: string }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  if (value !== seen) { setSeen(value); setText(value); }
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-ink-soft">{label}</label>
      <Textarea id={id} rows={rows} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onBlur={() => { if (text !== value) onSave(text); }} className="mt-1 font-normal" />
    </div>
  );
}
