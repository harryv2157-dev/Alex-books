"use client";

import { useState, useTransition } from "react";
import { sendAnnouncement, stopAnnouncement } from "@/app/admin/actions";
import type { SentAnnouncement } from "@/lib/announcements";
import { shortDate } from "@/lib/format";
import NewsNote from "./NewsNote";

export default function AdminAnnounce({ readers, sent }: { readers: number; sent: SentAnnouncement[] }) {
  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [items, setItems] = useState<{ name: string; text: string }[]>([]);
  const [preview, setPreview] = useState(false);
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const real = items.filter((i) => i.name.trim() || i.text.trim());
  const ready = Boolean(title.trim() && (intro.trim() || real.length));
  const edit = (n: number, change: Partial<{ name: string; text: string }>) => setItems(items.map((it, i) => (i === n ? { ...it, ...change } : it)));

  const send = () =>
    start(async () => {
      try {
        const res = await sendAnnouncement({ title, intro, items });
        if (res.error) return setMsg({ ok: false, text: res.error });
        setTitle("");
        setIntro("");
        setItems([]);
        setMsg({ ok: true, text: "Sent. Everyone will see it once, next time they open the app." });
      } catch {
        setMsg({ ok: false, text: "That didn't send. Try again." });
      } finally {
        setSure(false);
      }
    });

  return (
    <>
      <section className="card form">
        <p className="muted small">A pop-up everyone sees once, next time they open the app.</p>
        <label>
          Title
          <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="New in your library" />
        </label>
        <label>
          Message
          <textarea rows={3} value={intro} maxLength={600} onChange={(e) => setIntro(e.target.value)} />
        </label>
        {items.map((it, i) => (
          <fieldset key={i} className="admin-item">
            <legend className="sr-only">Point {i + 1}</legend>
            <input aria-label={`Point ${i + 1} heading`} placeholder="Heading" maxLength={80} value={it.name} onChange={(e) => edit(i, { name: e.target.value })} />
            <textarea aria-label={`Point ${i + 1} details`} placeholder="Details" rows={2} maxLength={300} value={it.text} onChange={(e) => edit(i, { text: e.target.value })} />
            <button type="button" className="link-btn small" onClick={() => setItems(items.filter((_, n) => n !== i))}>
              Remove
            </button>
          </fieldset>
        ))}
        {items.length < 8 ? (
          <button type="button" className="link-btn" onClick={() => setItems([...items, { name: "", text: "" }])}>
            Add a point
          </button>
        ) : null}
        {sure ? (
          <div className="stack">
            <p>
              Send this to {readers === 1 ? "1 reader" : `all ${readers} readers`}?
            </p>
            <div className="row">
              <button type="button" className="btn btn-primary" disabled={pending} onClick={send}>
                {pending ? "Sending…" : "Yes, send it"}
              </button>
              <button type="button" className="btn" onClick={() => setSure(false)}>
                Not yet
              </button>
            </div>
          </div>
        ) : (
          <div className="row">
            <button type="button" className="btn" disabled={!ready} onClick={() => setPreview(true)}>
              Preview
            </button>
            <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => (setMsg(null), setSure(true))}>
              Send to everyone
            </button>
          </div>
        )}
        {msg ? (
          <p className={msg.ok ? "sent-msg" : "error"} role="status">
            {msg.text}
          </p>
        ) : null}
      </section>
      {sent.length ? (
        <section className="card">
          <h2>Sent before</h2>
          <ul className="journal">
            {sent.map((s) => (
              <li key={s.key}>
                <div className="journal-meta">
                  <strong>{s.title}</strong>
                  {s.sentAt ? <span className="muted small">{shortDate(s.sentAt)}</span> : null}
                </div>
                <div className="journal-foot">
                  <span className="muted small">
                    Read by {s.read} of {readers}
                    {s.live ? "" : " · no longer showing"}
                  </span>
                  {s.live && s.id ? (
                    <button className="link-btn small" disabled={pending} onClick={() => start(() => stopAnnouncement(s.id!))}>
                      Stop showing
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {preview ? <NewsNote note={{ title: title.trim(), intro: intro.trim(), items: real }} onClose={() => setPreview(false)} button="Close preview" /> : null}
    </>
  );
}
