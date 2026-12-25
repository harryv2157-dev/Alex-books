import { listReaders, overview, requireAdmin } from "@/lib/admin";
import { listAnnouncements } from "@/lib/announcements";
import { appleEnabled } from "@/lib/apple";
import { dailyLimit } from "@/lib/claude";
import { isNoteEditor } from "@/lib/loveNote";
import AdminAnnounce from "@/components/AdminAnnounce";
import AdminReaders from "@/components/AdminReaders";
import Header from "@/components/Header";
import LinkRow from "@/components/LinkRow";
import Room from "@/components/Room";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function AdminPage() {
  const reader = await requireAdmin();
  const [o, readers, sent] = await Promise.all([overview(), listReaders(), listAnnouncements()]);
  const n = (v: number) => v.toLocaleString("en-GB");
  const setup: [string, boolean, string][] = [
    ["Claude", Boolean(process.env.ANTHROPIC_API_KEY), "ANTHROPIC_API_KEY"],
    ["Sign in with Apple", appleEnabled(), "the four APPLE_ settings"],
    ["Contact email on the privacy page", Boolean(process.env.SUPPORT_EMAIL), "SUPPORT_EMAIL"],
  ];
  return (
    <>
      <Header reader={reader} />
      <Room reader={reader} title="Admin" about="Only you can see this" spot={1} />
      <main className="page narrow">
        <section className="tiles">
          {[
            [n(o.readers), o.readers === 1 ? "reader" : "readers"],
            [n(o.active), "read this week"],
            [n(o.books), "books added"],
            [n(o.sessions), "sessions logged"],
          ].map(([value, label]) => (
            <div className="tile" key={label}>
              <span className="tile-num">{value}</span>
              <span className="tile-label">{label}</span>
            </div>
          ))}
        </section>
        <section className="card stack">
          <h2>Claude today</h2>
          <span className="carry-on-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (o.claudeToday / Math.max(1, o.claudeLimit)) * 100)}%` }} />
          </span>
          <p>
            {n(o.claudeToday)} of {n(o.claudeLimit)} requests used today, {n(o.claudeWeek)} in the last 7 days.
          </p>
          <p className="muted small">Each reader gets {dailyLimit()} a day. You only have the shared limit.</p>
        </section>
        <h2 className="threads-title">Readers</h2>
        <p className="muted">Counts only. Nobody&rsquo;s books, notes or reviews are shown here.</p>
        <AdminReaders readers={readers} />
        <h2 className="threads-title">Tell everyone something</h2>
        <AdminAnnounce readers={o.readers} sent={sent} />
        {isNoteEditor(reader) ? (
          <LinkRow href="/note" title="Your note" about="Write, edit and see when it was read" art="letter" />
        ) : null}
        <section className="card stack">
          <h2>What&rsquo;s set up</h2>
          <ul className="readers">
            {setup.map(([name, on, where]) => (
              <li key={name}>
                <span className={`dot ${on ? "read" : ""}`} aria-hidden="true" />
                <span>
                  {name}: {on ? "on" : <span className="muted">not set up. Add {where} in Railway.</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
