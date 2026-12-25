import Link from "next/link";
import { notFound } from "next/navigation";
import { requireReader } from "@/lib/auth";
import { getBook, listHighlights, listSessions } from "@/lib/books";
import StartReading from "@/components/StartReading";
import { formatMinutes } from "@/lib/format";
import Header from "@/components/Header";
import LogSession from "@/components/LogSession";
import FinishBook from "@/components/FinishBook";
import Synthesis from "@/components/Synthesis";
import SessionList from "@/components/SessionList";
import BookSettings from "@/components/BookSettings";
import Stars from "@/components/Stars";
import BookModel from "@/components/BookModel";
import WhereWasI from "@/components/WhereWasI";
import BuddyPanel from "@/components/BuddyPanel";
import { buddyReadFor, canStartBuddyReads } from "@/lib/buddy";

export const dynamic = "force-dynamic";

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const reader = await requireReader();
  const { id } = await params;
  const book = await getBook(reader.id, Number(id));
  if (!book) notFound();
  const [sessions, highlights] = await Promise.all([listSessions(book.id), listHighlights(book.id)]);
  const buddyRead = await buddyReadFor(reader.id, book.id, book.current_page);
  const finished = book.status === "finished";
  const want = book.status === "want";

  return (
    <>
      <Header reader={reader} />
      <main className="page narrow">
        <section className="book-head">
          <BookModel book={{ ...book, color: book.spine_color ?? "#5a3a24" }} owner={reader.name?.split(" ")[0] ?? null} />
          <div className="stack">
            <h1 className="book-title">{book.title}</h1>
            {book.author ? <p className="muted">{book.author}</p> : null}
            {book.total_minutes > 0 ? (
              <p className="book-stats">
                {formatMinutes(book.total_minutes)} of reading
                {book.timed_pages > 0
                  ? ` · about ${Math.round((book.timed_pages / book.total_minutes) * 60)} pages an hour`
                  : ""}
              </p>
            ) : null}
            {book.read_no > 1 ? <p className="muted small">Read number {book.read_no}</p> : null}
            {finished ? (
              <>
                <p className="finished-label">
                  Finished {book.finished_at ? new Date(book.finished_at).toLocaleDateString() : ""}
                </p>
                {book.rating ? <Stars value={book.rating} /> : null}
              </>
            ) : null}
          </div>
        </section>

        {want ? (
          <StartReading bookId={book.id} />
        ) : finished ? (
          <>
            <section className="card">
              <h2>Your thoughts</h2>
              <Synthesis bookId={book.id} synthesis={book.synthesis} />
            </section>
            <section className="card">
              <h2>Your review</h2>
              <FinishBook bookId={book.id} rating={book.rating} review={book.review} finished />
            </section>
            <Link href={`/practice/new?book=${book.id}`} className="btn">
              Practise something from this book
            </Link>
          </>
        ) : (
          <>
            {book.last_note ? <WhereWasI bookId={book.id} /> : null}
            <LogSession bookId={book.id} currentPage={book.current_page} totalPages={book.total_pages} />
          </>
        )}

        <BuddyPanel bookId={book.id} read={buddyRead} canStart={canStartBuddyReads(reader)} myPage={book.current_page} />

        {want ? null : (
          <section className="card">
            <h2>Reading journal</h2>
            <SessionList bookId={book.id} sessions={sessions} />
          </section>
        )}

        {highlights.length ? (
          <details className="card settings" open={highlights.length <= 5}>
            <summary>Your highlights ({highlights.length})</summary>
            <div className="highlights">
              {highlights.map((h) => (
                <blockquote key={h.id}>
                  {h.text}
                  {h.page ? <cite>page {h.page}</cite> : null}
                </blockquote>
              ))}
            </div>
          </details>
        ) : null}

        {!finished && !want ? (
          <section className="card">
            <h2>Finished it?</h2>
            <FinishBook bookId={book.id} rating={book.rating} review={book.review} finished={false} />
          </section>
        ) : null}

        <BookSettings
          bookId={book.id}
          title={book.title}
          author={book.author}
          totalPages={book.total_pages}
          finished={finished}
        />
      </main>
    </>
  );
}
