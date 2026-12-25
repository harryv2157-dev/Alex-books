import { requireReader } from "@/lib/auth";
import { query } from "@/lib/db";
import { journalFor } from "@/lib/journal";
import type { ReaderProfile } from "@/app/ai-actions";
import AskJournal from "@/components/AskJournal";
import Header from "@/components/Header";
import LinkRow from "@/components/LinkRow";
import Room from "@/components/Room";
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
      <Room reader={reader} title="You as a reader" about={"What your books say about you"} spot={3} />
      <main className="page narrow">
        <ReaderPortrait
          initial={saved?.profile ?? null}
          stale={Boolean(saved && saved.basis !== journal.basis)}
          ready={journal.voiced >= 2}
          done={done}
        />
        {journal.voiced > 0 ? <AskJournal /> : null}
        <div className="link-rows">
          <LinkRow href="/next" title="What to read next" about="Picks based on what you loved" art="candle" />
          <LinkRow href="/practice" title="Practice" about="Try out the skills your books taught you" art="plant" />
          <LinkRow href="/year" title={`Your ${new Date().getFullYear()} in books`} about="Your reading year, written up" art="clock" />
        </div>
      </main>
    </>
  );
}
