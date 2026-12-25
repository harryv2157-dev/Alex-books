import { notFound } from "next/navigation";
import { requireReader } from "@/lib/auth";
import { getLoveNote, isNoteEditor, listLoveNotes, recipientName } from "@/lib/loveNote";
import Header from "@/components/Header";
import Room from "@/components/Room";
import NoteEditor from "@/components/NoteEditor";

export const dynamic = "force-dynamic";

export default async function NotePage() {
  const reader = await requireReader();
  if (!isNoteEditor(reader)) notFound();
  const [current, history, name] = await Promise.all([getLoveNote(), listLoveNotes(), recipientName()]);
  return (
    <>
      <Header reader={reader} />
      <Room reader={reader} title={`Your note to ${name}`} spot={5} />
      <main className="page narrow">
        <NoteEditor name={name} current={current} history={history} />
      </main>
    </>
  );
}
