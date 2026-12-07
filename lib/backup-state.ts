const KEY = "renavis:last-backup";

/** Remember that the person copied or downloaded a backup just now. */
export function markBackedUp() {
  try { window.localStorage.setItem(KEY, new Date().toISOString()); } catch { /* ignore */ }
  window.dispatchEvent(new Event("renavis:backup"));
}

export function lastBackup(): string | null {
  try { return window.localStorage.getItem(KEY); } catch { return null; }
}

/** Whole days since the last backup, or null when there never was one. */
export function daysSinceBackup(nowMs = Date.now()): number | null {
  const iso = lastBackup();
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? null : Math.floor((nowMs - t) / 86_400_000);
}

/** A reminder is due when nothing was ever backed up, or the last backup is older than `limit` days. */
export const backupDue = (days: number | null, limit = 14) => days === null || days >= limit;
