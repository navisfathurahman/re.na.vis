/**
 * Built-in quotes. Each one was checked against a published source (listed in `source`).
 * Kept short on purpose and quoted exactly. Add your own in the app; they are mixed in.
 */
export type BuiltInQuote = { id: string; text: string; author: string; role: string; source: string; note?: string; category: string };

export const BUILT_IN_QUOTES: BuiltInQuote[] = [
  { id: "dweck", category: "Growth", text: "Becoming is better than being.", author: "Carol Dweck", role: "Psikolog, Stanford", source: "Mindset (2006)", note: "Dweck menyebut ini sebagai ungkapan lama yang ia pakai untuk menggambarkan pola pikir bertumbuh." },
  { id: "clear", category: "Habits", text: "You get what you repeat.", author: "James Clear", role: "Penulis", source: "Atomic Habits (2018)" },
  { id: "frankl", category: "Purpose", text: "We are challenged to change ourselves.", author: "Viktor Frankl", role: "Psikiater, penyintas kamp konsentrasi", source: "Man's Search for Meaning", note: "Potongan kalimat; kalimat utuhnya membahas situasi yang tidak bisa diubah." },
  { id: "duckworth", category: "Perseverance", text: "Our potential is one thing. What we do with it is quite another.", author: "Angela Duckworth", role: "Psikolog, University of Pennsylvania", source: "Grit (2016)" },
  { id: "brown", category: "Courage", text: "Courage starts with showing up and letting ourselves be seen.", author: "Brené Brown", role: "Peneliti, University of Houston", source: "Daring Greatly (2012)" },
  { id: "kihajar", category: "Leadership", text: "Ing ngarsa sung tuladha, ing madya mangun karsa, tut wuri handayani.", author: "Ki Hajar Dewantara", role: "Bapak Pendidikan Nasional", source: "Semboyan Taman Siswa", note: "Di depan memberi teladan, di tengah membangun semangat, di belakang memberi dorongan." },
];

export type ShownQuote = { key: string; text: string; author: string; role?: string; source?: string; note?: string; category?: string; own: boolean };

export function allQuotes(own: { id: string; text: string; author: string; source?: string; category?: string }[]): ShownQuote[] {
  return [
    ...BUILT_IN_QUOTES.map((q) => ({ key: q.id, text: q.text, author: q.author, role: q.role, source: q.source, note: q.note, category: q.category, own: false })),
    ...own.map((q) => ({ key: q.id, text: q.text, author: q.author, source: q.source, category: q.category, own: true })),
  ];
}

/** Topics present in the list, A to Z. */
export const quoteCategories = (list: ShownQuote[]) => [...new Set(list.map((q) => q.category).filter((c): c is string => !!c))].sort((a, b) => a.localeCompare(b));
export const filterQuotes = (list: ShownQuote[], category: string) => (category ? list.filter((q) => q.category === category) : list);

/** Same quote all day; a new one each day. `shift` lets the person skip ahead. */
export function quoteOfDay(list: ShownQuote[], day: string, shift = 0): ShownQuote | undefined {
  if (list.length === 0) return undefined;
  const n = Array.from(day).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return list[(n + shift) % list.length];
}

/** Stable id for a person's photo, shared by all their quotes. */
export const photoKey = (author: string) => `quote-photo:${author.trim().toLowerCase().replace(/\s+/g, "-")}`;
