"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { THEMES, applyMode, applyTheme, getMode, getTheme, type Mode, type ThemeId } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Applies the saved theme on load and lets the user switch it. */
export function useApplySavedTheme() {
  useEffect(() => { document.documentElement.setAttribute("data-theme", getTheme()); document.documentElement.setAttribute("data-mode", getMode()); }, []);
}

export function ThemePicker() {
  // Only mounted when the menu opens, in the browser, so reading storage here is safe.
  const [theme, setTheme] = useState<ThemeId>(getTheme);
  const [mode, setMode] = useState<Mode>(getMode);
  return (
    <div className="px-4 py-3">
      <p className="eyebrow mb-2">Colour</p>
      <div className="flex gap-2" role="group" aria-label="Colour theme">
        {THEMES.map((t) => (
          <button key={t.id} type="button" aria-label={t.name} aria-pressed={theme === t.id} title={t.name}
            onClick={() => { applyTheme(t.id); setTheme(t.id); }}
            className={cn("relative size-9 overflow-hidden rounded-full border-2 transition-transform hover:scale-105", theme === t.id ? "border-ink" : "border-control")}>
            <span className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${t.main} 55%, ${t.accent} 55%)` }} />
            {theme === t.id ? <Check className="absolute inset-0 m-auto size-4 text-white drop-shadow" /> : null}
          </button>
        ))}
      </div>
      <p className="eyebrow mb-2 mt-3">Brightness</p>
      <div className="inline-flex gap-4" role="group" aria-label="Brightness">
        {(["light", "dark"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} disabled={m === "dark" && theme !== "carnival"}
            onClick={() => { applyMode(m); setMode(m); }}
            className={cn("border-b-[3px] pb-0.5 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-40", mode === m ? "border-tone font-semibold text-ink" : "border-transparent text-ink-soft hover:text-ink")}>{m === "light" ? "Light" : "Dark"}</button>
        ))}
      </div>
      {theme !== "carnival" ? <p className="mt-1.5 text-xs text-ink-soft">Dark is made for Carnival only.</p> : null}
    </div>
  );
}
