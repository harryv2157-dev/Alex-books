import { requireReader } from "@/lib/auth";
import Header from "@/components/Header";
import Room from "@/components/Room";
import NextReads from "@/components/NextReads";

export const dynamic = "force-dynamic";

export default async function NextPage() {
  const reader = await requireReader();
  return (
    <>
      <Header reader={reader} />
      <Room reader={reader} title="What to read next" about={"From what you rated highly and wrote about"} spot={2} />
      <main className="page narrow">
        <NextReads />
      </main>
    </>
  );
}
