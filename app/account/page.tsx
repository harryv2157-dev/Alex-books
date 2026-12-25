import Link from "next/link";
import { requireReader } from "@/lib/auth";
import Header from "@/components/Header";
import AccountSettings from "@/components/AccountSettings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account" };

export default async function AccountPage() {
  const reader = await requireReader();
  return (
    <>
      <Header reader={reader} />
      <main className="page narrow">
        <h1 className="page-title">Account</h1>
        <p className="muted">Signed in as {reader.email}</p>
        <AccountSettings aiOn={reader.aiConsent === true} />
        <p className="muted small">
          <Link href="/privacy">Privacy</Link>
        </p>
      </main>
    </>
  );
}
