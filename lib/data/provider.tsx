"use client";

import { deleteFile } from "./files";
import { addFitExtras } from "@/lib/domain/fit-prefs";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { DEFAULT_TARGET_ROLES } from "@/lib/domain/constants";
import { GOAL_LIMITS } from "@/lib/domain/schemas";
import {
  TABLES,
  inputSchemas,
  settingsSchema,
  type Project,
  type RowOf,
  type Settings,
  type TableName,
} from "@/lib/domain/schemas";
import { createAdapter } from "./adapters";
import type { Snapshot, StorageAdapter } from "./types";

const LOCAL_USER = "local-user";

type Status = "loading" | "ready" | "error";
type Tables = { [K in TableName]: RowOf[K][] };

type InputOf<K extends TableName> = Parameters<(typeof inputSchemas)[K]["parse"]>[0];

type Ctx = {
  status: Status;
  error: string | null;
  tables: Tables;
  settings: Settings;
  create<K extends TableName>(table: K, input: InputOf<K>): Promise<RowOf[K]>;
  update<K extends TableName>(table: K, id: string, patch: Partial<InputOf<K>>): Promise<RowOf[K]>;
  remove(table: TableName, id: string): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  getOrCreateProject(name: string): Promise<Project>;
  exportBackup(): string;
  importBackup(json: string): Promise<void>;
  reload(): void;
};

const DataContext = createContext<Ctx | null>(null);

const emptyTables = (): Tables => ({ projects: [], tasks: [], opportunities: [], skills: [], resources: [], goals: [], savings: [], skillLogs: [], quotes: [], cvVersions: [], cvEntries: [], specials: [], cashflows: [], ventures: [], roadmap: [], milestones: [] });
const defaultSettings = (): Settings => settingsSchema.parse({});

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const BASE_KEYS = ["id", "userId", "createdAt", "updatedAt"] as const;

export function DataProvider({ children }: { children: ReactNode }) {
  const adapterRef = useRef<StorageAdapter | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [tables, setTables] = useState<Tables>(emptyTables);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [nonce, setNonce] = useState(0);

  // Refs mirror state so action callbacks stay stable and always see the latest rows.
  const tablesRef = useRef(tables);
  const settingsRef = useRef(settings);
  useEffect(() => {
    tablesRef.current = tables;
  }, [tables]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  /* ── Initial load (+ first-run seeding) ─────────────────── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const adapter = (adapterRef.current ??= createAdapter());
        const snap = await adapter.load();
        let nextSettings = snap.settings ? settingsSchema.parse(snap.settings) : null;
        const nextTables: Tables = {
          projects: snap.projects,
          tasks: snap.tasks,
          opportunities: snap.opportunities,
          skills: snap.skills,
          resources: snap.resources,
          goals: snap.goals,
          savings: snap.savings,
          skillLogs: snap.skillLogs ?? [],
          quotes: snap.quotes ?? [],
          cvVersions: snap.cvVersions ?? [],
          cvEntries: snap.cvEntries ?? [],
          specials: snap.specials ?? [],
          cashflows: snap.cashflows ?? [],
          ventures: snap.ventures ?? [],
          roadmap: snap.roadmap ?? [],
          milestones: snap.milestones ?? [],
        };

        const now = new Date().toISOString();
        if (!nextSettings) {
          // First run. The Skill Lab starts empty: skills are entered by the user.
          nextSettings = settingsSchema.parse({ targetRoles: [...DEFAULT_TARGET_ROLES], skillLabResetAt: now, fitExtrasAt: now });
          await adapter.saveSettings(nextSettings);
        } else if (!nextSettings.skillLabResetAt) {
          // One-time clean-up: the Skill Lab used to be pre-filled from the CV. Clear it.
          for (const sk of nextTables.skills) await adapter.remove("skills", sk.id);
          nextTables.skills = [];
          nextSettings = settingsSchema.parse({ ...nextSettings, skillLabResetAt: now });
          await adapter.saveSettings(nextSettings);
        }

        if (nextSettings && !nextSettings.fitExtrasAt) {
          // One-time merge of newer defaults (alternative-economics role family, newer organisations).
          nextSettings = settingsSchema.parse({ ...nextSettings, fit: addFitExtras(nextSettings.fit), fitExtrasAt: new Date().toISOString() });
          await adapter.saveSettings(nextSettings);
        }

        if (cancelled) return;
        setTables(nextTables);
        setSettings(nextSettings);
        setError(null);
        setStatus("ready");
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Something went wrong while loading your data.");
        setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const adapter = () => {
    if (!adapterRef.current) throw new Error("Storage is not ready yet.");
    return adapterRef.current;
  };

  /* ── CRUD ───────────────────────────────────────────────── */
  const create: Ctx["create"] = useCallback(async (table, input) => {
    const parsed = inputSchemas[table].parse(input as never) as object;
    if (table === "goals") {
      const g = parsed as { period: string; periodKey: string };
      const used = tablesRef.current.goals.filter((x) => x.period === "week" && x.periodKey === g.periodKey).length;
      if (g.period === "week" && used >= GOAL_LIMITS.week) throw new Error(`A week holds at most ${GOAL_LIMITS.week} main targets.`);
    }
    const now = new Date().toISOString();
    const row = { ...parsed, id: newId(), userId: LOCAL_USER, createdAt: now, updatedAt: now } as RowOf[typeof table];
    await adapter().upsert(table, row as never);
    setTables((t) => ({ ...t, [table]: [...t[table], row] }) as Tables);
    return row as never;
  }, []);

  const update: Ctx["update"] = useCallback(async (table, id, patch) => {
    const existing = (tablesRef.current[table] as { id: string }[]).find((r) => r.id === id);
    if (!existing) throw new Error("That item no longer exists.");
    const base = Object.fromEntries(BASE_KEYS.map((k) => [k, (existing as Record<string, unknown>)[k]]));
    // Merge on top of the existing row and re-validate the whole thing, so a partial patch can never
    // leave the row in an invalid state.
    const parsed = inputSchemas[table].parse({ ...(existing as object), ...(patch as object) } as never) as object;
    const row = { ...parsed, ...base, updatedAt: new Date().toISOString() } as RowOf[typeof table];
    await adapter().upsert(table, row as never);
    setTables((t) => ({ ...t, [table]: (t[table] as { id: string }[]).map((r) => (r.id === id ? row : r)) }) as Tables);
    return row as never;
  }, []);

  const remove: Ctx["remove"] = useCallback(async (table, id) => {
    // Deleting a skill also deletes its journey entries and their uploaded files.
    const doomed = table === "skills" ? tablesRef.current.skillLogs.filter((l) => l.skillId === id) : [];
    for (const log of doomed) {
      for (const a of log.attachments) await deleteFile(a.id).catch(() => undefined);
      await adapter().remove("skillLogs", log.id);
    }
    // A skill's own picture goes with it.
    if (table === "skills") { const sk = tablesRef.current.skills.find((x) => x.id === id); if (sk?.image) await deleteFile(sk.image.id).catch(() => undefined); }
    // A venture's savings stay, they just stop pointing at it.
    if (table === "ventures") {
      for (const sv of tablesRef.current.savings.filter((x) => x.ventureId === id)) await update("savings", sv.id, { ventureId: undefined });
    }
    await adapter().remove(table, id);
    const gone = new Set(doomed.map((l) => l.id));
    setTables((t) => {
      const next = { ...t, [table]: (t[table] as { id: string }[]).filter((r) => r.id !== id) } as Tables;
      if (doomed.length) next.skillLogs = t.skillLogs.filter((l) => !gone.has(l.id));
      return next;
    });
  }, [update]);

  const updateSettings: Ctx["updateSettings"] = useCallback(async (patch) => {
    const next = settingsSchema.parse({ ...settingsRef.current, ...patch });
    await adapter().saveSettings(next);
    setSettings(next);
  }, []);

  const getOrCreateProject: Ctx["getOrCreateProject"] = useCallback(
    async (name) => {
      const clean = name.trim();
      const found = tablesRef.current.projects.find((p) => p.name.toLowerCase() === clean.toLowerCase());
      if (found) return found;
      return create("projects", { name: clean });
    },
    [create],
  );

  /* ── Backup / restore ───────────────────────────────────── */
  const exportBackup = useCallback(() => {
    const payload = { app: "renavis", version: 1, exportedAt: new Date().toISOString(), settings: settingsRef.current, ...tablesRef.current };
    return JSON.stringify(payload, null, 2);
  }, []);

  const importBackup: Ctx["importBackup"] = useCallback(async (json) => {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(json);
    } catch {
      throw new Error("That file is not valid JSON.");
    }
    if (data.app !== "renavis" && data.app !== "fieldnotes") throw new Error("That file is not a RENAVIS backup.");
    const snap = { settings: settingsSchema.parse(data.settings ?? {}) } as Snapshot;
    for (const t of TABLES) {
      const rows = Array.isArray(data[t]) ? (data[t] as Record<string, unknown>[]) : [];
      // Validate every row; keep base fields.
      (snap[t] as unknown[]) = rows.map((r) => {
        const parsed = inputSchemas[t].parse(r as never) as object;
        return { ...parsed, ...Object.fromEntries(BASE_KEYS.map((k) => [k, r[k]])) };
      });
    }
    await adapter().replaceAll(snap);
    setNonce((n) => n + 1);
  }, []);

  const reload = useCallback(() => {
    setStatus("loading");
    setNonce((n) => n + 1);
  }, []);

  const value = useMemo<Ctx>(
    () => ({ status, error, tables, settings, create, update, remove, updateSettings, getOrCreateProject, exportBackup, importBackup, reload }),
    [status, error, tables, settings, create, update, remove, updateSettings, getOrCreateProject, exportBackup, importBackup, reload],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside <DataProvider>");
  return ctx;
}

/** Surface a failed write to the user without crashing the UI. */
export function reportError(e: unknown, fallback = "Something went wrong.") {
  toast.error(e instanceof Error ? e.message : fallback);
}
