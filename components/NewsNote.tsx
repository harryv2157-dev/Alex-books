import type { Announcement } from "@/lib/announcements";

export default function NewsNote({ note, onClose, button = "Got it" }: { note: Omit<Announcement, "key">; onClose: () => void; button?: string }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="love-note news-note" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={note.title}>
        <h2>{note.title}</h2>
        {note.intro ? <p className="love-text">{note.intro}</p> : null}
        {note.items.length ? (
          <ul className="news-list">
            {note.items.map((it, i) => (
              <li key={i}>
                {it.name ? <strong>{it.name}</strong> : null}
                {it.text ? <span>{it.text}</span> : null}
              </li>
            ))}
          </ul>
        ) : null}
        <button className="btn btn-primary" onClick={onClose}>
          {button}
        </button>
      </div>
    </div>
  );
}
