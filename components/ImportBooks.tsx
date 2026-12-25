"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { importFile, type ImportSummary } from "@/app/actions";

const MAX_BYTES = 3_800_000; // the server accepts 4 MB per request

function Source({ kind, title, accept, children }: { kind: "goodreads" | "kindle"; title: string; accept: string; children: React.ReactNode }) {
  const [result, setResult] = useState<ImportSummary | null>(null);
  const [pending, start] = useTransition();
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return (
    <section className="card stack">
      <h2>{title}</h2>
      {children}
      <label className="btn file-btn" aria-disabled={pending}>
        {pending ? "Reading your file…" : "Choose file"}
        <input
          type="file"
          accept={accept}
          disabled={pending}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (file.size > MAX_BYTES) return setResult({ ok: false, error: "That file is too big to import (over 3.8 MB)." });
            start(async () => {
              try {
                setResult(await importFile(kind, await file.text()));
              } catch {
                setResult({ ok: false, error: "The import didn't finish. Anything already added is safe, so you can try again." });
              }
            });
          }}
        />
      </label>
      {result?.ok ? (
        <p className="sent-msg" role="status">
          Added {plural(result.added, "book")}
          {result.matched ? `, found ${result.matched} already here` : ""}
          {kind === "kindle" ? `, saved ${plural(result.highlights, "new highlight")}` : ""}.{" "}
          <Link href="/books?show=finished">See them</Link>
        </p>
      ) : result ? (
        <p className="error" role="alert">
          {result.error}
        </p>
      ) : null}
    </section>
  );
}

export default function ImportBooks() {
  return (
    <>
      <Source kind="goodreads" title="Goodreads or StoryGraph" accept=".csv,text/csv">
        <p className="muted">
          On the Goodreads website, open My Books, then Import and export, and choose Export Library. In StoryGraph, it&rsquo;s
          under Manage Account. Pick the CSV file you get. Books already here are left as they are.
        </p>
      </Source>
      <Source kind="kindle" title="Kindle highlights" accept=".txt,text/plain">
        <p className="muted">
          Plug your Kindle into a computer and look in its documents folder for <strong>My Clippings.txt</strong>. New books
          go in as finished; if you&rsquo;re still reading one, open it and choose &ldquo;Not finished after all&rdquo;.
        </p>
      </Source>
    </>
  );
}
