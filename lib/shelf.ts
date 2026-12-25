import type { Reader } from "./auth";
import { query } from "./db";
import { isNoteRecipient } from "./loveNote";
import { cleanStyle, isUnlocked, itemsFor, type Progress, type ShelfStyle } from "./shelfStyle";

// One account has everything unlocked plus a collection nobody else sees: the reader named in LOVE_NOTE_EMAIL.
export const isSpecialReader = (reader: Reader) => isNoteRecipient(reader);

export async function shelfProgress(userId: number): Promise<Progress> {
  const [row] = await query<Progress>(
    `WITH s AS (
       SELECT s.note, s.created_at::date AS day,
              GREATEST(0, s.page - COALESCE(LAG(s.page) OVER (PARTITION BY s.book_id, s.read_no ORDER BY s.created_at, s.id), 0)) AS read
       FROM reading_sessions s JOIN books b ON b.id = s.book_id WHERE b.user_id = $1
     ), runs AS (
       SELECT COUNT(*) AS n FROM (SELECT day, day - (ROW_NUMBER() OVER (ORDER BY day))::int AS run FROM (SELECT DISTINCT day FROM s) d) g GROUP BY run
     )
     SELECT (SELECT COUNT(*) FILTER (WHERE status = 'finished') + COALESCE(SUM(cardinality(past_finishes)), 0) FROM books WHERE user_id = $1)::int AS books,
            (SELECT COALESCE(SUM(read), 0) FROM s)::int AS pages,
            (SELECT COUNT(*) FROM s WHERE note IS NOT NULL)::int AS notes,
            (SELECT COALESCE(MAX(n), 0) FROM runs)::int AS streak`,
    [userId],
  );
  return row;
}

export type Shelf = { style: ShelfStyle; progress: Progress; special: boolean; fresh: string[]; photo: string | null };

export async function savedStyle(reader: Reader): Promise<ShelfStyle> {
  const [row] = await query<{ shelf_style: unknown }>(`SELECT shelf_style FROM users WHERE id = $1`, [reader.id]);
  return cleanStyle(row?.shelf_style, isSpecialReader(reader));
}

export async function getShelf(reader: Reader): Promise<Shelf> {
  const special = isSpecialReader(reader);
  const [[row], progress] = await Promise.all([
    query<{ shelf_style: unknown; shelf_seen: string[]; photo_at: Date | null }>(
      `SELECT shelf_style, shelf_seen, CASE WHEN frame_data IS NOT NULL THEN frame_at END AS photo_at FROM users WHERE id = $1`,
      [reader.id],
    ),
    shelfProgress(reader.id),
  ]);
  const seen = new Set(row.shelf_seen);
  // Things they've earned (or been given) but haven't looked at yet.
  const fresh = itemsFor(special).filter((i) => (i.need || i.special) && isUnlocked(i, progress, special) && !seen.has(i.id));
  return {
    style: cleanStyle(row.shelf_style, special),
    progress,
    special,
    fresh: fresh.map((i) => i.id),
    photo: row.photo_at ? `/api/frame?v=${row.photo_at.getTime()}` : null,
  };
}
