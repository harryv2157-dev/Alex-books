import { notFound } from "next/navigation";
import { requireReader, type Reader } from "./auth";
import { dailyTotalLimit } from "./claude";
import { query } from "./db";
import { isAdminEmail } from "./adminEmail";

export const isAdmin = (reader: Reader) => isAdminEmail(reader.email);

// To everyone else, the admin page doesn't exist.
export async function requireAdmin(): Promise<Reader> {
  const reader = await requireReader();
  if (!isAdmin(reader)) notFound();
  return reader;
}

export type Overview = { readers: number; active: number; books: number; sessions: number; claudeToday: number; claudeWeek: number; claudeLimit: number };

export async function overview(): Promise<Overview> {
  const [row] = await query<Omit<Overview, "claudeLimit">>(
    `SELECT (SELECT COUNT(*) FROM users)::int AS readers,
            (SELECT COUNT(DISTINCT b.user_id) FROM reading_sessions s JOIN books b ON b.id = s.book_id WHERE s.created_at > now() - interval '7 days')::int AS active,
            (SELECT COUNT(*) FROM books)::int AS books,
            (SELECT COUNT(*) FROM reading_sessions)::int AS sessions,
            (SELECT COALESCE(SUM(calls), 0) FROM ai_usage_total WHERE day = CURRENT_DATE)::int AS "claudeToday",
            (SELECT COALESCE(SUM(calls), 0) FROM ai_usage_total WHERE day > CURRENT_DATE - 7)::int AS "claudeWeek"`,
  );
  return { ...row, claudeLimit: dailyTotalLimit() };
}

export type ReaderRow = {
  id: number;
  name: string | null;
  email: string;
  joined: string;
  lastLogged: string | null;
  reading: number;
  finished: number;
  sessions: number;
  claudeOn: boolean;
  claudeToday: number;
  claudePaused: boolean;
  unlocked: boolean;
  admin: boolean;
};

// Counts and dates only: what people read and write stays private to them.
export async function listReaders(): Promise<ReaderRow[]> {
  const rows = await query<Omit<ReaderRow, "joined" | "lastLogged" | "admin"> & { joined: Date; lastLogged: Date | null }>(
    `SELECT u.id, u.name, u.email, u.created_at AS joined,
            (SELECT MAX(s.created_at) FROM reading_sessions s JOIN books b ON b.id = s.book_id WHERE b.user_id = u.id) AS "lastLogged",
            (SELECT COUNT(*) FROM books b WHERE b.user_id = u.id AND b.status = 'reading')::int AS reading,
            (SELECT COUNT(*) FROM books b WHERE b.user_id = u.id AND b.status = 'finished')::int AS finished,
            (SELECT COUNT(*) FROM reading_sessions s JOIN books b ON b.id = s.book_id WHERE b.user_id = u.id)::int AS sessions,
            COALESCE(u.ai_consent, false) AS "claudeOn",
            COALESCE((SELECT calls FROM ai_usage a WHERE a.user_id = u.id AND a.day = CURRENT_DATE), 0) AS "claudeToday",
            u.ai_paused AS "claudePaused", u.unlock_all AS unlocked
     FROM users u ORDER BY "lastLogged" DESC NULLS LAST, u.id`,
  );
  return rows.map((r) => ({
    ...r,
    joined: r.joined.toISOString(),
    lastLogged: r.lastLogged?.toISOString() ?? null,
    admin: isAdminEmail(r.email),
  }));
}
