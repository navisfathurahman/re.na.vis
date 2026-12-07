/**
 * Uploaded files (journal attachments, quote photos) live in IndexedDB, not localStorage:
 * localStorage holds only a few MB. IndexedDB can be blocked (private mode, some embeds), so
 * every call here can throw a readable error and the UI shows it.
 */
const DB = "renavis-files";
const STORE = "files";
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("This browser does not allow file storage here."));
    let req: IDBOpenDBRequest;
    try { req = indexedDB.open(DB, 1); } catch { return reject(new Error("This browser does not allow file storage here.")); }
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error("This browser does not allow file storage here."));
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error("Could not read or write the file."));
    tx.oncomplete = () => db.close();
  });
}

export const putFile = (id: string, blob: Blob) => run("readwrite", (s) => s.put(blob, id)).then(() => undefined);
export const getFile = (id: string) => run<Blob | undefined>("readonly", (s) => s.get(id));
export const deleteFile = (id: string) => run("readwrite", (s) => s.delete(id)).then(() => undefined);

export const newFileId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 9)}`);

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** Shrinks a photo to at most `max` pixels on its long side, as JPEG. */
export async function shrinkImage(file: File, max = 280): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("That file is not a picture.")); i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k));
    c.height = Math.max(1, Math.round(img.height * k));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not shrink the picture."))), "image/jpeg", 0.86));
  } finally { URL.revokeObjectURL(url); }
}

/* ── whole-store export and import, for full backups ─────────────── */
export type FileDump = { id: string; type: string; data: string };

const toBase64 = async (blob: Blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const fromBase64 = (b64: string, type: string) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
};

/** Every stored file (attachments, CV files, quote photos) as text, so it can travel inside a backup. */
export async function exportAllFiles(): Promise<FileDump[]> {
  const db = await open();
  const entries = await new Promise<{ id: string; blob: Blob }[]>((resolve, reject) => {
    const out: { id: string; blob: Blob }[] = [];
    const req = db.transaction(STORE, "readonly").objectStore(STORE).openCursor();
    req.onsuccess = () => { const c = req.result; if (c) { out.push({ id: String(c.key), blob: c.value as Blob }); c.continue(); } else resolve(out); };
    req.onerror = () => reject(new Error("Could not read the stored files."));
  }).finally(() => db.close());
  const dumps: FileDump[] = [];
  for (const e of entries) dumps.push({ id: e.id, type: e.blob.type, data: await toBase64(e.blob) });
  return dumps;
}

export async function importFiles(list: unknown): Promise<number> {
  if (!Array.isArray(list)) return 0;
  let n = 0;
  for (const f of list as Partial<FileDump>[]) {
    if (typeof f?.id !== "string" || typeof f.data !== "string") continue;
    await putFile(f.id, fromBase64(f.data, typeof f.type === "string" ? f.type : "application/octet-stream"));
    n++;
  }
  return n;
}
