import type { ReactNode } from "react";

/** Small line drawings for empty places. Each one shows the thing the place is about, so an empty box still says what belongs in it.
 *  Ink for the lines, the page tone (soft) for one offset wash. Decorative: hidden from screen readers. */
function Sketch({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 96 72" width="96" height="72" aria-hidden focusable="false" className="shrink-0 text-ink">
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{children}</g>
    </svg>
  );
}
const Wash = ({ d }: { d: string }) => <path d={d} fill="var(--tone-soft, var(--t1-soft))" stroke="none" />;

export const SketchLetter = () => (
  <Sketch>
    <Wash d="M21 13 C36 12 52 12 64 12 L78 26 C77 40 77 54 76 67 C58 68 38 68 20 67 C19 49 19 32 21 13 Z" />
    <path d="M16 9 C30 8 48 8 60 8 L74 22 C73 36 73 50 72 63 C54 64 34 64 16 63 C15 45 15 28 16 9 Z" />
    <path d="M60 8 C60 14 61 19 74 22" />
    <path d="M26 21 l3 3 l6 -7" />
    <path d="M26 36 H62 M26 45 H64 M26 54 H50" />
  </Sketch>
);

export const SketchCalendar = () => (
  <Sketch>
    <Wash d="M18 21 C34 20 60 20 86 21 C87 41 87 57 86 69 C60 70 34 70 18 69 C17 53 17 35 18 21 Z" />
    <path d="M14 16 C30 15 56 15 82 16 C83 36 83 52 82 64 C56 65 30 65 14 64 C13 48 13 30 14 16 Z" />
    <path d="M14 28 C34 27 60 27 82 28" />
    <path d="M30 9 V20 M66 9 V20" />
    <path d="M24 40 h7 M24 52 h7 M38 40 h7 M38 52 h7" />
    <ellipse cx="62" cy="47" rx="9" ry="8" />
  </Sketch>
);

export const SketchSprout = () => (
  <Sketch>
    <Wash d="M36 50 H68 L64 68 H40 Z" />
    <path d="M32 46 H64 L60 64 H36 Z" />
    <path d="M24 64 H74" />
    <path d="M48 46 C48 38 48 30 48 22" />
    <path d="M48 36 C38 36 32 30 32 22 C42 22 48 28 48 36 Z" />
    <path d="M48 29 C56 29 62 23 62 15 C54 15 48 21 48 29 Z" />
  </Sketch>
);

export const SketchBooks = () => (
  <Sketch>
    <Wash d="M24 22 H38 V68 H24 Z" />
    <path d="M20 18 H34 V64 H20 Z" />
    <path d="M20 28 H34 M20 54 H34" />
    <path d="M38 24 H52 V64 H38 Z" />
    <path d="M45 32 V48" />
    <path d="M56 16 L70 12 L80 62 L66 66 Z" />
    <path d="M24 64 H84" />
  </Sketch>
);

export const SketchEnvelope = () => (
  <Sketch>
    <Wash d="M18 24 H86 V62 H18 Z" />
    <path d="M14 20 H82 V58 H14 Z" />
    <path d="M14 20 L48 42 L82 20" />
    <circle cx="72" cy="16" r="9" />
    <path d="M72 11 V16 L76 18" />
  </Sketch>
);

export const SketchChecklist = () => (
  <Sketch>
    <Wash d="M28 18 H76 V68 H28 Z" />
    <path d="M24 14 H72 V64 H24 Z" />
    <path d="M38 10 H58 V20 H38 Z" />
    <path d="M32 32 l3 3 l5 -6 M46 33 H64" />
    <path d="M32 46 h8 v-0 M46 47 H60" />
    <path d="M32 54 h8 M46 55 H64" />
  </Sketch>
);
