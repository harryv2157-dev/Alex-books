"use client";

import { signOut } from "next-auth/react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteAccount, setAiConsent } from "@/app/actions";

export default function AccountSettings({ aiOn }: { aiOn: boolean }) {
  const [on, setOn] = useState(aiOn);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <>
      <section className="card stack">
        <h2>Claude</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={on}
            disabled={pending}
            onChange={(e) => {
              const next = e.target.checked;
              setOn(next);
              start(async () => {
                setError(null);
                try {
                  await setAiConsent(next);
                } catch {
                  setOn(!next);
                  setError("That didn't save. Try again.");
                }
              });
            }}
          />
          Let Claude read my notes to tidy, recap and suggest
        </label>
        <p className="muted small">When this is off, nothing you write is sent to Anthropic.</p>
      </section>

      <section className="card stack">
        <h2>Your books and notes</h2>
        <div className="row wrap">
          <Link href="/import" className="btn">
            Import books
          </Link>
          <a href="/api/export" className="btn" download>
            Download everything
          </a>
        </div>
      </section>

      <section className="card stack">
        <h2>Delete account</h2>
        <p className="muted">Removes your account, books, photos, notes and reviews straight away. It can&rsquo;t be undone.</p>
        {confirming ? (
          <div className="row wrap">
            <button
              className="btn btn-danger"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  setError(null);
                  try {
                    await deleteAccount();
                    await signOut({ callbackUrl: "/" });
                  } catch {
                    setError("Your account couldn't be deleted just now. Nothing was removed. Try again.");
                  }
                })
              }
            >
              {pending ? "Deleting…" : "Yes, delete everything"}
            </button>
            <button className="btn" disabled={pending} onClick={() => setConfirming(false)}>
              Keep my account
            </button>
          </div>
        ) : (
          <button className="btn btn-danger" onClick={() => setConfirming(true)}>
            Delete my account
          </button>
        )}
      </section>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
