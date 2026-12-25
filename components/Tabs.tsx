"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Shelf", icon: "M4 4v16M9 4v16M4 20h16M4 4h5M13 5.5l4-1 3.6 14.6-4 1z" },
  { href: "/books", label: "Books", icon: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" },
  { href: "/books/new", label: "Add", icon: "M12 5v14M5 12h14" },
  { href: "/you", label: "You", icon: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" },
  { href: "/stats", label: "Stats", icon: "M5 20v-7M12 20V4M19 20v-10" },
];

// The main places in the app: along the bottom on a phone, in the header on a wider screen.
export default function Tabs({ className }: { className: string }) {
  const path = usePathname();
  const here = path === "/books/new" ? path : path.startsWith("/books") ? "/books" : path;
  return (
    <nav className={className} aria-label="Main">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={`tab ${t.href === "/books/new" ? "tab-add" : ""}`} aria-current={here === t.href ? "page" : undefined}>
          <span className="tab-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={t.icon} />
            </svg>
          </span>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
