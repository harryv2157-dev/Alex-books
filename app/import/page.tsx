import { requireReader } from "@/lib/auth";
import Header from "@/components/Header";
import ImportBooks from "@/components/ImportBooks";

export const dynamic = "force-dynamic";
export const metadata = { title: "Import books" };

export default async function ImportPage() {
  const reader = await requireReader();
  return (
    <>
      <Header reader={reader} />
      <main className="page narrow">
        <h1 className="page-title">Import books</h1>
        <ImportBooks />
      </main>
    </>
  );
}
