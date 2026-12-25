"use client";

import { useEffect, useRef, useState } from "react";
import { markShelfItemsSeen, saveShelfStyle, setFramePhoto } from "@/app/actions";
import type { Shelf } from "@/lib/shelf";
import { ARRANGE, MAX_ORNAMENTS, isUnlocked, itemsFor, toUnlock, type Arrange, type Item, type Kind, type ShelfStyle } from "@/lib/shelfStyle";
import PhotoPicker from "./PhotoPicker";

export type StudioTab = Kind | "books";

const TABS: [StudioTab, string][] = [
  ["wall", "Walls"],
  ["wood", "Shelves"],
  ["light", "Light"],
  ["ornament", "Ornaments"],
  ["extra", "Extras"],
  ["books", "Books"],
];

// A sheet for dressing the shelf. Every tap shows on the real shelf behind it straight away, and saves itself.
export default function ShelfStudio({
  shelf,
  style,
  photo,
  start,
  onStyle,
  onPhoto,
  onClose,
}: {
  shelf: Shelf;
  style: ShelfStyle;
  photo: string | null;
  start: StudioTab;
  onStyle: (s: ShelfStyle) => void;
  onPhoto: (url: string | null) => void;
  onClose: () => void;
}) {
  const { special, progress } = shelf;
  const [tab, setTab] = useState(start);
  const [say, setSay] = useState<string | null>(null);
  const [fresh] = useState(() => new Set(shelf.fresh)); // keeps its "New" labels until the sheet closes
  const waiting = useRef<ShelfStyle | null>(null);
  const timer = useRef(0);

  const save = () => {
    clearTimeout(timer.current);
    const next = waiting.current;
    waiting.current = null;
    if (next) saveShelfStyle(next).catch(() => setSay("That didn't save. Check your connection and try again."));
  };
  const change = (next: ShelfStyle) => {
    setSay(null);
    onStyle(next);
    waiting.current = next;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(save, 700);
  };

  useEffect(() => {
    document.body.scrollTo({ top: 0, behavior: "smooth" });
    if (fresh.size) markShelfItemsSeen([...fresh]).catch(() => {});
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      save();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const all = itemsFor(special);
  const mine = all.filter((i) => isUnlocked(i, progress, special)).length;
  const isOn = (i: Item) =>
    i.kind === "ornament" ? style.ornaments.includes(i.id) : i.kind === "extra" ? style.extras.includes(i.id) : style[i.kind] === i.id;

  const tap = (i: Item) => {
    if (!isUnlocked(i, progress, special) && !isOn(i)) return setSay(`${i.name}: ${toUnlock(i, progress).toLowerCase()} to unlock it.`);
    if (i.kind === "extra") return change({ ...style, extras: isOn(i) ? style.extras.filter((x) => x !== i.id) : [...style.extras, i.id] });
    if (i.kind !== "ornament") return change({ ...style, [i.kind]: i.id });
    if (isOn(i)) return change({ ...style, ornaments: style.ornaments.filter((x) => x !== i.id) });
    if (style.ornaments.length >= MAX_ORNAMENTS) return setSay(`That's a full shelf. Take one of the ${MAX_ORNAMENTS} off first.`);
    change({ ...style, ornaments: [i.id, ...style.ornaments] });
  };

  const setPhoto = async (data: string | null) => {
    setSay(data ? "Framing your photo…" : null);
    try {
      await setFramePhoto(data);
      onPhoto(data ? `/api/frame?v=${Date.now()}` : null);
      if (data && !style.ornaments.includes("frame")) change({ ...style, ornaments: ["frame", ...style.ornaments].slice(0, MAX_ORNAMENTS) });
      setSay(null);
    } catch {
      setSay("That photo didn't save. Try another one.");
    }
  };

  const card = (i: Item) => {
    const open = isUnlocked(i, progress, special);
    return (
      <button key={i.id} className={`studio-item ${open ? "" : "is-locked"}`} aria-pressed={isOn(i)} onClick={() => tap(i)}>
        <span className="studio-swatch" style={i.swatch ? { background: i.swatch } : undefined}>
          {i.swatch ? null : <img src={`/shelf/${i.id}.webp`} alt="" loading="lazy" />}
          {open ? null : (
            <svg className="studio-lock" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          )}
          {fresh.has(i.id) ? <em>New</em> : null}
        </span>
        <span>{i.name}</span>
        {open ? null : <small>{toUnlock(i, progress)}</small>}
      </button>
    );
  };
  const row = (i: Item) => {
    const open = isUnlocked(i, progress, special);
    return (
      <button key={i.id} className={`studio-row ${open ? "" : "is-locked"}`} role="switch" aria-checked={isOn(i)} onClick={() => tap(i)}>
        <span>
          <strong>
            {i.name} {fresh.has(i.id) ? <em>New</em> : null}
          </strong>
          <small>{open ? i.about : toUnlock(i, progress)}</small>
        </span>
        <span className="studio-switch" aria-hidden="true" />
      </button>
    );
  };

  const shown = all.filter((i) => i.kind === tab);
  const show = tab === "extra" ? row : card;
  const group = (items: Item[]) => (items.length ? <div className={tab === "extra" ? "studio-rows" : "studio-grid"}>{items.map(show)}</div> : null);
  const own = shown.filter((i) => i.special);

  return (
    <section className="studio" role="dialog" aria-label="Decorate your shelf">
      <div className="studio-head">
        <div>
          <h2>Decorate your shelf</h2>
          <p className="muted small">{mine === all.length ? "Everything is unlocked for you" : `${mine} of ${all.length} unlocked. Read to earn more.`}</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onClose}>
          Done
        </button>
      </div>
      <div className="studio-tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => (setTab(id), setSay(null))}>
            {label}
            {all.some((i) => i.kind === id && fresh.has(i.id)) ? <i aria-label="has new things" /> : null}
          </button>
        ))}
      </div>
      <div className="studio-body" key={tab}>
        {say ? (
          <p className="studio-say" role="status">
            {say}
          </p>
        ) : null}
        {tab === "books" ? (
          <div className="studio-rows" role="radiogroup" aria-label="Arrange books">
            {(Object.keys(ARRANGE) as Arrange[]).map((a) => (
              <button key={a} className="studio-row" role="radio" aria-checked={style.arrange === a} onClick={() => change({ ...style, arrange: a })}>
                <strong>{ARRANGE[a]}</strong>
                <span className="studio-radio" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : null}
        {own.length ? (
          <>
            <h3 className="studio-own">The Madeira collection{shelf.gift ? ", made for you" : ""}</h3>
            {group(own)}
            <h3>Everything else</h3>
          </>
        ) : null}
        {tab === "ornament" ? (
          <div className="studio-photo">
            <PhotoPicker camera={false} label={photo ? "Change your framed photo" : "Frame a photo"} onPicked={setPhoto} />
            {photo ? (
              <button className="link-btn" onClick={() => setPhoto(null)}>
                Remove it
              </button>
            ) : null}
          </div>
        ) : null}
        {group(shown.filter((i) => !i.special))}
      </div>
    </section>
  );
}
