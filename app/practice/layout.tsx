import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { APP_NAME, PRACTICE_NAME } from "@/lib/brand";
import "./practice.css";

export const metadata: Metadata = {
  title: PRACTICE_NAME,
  description: "Turn the books you've read into things you can do.",
  manifest: "/practice/manifest.webmanifest",
  appleWebApp: { capable: true, title: PRACTICE_NAME, statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f2f5ea" };

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="practice">
      <header className="p-head">
        <Link href="/practice" className="brand">
          {PRACTICE_NAME}
        </Link>
        <Link href="/">{APP_NAME}</Link>
      </header>
      <main className="page narrow">{children}</main>
    </div>
  );
}
