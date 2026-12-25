"use client";

import { useTransition } from "react";
import { deleteSession } from "@/app/actions";
import type { ReadingSession } from "@/lib/books";
import { formatMinutes, shortDate } from "@/lib/format";

export default function SessionList({ bookId, sessions }: { bookId: number; sessions: ReadingSession[] }) {
  const [pending, start] = useTransition();
  if (sessions.length === 0) return <p className="muted">Nothing logged yet. Your sessions and notes will show up here.</p>;
  return (
    <ol className="journal">
      {sessions.map((s) => (
        <li key={s.id}>
          <div className="journal-meta">
            <strong>Page {s.page}</strong>
            <span className="muted small">{shortDate(s.created_at)}</span>
          </div>
          {s.note ? <p className="journal-note">{s.note}</p> : null}
          <div className="journal-foot">
            <span className="muted small">
              {[s.pages_read > 0 ? `${s.pages_read} page${s.pages_read === 1 ? "" : "s"}` : null, s.minutes ? formatMinutes(s.minutes) : null]
                .filter(Boolean)
                .join(" in ")}
            </span>
            <button
              className="link-btn small"
              disabled={pending}
              onClick={() => {
                if (confirm("Delete this session?")) start(() => deleteSession(bookId, s.id));
              }}
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ol>
  );
}
