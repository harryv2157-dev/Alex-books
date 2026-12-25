"use client";

import type { Book } from "@/lib/books";
import type { Shelf } from "@/lib/shelf";
import Bookshelf from "./Bookshelf";

type Host = { ReactNativeWebView?: { postMessage(message: string): void } };

// Tapping through to a book opens the phone app's own screen instead of the web page.
export default function EmbeddedShelf(props: { books: Book[]; owner: string | null; shelf: Shelf; letter: string | null }) {
  return (
    <div
      className="embed"
      onClickCapture={(e) => {
        const href = (e.target as Element).closest?.("a")?.getAttribute("href");
        const host = (window as unknown as Host).ReactNativeWebView;
        const id = href?.match(/^\/books\/(\d+)$/)?.[1];
        if (!host || !id) return;
        e.preventDefault();
        e.stopPropagation();
        host.postMessage(JSON.stringify({ open: Number(id) }));
      }}
    >
      <Bookshelf {...props} />
    </div>
  );
}
