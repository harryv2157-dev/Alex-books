"use client";

import { useState, useTransition } from "react";
import { deleteReader, resetClaudeToday, setClaudePaused, setUnlocked } from "@/app/admin/actions";
import type { ReaderRow } from "@/lib/admin";
import { longDate, shortDate } from "@/lib/format";

function Switch({ label, about, on, disabled, onChange }: { label: string; about: string; on: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" className="studio-row" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)}>
      <span>
        <strong>{label}</strong>
        <small>{about}</small>
      </span>
      <span className="studio-switch" aria-hidden="true" />
    </button>
  );
}

function ReaderCard({ r }: { r: ReaderRow }) {
  const [pending, start] = useTransition();
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const run = (what: () => Promise<{ error?: string } | void>) =>
    start(async () => {
      setError(null);
      try {
        const res = await what();
        if (res?.error) setError(res.error);
      } catch {
        setError("That didn't save. Try again.");
      }
    });

  return (
    <details className="card settings">
      <summary>
        <span className="admin-who">
          <strong>
            {r.name ?? r.email}
            {r.admin ? " (admin)" : ""}
          </strong>
          <span className="muted small">
            {r.lastLogged ? `Last logged ${shortDate(r.lastLogged)}` : "Nothing logged yet"} · {r.finished} finished, {r.reading} reading
          </span>
        </span>
      </summary>
      <div className="stack admin-reader">
        <p className="muted small">
          {r.email}
          <br />
          Joined {longDate(r.joined)} · {r.sessions} session{r.sessions === 1 ? "" : "s"} · {r.claudeOn ? `${r.claudeToday} Claude request${r.claudeToday === 1 ? "" : "s"} today` : "Claude not switched on"}
        </p>
        {r.admin ? null : (
          <>
            <Switch label="Unlock every decoration" about="Except the Madeira collection" on={r.unlocked} disabled={pending} onChange={(on) => run(() => setUnlocked(r.id, on))} />
            <Switch label="Claude allowed" about="Turn off to stop their requests" on={!r.claudePaused} disabled={pending} onChange={(on) => run(() => setClaudePaused(r.id, !on))} />
            {r.claudeToday ? (
              <button className="btn" disabled={pending} onClick={() => run(() => resetClaudeToday(r.id))}>
                Give back today&rsquo;s Claude requests
              </button>
            ) : null}
            {deleting ? (
              <form
                className="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() => deleteReader(r.id, typed));
                }}
              >
                <label>
                  This deletes their account, books and notes for good. Type their email to confirm.
                  <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" />
                </label>
                <div className="row">
                  <button className="btn btn-danger" disabled={pending || !typed.trim()}>
                    {pending ? "Deleting…" : "Delete for good"}
                  </button>
                  <button type="button" className="btn" onClick={() => (setDeleting(false), setTyped(""), setError(null))}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button className="btn btn-danger" onClick={() => setDeleting(true)}>
                Delete account
              </button>
            )}
          </>
        )}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </details>
  );
}

export default function AdminReaders({ readers }: { readers: ReaderRow[] }) {
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const shown = readers.filter((r) => `${r.name ?? ""} ${r.email}`.toLowerCase().includes(term));
  return (
    <>
      {readers.length > 8 ? <input type="search" aria-label="Find a reader" placeholder="Find by name or email" value={q} onChange={(e) => setQ(e.target.value)} /> : null}
      {shown.slice(0, 50).map((r) => (
        <ReaderCard key={r.id} r={r} />
      ))}
      {shown.length > 50 ? <p className="muted small">Showing 50 of {shown.length}. Search to find someone.</p> : null}
    </>
  );
}
