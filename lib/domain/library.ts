import type { Resource } from "./schemas";

export type LibraryFilter = { q: string; type: string; status: string; collection: string; topic: string };
export const NO_FILTER: LibraryFilter = { q: "", type: "", status: "", collection: "", topic: "" };
/** The label for resources that sit on no shelf. */
export const UNSHELVED = "Not on a shelf";

const haystack = (r: Resource) => [r.title, r.author, r.topic, r.collection, r.summary, r.notes, r.type, ...r.tags].filter(Boolean).join(" ").toLowerCase();

/** Every word you type has to appear somewhere in the resource (title, author, topic, shelf, tags, summary or notes). */
export function filterResources(list: Resource[], f: LibraryFilter): Resource[] {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((r) =>
    (!f.type || r.type === f.type) &&
    (!f.status || r.readingStatus === f.status) &&
    (!f.topic || r.topic === f.topic) &&
    (!f.collection || (f.collection === UNSHELVED ? !r.collection : r.collection === f.collection)) &&
    words.every((w) => haystack(r).includes(w)),
  );
}

export const isFiltering = (f: LibraryFilter) => Object.values(f).some((v) => v.trim() !== "");

/** Shelves in alphabetical order, the unshelved ones last. Inside a shelf the newest comes first. */
export function groupByCollection(list: Resource[]): { name: string; items: Resource[] }[] {
  const m = new Map<string, Resource[]>();
  for (const r of list) m.set(r.collection || UNSHELVED, [...(m.get(r.collection || UNSHELVED) ?? []), r]);
  return [...m.entries()]
    .map(([name, items]) => ({ name, items: items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }))
    .sort((a, b) => (a.name === UNSHELVED ? 1 : b.name === UNSHELVED ? -1 : a.name.localeCompare(b.name)));
}

/** Distinct, non-empty values of one field, sorted. For the filter menus. */
export const distinct = (list: Resource[], pick: (r: Resource) => string | undefined) =>
  [...new Set(list.map(pick).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b));
