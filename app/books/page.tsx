import Link from "next/link";
import { requireReader } from "@/lib/auth";
import { listBooks, progressPercent, type BookStatus } from "@/lib/books";
import Cover from "@/components/Cover";
import Header from "@/components/Header";
import LinkRow from "@/components/LinkRow";
import Room from "@/components/Room";

export const dynamic = "force-dynamic";
export const metadata = { title: "All my books" };

const TABS: { key: BookStatus; label: string; empty: string }[] = [
  { key: "reading", label: "Reading", empty: "Nothing on the go." },
  { key: "want", label: "Want to read", empty: "Nothing saved for later yet." },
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
      <Room reader={reader} title="All my books" about={`${all.length} book${all.length === 1 ? "" : "s"}`} spot={0} />
      <main className="page narrow wide">
        <nav className="tabs" aria-label="Show">
          {TABS.map((t) => (
            <Link key={t.key} href={`/books?show=${t.key}`} className={t.key === tab.key ? "on" : ""} aria-current={t.key === tab.key ? "page" : undefined}>
              {t.label} <span>{all.filter((b) => b.status === t.key).length}</span>
            </Link>
          ))}
        </nav>
        {books.length === 0 ? <p className="muted">{tab.empty}</p> : null}
        <ul className="book-grid">
          {books.map((b) => {
            const pct = progressPercent(b);
            return (
              <li key={b.id}>
                <Link href={`/books/${b.id}`}>
                  <span className="book-stand">
                    <Cover book={b} />
                  </span>
                  <strong>{b.title}</strong>
                  {b.author ? <span className="muted small">{b.author}</span> : null}
                  {b.status === "reading" && b.total_pages ? (
                    <span className="mini-progress">
                      <span className="carry-on-bar">
                        <span style={{ width: `${pct}%` }} />
                      </span>
                      <small>{pct}%</small>
                    </span>
                  ) : null}
                  {b.status === "finished" && b.rating ? (
                    <span className="mini-stars" role="img" aria-label={`${b.rating} out of 5 stars`}>
                      {"★".repeat(b.rating)}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
        {tab.key === "want" ? <LinkRow href="/next" title="What to read next" about="Picks based on what you loved" art="candle" /> : null}
        <Link href="/import" className="link-btn">
          Import from Goodreads, StoryGraph or Kindle
        </Link>
      </main>
    </>
  );
}
