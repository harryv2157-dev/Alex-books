// Everything a shelf can be dressed with, and what earns it. Pure, so the browser, server and tests share it.

export type Kind = "wood" | "wall" | "light" | "ornament" | "extra";
export type Milestone = "books" | "pages" | "notes" | "streak";
export type Progress = Record<Milestone, number>;

export type Item = {
  id: string;
  kind: Kind;
  name: string;
  swatch?: string; // a CSS background for woods and lights; walls and ornaments have a picture in /public/shelf
  about?: string;
  need?: [Milestone, number]; // left out = everyone has it from the start
  special?: true; // only on the special account, and never shown to anyone else
};

export const ITEMS: Item[] = [
  { id: "walnut", kind: "wood", name: "Walnut", swatch: "#6b3f24" },
  { id: "oak", kind: "wood", name: "Honey oak", swatch: "#c08a4c" },
  { id: "white", kind: "wood", name: "Painted white", swatch: "#e9e2d6" },
  { id: "cherry", kind: "wood", name: "Cherry", swatch: "#7d2f20", need: ["books", 2] },
  { id: "sage", kind: "wood", name: "Sage", swatch: "#7f9279", need: ["notes", 10] },
  { id: "ebony", kind: "wood", name: "Ebony", swatch: "#241d1a", need: ["books", 8] },
  { id: "driftwood", kind: "wood", name: "Driftwood", swatch: "#b7a893", special: true },

  { id: "green", kind: "wall", name: "Library green" },
  { id: "navy", kind: "wall", name: "Midnight" },
  { id: "cream", kind: "wall", name: "Cream" },
  { id: "rose", kind: "wall", name: "Dusty rose", need: ["books", 1] },
  { id: "panel", kind: "wall", name: "Panelling", need: ["pages", 1000] },
  { id: "botanical", kind: "wall", name: "Botanical", need: ["books", 4] },
  { id: "stars", kind: "wall", name: "Night sky", need: ["streak", 7] },
  { id: "azulejo", kind: "wall", name: "Azulejo tiles", special: true },
  { id: "madeira", kind: "wall", name: "Madeira sunset", special: true },

  { id: "lamplight", kind: "light", name: "Lamplight", swatch: "#f2b566" },
  { id: "daylight", kind: "light", name: "Daylight", swatch: "#eef3f6" },
  { id: "candlelight", kind: "light", name: "Candlelight", swatch: "#b5622a", need: ["notes", 3] },
  { id: "moonlight", kind: "light", name: "Moonlight", swatch: "#7f9bd8", need: ["pages", 2500] },
  { id: "golden", kind: "light", name: "Golden hour", swatch: "linear-gradient(135deg,#ffcf7a,#f0836a)", special: true },

  { id: "lamp", kind: "ornament", name: "Brass lamp" },
  { id: "plant", kind: "ornament", name: "Potted plant" },
  { id: "candle", kind: "ornament", name: "Candle" },
  { id: "amber", kind: "ornament", name: "Amber mug" },
  { id: "mug", kind: "ornament", name: "Green mug" },
  { id: "frame", kind: "ornament", name: "Your photo" },
  { id: "clock", kind: "ornament", name: "Clock that keeps time", need: ["books", 3] },
  { id: "hourglass", kind: "ornament", name: "Hourglass", need: ["notes", 5] },
  { id: "globe", kind: "ornament", name: "Spinning globe", need: ["books", 5] },
  { id: "crystal", kind: "ornament", name: "Amethyst", need: ["streak", 3] },
  { id: "snowglobe", kind: "ornament", name: "Snow globe", need: ["books", 10] },
  { id: "strelitzia", kind: "ornament", name: "Bird of paradise", special: true },
  { id: "santana", kind: "ornament", name: "Santana house", special: true },
  { id: "letter", kind: "ornament", name: "Your letter", special: true },

  { id: "faceout", kind: "extra", name: "Current book on show", about: "What you're reading now stands facing out" },
  { id: "striplight", kind: "extra", name: "Shelf lights", about: "A soft glow under every shelf" },
  { id: "fairylights", kind: "extra", name: "Fairy lights", about: "Looped along the front of each shelf", need: ["books", 2] },
  { id: "ivy", kind: "extra", name: "Trailing ivy", about: "Spilling over the shelf ends", need: ["pages", 1500] },
  { id: "fireflies", kind: "extra", name: "Fireflies", about: "Drifting past in the evening", need: ["books", 7] },
  { id: "pin", kind: "extra", name: "Madeira pin", about: "The flag, pinned to the wall", special: true },
  { id: "hearts", kind: "extra", name: "Heart lights", about: "Little glowing hearts on a string", special: true },
];

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const item = (id: string) => BY_ID.get(id);

export const ARRANGE = { recent: "Latest first", colour: "By colour", author: "By author", height: "By height" } as const;
export type Arrange = keyof typeof ARRANGE;

export type ShelfStyle = { wood: string; wall: string; light: string; ornaments: string[]; extras: string[]; arrange: Arrange };

export const MAX_ORNAMENTS = 8;

export const DEFAULT_STYLE: ShelfStyle = {
  wood: "walnut",
  wall: "green",
  light: "lamplight",
  ornaments: ["plant", "lamp", "candle", "mug"],
  extras: ["faceout", "striplight"],
  arrange: "recent",
};

export const SPECIAL_STYLE: ShelfStyle = {
  ...DEFAULT_STYLE,
  ornaments: ["strelitzia", "lamp", "letter", "santana", "plant", "candle", "amber"],
  extras: ["faceout", "striplight", "fairylights", "pin"],
};

export const NO_PROGRESS: Progress = { books: 0, pages: 0, notes: 0, streak: 0 };

export function isUnlocked(it: Item, progress: Progress, special: boolean): boolean {
  if (special) return true;
  if (it.special) return false;
  return !it.need || progress[it.need[0]] >= it.need[1];
}

export const itemsFor = (special: boolean) => ITEMS.filter((i) => special || !i.special);

// What's left to do for an item, in words.
export function toUnlock(it: Item, progress: Progress): string {
  if (!it.need) return "";
  const [what, n] = it.need;
  const left = Math.max(0, n - progress[what]);
  if (what === "streak") return `Read ${n} days in a row`;
  const s = left === 1 ? "" : "s";
  if (what === "books") return `Finish ${left} more book${s}`;
  if (what === "pages") return `Read ${left.toLocaleString("en-GB")} more page${s}`;
  return `Add ${left} more note${s}`;
}

/**
 * Turns anything (saved JSON, a request) into a style this reader may use.
 * `kept` is their saved style: things already on the shelf stay, even if a deleted book takes them below the mark.
 */
export function cleanStyle(raw: unknown, special: boolean, progress?: Progress, kept?: ShelfStyle): ShelfStyle {
  const base = special ? SPECIAL_STYLE : DEFAULT_STYLE;
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof ShelfStyle, unknown>>;
  const had = new Set(kept ? [kept.wood, kept.wall, kept.light, ...kept.ornaments, ...kept.extras] : []);
  const may = (id: unknown, kind: Kind): id is string => {
    const it = typeof id === "string" ? BY_ID.get(id) : undefined;
    if (!it || it.kind !== kind || (it.special && !special)) return false;
    return !progress || had.has(it.id) || isUnlocked(it, progress, special);
  };
  const one = (id: unknown, kind: Kind, fallback: string) => (may(id, kind) ? id : fallback);
  const many = (ids: unknown, kind: Kind, fallback: string[]) =>
    Array.isArray(ids) ? [...new Set(ids.filter((id) => may(id, kind)))] : fallback;
  return {
    wood: one(r.wood, "wood", base.wood),
    wall: one(r.wall, "wall", base.wall),
    light: one(r.light, "light", base.light),
    ornaments: many(r.ornaments, "ornament", base.ornaments).slice(0, MAX_ORNAMENTS),
    extras: many(r.extras, "extra", base.extras),
    arrange: typeof r.arrange === "string" && Object.hasOwn(ARRANGE, r.arrange) ? (r.arrange as Arrange) : base.arrange,
  };
}

function hueOf(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d < 0.04) return 400 + max; // greys go at the end
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 20) % 360; // start just before red so pinks and reds sit together
}

type Arrangeable = { title: string; author: string | null; color: string };
export function arrangeBooks<T extends Arrangeable>(books: T[], how: Arrange, heightOf: (b: T) => number): T[] {
  if (how === "recent") return books;
  const surname = (b: T) => b.author?.trim().split(/\s+/).at(-1)?.toLowerCase() ?? "\uffff";
  const by: Record<Exclude<Arrange, "recent">, (a: T, b: T) => number> = {
    colour: (a, b) => hueOf(a.color) - hueOf(b.color),
    author: (a, b) => surname(a).localeCompare(surname(b)) || a.title.localeCompare(b.title),
    height: (a, b) => heightOf(b) - heightOf(a),
  };
  return [...books].sort(by[how]);
}
