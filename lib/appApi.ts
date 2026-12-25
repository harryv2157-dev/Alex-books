import "server-only";
import * as actions from "@/app/actions";
import * as ai from "@/app/ai-actions";
import type { Reader } from "./auth";
import { listBooks, getBook, listHighlights, listSessions, type Book, type Highlight, type ReadingSession } from "./books";
import { searchBooks, type SearchResult } from "./bookSearch";
import { query } from "./db";
import { journalFor } from "./journal";
import { readingStats } from "./stats";

// Everything the phone app may ask for, by name. Each action checks for itself that the reader owns what it touches.
export const appApi = {
  me: async (reader: Reader) => reader,
  books: (reader: Reader): Promise<Book[]> => listBooks(reader.id),
  book: async (reader: Reader, id: number): Promise<{ book: Book; sessions: ReadingSession[]; highlights: Highlight[] } | null> => {
    const book = await getBook(reader.id, Number(id));
    if (!book) return null;
    const [sessions, highlights] = await Promise.all([listSessions(book.id), listHighlights(book.id)]);
    return { book, sessions, highlights };
  },
  stats: (reader: Reader) => readingStats(reader.id),
  search: (_: Reader, q: string): Promise<SearchResult[]> => searchBooks(String(q).trim().slice(0, 200)),
  you: async (reader: Reader) => {
    const [journal, [saved], done] = await Promise.all([
      journalFor(reader.id),
      query<{ profile: ai.ReaderProfile; basis: string }>(`SELECT profile, basis FROM reader_profiles WHERE user_id = $1`, [reader.id]),
      query<{ thread: string; step: string }>(`SELECT thread, step FROM thread_steps_done WHERE user_id = $1 ORDER BY done_at DESC`, [reader.id]),
    ]);
    return { profile: saved?.profile ?? null, stale: Boolean(saved && saved.basis !== journal.basis), voiced: journal.voiced, done };
  },

  createBook: (_: Reader, input: actions.NewBook) => actions.createBook(input),
  logSession: (_: Reader, id: number, page: number, note: string, minutes: number | null) => actions.logSession(id, page, note, minutes),
  deleteSession: (_: Reader, bookId: number, id: number) => actions.deleteSession(bookId, id),
  updateBookDetails: (_: Reader, id: number, input: { title: string; author: string; totalPages: number | null }) =>
    actions.updateBookDetails(id, input),
  setCoverPhoto: (_: Reader, id: number, photo: string) => actions.setCoverPhoto(id, photo),
  finishBook: (_: Reader, id: number, rating: number | null, review: string) => actions.finishBook(id, rating, review),
  startReading: (_: Reader, id: number) => actions.startReading(id),
  reopenBook: (_: Reader, id: number) => actions.reopenBook(id),
  rereadBook: (_: Reader, id: number) => actions.rereadBook(id),
  removeBook: (_: Reader, id: number) => actions.removeBook(id),
  importFile: (_: Reader, kind: "goodreads" | "kindle", text: string) => actions.importFile(kind, text),
  toggleThreadStep: (_: Reader, thread: string, step: string, done: boolean) => actions.toggleThreadStep(thread, step, done),
  setAiConsent: (_: Reader, allowed: boolean) => actions.setAiConsent(allowed === true),
  deleteAccount: () => actions.deleteAccount(),

  tidyNote: (_: Reader, id: number, spoken: string) => ai.tidyNote(id, spoken),
  recapBook: (_: Reader, id: number) => ai.recapBook(id),
  synthesizeThoughts: (_: Reader, id: number) => actions.synthesizeThoughts(id),
  getRecommendations: (_: Reader, refresh: boolean) => ai.getRecommendations(refresh === true),
  buildReaderProfile: () => ai.buildReaderProfile(),
  askJournal: (_: Reader, question: string) => ai.askJournal(String(question)),
};

export type AppApi = typeof appApi;
