import { TABLES, type RowOf, type Settings, type TableName } from "@/lib/domain/schemas";
import type { Snapshot, StorageAdapter } from "../types";

const PREFIX = "renavis:v1:";
const LEGACY_PREFIX = "fieldnotes:v1:"; // app was briefly named FIELDNOTES; copy its data over once

function read<T>(key: string, fallback: T): T {
  const raw = window.localStorage.getItem(PREFIX + key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    // A corrupted value must not take the whole app down; surface it clearly instead.
    throw new Error(`Stored data for "${key}" is corrupted. Export or clear it from browser storage.`);
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    throw new Error(
      e instanceof DOMException && e.name === "QuotaExceededError"
        ? "Browser storage is full. Export a backup and clear some data."
        : "Could not save to browser storage.",
    );
  }
}

/** Persistent local fallback: one localStorage key per table. Clearly separate from any production layer. */
export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = "local" as const;

  private migrateLegacy() {
    const keys = ["settings", ...TABLES];
    if (keys.some((k) => window.localStorage.getItem(PREFIX + k) !== null)) return;
    for (const k of keys) {
      const old = window.localStorage.getItem(LEGACY_PREFIX + k);
      if (old !== null) window.localStorage.setItem(PREFIX + k, old);
    }
  }

  async load(): Promise<Snapshot> {
    this.migrateLegacy();
    const snap = { settings: read<Settings | null>("settings", null) } as Snapshot;
    for (const t of TABLES) (snap[t] as unknown[]) = read<unknown[]>(t, []);
    return snap;
  }

  async upsert<K extends TableName>(table: K, row: RowOf[K]) {
    await this.upsertMany(table, [row]);
  }

  async upsertMany<K extends TableName>(table: K, rows: RowOf[K][]) {
    const current = read<RowOf[K][]>(table, []);
    const byId = new Map(current.map((r) => [r.id, r]));
    for (const r of rows) byId.set(r.id, r);
    write(table, [...byId.values()]);
  }

  async remove(table: TableName, id: string) {
    const current = read<{ id: string }[]>(table, []);
    write(
      table,
      current.filter((r) => r.id !== id),
    );
  }

  async saveSettings(settings: Settings) {
    write("settings", settings);
  }

  async replaceAll(snapshot: Snapshot) {
    for (const t of TABLES) write(t, snapshot[t]);
    write("settings", snapshot.settings);
  }
}
