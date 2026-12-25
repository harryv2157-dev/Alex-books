import Link from "next/link";
import { requireReader } from "@/lib/auth";
import Header from "@/components/Header";
import Room from "@/components/Room";
import AccountSettings from "@/components/AccountSettings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account" };

export default async function AccountPage() {
  const reader = await requireReader();
  return (
    <>
      <Header reader={reader} />
      <Room reader={reader} title="Account" about={reader.email} spot={4} />
      <main className="page narrow">
        <AccountSettings aiOn={reader.aiConsent === true} />
        <p className="muted small">
          <Link href="/privacy">Privacy</Link>
        </p>
      </main>
    </>
  );
}
