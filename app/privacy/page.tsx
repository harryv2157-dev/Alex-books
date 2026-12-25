import Link from "next/link";
import { APP_NAME, MAKER } from "@/lib/brand";

export const metadata = { title: `Privacy · ${APP_NAME}` };
export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  const contact = process.env.SUPPORT_EMAIL;
  return (
    <main className="page narrow prose-page">
      <h1 className="page-title">Privacy</h1>
      <p>
        {APP_NAME} is a private reading journal made by {MAKER}. This page says what it keeps, who else sees any of it, and
        how to get it back or delete it.
      </p>
      <h2>What we keep</h2>
      <ul>
        <li>Your name and email, and your profile picture if you use Google, so you can sign in.</li>
        <li>The books you add or import, cover photos, pages and reading times, notes, highlights, ratings and reviews.</li>
        <li>How you&rsquo;ve decorated your shelf, and the photo in your picture frame if you add one. Only you can see it.</li>
        <li>The skills you practise, how each try felt, and anything you note about it.</li>
        <li>What Claude writes for you, such as recaps and your reader profile, and a daily count of how often you use it.</li>
      </ul>
      <h2>Who can see it</h2>
      <p>
        In the app, only you can see your shelf and notes. If you join a buddy read, your buddy sees your page in that book, and
        your notes on it up to the page they&rsquo;ve reached. The person who runs the app can see
        each account&rsquo;s name, email, and counts such as books finished and when you last logged, and can remove accounts. They can
        also reach the database to keep it working.
      </p>
      <h2>When Claude is on</h2>
      <p>
        Some features are written by Claude, an AI made by Anthropic. Nothing goes to Anthropic until you say yes, and you can
        switch it off in Account at any time. While it&rsquo;s on:
      </p>
      <ul>
        <li>When you finish speaking a note, its text and the book&rsquo;s title are sent so it can be tidied. This happens by itself.</li>
        <li>
          When you ask for a recap, a summary, book picks, your year, your reader profile, skills to practise, or an answer from your
          journal, the notes, reviews, highlights, ratings, practice notes and titles it needs are sent.
        </li>
      </ul>
      <p>Your name, email and photos are never sent to Anthropic.</p>
      <h2>Other services</h2>
      <ul>
        <li>Speaking a note uses your phone or browser&rsquo;s own speech recognition, which may send the sound to Google or Apple. We never receive or keep the audio.</li>
        <li>Book searches go to Open Library, without anything that identifies you.</li>
        <li>The app and its database are hosted by Railway.</li>
      </ul>
      <p>Nothing is sold, and there are no ads or trackers.</p>
      <h2>Your choices</h2>
      <p>
        In <Link href="/account">Account</Link> you can download everything you&rsquo;ve put in, switch Claude off, or delete your
        account. Deleting removes your books, photos, notes, reviews and skills from the app straight away.
      </p>
      {contact ? (
        <p>
          Questions? Write to <a href={`mailto:${contact}`}>{contact}</a>.
        </p>
      ) : null}
      <p className="muted small">
        <Link href="/">Back to {APP_NAME}</Link>
      </p>
    </main>
  );
}
