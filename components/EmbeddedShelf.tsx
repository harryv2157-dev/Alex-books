"use client";

import type { Book } from "@/lib/books";
import Bookshelf from "./Bookshelf";

type Host = { ReactNativeWebView?: { postMessage(message: string): void } };

// Tapping through to a book opens the phone app's own screen instead of the web page.
export default function EmbeddedShelf({ books, owner }: { books: Book[]; owner: string | null }) {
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
      <Bookshelf books={books} owner={owner} />
    </div>
  );
}
