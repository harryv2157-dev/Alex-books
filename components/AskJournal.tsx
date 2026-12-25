"use client";

import { useState, useTransition } from "react";
import { askJournal, type JournalAnswer } from "@/app/ai-actions";
import { useAi } from "./AiConsent";
import { useDictation } from "./useDictation";

export default function AskJournal() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<(JournalAnswer & { asked: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dictation = useDictation(question, setQuestion);
  const ai = useAi();

  return (
    <section className="card stack">
      <h2>Ask your journal</h2>
      <p className="muted">&ldquo;What did I think of that ending?&rdquo; &ldquo;Which books made me laugh?&rdquo; Answers come only from what you wrote.</p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const asked = question.trim();
          if (!asked) return;
          start(async () => {
            setError(null);
            const res = await ai(() => askJournal(asked));
            if (res.ok) setAnswer({ ...res.value, asked });
            else setError(res.error);
          });
        }}
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          readOnly={dictation.listening}
          maxLength={500}
          aria-label="Your question"
          placeholder={dictation.listening ? "Listening…" : "Ask anything about your reading"}
        />
        <div className="row">
          <button type="button" className={`btn ${dictation.listening ? "btn-danger" : ""}`} onClick={dictation.listening ? dictation.stop : dictation.start}>
            {dictation.listening ? "Stop" : "Speak"}
          </button>
          <button className="btn btn-primary" disabled={pending || dictation.listening || !question.trim()}>
            {pending ? "Looking back…" : "Ask"}
          </button>
        </div>
      </form>
      {dictation.error ? <p className="error small">{dictation.error}</p> : null}
      {error ? <p className="error">{error}</p> : null}
      {answer ? (
        <div className="answer" role="status">
          <p className="muted small">{answer.asked}</p>
          <p className="story-p">{answer.answer}</p>
          {answer.quotes.map((q) => (
            <blockquote key={q.quote}>
              {q.quote}
              <cite>{q.book}</cite>
            </blockquote>
          ))}
        </div>
      ) : null}
    </section>
  );
}
