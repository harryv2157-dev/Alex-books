import { requireReader } from "@/lib/auth";
import { listBooks } from "@/lib/books";
import { getLoveNote } from "@/lib/loveNote";
import { getShelf, isSpecialReader } from "@/lib/shelf";
import EmbeddedShelf from "@/components/EmbeddedShelf";

export const dynamic = "force-dynamic";

// The 3D shelf on its own, shown inside the phone app.
export default async function ShelfOnly() {
  const reader = await requireReader();
  const books = (await listBooks(reader.id)).filter((b) => b.status !== "want").slice(0, 60);
  const letter = isSpecialReader(reader) ? ((await getLoveNote())?.message ?? null) : null;
  return <EmbeddedShelf books={books} owner={reader.name?.split(" ")[0] ?? null} shelf={await getShelf(reader)} letter={letter} />;
}
