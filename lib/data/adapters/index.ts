import type { StorageAdapter } from "../types";
import { LocalStorageAdapter } from "./local";

/**
 * Adapter selection.
 * Supabase credentials are read from NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.
 * The Supabase adapter (with auth) is not implemented yet, so everything runs on the local
 * adapter for now. The relational schema it will target is in /supabase/migrations.
 */
export function createAdapter(): StorageAdapter {
  return new LocalStorageAdapter();
}
