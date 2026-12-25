import type { CSSProperties, ReactNode } from "react";
import type { Reader } from "@/lib/auth";
import { savedStyle } from "@/lib/shelf";
import { item } from "@/lib/shelfStyle";

// How much to darken each wall so the words on it stay readable.
const DIM: Record<string, number> = { cream: 0.66, azulejo: 0.6, rose: 0.56, panel: 0.52, madeira: 0.42, botanical: 0.42, stars: 0.15 };

// Ornaments that can stand on the ledge, with the empty space under each in its picture (as a share of its height).
const STANDS: Record<string, number> = {
  amber: 0.20,
  candle: 0.10,
  clock: 0.08,
  crystal: 0.13,
  globe: 0.10,
  hourglass: 0.08,
  lamp: 0.12,
  mug: 0.19,
  plant: 0.22,
  santana: 0.12,
  snowglobe: 0.08,
  strelitzia: 0.12,
};

// The top of every screen: the reader's own wall and shelf, with one of their ornaments on it.
export default async function Room({
  reader,
  title,
  about,
  spot = 0,
  children,
}: {
  reader: Reader;
  title?: string;
  about?: ReactNode;
  spot?: number; // which of their ornaments to stand here, so screens differ
  children?: ReactNode;
}) {
  const style = await savedStyle(reader);
  const standing = style.ornaments.filter((o) => o in STANDS);
  const ornament = title && standing.length ? standing[spot % standing.length] : null;
  const mural = style.wall === "madeira";
  const vars = {
    "--wall": `url(/shelf/${mural ? "madeira-wide" : style.wall}.webp)`,
    "--dim": DIM[style.wall] ?? 0.3,
    "--ledge": item(style.wood)?.swatch,
  } as CSSProperties;
  return (
    <section className={`room ${mural ? "room-mural" : ""}`} style={vars}>
      <div className="room-in">
        {title ? (
          <div className="room-title">
            <h1>{title}</h1>
            {about ? <p>{about}</p> : null}
          </div>
        ) : null}
        {children}
        {ornament ? (
          <img src={`/shelf/${ornament}.webp`} alt="" className="room-ornament" style={{ marginBottom: `${-STANDS[ornament] * 104}px` }} />
        ) : null}
      </div>
    </section>
  );
}
