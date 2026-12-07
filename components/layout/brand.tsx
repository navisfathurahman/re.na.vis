import Link from "next/link";

export function Brand({ className }: { className?: string }) {
  return (
    <Link href="/" className={className} aria-label="RENAVIS home">
      <span className="serif block text-[22px] font-semibold leading-none tracking-[0.12em] text-ink">RENAVIS</span>
    </Link>
  );
}
