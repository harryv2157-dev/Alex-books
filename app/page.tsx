import { appleEnabled } from "@/lib/apple";
import { currentReader } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { listBooks } from "@/lib/books";
import Header from "@/components/Header";
import Bookshelf from "@/components/Bookshelf";
import SignInButton from "@/components/SignInButton";
import Link from "next/link";
import HomeNotes from "@/components/HomeNotes";
import { unreadAnnouncement } from "@/lib/announcements";
import CarryOn from "@/components/CarryOn";
import { getShelf, isSpecialReader } from "@/lib/shelf";
import { getLoveNote, isNoteRecipient } from "@/lib/loveNote";

export const dynamic = "force-dynamic";

const SIGN_IN_ERRORS: Record<string, string> = {
  AccessDenied: "That account couldn't be used to sign in.",
  Configuration: "Sign-in isn't set up correctly on the server.",
  OAuthCallback: "Sign-in didn't complete. Please try again.",
  Callback: "You're signed in, but your shelf couldn't be opened. Please try again.",
};

const SHELF_MAX = 60;

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const reader = await currentReader();
  if (!reader) {
    return (
      <main className="landing">
        <img src="/shelf/welcome.webp" alt="" className="landing-shelf" />
        <div className="landing-card">
          <h1>{APP_NAME}</h1>
          <p>The reading journal you talk to. Say what you thought, watch your shelf fill up, and find out what kind of reader you are.</p>
          {error ? (
            <p className="error">
              {SIGN_IN_ERRORS[error] ?? "Something went wrong signing in."} <span className="muted small">({error})</span>
            </p>
          ) : null}
          <SignInButton apple={appleEnabled()} />
          <Link href="/privacy" className="muted small">
            Privacy
          </Link>
        </div>
      </main>
    );
  }

  // The 3D shelf holds the books in play and the latest finishes; the full list lives at /books.
  const all = await listBooks(reader.id);
  const owned = all.filter((b) => b.status !== "want");
  const books = owned.slice(0, SHELF_MAX);
  // A private note for one reader only, chosen by the LOVE_NOTE_EMAIL setting on the server.
  const loveNote = isNoteRecipient(reader) ? await getLoveNote() : null;
  const letter = loveNote?.message ?? (isSpecialReader(reader) ? ((await getLoveNote())?.message ?? null) : null);
  const announcement = await unreadAnnouncement(reader.id);
  const firstName = reader.name?.split(" ")[0];
  return (
    <>
      <Header reader={reader} />
      <main className="library">
        {books.length === 0 ? (
          <div className="empty page">
            <p>Your shelf is empty. Add the book you&rsquo;re reading now, or bring in the ones you&rsquo;ve already read.</p>
            <Link href="/books/new" className="btn btn-primary">
              Add {all.length ? "a" : "your first"} book
            </Link>
            <Link href={all.length ? "/books?show=want" : "/import"} className="link-btn">
              {all.length ? "See what you saved for later" : "Import from Goodreads, StoryGraph or Kindle"}
            </Link>
          </div>
        ) : (
          <>
            <CarryOn books={books} />
            <Bookshelf books={books} owner={firstName ?? null} shelf={await getShelf(reader)} letter={letter} />
            {owned.length > books.length ? (
              <Link href="/books" className="shelf-more">
                See all {owned.length} books
              </Link>
            ) : null}
          </>
        )}
        <HomeNotes
          loveNote={loveNote ? { message: loveNote.message, showInstall: loveNote.showInstall, unread: !loveNote.seenAt } : null}
          announcement={announcement}
        />
      </main>
    </>
  );
}
