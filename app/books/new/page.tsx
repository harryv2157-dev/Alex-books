import { requireReader } from "@/lib/auth";
import Header from "@/components/Header";
import Room from "@/components/Room";
import AddBook from "@/components/AddBook";

export const dynamic = "force-dynamic";

export default async function NewBookPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const reader = await requireReader();
  return (
    <>
      <Header reader={reader} />
      <Room reader={reader} title="Add a book" about={"What are you reading?"} spot={1} />
      <main className="page narrow">
        <AddBook initialQuery={q ?? ""} />
      </main>
    </>
  );
}
