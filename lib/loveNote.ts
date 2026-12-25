import type { Reader } from "./auth";
import { query } from "./db";

export type LoveNote = {
  id: number;
  message: string;
  showInstall: boolean;
  createdAt: string;
  seenAt: string | null;
};

// Tolerates stray quotes, spaces, capitals and comma-separated lists in the Railway setting.
export const emailsFrom = (name: string): string[] =>
  (process.env[name] ?? "")
    .split(/[,;\s]+/)
    .map((e) => e.replace(/^["'<]+|["'>]+$/g, "").trim().toLowerCase())
    .filter((e) => e.includes("@"));

// The reader who sees the note (LOVE_NOTE_EMAIL) and the one who can edit it (LOVE_NOTE_EDITOR_EMAIL).
export const isNoteRecipient = (reader: Reader) => emailsFrom("LOVE_NOTE_EMAIL").includes(reader.email.toLowerCase());
export const isNoteEditor = (reader: Reader) => emailsFrom("LOVE_NOTE_EDITOR_EMAIL").includes(reader.email.toLowerCase());

type Row = { id: number; message: string; show_install: boolean; created_at: Date; seen_at: Date | null };
const toNote = (r: Row): LoveNote => ({
  id: r.id,
  message: r.message,
  showInstall: r.show_install,
  createdAt: r.created_at.toISOString(),
  seenAt: r.seen_at ? r.seen_at.toISOString() : null,
});

// The note they see is always the newest one.
export async function getLoveNote(): Promise<LoveNote | null> {
  const [row] = await query<Row>(`SELECT * FROM love_notes ORDER BY created_at DESC, id DESC LIMIT 1`);
  return row ? toNote(row) : null;
}

export async function recipientName(): Promise<string> {
  const [row] = await query<{ name: string | null }>(`SELECT name FROM users WHERE email = ANY($1) LIMIT 1`, [emailsFrom("LOVE_NOTE_EMAIL")]);
  return row?.name?.split(" ")[0] ?? "them";
}

export async function listLoveNotes(): Promise<LoveNote[]> {
  const rows = await query<Row>(`SELECT * FROM love_notes ORDER BY created_at DESC, id DESC LIMIT 30`);
  return rows.map(toNote);
}
