"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { addBook } from "@/app/actions";
import type { SearchResult } from "@/lib/bookSearch";
import BarcodeScanner from "./BarcodeScanner";
import PhotoPicker from "./PhotoPicker";

type Draft = { title: string; author: string; pages: string; coverUrl: string | null; photo: string | null };

export default function AddBook({ initialQuery = "" }: { initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    const term = q.trim();
    if (term.length < 3) {
      setResults([]);
      setSearched(false);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { results: SearchResult[]; error?: string };
        setResults(data.results);
        setSearched(true);
        if (data.error) setSearchError(data.error);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setSearchError("Search failed — you can still add it by hand.");
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const byHand = (photo: string | null = null) => setDraft({ title: q.trim(), author: "", pages: "", coverUrl: null, photo });

  if (draft) {
    const preview = draft.photo ?? draft.coverUrl;
    return (
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          const want = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "want";
          setError(null);
          startSaving(async () => {
            try {
              await addBook({
                title: draft.title,
                author: draft.author,
                totalPages: draft.pages ? Number(draft.pages) : null,
                coverUrl: draft.coverUrl,
                photo: draft.photo,
                want,
              });
            } catch (err) {
              // redirect() throws on success; only show real errors
              if (!(err as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) setError((err as Error).message);
            }
          });
        }}
      >
        <div className="add-cover">
          {preview ? <img src={preview} alt="" className="cover-thumb" /> : <div className="cover-thumb cover-empty">No cover</div>}
          <div className="stack">
            <PhotoPicker
              label={draft.photo ? "Retake photo" : "Take a photo of the cover"}
              onPicked={(photo) => setDraft({ ...draft, photo })}
            />
            <p className="muted small">Your photo becomes the book on your shelf.</p>
          </div>
        </div>
        <label>
          Title
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required />
        </label>
        <label>
          Author
          <input value={draft.author} onChange={(e) => setDraft({ ...draft, author: e.target.value })} />
        </label>
        <label>
          Number of pages
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            value={draft.pages}
            onChange={(e) => setDraft({ ...draft, pages: e.target.value.replace(/\D/g, "") })}
            placeholder="e.g. 352"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <div className="row wrap">
          <button type="button" className="btn" onClick={() => setDraft(null)}>
            Back
          </button>
          <button className="btn btn-primary" name="as" value="reading" disabled={saving}>
            {saving ? "Adding…" : "I\u2019m reading it"}
          </button>
          <button className="btn" name="as" value="want" disabled={saving}>
            Save for later
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="stack add-book">
      <div className="search-box">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.6-3.6" />
        </svg>
        <input
          className="search"
          type="search"
          aria-label="Search for a book"
          placeholder="Search by title or author…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
      </div>
      <BarcodeScanner onFound={setQ} />
      {searching ? <p className="muted small">Searching…</p> : null}
      {searchError ? <p className="error">{searchError}</p> : null}
      <ul className="results">
        {results.map((r) => (
          <li key={r.key}>
            <button
              className="result"
              onClick={() =>
                setDraft({
                  title: r.title,
                  author: r.author ?? "",
                  pages: r.pages ? String(r.pages) : "",
                  coverUrl: r.coverUrl,
                  photo: null,
                })
              }
            >
              {r.coverUrl ? (
                <img src={r.coverUrl.replace("-L.jpg", "-S.jpg")} alt="" />
              ) : (
                <span className="result-nocover" />
              )}
              <span>
                <strong>{r.title}</strong>
                <span className="muted small">
                  {[r.author, r.year, r.pages ? `${r.pages} pages` : null].filter(Boolean).join(" · ")}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {searched && !searching && results.length === 0 ? (
        <div className="card cant-find">
          <h2>Can&rsquo;t find your book?</h2>
          <p className="muted">No problem. Add it yourself: snap a photo of the cover and type the title and page count.</p>
          <button
            className="btn btn-primary"
            onClick={() => byHand()}
          >
            Add &ldquo;{q.trim()}&rdquo; myself
          </button>
        </div>
      ) : results.length ? (
        <button className="link-btn" onClick={() => byHand()}>
          Can&rsquo;t find your book? Add it yourself
        </button>
      ) : searching ? null : (
        <section className="card stack other-ways">
          <h2>Got the book in your hands?</h2>
          <p className="muted">Take a photo of the cover and it becomes the book on your shelf.</p>
          <PhotoPicker label="Photograph the cover" onPicked={byHand} />
          <button className="link-btn" onClick={() => byHand()}>
            Type the details in instead
          </button>
          <Link href="/import" className="link-btn">
            Import from Goodreads, StoryGraph or Kindle
          </Link>
        </section>
      )}
    </div>
  );
}
