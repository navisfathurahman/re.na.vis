import { useEffect, useState, type CSSProperties } from "react";

/**
 * The multicolour palette. Five accent tones are spread across the app so each page, card and tile
 * can carry its own colour. The actual colours live in CSS (data-theme), so every theme has a set.
 */
export const TONE_COUNT = 5;

const hash = (s: string) => Array.from(s).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** 1…5, the same every time for the same key. */
export const toneIndex = (key: string) => (hash(key) % TONE_COUNT) + 1;

/** Inline style that points `--tone`, `--tone-soft` and `--tone-ink` at tone number `n` (1…5). */
export const toneStyle = (n: number): CSSProperties =>
  ({ "--tone": `var(--t${n})`, "--tone-soft": `var(--t${n}-soft)`, "--tone-ink": `var(--t${n}-ink)` }) as CSSProperties;

export const toneFor = (key: string) => toneStyle(toneIndex(key));

/** Fixed tone per top-level page, so a page keeps its colour. */
export const ROUTE_TONE: Record<string, number> = { "/": 1, "/opportunities": 4, "/skill-lab": 5, "/scholarships": 3, "/cv": 1, "/library": 1, "/finance": 2, "/preferences": 3, "/profile": 5 };
const base = (path: string) => "/" + (path.split("/")[1] ?? "");

/** Pages you can colour, in menu order. */
export const COLOURABLE_PAGES: { path: string; label: string }[] = [
  { path: "/", label: "Home" }, { path: "/opportunities", label: "Opportunities" }, { path: "/skill-lab", label: "Skill Lab" }, { path: "/scholarships", label: "Scholarships" },
  { path: "/cv", label: "CV & Portfolio" }, { path: "/library", label: "Knowledge Library" }, { path: "/finance", label: "Finance & Venture" },
];

const TONES_KEY = "renavis:tones:v1";
const TONES_EVENT = "renavis:tones";
let cache: Record<string, number> | null = null;

/** Colours you picked per page. Empty until you pick one. */
export function getToneOverrides(): Record<string, number> {
  if (cache) return cache;
  const out: Record<string, number> = {};
  try {
    const raw = JSON.parse(window.localStorage.getItem(TONES_KEY) ?? "{}") as Record<string, unknown>;
    for (const [k, v] of Object.entries(raw)) if (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= TONE_COUNT) out[k] = v;
  } catch { /* storage can be blocked or hold junk */ }
  return (cache = out);
}

/** `null` puts the page back to its own colour. */
export function setToneOverride(path: string, n: number | null) {
  const next = { ...getToneOverrides() };
  if (n === null) delete next[path]; else next[path] = n;
  cache = next;
  try { window.localStorage.setItem(TONES_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  window.dispatchEvent(new Event(TONES_EVENT));
}

export const routeTone = (path: string) => (typeof window === "undefined" ? undefined : getToneOverrides()[base(path)]) ?? ROUTE_TONE[path] ?? ROUTE_TONE[base(path)] ?? 1;

/** Re-renders when a page colour changes. */
export function useToneVersion() {
  const [v, setV] = useState(0);
  useEffect(() => { const f = () => setV((x) => x + 1); window.addEventListener(TONES_EVENT, f); return () => window.removeEventListener(TONES_EVENT, f); }, []);
  return v;
}
