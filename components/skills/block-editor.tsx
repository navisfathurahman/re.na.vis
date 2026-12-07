"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronRight, Heading1, List, ListCollapse, ListOrdered, ListTodo, Type } from "lucide-react";
import type { Block } from "@/lib/domain/schemas";
import { backspaceAtStart, convert, filterSlash, markdownShortcut, numberFor, slashQuery, splitAt, type BlockType, type SlashItem } from "@/lib/domain/blocks";
import { cn } from "@/lib/utils";

const ICON: Record<BlockType, React.ComponentType<{ className?: string }>> = { text: Type, h: Heading1, bullet: List, number: ListOrdered, todo: ListTodo, toggle: ListCollapse };

const fit = (el: HTMLTextAreaElement | null) => { if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; } };

/**
 * A small block editor for diary entries. Type "/" for the block menu (text, heading, bulleted,
 * numbered, to-do and toggle lists). Markdown shortcuts work too: "- ", "1. ", "[] ", "> ", "# ".
 */
export function BlockEditor({ blocks, onChange, placeholder = "Write freely. Type / for lists." }: { blocks: Block[]; onChange: (b: Block[]) => void; placeholder?: string }) {
  const refs = useRef(new Map<string, HTMLTextAreaElement>());
  const pending = useRef<{ id: string; caret: number } | null>(null);
  const [menu, setMenu] = useState<{ id: string; sel: number } | null>(null);

  useLayoutEffect(() => { refs.current.forEach(fit); });
  useEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const el = refs.current.get(p.id);
    if (el) { el.focus(); el.setSelectionRange(p.caret, p.caret); }
  });

  const focusAt = (index: number, caret: number, list = blocks) => { const b = list[index]; if (b) pending.current = { id: b.id, caret }; };
  const patch = (i: number, p: Partial<Block>) => onChange(blocks.map((b, j) => (j === i ? { ...b, ...p } : b)));

  function pick(i: number, item: SlashItem) {
    const next = blocks.slice();
    next[i] = convert({ ...blocks[i]!, text: "" }, item.type);
    onChange(next);
    pending.current = { id: blocks[i]!.id, caret: 0 };
    setMenu(null);
  }

  function onText(i: number, text: string) {
    const b = blocks[i]!;
    if (b.type === "text") {
      const m = markdownShortcut(text);
      if (m) {
        const next = blocks.slice();
        next[i] = convert({ ...b, text: m.rest }, m.type);
        onChange(next);
        pending.current = { id: b.id, caret: m.rest.length };
        setMenu(null);
        return;
      }
    }
    const q = slashQuery(text);
    if (q !== null && filterSlash(q).length > 0) setMenu({ id: b.id, sel: 0 });
    else if (menu?.id === b.id) setMenu(null);
    patch(i, { text });
  }

  function onKey(i: number, e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    const b = blocks[i]!;
    if (e.nativeEvent.isComposing) return;
    const open = menu?.id === b.id;
    if (open) {
      const items = filterSlash(slashQuery(b.text) ?? "");
      if (e.key === "ArrowDown") { e.preventDefault(); setMenu({ id: b.id, sel: (menu!.sel + 1) % items.length }); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setMenu({ id: b.id, sel: (menu!.sel - 1 + items.length) % items.length }); return; }
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); const it = items[menu!.sel]; if (it) pick(i, it); return; }
      if (e.key === "Escape") { e.preventDefault(); setMenu(null); return; }
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const r = splitAt(blocks, i, el.selectionStart);
      onChange(r.blocks);
      focusAt(r.focus, r.caret, r.blocks);
      return;
    }
    if (e.key === "Backspace" && el.selectionStart === 0 && el.selectionEnd === 0) {
      const r = backspaceAtStart(blocks, i);
      if (r) { e.preventDefault(); onChange(r.blocks); focusAt(r.focus, r.caret, r.blocks); }
      return;
    }
    if (e.key === "ArrowUp" && el.selectionStart === 0 && i > 0) { e.preventDefault(); focusAt(i - 1, blocks[i - 1]!.text.length); onChange(blocks.slice()); return; }
    if (e.key === "ArrowDown" && el.selectionStart === el.value.length && i < blocks.length - 1) { e.preventDefault(); focusAt(i + 1, 0); onChange(blocks.slice()); }
  }

  return (
    <div className="space-y-0.5">
      {blocks.map((b, i) => {
        const showMenu = menu?.id === b.id;
        const items = showMenu ? filterSlash(slashQuery(b.text) ?? "") : [];
        return (
          <div key={b.id} className="relative flex items-start gap-1">
            <div className="flex w-6 shrink-0 justify-center pt-[7px] text-[13px] text-ink-faint">
              {b.type === "bullet" ? <span aria-hidden>•</span>
                : b.type === "number" ? <span className="tabular-nums">{numberFor(blocks, i)}.</span>
                : b.type === "todo" ? <input type="checkbox" aria-label="Done" checked={!!b.checked} onChange={() => patch(i, { checked: !b.checked })} className="mt-0.5 size-4 cursor-pointer accent-ocean" />
                : b.type === "toggle" ? <button type="button" aria-label={b.open ? "Collapse" : "Expand"} aria-expanded={!!b.open} onClick={() => patch(i, { open: !b.open })} className="rounded-sm p-0.5 hover:bg-sunken"><ChevronRight className={cn("size-4 transition-transform", b.open && "rotate-90")} /></button>
                : null}
            </div>
            <div className="min-w-0 flex-1">
              <textarea
                ref={(el) => { if (el) refs.current.set(b.id, el); else refs.current.delete(b.id); }}
                rows={1}
                aria-label={`Block ${i + 1}`}
                value={b.text}
                placeholder={blocks.length === 1 && i === 0 ? placeholder : b.type === "text" ? "" : b.type === "h" ? "Heading" : b.type === "toggle" ? "Toggle title" : "List item"}
                onChange={(e) => onText(i, e.target.value)}
                onKeyDown={(e) => onKey(i, e)}
                onBlur={() => setTimeout(() => setMenu((m) => (m?.id === b.id ? null : m)), 120)}
                className={cn("block w-full resize-none overflow-hidden rounded-sm bg-transparent px-1 py-1 text-[14px] leading-6 text-ink placeholder:text-ink-faint focus:outline-none", b.type === "h" && "serif text-[19px] font-medium", b.type === "todo" && b.checked && "text-ink-faint line-through")}
              />
              {b.type === "toggle" && b.open ? (
                <textarea
                  ref={(el) => { if (el) refs.current.set(`${b.id}:body`, el); else refs.current.delete(`${b.id}:body`); }}
                  rows={1}
                  aria-label={`Text inside toggle ${i + 1}`}
                  value={b.body ?? ""}
                  placeholder="Text inside the toggle"
                  onChange={(e) => patch(i, { body: e.target.value })}
                  className="ml-1 mt-0.5 block w-[calc(100%-0.25rem)] resize-none overflow-hidden border-l-2 border-control bg-transparent py-1 pl-3 text-[13.5px] leading-6 text-ink-soft placeholder:text-ink-faint focus:outline-none"
                />
              ) : null}
            </div>
            {showMenu && items.length > 0 ? (
              <div role="listbox" aria-label="Block types" className="absolute left-6 top-full z-30 mt-1 w-64 overflow-hidden rounded-lg border border-line bg-surface shadow-[0_10px_30px_-10px_rgba(40,24,110,0.35)]">
                <p className="eyebrow px-3 pb-1 pt-2">Basic blocks</p>
                {items.map((it, k) => {
                  const Icon = ICON[it.type];
                  return (
                    <button key={it.type} type="button" role="option" aria-selected={k === menu!.sel}
                      onMouseDown={(e) => { e.preventDefault(); pick(i, it); }}
                      onMouseEnter={() => setMenu({ id: b.id, sel: k })}
                      className={cn("flex w-full items-center gap-3 px-3 py-1.5 text-left", k === menu!.sel ? "bg-ocean-soft" : "hover:bg-sunken")}>
                      <span className="grid size-7 place-items-center rounded-md border border-line bg-surface text-ink-soft"><Icon className="size-4" /></span>
                      <span><span className="block text-[13px] font-medium text-ink">{it.label}</span><span className="block text-[11px] text-ink-faint">{it.hint}</span></span>
                    </button>
                  );
                })}
                <button type="button" onMouseDown={(e) => { e.preventDefault(); setMenu(null); }} className="w-full border-t border-line px-3 py-2 text-left text-[13px] text-ink-soft hover:bg-sunken">Close menu</button>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
