"use client";

import { useState, useTransition } from "react";
import { logPractice } from "@/app/practice/actions";
import NoteField from "./NoteField";

const FELT = [
  [1, "Awkward"],
  [2, "Getting there"],
  [3, "Natural"],
] as const;

// "I tried it": how it felt, and what happened, spoken or typed.
export default function PracticeLog({ stepId, onDone }: { stepId: number; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const [felt, setFelt] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <button className="btn btn-primary" onClick={() => setOpen(true)}>
        I tried it
      </button>
    );
  }
  return (
    <div className="stack tried">
      <fieldset>
        <legend>How did it feel?</legend>
        <div className="felt">
          {FELT.map(([value, label]) => (
            <label key={value} className={felt === value ? "on" : ""}>
              <input type="radio" name={`felt-${stepId}`} checked={felt === value} onChange={() => setFelt(value)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <NoteField value={note} onChange={setNote} rows={3} placeholder="What happened? (optional)" />
      {error ? <p className="error">{error}</p> : null}
      <div className="row">
        <button
          className="btn btn-primary"
          disabled={pending || !felt}
          onClick={() =>
            start(async () => {
              setError(null);
              try {
                await logPractice(stepId, felt!, note);
                setOpen(false);
                setFelt(null);
                setNote("");
                onDone?.();
              } catch {
                setError("That didn't save. Try again.");
              }
            })
          }
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <button className="btn" disabled={pending} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
