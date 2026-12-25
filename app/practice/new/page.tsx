import { currentReader } from "@/lib/auth";
import { listBooks } from "@/lib/books";
import { redirect } from "next/navigation";
import NewSkill from "@/components/NewSkill";

export const dynamic = "force-dynamic";

export default async function NewSkillPage({ searchParams }: { searchParams: Promise<{ book?: string }> }) {
  const reader = await currentReader();
  if (!reader) redirect("/practice");
  const { book } = await searchParams;
  const books = (await listBooks(reader.id))
    .filter((b) => b.status !== "want")
    .map((b) => ({ id: b.id, title: b.title, author: b.author, hasNotes: Boolean(b.last_note || b.review) }));
  return <NewSkill books={books} first={books.find((b) => b.id === Number(book))?.id ?? null} />;
}
