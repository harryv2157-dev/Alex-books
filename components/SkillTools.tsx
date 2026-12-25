"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addOwnStep, growSkill, removeSkill } from "@/app/practice/actions";
import { useAi } from "./AiConsent";

export default function SkillTools({ skillId, name, canGrow }: { skillId: number; name: string; canGrow: boolean }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [how, setHow] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [growing, grow] = useTransition();
  const [saving, save] = useTransition();
  const ai = useAi();
  const router = useRouter();

  return (
    <div className="stack">
      {canGrow ? (
        <button
          className="btn"
          disabled={growing}
          onClick={() =>
            grow(async () => {
              setError(null);
              const res = await ai(() => growSkill(skillId));
              if (!res.ok) setError(res.error);
            })
          }
        >
          {growing ? "Reading how it went…" : "Suggest next steps from how it’s gone"}
        </button>
      ) : null}
      {adding ? (
        <form
          className="card form"
          onSubmit={(e) => {
            e.preventDefault();
            save(async () => {
              setError(null);
              try {
                await addOwnStep(skillId, title, how);
                setAdding(false);
                setTitle("");
                setHow("");
              } catch (err) {
                setError((err as Error).message);
              }
            });
          }}
        >
          <label>
            Something else to try
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
          </label>
          <label>
            How exactly?
            <textarea value={how} onChange={(e) => setHow(e.target.value)} maxLength={1500} rows={3} required />
          </label>
          <div className="row">
            <button className="btn btn-primary" disabled={saving}>
              Add step
            </button>
            <button type="button" className="btn" onClick={() => setAdding(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button className="btn" onClick={() => setAdding(true)}>
          Add my own step
        </button>
      )}
      {error ? <p className="error">{error}</p> : null}
      <button
        className="btn btn-danger"
        disabled={saving}
        onClick={() => {
          if (!confirm(`Remove "${name}" and everything you logged for it?`)) return;
          save(async () => {
            try {
              await removeSkill(skillId);
              router.push("/practice");
            } catch {
              setError("That didn't work. Try again.");
            }
          });
        }}
      >
        Remove skill
      </button>
    </div>
  );
}
