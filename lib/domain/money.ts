const SUFFIX: Record<string, number> = { jt: 1e6, juta: 1e6, rb: 1e3, ribu: 1e3, k: 1e3, miliar: 1e9 };

/**
 * Reads what a person types for a rupiah amount: "15000000", "15.000.000", "Rp 15jt", "1,5 juta", "500rb".
 * Returns null when it cannot be read as a number (nothing is guessed).
 */
export function parseMoney(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/^rp\.?\s*/, "").replace(/\s+/g, "");
  if (s === "") return null;
  const m = s.match(/^(\d+(?:[.,]\d+)*)(jt|juta|rb|ribu|k|miliar)?$/);
  if (!m) return null;
  const [, num, suf] = m as unknown as [string, string, string | undefined];
  if (suf) {
    const n = Number(num.replace(",", "."));
    return Number.isFinite(n) ? Math.round(n * SUFFIX[suf]!) : null;
  }
  if (/^\d+$/.test(num)) return Number(num);
  if (/^\d{1,3}([.,]\d{3})+$/.test(num)) return Number(num.replace(/[.,]/g, ""));
  return null;
}

/** 15000000 → "15.000.000" (Indonesian grouping). */
export const groupMoney = (n: number) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(n);
export const formatRupiah = (n: number) => `Rp ${groupMoney(n)}`;
