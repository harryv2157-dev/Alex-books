"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";

export default function HeaderMenu({
  name,
  email,
  image,
  canEditNote,
  admin,
}: {
  name: string | null;
  email: string;
  image: string | null;
  canEditNote: boolean;
  admin: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="menu" ref={ref}>
      <button className="menu-btn" aria-label="Settings" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>
      {open ? (
        <div className="menu-panel" role="menu">
          <div className="menu-who">
            {image ? <img src={image} alt="" className="avatar" referrerPolicy="no-referrer" /> : null}
            <span className="menu-who-text">
              <span>{name ?? "Signed in"}</span>
              <small>{email}</small>
            </span>
          </div>
          <Link role="menuitem" className="menu-item" href="/next" onClick={() => setOpen(false)}>
            What to read next
          </Link>
          <Link role="menuitem" className="menu-item" href="/year" onClick={() => setOpen(false)}>
            Your year in books
          </Link>
          <Link role="menuitem" className="menu-item" href="/import" onClick={() => setOpen(false)}>
            Import books
          </Link>
          {admin ? (
            <Link role="menuitem" className="menu-item" href="/admin" onClick={() => setOpen(false)}>
              Admin
            </Link>
          ) : null}
          {canEditNote ? (
            <Link role="menuitem" className="menu-item" href="/note" onClick={() => setOpen(false)}>
              Edit your note
            </Link>
          ) : null}
          <Link role="menuitem" className="menu-item" href="/practice" onClick={() => setOpen(false)}>
            Practice
          </Link>
          <Link role="menuitem" className="menu-item" href="/account" onClick={() => setOpen(false)}>
            Account
          </Link>
          <button role="menuitem" className="menu-item" onClick={() => signOut({ callbackUrl: "/" })}>
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
