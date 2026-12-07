export type ThemeId = "carnival" | "violet" | "lagoon" | "raspberry" | "classic";
export const THEMES: { id: ThemeId; name: string; main: string; accent: string }[] = [
  { id: "carnival", name: "Carnival", main: "#18542a", accent: "#ffc926" },
  { id: "violet", name: "Ultraviolet", main: "#5a3df0", accent: "#ffc247" },
  { id: "lagoon", name: "Lagoon", main: "#0b7c78", accent: "#ff7a59" },
  { id: "raspberry", name: "Raspberry", main: "#c21f68", accent: "#14a898" },
  { id: "classic", name: "Classic blue", main: "#0f2d4a", accent: "#d9822b" },
];
// v2: the Carnival palette became the default, so everyone starts on it once and can still switch.
const KEY = "renavis:theme:v2";

export function getTheme(): ThemeId {
  try {
    const v = window.localStorage.getItem(KEY);
    if (THEMES.some((t) => t.id === v)) return v as ThemeId;
  } catch { /* storage can be blocked */ }
  return "carnival";
}

export function applyTheme(id: ThemeId) {
  document.documentElement.setAttribute("data-theme", id);
  try { window.localStorage.setItem(KEY, id); } catch { /* ignore */ }
}

export type Mode = "light" | "dark";
const MODE_KEY = "renavis:mode:v1";
export function getMode(): Mode {
  try { if (window.localStorage.getItem(MODE_KEY) === "dark") return "dark"; } catch { /* ignore */ }
  return "light";
}
export function applyMode(m: Mode) {
  document.documentElement.setAttribute("data-mode", m);
  try { window.localStorage.setItem(MODE_KEY, m); } catch { /* ignore */ }
}
