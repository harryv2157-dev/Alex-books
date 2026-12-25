import type { Reader } from "./auth";
import { isAdminEmail } from "./adminEmail";
import { query } from "./db";
import { isNoteRecipient } from "./loveNote";
import { cleanStyle, DEFAULT_STYLE, isUnlocked, itemsFor, type Progress, type ShelfStyle } from "./shelfStyle";

// The Madeira collection was made for the reader named in LOVE_NOTE_EMAIL. Only they and the admin ever see it.
export const isSpecialReader = (reader: Reader) => isNoteRecipient(reader) || isAdminEmail(reader.email);

// Until they decorate, only the reader it was made for starts with the collection out.
const dressed = (reader: Reader, saved: unknown) => cleanStyle(saved ?? (isNoteRecipient(reader) ? null : DEFAULT_STYLE), isSpecialReader(reader));

export async function shelfProgress(userId: number): Promise<Progress> {
  const [{ unlock_all }] = await query<{ unlock_all: boolean }>(`SELECT unlock_all FROM users WHERE id = $1`, [userId]);
  if (unlock_all) return { books: 1e6, pages: 1e6, notes: 1e6, streak: 1e6 }; // granted on the admin page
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

export type Shelf = { style: ShelfStyle; progress: Progress; special: boolean; gift: boolean; fresh: string[]; photo: string | null };

export async function savedStyle(reader: Reader): Promise<ShelfStyle> {
  const [row] = await query<{ shelf_style: unknown }>(`SELECT shelf_style FROM users WHERE id = $1`, [reader.id]);
  return dressed(reader, row?.shelf_style);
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
    style: dressed(reader, row.shelf_style),
    progress,
    special,
    gift: isNoteRecipient(reader),
    fresh: fresh.map((i) => i.id),
    photo: row.photo_at ? `/api/frame?v=${row.photo_at.getTime()}` : null,
  };
}
