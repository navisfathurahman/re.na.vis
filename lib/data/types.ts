import type { RowOf, Settings, TableName } from "@/lib/domain/schemas";

export type Snapshot = { [K in TableName]: RowOf[K][] } & { settings: Settings | null };

/**
 * Persistence boundary. The UI never touches storage directly: it goes through the provider,
 * which goes through an adapter. Today there is a browser-storage adapter; a Supabase adapter
 * implementing this same interface can replace it without UI changes.
 */
export interface StorageAdapter {
  readonly kind: "local" | "supabase";
  load(): Promise<Snapshot>;
  upsert<K extends TableName>(table: K, row: RowOf[K]): Promise<void>;
  upsertMany<K extends TableName>(table: K, rows: RowOf[K][]): Promise<void>;
  remove(table: TableName, id: string): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  /** Replace everything (used by backup import). */
  replaceAll(snapshot: Snapshot): Promise<void>;
}
