import { notFound } from "next/navigation";
import { requireReader } from "@/lib/auth";
import { getLoveNote, isNoteEditor, listLoveNotes, recipientName } from "@/lib/loveNote";
import Header from "@/components/Header";
import NoteEditor from "@/components/NoteEditor";
import { ANNOUNCEMENT, announcementReach } from "@/lib/announcements";

export const dynamic = "force-dynamic";

export default async function NotePage() {
  const reader = await requireReader();
  if (!isNoteEditor(reader)) notFound();
  const [current, history, reach, name] = await Promise.all([getLoveNote(), listLoveNotes(), announcementReach(), recipientName()]);
  return (
    <>
      <Header reader={reader} />
      <main className="page narrow">
        <h1 className="page-title">Your note to {name}</h1>
        <NoteEditor name={name} current={current} history={history} />
        <section className="card">
          <h2>&ldquo;{ANNOUNCEMENT.title}&rdquo; note</h2>
          <p className="muted">
            Read by {reach.read} of {reach.readers} readers.
          </p>
        </section>
      </main>
    </>
  );
}
