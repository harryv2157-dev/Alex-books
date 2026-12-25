"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { revokeApple } from "@/lib/apple";
import { requireReader } from "@/lib/auth";
import { isKnownCoverUrl } from "@/lib/bookSearch";
import { parseGoodreads, parseKindle } from "@/lib/importers";
import { getBook, listSessions } from "@/lib/books";
import { query } from "@/lib/db";
import { askText, type ClaudeResult } from "@/lib/claude";
import { canStartBuddyReads } from "@/lib/buddy";
import { randomBytes } from "crypto";
import { isNoteEditor, isNoteRecipient } from "@/lib/loveNote";
import { isSpecialReader, savedStyle, shelfProgress } from "@/lib/shelf";
import { cleanStyle, item, type ShelfStyle } from "@/lib/shelfStyle";

function parseDataUrl(dataUrl: string | null | undefined): { type: string; data: Buffer } | null {
  if (!dataUrl) return null;
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl);
  if (!m) return null;
  return { type: m[1], data: Buffer.from(m[2], "base64") };
}

const MAX_NOTE = 10_000;
const clean = (text: string, max: number) => text.trim().slice(0, max);
const pageCount = (n: number | null | undefined) => (n && n > 0 ? Math.min(20_000, Math.round(n)) : null);

async function ownedBookId(bookId: number): Promise<{ userId: number; bookId: number }> {
  const reader = await requireReader();
  const book = await getBook(reader.id, bookId);
  if (!book) throw new Error("Book not found");
  return { userId: reader.id, bookId };
}

export type NewBook = {
  title: string;
  author?: string;
  totalPages?: number | null;
  coverUrl?: string | null;
  photo?: string | null;
  want?: boolean;
};

export async function addBook(input: NewBook) {
  const id = await createBook(input);
  redirect(input.want ? "/books?show=want" : `/books/${id}`);
}

export async function createBook(input: NewBook): Promise<number> {
  const reader = await requireReader();
  const title = clean(input.title, 300);
  if (!title) throw new Error("A book needs a title");
  const photo = parseDataUrl(input.photo);
  const coverUrl = input.coverUrl && isKnownCoverUrl(input.coverUrl) ? input.coverUrl : null;
  const [row] = await query<{ id: number }>(
    `INSERT INTO books (user_id, title, author, total_pages, cover_url, cover_data, cover_type, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [
      reader.id,
      title,
      clean(input.author ?? "", 200) || null,
      pageCount(input.totalPages),
      coverUrl,
      photo?.data ?? null,
      photo?.type ?? null,
      input.want ? "want" : "reading",
    ],
  );
  revalidatePath("/");
  return row.id;
}

export async function logSession(bookId: number, page: number, note: string, minutes: number | null = null) {
  await ownedBookId(bookId);
  if (!Number.isFinite(page) || page < 0) throw new Error("Enter the page you got to");
  const mins = minutes && minutes > 0 ? Math.min(24 * 60, Math.round(minutes)) : null;
  await query(
    `INSERT INTO reading_sessions (book_id, page, note, minutes, read_no)
     SELECT id, $2, $3, $4, read_no FROM books WHERE id = $1`,
    [bookId, Math.min(20_000, Math.round(page)), clean(note, MAX_NOTE) || null, mins],
  );
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

export async function deleteSession(bookId: number, sessionId: number) {
  await ownedBookId(bookId);
  await query(`DELETE FROM reading_sessions WHERE id = $1 AND book_id = $2`, [sessionId, bookId]);
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

export async function updateBookDetails(bookId: number, input: { title: string; author: string; totalPages: number | null }) {
  await ownedBookId(bookId);
  await query(`UPDATE books SET title = $2, author = $3, total_pages = $4 WHERE id = $1`, [
    bookId,
    clean(input.title, 300) || "Untitled",
    clean(input.author, 200) || null,
    pageCount(input.totalPages),
  ]);
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

export async function setCoverPhoto(bookId: number, photo: string) {
  await ownedBookId(bookId);
  const parsed = parseDataUrl(photo);
  if (!parsed) throw new Error("That photo couldn't be read");
  await query(`UPDATE books SET cover_data = $2, cover_type = $3, spine_color = NULL WHERE id = $1`, [
    bookId,
    parsed.data,
    parsed.type,
  ]);
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

export async function setBackCoverPhoto(bookId: number, photo: string) {
  await ownedBookId(bookId);
  const parsed = parseDataUrl(photo);
  if (!parsed) throw new Error("That photo couldn't be read");
  await query(`UPDATE books SET back_data = $2, back_type = $3 WHERE id = $1`, [bookId, parsed.data, parsed.type]);
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

export async function saveSpineColor(bookId: number, color: string) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return;
  await ownedBookId(bookId);
  await query(`UPDATE books SET spine_color = $2 WHERE id = $1`, [bookId, color]);
}

export async function finishBook(bookId: number, rating: number | null, review: string) {
  await ownedBookId(bookId);
  const stars = rating && rating >= 1 && rating <= 5 ? Math.round(rating) : null;
  await query(
    `UPDATE books SET status = 'finished', finished_at = COALESCE(finished_at, now()), rating = $2, review = $3 WHERE id = $1`,
    [bookId, stars, clean(review, MAX_NOTE) || null],
  );
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

// They tapped "finished" by mistake: carry on where they were.
export async function reopenBook(bookId: number) {
  await ownedBookId(bookId);
  await query(`UPDATE books SET status = 'reading', finished_at = NULL WHERE id = $1`, [bookId]);
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

// Reading it again from page one. The earlier read, its notes and its finish date are kept.
export async function rereadBook(bookId: number) {
  await ownedBookId(bookId);
  await query(
    `UPDATE books SET status = 'reading', read_no = read_no + 1, started_at = now(), finished_at = NULL,
       past_finishes = CASE WHEN finished_at IS NULL THEN past_finishes ELSE past_finishes || finished_at END
     WHERE id = $1 AND status = 'finished'`,
    [bookId],
  );
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

export async function startReading(bookId: number) {
  await ownedBookId(bookId);
  await query(`UPDATE books SET status = 'reading', started_at = now() WHERE id = $1 AND status = 'want'`, [bookId]);
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

export async function deleteBook(bookId: number) {
  await removeBook(bookId);
  redirect("/");
}

export async function removeBook(bookId: number) {
  await ownedBookId(bookId);
  await query(`DELETE FROM books WHERE id = $1`, [bookId]);
  revalidatePath("/");
}

export async function synthesizeThoughts(bookId: number): Promise<ClaudeResult<null>> {
  const reader = await requireReader();
  const book = await getBook(reader.id, bookId);
  if (!book) return { ok: false, error: "Book not found" };
  const sessions = (await listSessions(bookId)).reverse();
  const notes = sessions.filter((s) => s.note);
  if (notes.length === 0 && !book.review) {
    return { ok: false, error: "There are no notes or review to summarise yet." };
  }

  const journal = notes
    .map((s) => `- ${new Date(s.created_at).toDateString()}, around page ${s.page}: ${s.note}`)
    .join("\n");
  const prompt = [
    `Book: "${book.title}"${book.author ? ` by ${book.author}` : ""}`,
    book.total_pages ? `Length: ${book.total_pages} pages` : "",
    book.rating ? `Their rating: ${book.rating}/5` : "",
    book.review ? `Their final review:\n${book.review}` : "",
    journal ? `Notes they jotted while reading, in order:\n${journal}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await askText({
    userId: reader.id,
    system:
      "You help a reader look back on a book they've read. Using only their own notes and review, write a warm, " +
      "personal synthesis of what they thought and felt as the book went on: how their views shifted, the moments " +
      "that stood out, and where they landed. Write in second person (\"you\"), in 2-4 short paragraphs of plain " +
      "prose with no headings. Don't invent plot details or opinions they didn't express, and don't spoil anything " +
      "beyond what their notes already mention.",
    prompt,
  });
  if (!res.ok) return res;
  await query(`UPDATE books SET synthesis = $2 WHERE id = $1`, [bookId, res.value]);
  revalidatePath(`/books/${bookId}`);
  return { ok: true, value: null };
}

export async function sendLoveNote(message: string, showInstall: boolean) {
  const reader = await requireReader();
  if (!isNoteEditor(reader)) throw new Error("Not allowed");
  const text = message.trim();
  if (!text) throw new Error("The note can't be empty");
  await query(`INSERT INTO love_notes (message, show_install) VALUES ($1, $2)`, [text, showInstall]);
  revalidatePath("/note");
  revalidatePath("/");
}

// Change the note she currently sees. She'll get it again as unread.
export async function updateCurrentLoveNote(message: string, showInstall: boolean) {
  const reader = await requireReader();
  if (!isNoteEditor(reader)) throw new Error("Not allowed");
  const text = message.trim();
  if (!text) throw new Error("The note can't be empty");
  const updated = await query(
    `UPDATE love_notes SET message = $1, show_install = $2, seen_at = NULL
     WHERE id = (SELECT id FROM love_notes ORDER BY created_at DESC, id DESC LIMIT 1) RETURNING id`,
    [text, showInstall],
  );
  if (updated.length === 0) {
    await query(`INSERT INTO love_notes (message, show_install) VALUES ($1, $2)`, [text, showInstall]);
  }
  revalidatePath("/note");
  revalidatePath("/");
}

export async function markLoveNoteSeen() {
  const reader = await requireReader();
  if (!isNoteRecipient(reader)) return;
  await query(
    `UPDATE love_notes SET seen_at = now()
     WHERE id = (SELECT id FROM love_notes ORDER BY created_at DESC, id DESC LIMIT 1) AND seen_at IS NULL`,
  );
  revalidatePath("/note");
}

// ---------- Buddy reads ----------

export async function startBuddyRead(bookId: number): Promise<string> {
  const reader = await requireReader();
  if (!canStartBuddyReads(reader)) throw new Error("Buddy reads aren't switched on for your account");
  const book = await getBook(reader.id, bookId);
  if (!book) throw new Error("Book not found");
  const [existing] = await query<{ code: string }>(
    `SELECT r.code FROM buddy_members m JOIN buddy_reads r ON r.id = m.buddy_id WHERE m.user_id = $1 AND m.book_id = $2`,
    [reader.id, bookId],
  );
  if (existing) return existing.code;
  const [src] = await query<{ cover_url: string | null }>(`SELECT cover_url FROM books WHERE id = $1`, [bookId]);
  const code = randomBytes(6).toString("base64url");
  const [row] = await query<{ id: number }>(
    `INSERT INTO buddy_reads (code, title, author, total_pages, cover_url, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [code, book.title, book.author, book.total_pages, src?.cover_url ?? null, reader.id],
  );
  await query(`INSERT INTO buddy_members (buddy_id, user_id, book_id) VALUES ($1, $2, $3)`, [row.id, reader.id, bookId]);
  revalidatePath(`/books/${bookId}`);
  return code;
}

export async function joinBuddyRead(code: string) {
  const reader = await requireReader();
  const [read] = await query<{ id: number; title: string; author: string | null; total_pages: number | null; cover_url: string | null }>(
    `SELECT id, title, author, total_pages, cover_url FROM buddy_reads WHERE code = $1`,
    [code],
  );
  if (!read) throw new Error("That invite link isn't valid any more");
  const [member] = await query<{ book_id: number }>(`SELECT book_id FROM buddy_members WHERE buddy_id = $1 AND user_id = $2`, [
    read.id,
    reader.id,
  ]);
  let bookId = member?.book_id;
  if (!bookId) {
    // Use the copy already on their shelf, or put the book there.
    const [own] = await query<{ id: number }>(
      `SELECT id FROM books WHERE user_id = $1 AND lower(title) = lower($2) ORDER BY created_at DESC LIMIT 1`,
      [reader.id, read.title],
    );
    bookId =
      own?.id ??
      (
        await query<{ id: number }>(
          `INSERT INTO books (user_id, title, author, total_pages, cover_url) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [reader.id, read.title, read.author, read.total_pages, read.cover_url],
        )
      )[0].id;
    await query(`INSERT INTO buddy_members (buddy_id, user_id, book_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [
      read.id,
      reader.id,
      bookId,
    ]);
  }
  revalidatePath("/");
  redirect(`/books/${bookId}`);
}

export async function leaveBuddyRead(bookId: number) {
  const reader = await requireReader();
  await query(`DELETE FROM buddy_members WHERE user_id = $1 AND book_id = $2`, [reader.id, bookId]);
  revalidatePath(`/books/${bookId}`);
}

export async function markAnnouncementRead(key: string) {
  const reader = await requireReader();
  await query(`INSERT INTO announcement_reads (user_id, key) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [reader.id, key]);
  revalidatePath("/note");
}

// ---------- Dressing the shelf ----------

export async function saveShelfStyle(style: ShelfStyle): Promise<ShelfStyle> {
  const reader = await requireReader();
  const [progress, kept] = await Promise.all([shelfProgress(reader.id), savedStyle(reader)]);
  const allowed = cleanStyle(style, isSpecialReader(reader), progress, kept);
  await query(`UPDATE users SET shelf_style = $2 WHERE id = $1`, [reader.id, JSON.stringify(allowed)]);
  revalidatePath("/");
  return allowed;
}

export async function markShelfItemsSeen(ids: string[]) {
  const reader = await requireReader();
  const known = ids.filter((id) => typeof id === "string" && item(id));
  await query(`UPDATE users SET shelf_seen = (SELECT COALESCE(array_agg(DISTINCT x), '{}') FROM unnest(shelf_seen || $2::text[]) x) WHERE id = $1`, [
    reader.id,
    known,
  ]);
  revalidatePath("/");
}

// The photo in their picture frame. Null takes it out.
export async function setFramePhoto(photo: string | null) {
  const reader = await requireReader();
  const parsed = parseDataUrl(photo);
  if (photo && !parsed) throw new Error("That photo couldn't be read");
  await query(`UPDATE users SET frame_data = $2, frame_type = $3, frame_at = now() WHERE id = $1`, [
    reader.id,
    parsed?.data ?? null,
    parsed?.type ?? null,
  ]);
  revalidatePath("/");
}

// ---------- Account ----------

export async function setAiConsent(allowed: boolean) {
  const reader = await requireReader();
  await query(`UPDATE users SET ai_consent = $2 WHERE id = $1`, [reader.id, allowed]);
  revalidatePath("/account");
}

// Removes the account and everything attached to it, for good.
export async function deleteAccount() {
  const reader = await requireReader();
  const [row] = await query<{ apple_refresh_token: string | null; apple_client_id: string | null }>(`SELECT apple_refresh_token, apple_client_id FROM users WHERE id = $1`, [reader.id]);
  if (row?.apple_refresh_token) await revokeApple(row.apple_refresh_token, row.apple_client_id ?? undefined).catch((err) => console.error("Apple revoke failed", err));
  await query(`DELETE FROM users WHERE id = $1`, [reader.id]);
}

// ---------- Bringing books in ----------

export type ImportSummary = { ok: true; added: number; matched: number; highlights: number } | { ok: false; error: string };

const bookKey = (title: string) =>
  title
    .toLowerCase()
    .replace(/[([].*$/, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export async function importFile(kind: "goodreads" | "kindle", text: string): Promise<ImportSummary> {
  const reader = await requireReader();
  const books = kind === "goodreads" ? parseGoodreads(text) : parseKindle(text);
  if (books.length === 0) {
    return {
      ok: false,
      error:
        kind === "goodreads"
          ? "No books found. Choose the CSV file you exported from Goodreads or StoryGraph."
          : 'No highlights found. Choose the file called "My Clippings.txt" from your Kindle.',
    };
  }
  const shelf = new Map(
    (await query<{ id: number; title: string }>(`SELECT id, title FROM books WHERE user_id = $1`, [reader.id])).map((b) => [
      bookKey(b.title),
      b.id,
    ]),
  );
  let added = 0;
  let matched = 0;
  let highlights = 0;
  for (const b of books.slice(0, 5000)) {
    const key = bookKey(b.title) || b.title.toLowerCase();
    let id = shelf.get(key);
    if (id) matched++;
    else {
      const [row] = await query<{ id: number }>(
        `INSERT INTO books (user_id, title, author, total_pages, status, rating, review, started_at, finished_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8::timestamptz, $9::timestamptz, now()), $9::timestamptz) RETURNING id`,
        [
          reader.id,
          clean(b.title, 300),
          b.author ? clean(b.author, 200) : null,
          pageCount(b.pages),
          b.status,
          b.rating,
          b.review ? clean(b.review, MAX_NOTE) : null,
          b.addedAt,
          b.status === "finished" ? b.finishedAt : null,
        ],
      );
      id = row.id;
      shelf.set(key, id);
      added++;
    }
    if (b.highlights.length) {
      const rows = await query(
        `INSERT INTO highlights (book_id, text, page, location)
         SELECT $1, t.text, t.page, t.location FROM unnest($2::text[], $3::int[], $4::text[]) AS t(text, page, location)
         ON CONFLICT DO NOTHING RETURNING id`,
        [id, b.highlights.map((h) => clean(h.text, 5000)), b.highlights.map((h) => h.page), b.highlights.map((h) => h.location)],
      );
      highlights += rows.length;
    }
  }
  revalidatePath("/");
  return { ok: true, added, matched, highlights };
}

export async function toggleThreadStep(thread: string, step: string, done: boolean) {
  const reader = await requireReader();
  if (done) {
    await query(`INSERT INTO thread_steps_done (user_id, thread, step) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [
      reader.id,
      clean(thread, 200),
      clean(step, 500),
    ]);
  } else {
    await query(`DELETE FROM thread_steps_done WHERE user_id = $1 AND step = $2`, [reader.id, clean(step, 500)]);
  }
}
