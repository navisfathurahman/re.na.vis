import type { Block } from "./schemas";

export type BlockType = Block["type"];

let counter = 0;
export const blockId = () => `b${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function newBlock(type: BlockType = "text", text = ""): Block {
  const b: Block = { id: blockId(), type, text };
  if (type === "todo") b.checked = false;
  if (type === "toggle") { b.open = true; b.body = ""; }
  return b;
}

/** Change a block's type and keep its text. */
export function convert(b: Block, type: BlockType): Block {
  const out: Block = { id: b.id, type, text: b.text };
  if (type === "todo") out.checked = b.checked ?? false;
  if (type === "toggle") { out.open = b.open ?? true; out.body = b.body ?? ""; }
  return out;
}

export const isListType = (t: BlockType) => t === "bullet" || t === "number" || t === "todo";

/** 1-based position of a numbered block within its run of numbered blocks. */
export function numberFor(blocks: Block[], index: number): number {
  let n = 1;
  for (let i = index - 1; i >= 0 && blocks[i]!.type === "number"; i--) n++;
  return n;
}

/** Enter pressed with the caret at `caret`. Returns the new list and the index to focus. */
export function splitAt(blocks: Block[], index: number, caret: number): { blocks: Block[]; focus: number; caret: number } {
  const b = blocks[index]!;
  // Enter on an empty list item leaves the list.
  if (isListType(b.type) && b.text === "") {
    const next = blocks.slice();
    next[index] = convert(b, "text");
    return { blocks: next, focus: index, caret: 0 };
  }
  const before = b.text.slice(0, caret);
  const after = b.text.slice(caret);
  const nextType: BlockType = isListType(b.type) ? b.type : "text";
  const head: Block = { ...b, text: before };
  const tail = newBlock(nextType, after);
  const next = blocks.slice();
  next.splice(index, 1, head, tail);
  return { blocks: next, focus: index + 1, caret: 0 };
}

/** Backspace with the caret at the very start of a block. */
export function backspaceAtStart(blocks: Block[], index: number): { blocks: Block[]; focus: number; caret: number } | null {
  const b = blocks[index]!;
  if (b.type !== "text") {
    const next = blocks.slice();
    next[index] = convert(b, "text");
    return { blocks: next, focus: index, caret: 0 };
  }
  if (index === 0) return null;
  const prev = blocks[index - 1]!;
  if (prev.type === "toggle" && (prev.body ?? "") !== "") return null; // never silently swallow hidden text
  const merged: Block = { ...prev, text: prev.text + b.text };
  const next = blocks.slice();
  next.splice(index - 1, 2, merged);
  return { blocks: next, focus: index - 1, caret: prev.text.length };
}

/** "- " → bullet, "1. " → numbered, "[] " → to-do, "> " → toggle, "# " → heading. */
export function markdownShortcut(text: string): { type: BlockType; rest: string } | null {
  const rules: [RegExp, BlockType][] = [
    [/^[-*•]\s([\s\S]*)$/, "bullet"],
    [/^\d+[.)]\s([\s\S]*)$/, "number"],
    [/^\[\s?\]\s([\s\S]*)$/, "todo"],
    [/^>\s([\s\S]*)$/, "toggle"],
    [/^#\s([\s\S]*)$/, "h"],
  ];
  for (const [re, type] of rules) {
    const m = re.exec(text);
    if (m) return { type, rest: m[1]! };
  }
  return null;
}

export type SlashItem = { type: BlockType; label: string; hint: string; keywords: string[] };
export const SLASH_ITEMS: SlashItem[] = [
  { type: "text", label: "Text", hint: "Plain writing", keywords: ["text", "paragraph", "plain"] },
  { type: "h", label: "Heading", hint: "A bigger line", keywords: ["heading", "title", "h1"] },
  { type: "bullet", label: "Bulleted list", hint: "A simple list", keywords: ["bullet", "bulleted", "list", "ul"] },
  { type: "number", label: "Numbered list", hint: "1, 2, 3", keywords: ["number", "numbered", "list", "ol"] },
  { type: "todo", label: "To-do list", hint: "Tick things off", keywords: ["todo", "to-do", "task", "check", "checkbox"] },
  { type: "toggle", label: "Toggle list", hint: "Hide text inside", keywords: ["toggle", "collapse", "fold", "list"] },
];

/** Slash-menu entries matching what was typed after "/". */
export function filterSlash(query: string): SlashItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return SLASH_ITEMS;
  return SLASH_ITEMS.filter((i) => i.label.toLowerCase().includes(q) || i.keywords.some((k) => k.startsWith(q)));
}

/** True when this text should show the slash menu: starts with "/" and has no space yet. */
export const slashQuery = (text: string): string | null => (text.startsWith("/") && !/\s/.test(text) ? text.slice(1) : null);

export const blocksText = (blocks: Block[]) => blocks.map((b) => [b.text, b.body ?? ""].join(" ")).join(" ").trim();
export const blocksEmpty = (blocks: Block[]) => blocksText(blocks) === "";

/** Drops trailing empty text blocks so saved entries stay tidy. */
export function tidy(blocks: Block[]): Block[] {
  const out = blocks.slice();
  while (out.length > 0) {
    const last = out[out.length - 1]!;
    if (last.type === "text" && last.text === "") out.pop();
    else break;
  }
  return out;
}
