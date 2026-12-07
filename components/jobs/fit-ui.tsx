import { cn } from "@/lib/utils";
import { formatIDR, type Fit } from "@/lib/domain/fit";

export const scoreTone = (n: number) => (n >= 80 ? "text-ocean" : n >= 60 ? "text-slate" : "text-ink-faint");

/** Circular score. Decorative ring + the number as real text. */
export function FitRing({ score, size = 44, onDark = false }: { score: number; size?: number; onDark?: boolean }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Fit score ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={3} className={onDark ? "stroke-white/20" : "stroke-sunken"} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          className={onDark ? "stroke-sky" : score >= 80 ? "stroke-ocean" : score >= 60 ? "stroke-slate" : "stroke-ink-faint"}
        />
      </svg>
      <span className={cn("absolute inset-0 grid place-items-center font-semibold tabular-nums", onDark ? "text-white" : "text-ink", size >= 60 ? "serif text-2xl" : "text-[13px]")}>{score}</span>
    </div>
  );
}

/** The three criteria with their share of the total, so it is clear why the score is what it is. */
export function FitBars({ fit, onDark = false }: { fit: Fit; onDark?: boolean }) {
  const rows = [
    { label: "Role", score: fit.role.score, w: fit.weights.role, note: fit.role.match.family?.name ?? "No match" },
    { label: "Salary", score: fit.salary.score, w: fit.weights.salary, note: fit.salary.known ? formatIDR(fit.salary.monthly!) + "/mo" : "Not stated" },
    { label: "Prestige", score: fit.prestige.score, w: fit.weights.prestige, note: `Tier ${fit.prestige.tier}${fit.prestige.source === "default" ? " (assumed)" : ""}` },
    { label: "Experience", score: fit.experience.score, w: fit.weights.experience, note: fit.experience.known ? `${fit.experience.minYears === 0 ? "None" : fit.experience.minYears + " yr"} asked` : "Not stated" },
  ];
  return (
    <ul className="space-y-2" aria-label="Score breakdown">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[5.2rem_1fr_auto] items-center gap-x-3 text-xs">
          <span className={onDark ? "text-white" : "text-ink-soft"}>
            {r.label} <span className={onDark ? "text-white" : "text-ink-faint"}>{Math.round(r.w * 100)}%</span>
          </span>
          <span className={cn("h-[3px] overflow-hidden", onDark ? "bg-white/15" : "bg-sunken")} role="presentation">
            <span className={cn("block h-full", onDark ? "bg-sky" : "bg-ocean")} style={{ width: `${r.score}%` }} />
          </span>
          <span className={cn("w-32 truncate text-right tabular-nums", onDark ? "text-white" : "text-ink")}>
            {r.score} <span className={onDark ? "text-white" : "text-ink-faint"}>· {r.note}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
