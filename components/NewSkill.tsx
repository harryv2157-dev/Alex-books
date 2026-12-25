"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { plantSkill, suggestSkills, type Ideas, type StepIdea } from "@/app/practice/actions";
import { useAi } from "./AiConsent";

type Choice = { id: number; title: string; author: string | null; hasNotes: boolean };

export default function NewSkill({ books, first }: { books: Choice[]; first: number | null }) {
  const [bookId, setBookId] = useState<number | null>(first);
  const [ideas, setIdeas] = useState<Ideas | null>(null);
  const [own, setOwn] = useState(false);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [thinking, think] = useTransition();
  const [planting, plant] = useTransition();
  const router = useRouter();
  const ai = useAi();
  const book = books.find((b) => b.id === bookId) ?? null;

  const suggest = () =>
    think(async () => {
      setError(null);
      const res = await ai(() => suggestSkills(book!.id));
      if (res.ok) setIdeas(res.value);
      else setError(res.error);
    });
  const save = (skill: { name: string; why: string; steps: StepIdea[] }) =>
    plant(async () => {
      setError(null);
      try {
        router.push(`/practice/${await plantSkill({ ...skill, bookId })}`);
      } catch (err) {
        setError((err as Error).message);
      }
    });

  if (own) return <OwnSkill from={book?.title ?? null} busy={planting} error={error} onSave={save} onBack={() => setOwn(false)} />;

  if (!book) {
    const shown = books.filter((b) => `${b.title} ${b.author ?? ""}`.toLowerCase().includes(filter.trim().toLowerCase()));
    return (
      <>
        <h1 className="page-title">Which book?</h1>
        {books.length > 8 ? <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find a book" aria-label="Find a book" /> : null}
        <ul className="p-books">
          {shown.map((b) => (
            <li key={b.id}>
              <button onClick={() => setBookId(b.id)}>
                <strong>{b.title}</strong>
                <span className="muted small">{[b.author, b.hasNotes ? "with your notes" : null].filter(Boolean).join(" · ")}</span>
              </button>
            </li>
          ))}
        </ul>
        {books.length === 0 ? (
          <p>
            Your library is empty. <Link href="/books/new">Add a book you&rsquo;ve read</Link> first.
          </p>
        ) : null}
        <button className="link-btn" onClick={() => setOwn(true)}>
          Write my own skill instead
        </button>
      </>
    );
  }

  return (
    <>
      <div>
        <h1 className="page-title">{book.title}</h1>
        <button className="link-btn small" onClick={() => { setBookId(null); setIdeas(null); setError(null); }}>
          Choose a different book
        </button>
      </div>
      {!ideas ? (
        <>
          <p>
            {book.hasNotes
              ? "Claude can read what you wrote about this book and suggest three skills worth practising."
              : "You haven’t written about this one, so suggestions will come from the book alone. A note or two first makes them more yours."}
          </p>
          <button className="btn btn-primary" disabled={thinking} onClick={suggest}>
            {thinking ? "Looking for what you could practise…" : "Suggest skills"}
          </button>
        </>
      ) : ideas.skills.length === 0 ? (
        <p>There&rsquo;s nothing obvious to practise in this one. Some books are just for reading.</p>
      ) : (
        <>
          {ideas.fit === "thin" ? <p className="muted">Claude doesn&rsquo;t know this book well, so these lean on the title and your notes.</p> : null}
          {ideas.skills.map((s) => (
            <article key={s.name} className="card stack">
              <h2>{s.name}</h2>
              <p>{s.why}</p>
              <ol className="p-preview">
                {s.steps.map((t) => (
                  <li key={t.title}>{t.title}</li>
                ))}
              </ol>
              <button className="btn btn-primary" disabled={planting} onClick={() => save(s)}>
                Practise this
              </button>
            </article>
          ))}
          <button className="btn" disabled={thinking} onClick={suggest}>
            {thinking ? "Looking again…" : "Suggest others"}
          </button>
        </>
      )}
      {error ? <p className="error">{error}</p> : null}
      <button className="link-btn" onClick={() => setOwn(true)}>
        Write my own skill instead
      </button>
    </>
  );
}

function OwnSkill({
  from,
  busy,
  error,
  onSave,
  onBack,
}: {
  from: string | null;
  busy: boolean;
  error: string | null;
  onSave: (skill: { name: string; why: string; steps: StepIdea[] }) => void;
  onBack: () => void;
}) {
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [how, setHow] = useState("");
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ name, why: "", steps: [{ title, how, sign: "", minutes: 0 }] });
      }}
    >
      <h1 className="page-title">Your own skill</h1>
      {from ? <p className="muted">From {from}</p> : null}
      <label>
        What do you want to be able to do?
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required placeholder="Listen without interrupting" />
      </label>
      <label>
        First small thing to try
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required placeholder="Count to two" />
      </label>
      <label>
        How exactly?
        <textarea value={how} onChange={(e) => setHow(e.target.value)} maxLength={1500} rows={3} required placeholder="In one conversation today, wait two seconds after they stop before I answer." />
      </label>
      {error ? <p className="error">{error}</p> : null}
      <div className="row">
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Planting…" : "Start practising"}
        </button>
        <button type="button" className="btn" onClick={onBack}>
          Back
        </button>
      </div>
    </form>
  );
}
