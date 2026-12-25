import { requireReader } from "@/lib/auth";
import Header from "@/components/Header";
import Room from "@/components/Room";
import ImportBooks from "@/components/ImportBooks";

export const dynamic = "force-dynamic";
export const metadata = { title: "Import books" };

export default async function ImportPage() {
  const reader = await requireReader();
  return (
    <>
      <Header reader={reader} />
      <Room reader={reader} title="Import books" about={"Bring in what you’ve already read"} spot={3} />
      <main className="page narrow">
        <ImportBooks />
      </main>
    </>
  );
}
