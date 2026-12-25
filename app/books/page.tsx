import Link from "next/link";
import { requireReader } from "@/lib/auth";
import { listBooks, progressPercent, type BookStatus } from "@/lib/books";
import Header from "@/components/Header";

export const dynamic = "force-dynamic";
export const metadata = { title: "All my books" };

const TABS: { key: BookStatus; label: string; empty: string }[] = [
  { key: "reading", label: "Reading", empty: "Nothing on the go." },
  { key: "want", label: "Want to read", empty: "Nothing saved for later yet. Try What to read next for ideas." },
  { key: "finished", label: "Finished", empty: "No finished books yet." },
];

export default async function BooksPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show } = await searchParams;
  const reader = await requireReader();
  const all = await listBooks(reader.id);
  const tab = TABS.find((t) => t.key === show) ?? TABS[0];
  const books = all.filter((b) => b.status === tab.key);

  return (
    <>
      <Header reader={reader} />
      <main className="page narrow">
        <h1 className="page-title">All my books</h1>
        <nav className="tabs" aria-label="Show">
          {TABS.map((t) => (
            <Link key={t.key} href={`/books?show=${t.key}`} className={t.key === tab.key ? "on" : ""} aria-current={t.key === tab.key ? "page" : undefined}>
              {t.label} <span>{all.filter((b) => b.status === t.key).length}</span>
            </Link>
          ))}
        </nav>
        {books.length === 0 ? <p className="muted">{tab.empty}</p> : null}
        <ul className="book-list">
          {books.map((b) => (
            <li key={b.id}>
              <Link href={`/books/${b.id}`}>
                {b.has_cover ? (
                  <img src={`/api/cover/${b.id}`} alt="" loading="lazy" />
                ) : (
                  <span className="book-list-blank" style={{ background: b.spine_color ?? "#5a3a24" }} />
                )}
                <span className="book-list-text">
                  <strong>{b.title}</strong>
                  <span className="muted small">
                    {[
                      b.author,
                      b.status === "reading" && b.total_pages ? `${progressPercent(b)}%` : null,
                      b.status === "finished" && b.rating ? "★".repeat(b.rating) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/import" className="link-btn">
          Import from Goodreads, StoryGraph or Kindle
        </Link>
      </main>
    </>
  );
}
