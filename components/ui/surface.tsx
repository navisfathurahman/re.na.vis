import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** A quiet plate for the few things that really are objects (a featured item, a notice). Most content is not a plate: use Section, rows and rules. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <section className={cn("rounded-[4px] bg-sunken/70", className)} {...props} />;
}

export type BlockVariant = "open" | "paper" | "plate" | "folder" | "pinned" | "slot";

const BLOCK_CLASS: Record<BlockVariant, string> = {
  open: "rule-top pt-3",
  paper: "blk blk-paper",
  plate: "blk blk-plate",
  folder: "blk blk-folder",
  pinned: "blk blk-pinned",
  slot: "blk blk-slot",
};

/** One section of a page, in one of six shapes. The shape follows the content: dense lists stay open, a sheet you write on is paper, a record sits in a folder, a note you only read is pinned. */
export function Block({
  variant = "open",
  title,
  eyebrow,
  note,
  controls,
  href,
  hrefLabel = "View all",
  tilt,
  children,
  className,
  id,
}: {
  variant?: BlockVariant;
  title: string;
  eyebrow?: string;
  note?: string;
  controls?: React.ReactNode;
  href?: string;
  hrefLabel?: string;
  /** Degrees. Only for the pinned shape, and only for content nobody types into. */
  tilt?: number;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const link = href ? (
    <Link href={href} className="shrink-0 text-[12.5px] text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink">
      {hrefLabel}
    </Link>
  ) : null;
  const folder = variant === "folder";
  return (
    <section
      id={id}
      className={cn(BLOCK_CLASS[variant], "fn-fade-in flex flex-col", className)}
      style={variant === "pinned" && tilt !== undefined ? ({ "--tilt": `${tilt}deg` } as React.CSSProperties) : undefined}
    >
      {folder ? (
        <div className="blk-tab">
          <h2 className="serif text-[18px] font-medium leading-none text-ink">{title}</h2>
          {link && !controls ? link : null}
        </div>
      ) : null}
      {!folder || note || controls ? (
        <header className={cn("mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2", folder && !note && "justify-end")}>
          {!folder || note ? (
            <div className="min-w-0">
              {eyebrow && !folder ? <p className="eyebrow !text-tone-ink">{eyebrow}</p> : null}
              {!folder ? <h2 className="serif text-[22px] font-medium leading-tight text-ink">{title}</h2> : null}
              {note ? <p className="text-[12.5px] text-ink-soft">{note}</p> : null}
            </div>
          ) : null}
          {controls ?? (folder ? null : link)}
        </header>
      ) : null}
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  );
}

/** Section of a page. Kept as the name most pages already use; the shape is chosen with `variant`. */
export function SectionCard({
  title,
  eyebrow,
  href,
  hrefLabel,
  children,
  className,
  variant,
  tilt,
}: {
  title: string;
  eyebrow?: string;
  href?: string;
  hrefLabel?: string;
  children: React.ReactNode;
  className?: string;
  variant?: BlockVariant;
  tilt?: number;
  /** old call sites; the page colour is set once on the shell */
  tone?: number;
}) {
  return (
    <Block variant={variant} title={title} eyebrow={eyebrow} href={href} hrefLabel={hrefLabel} tilt={tilt} className={cn("h-full", className)}>
      {children}
    </Block>
  );
}

/** A number that sits on the page: large serif numeral, a caption, an optional line of context. */
export function Figure({ value, label, note, className }: { value: React.ReactNode; label: string; note?: string; className?: string }) {
  return (
    <div className={className}>
      <p className="display text-[40px] tabular-nums text-ink sm:text-[46px]">{value}</p>
      <p className="mt-1 text-[13px] font-medium text-ink">{label}</p>
      {note ? <p className="text-xs text-ink-soft">{note}</p> : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  art,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
  /** A small drawing of what belongs here (decorative). */
  art?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="flex min-w-0 flex-col items-start gap-1">
        <p className="text-[13px] font-medium text-ink">{title}</p>
        <p className="max-w-prose text-[13px] text-ink-soft">{body}</p>
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
      {art ? <div className="hidden sm:block">{art}</div> : null}
    </div>
  );
}

const TONES = {
  neutral: "bg-sunken text-ink-soft",
  ocean: "bg-ocean-soft text-ocean",
  clay: "bg-clay-soft text-clay",
  ochre: "bg-ochre-soft text-ochre",
  rust: "bg-rust-soft text-rust",
  slate: "bg-slate-soft text-slate",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = "neutral", className, ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn("inline-flex items-center whitespace-nowrap rounded-sm px-1.5 py-0.5 text-[11px] font-medium", TONES[tone], className)}
      {...props}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("fn-skeleton", className)} aria-hidden />;
}
