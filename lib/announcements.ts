import { query } from "./db";

export type Announcement = { key: string; title: string; intro: string; items: { name: string; text: string }[] };
export type SentAnnouncement = Announcement & { id: number | null; sentAt: string | null; live: boolean; read: number };

// The first "what's new" note. Later ones are written on the admin page. Each reader sees only the newest, once.
const FIRST: Announcement = {
  key: "2026-10-new-features",
  title: "New in your library",
  intro: "A few new things to try:",
  items: [
    { name: "Tidier voice notes", text: "When you stop talking, your note gets punctuation and any misheard names fixed. Tap Undo if you'd rather keep it as spoken." },
    { name: "Where was I?", text: "On any book with notes, get a quick, spoiler-free reminder of where you got to, written from your own notes." },
    { name: "Reading timer", text: "Start the timer when you log a session to see how long you read and your pages per hour." },
    { name: "What to read next", text: "Book picks based on what you loved and wrote about. In the ⚙️ menu." },
    { name: "Reading stats", text: "Your pages, time, streaks and your year in books, written up. In the Stats tab." },
    { name: "Can't find a book?", text: "If search doesn't find it, add it yourself with a photo of the cover." },
  ],
};

export async function unreadAnnouncement(userId: number): Promise<Announcement | null> {
  const [row] = await query<{ id: number; title: string; intro: string; items: Announcement["items"] }>(
    `SELECT id, title, intro, items FROM announcements WHERE live ORDER BY id DESC LIMIT 1`,
  );
  const note = row ? { key: `note-${row.id}`, title: row.title, intro: row.intro, items: row.items } : FIRST;
  const [read] = await query(`SELECT 1 FROM announcement_reads WHERE user_id = $1 AND key = $2`, [userId, note.key]);
  return read ? null : note;
}

export async function listAnnouncements(): Promise<SentAnnouncement[]> {
  const [rows, reads] = await Promise.all([
    query<{ id: number; title: string; intro: string; items: Announcement["items"]; live: boolean; created_at: Date }>(
      `SELECT * FROM announcements ORDER BY id DESC LIMIT 20`,
    ),
    query<{ key: string; n: number }>(`SELECT key, COUNT(*)::int AS n FROM announcement_reads GROUP BY key`),
  ]);
  const read = (key: string) => reads.find((r) => r.key === key)?.n ?? 0;
  const newest = rows.find((r) => r.live)?.id;
  return [
    ...rows.map((r) => ({
      id: r.id,
      key: `note-${r.id}`,
      title: r.title,
      intro: r.intro,
      items: r.items,
      sentAt: r.created_at.toISOString(),
      live: r.id === newest,
      read: read(`note-${r.id}`),
    })),
    { ...FIRST, id: null, sentAt: null, live: !newest, read: read(FIRST.key) },
  ];
}
