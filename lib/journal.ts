import { query } from "./db";

const MAX_CHARS = 120_000;

export type Journal = {
  text: string; // everything the reader wrote, newest books first
  passages: string[]; // each note, review and highlight on its own, for checking quotes
  voiced: number; // books with the reader's own words in them
  basis: string; // changes whenever the journal does
};

export async function journalFor(userId: number): Promise<Journal> {
  const books = await query<{
    id: number;
    title: string;
    author: string | null;
    status: string;
    rating: number | null;
    review: string | null;
    notes: { page: number; note: string; on: string }[] | null;
    highlights: { page: number | null; text: string }[] | null;
  }>(
    `SELECT b.id, b.title, b.author, b.status, b.rating, b.review,
            (SELECT json_agg(json_build_object('page', s.page, 'note', s.note, 'on', to_char(s.created_at, 'FMDD Mon YYYY')) ORDER BY s.created_at)
             FROM reading_sessions s WHERE s.book_id = b.id AND s.note IS NOT NULL) AS notes,
            (SELECT json_agg(json_build_object('page', h.page, 'text', h.text) ORDER BY h.id)
             FROM (SELECT * FROM highlights WHERE book_id = b.id ORDER BY id LIMIT 60) h) AS highlights
     FROM books b WHERE b.user_id = $1
     ORDER BY GREATEST(b.started_at, b.finished_at, (SELECT MAX(created_at) FROM reading_sessions WHERE book_id = b.id)) DESC`,
    [userId],
  );
  const passages: string[] = [];
  const parts: string[] = [];
  let used = 0;
  let voiced = 0;
  let words = 0;
  for (const b of books) {
    if (b.review || b.notes) voiced++;
    const state = b.status === "finished" ? "finished" : b.status === "want" ? "wants to read" : "still reading";
    const part = [
      `## "${b.title}"${b.author ? ` by ${b.author}` : ""} (${state}${b.rating ? `, rated ${b.rating}/5` : ""})`,
      ...(b.notes ?? []).map((n) => `- note, page ${n.page}, ${n.on}: ${n.note}`),
      b.review ? `- review: ${b.review}` : "",
      ...(b.highlights ?? []).map((h) => `- highlighted from the book${h.page ? `, page ${h.page}` : ""}: ${h.text}`),
    ]
      .filter(Boolean)
      .join("\n");
    words += part.length;
    if (used + part.length > MAX_CHARS) continue;
    used += part.length;
    parts.push(part);
    passages.push(...(b.notes ?? []).map((n) => n.note), b.review ?? "", ...(b.highlights ?? []).map((h) => h.text));
  }
  return { text: parts.join("\n\n"), passages: passages.filter(Boolean), voiced, basis: `${books.length}:${words}` };
}

const squash = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// Drops any "quote" that doesn't appear in what the reader actually wrote.
export function onlyRealQuotes<T extends { quote: string }>(quotes: T[], passages: string[]): T[] {
  const sources = passages.map(squash);
  return quotes.filter((q) => {
    const wanted = squash(q.quote);
    return wanted.length > 0 && sources.some((s) => s.includes(wanted));
  });
}
