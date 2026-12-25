import { requireReader } from "@/lib/auth";
import { query } from "@/lib/db";
import { journalFor } from "@/lib/journal";
import type { ReaderProfile } from "@/app/ai-actions";
import Link from "next/link";
import AskJournal from "@/components/AskJournal";
import Header from "@/components/Header";
import ReaderPortrait from "@/components/ReaderPortrait";

export const dynamic = "force-dynamic";
export const metadata = { title: "You as a reader" };

export default async function YouPage() {
  const reader = await requireReader();
  const journal = await journalFor(reader.id);
  const [saved] = await query<{ profile: ReaderProfile; basis: string }>(`SELECT profile, basis FROM reader_profiles WHERE user_id = $1`, [
    reader.id,
  ]);
  const done = await query<{ thread: string; step: string }>(
    `SELECT thread, step FROM thread_steps_done WHERE user_id = $1 ORDER BY done_at DESC`,
    [reader.id],
  );
  return (
    <>
      <Header reader={reader} />
      <main className="page narrow">
        <h1 className="page-title">You as a reader</h1>
        <ReaderPortrait
          initial={saved?.profile ?? null}
          stale={Boolean(saved && saved.basis !== journal.basis)}
          ready={journal.voiced >= 2}
          done={done}
        />
        {journal.voiced > 0 ? <AskJournal /> : null}
        <div className="link-cards">
          <Link href="/next" className="link-card">
            <span className="link-card-title">What to read next</span>
            <span className="muted small">Picks based on what you loved</span>
          </Link>
          <Link href="/practice" className="link-card">
            <span className="link-card-title">Practice</span>
            <span className="muted small">Try out the skills your books taught you</span>
          </Link>
        </div>
      </main>
    </>
  );
}
