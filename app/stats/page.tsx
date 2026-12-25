import Link from "next/link";
import { requireReader } from "@/lib/auth";
import { readingStats } from "@/lib/stats";
import { formatMinutes } from "@/lib/format";
import Cover from "@/components/Cover";
import Header from "@/components/Header";
import LinkRow from "@/components/LinkRow";
import Room from "@/components/Room";
import PagesChart from "@/components/PagesChart";

export const dynamic = "force-dynamic";

export default async function StatsPage() {
  const reader = await requireReader();
  const s = await readingStats(reader.id);
  const pace = s.minutes > 0 && s.timedPages > 0 ? Math.round((s.timedPages / s.minutes) * 60) : null;
  const fastest = s.books.length ? s.books[0].pages / s.books[0].minutes : 1;
  const year = new Date().getFullYear();

  return (
    <>
      <Header reader={reader} />
      <Room reader={reader} title="Reading stats" about={`${s.sessions} session${s.sessions === 1 ? "" : "s"} logged`} spot={2} />
      <main className="page narrow">
        <section className="card streak">
          <div>
            <span className="streak-num">{s.streak.current}</span>
            <span>
              day{s.streak.current === 1 ? "" : "s"} in a row
              <span className="muted small">Your best is {s.streak.best}</span>
            </span>
          </div>
          <ol aria-label="The last seven days">
            {s.lastDays.map((d) => (
              <li key={d.day} className={d.read ? "read" : ""}>
                <i aria-hidden="true">{d.read ? "✓" : ""}</i>
                <span aria-hidden="true">{new Date(d.day).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</span>
                <span className="sr-only">
                  {new Date(d.day).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}: {d.read ? "read" : "no reading logged"}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="tiles">
          <div className="tile">
            <span className="tile-num">{s.booksFinished}</span>
            <span className="tile-label">books finished</span>
          </div>
          <div className="tile">
            <span className="tile-num">{s.pages.toLocaleString("en-GB")}</span>
            <span className="tile-label">pages read</span>
          </div>
          <div className="tile">
            <span className="tile-num">{s.minutes ? formatMinutes(s.minutes) : "–"}</span>
            <span className="tile-label">time reading</span>
          </div>
          <div className="tile">
            <span className="tile-num">{pace ?? "–"}</span>
            <span className="tile-label">pages an hour</span>
          </div>
        </section>

        <section className="card">
          <h2>Pages per week</h2>
          <PagesChart weeks={s.weeks} />
        </section>

        {s.books.length > 0 ? (
          <section className="card">
            <h2>Your pace by book</h2>
            <ol className="pace-list">
              {s.books.map((b) => (
                <li key={b.id}>
                  <Link href={`/books/${b.id}`}>
                    <Cover book={b} />
                    <span className="pace-text">
                      <strong>{b.title}</strong>
                      <span className="carry-on-bar" aria-hidden="true">
                        <span style={{ width: `${(b.pages / b.minutes / fastest) * 100}%` }} />
                      </span>
                      <span className="muted small">
                        {Math.round((b.pages / b.minutes) * 60)} pages an hour · {formatMinutes(b.minutes)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            <p className="muted small">From sessions where you used the reading timer.</p>
          </section>
        ) : null}

        <div className="link-rows">
          <LinkRow href="/year" title={`Your ${year} in books`} about="Your reading year, written up" art="clock" />
          <LinkRow href="/next" title="What to read next" about="Picks based on what you loved" art="candle" />
        </div>
      </main>
    </>
  );
}
