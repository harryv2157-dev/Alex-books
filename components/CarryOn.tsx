import Link from "next/link";
import { progressPercent, type Book } from "@/lib/books";

// The book they're in the middle of, one tap away from logging a session.
export default function CarryOn({ books }: { books: Book[] }) {
  const book = books.find((b) => b.status === "reading");
  if (!book) return null;
  const pct = progressPercent(book);
  return (
    <Link href={`/books/${book.id}`} className="carry-on">
      {book.has_cover ? (
        <img src={`/api/cover/${book.id}`} alt="" />
      ) : (
        <span className="carry-on-cloth" style={{ background: book.spine_color ?? "#7a2e2e" }} aria-hidden="true" />
      )}
      <span className="carry-on-text">
        <small>Carry on with</small>
        <strong>{book.title}</strong>
        <span className="carry-on-bar" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </span>
        <small>{book.total_pages ? `Page ${book.current_page} of ${book.total_pages} · ${pct}%` : `Page ${book.current_page}`}</small>
      </span>
      <span className="btn btn-primary btn-sm">Log</span>
    </Link>
  );
}
