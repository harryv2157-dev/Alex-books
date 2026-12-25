"use client";

import { useState, useTransition } from "react";
import { toggleThreadStep } from "@/app/actions";
import { buildReaderProfile, type ReaderProfile } from "@/app/ai-actions";
import { useAi } from "./AiConsent";

const KIND = { read: "Read", do: "Try", go: "Go", make: "Make", watch: "Watch" } as const;

export default function ReaderPortrait({
  initial,
  stale,
  ready,
  done: doneAtFirst,
}: {
  initial: ReaderProfile | null;
  stale: boolean;
  ready: boolean;
  done: { thread: string; step: string }[];
}) {
  const [profile, setProfile] = useState(initial);
  const [fresh, setFresh] = useState(!stale);
  const [done, setDone] = useState(doneAtFirst);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ai = useAi();

  const build = () =>
    start(async () => {
      setError(null);
      const res = await ai(() => buildReaderProfile());
      if (res.ok) {
        setProfile(res.value);
        setFresh(true);
      } else setError(res.error);
    });

  const tick = (thread: string, step: string, on: boolean) => {
    const before = done;
    setDone(on ? [{ thread, step }, ...done] : done.filter((d) => d.step !== step));
    toggleThreadStep(thread, step, on).catch(() => {
      setDone(before);
      setError("That tick didn't save. Try again.");
    });
  };

  if (!profile) {
    return (
      <section className="journal-log">
        <p className="story-p">
          {ready
            ? "There's enough in your journal now to see a pattern. Claude can read it back and show you what kind of reader you are, and the interests running underneath your books."
            : "Once you've logged thoughts on two books, this page will show what kind of reader you are and the interests running underneath your books."}
        </p>
        {error ? <p className="error">{error}</p> : null}
        {ready ? (
          <button type="button" className="jl-save" onClick={build} disabled={pending}>
            {pending ? "Reading your journal…" : "Show me"}
          </button>
        ) : null}
      </section>
    );
  }

  const live = new Set(profile.threads.flatMap((t) => t.steps.map((s) => s.text)));
  const earlier = done.filter((d) => !live.has(d.step));

  return (
    <>
      <section className="journal-log portrait">
        <p className="portrait-line">{profile.headline}</p>
        <dl className="traits">
          {profile.traits.map((t) => (
            <div key={t.trait}>
              <dt>{t.trait}</dt>
              <dd>{t.evidence}</dd>
            </div>
          ))}
        </dl>
        {profile.loves.length ? (
          <p>
            <strong>You light up at</strong> {profile.loves.join(", ")}.
          </p>
        ) : null}
        {profile.putsOff.length ? (
          <p>
            <strong>You lose patience with</strong> {profile.putsOff.join(", ")}.
          </p>
        ) : null}
      </section>

      <h2 className="threads-title">Threads</h2>
      <p className="muted">Interests that keep surfacing in what you read, and small ways to follow them off the page.</p>
      {profile.threads.map((t) => {
        const count = t.steps.filter((s) => done.some((d) => d.step === s.text)).length;
        return (
          <section key={t.name} className="card thread">
            <div className="thread-head">
              <h3>{t.name}</h3>
              {count ? (
                <span className="muted small">
                  {count} of {t.steps.length} done
                </span>
              ) : null}
            </div>
            <p>{t.why}</p>
            {t.books.length ? <p className="muted small">From {t.books.join(", ")}</p> : null}
            <ul className="steps">
              {t.steps.map((s) => {
                const on = done.some((d) => d.step === s.text);
                return (
                  <li key={s.text} className={on ? "done" : ""}>
                    <label>
                      <input type="checkbox" checked={on} onChange={(e) => tick(t.name, s.text, e.target.checked)} />
                      <span>
                        <b>{KIND[s.kind]}</b> {s.text}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {earlier.length ? (
        <details className="card settings">
          <summary>Things your books got you to do ({earlier.length})</summary>
          <ul className="earlier">
            {earlier.map((d) => (
              <li key={d.step}>
                {d.step} <span className="muted small">{d.thread}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {error ? <p className="error">{error}</p> : null}
      <button type="button" className={fresh ? "link-btn" : "btn"} onClick={build} disabled={pending}>
        {pending ? "Reading your journal…" : fresh ? "Look again" : "Update with your latest reading"}
      </button>
    </>
  );
}
