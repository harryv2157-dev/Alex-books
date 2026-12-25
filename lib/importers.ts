// Reads files people export from other reading apps. No app imports here, so it can be tested on its own.

export type ImportedHighlight = { text: string; page: number | null; location: string | null };
export type ImportedBook = {
  title: string;
  author: string | null;
  pages: number | null;
  status: "reading" | "finished" | "want";
  rating: number | null;
  review: string | null;
  addedAt: string | null;
  finishedAt: string | null;
  highlights: ImportedHighlight[];
};

// CSV with quoted fields, doubled quotes and line breaks inside quotes.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim()));
}

const day = (s: string | undefined): string | null => {
  const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(s?.trim() ?? "");
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d, 12));
  return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? date.toISOString() : null;
};

const plain = (html: string) =>
  html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();

// Goodreads and StoryGraph library exports (they name a few columns differently).
export function parseGoodreads(text: string): ImportedBook[] {
  const [head, ...rows] = parseCsv(text);
  if (!head) return [];
  const names = head.map((h) => h.trim().toLowerCase());
  const col = (...options: string[]) => names.findIndex((n) => options.includes(n));
  const title = col("title");
  const status = col("exclusive shelf", "read status");
  if (title < 0 || status < 0) return [];
  const at = {
    author: col("author", "authors"),
    pages: col("number of pages"),
    rating: col("my rating", "star rating"),
    review: col("my review", "review"),
    added: col("date added"),
    finished: col("date read", "last date read"),
  };
  const get = (r: string[], i: number) => (i < 0 ? "" : (r[i] ?? "").trim());
  return rows
    .filter((r) => get(r, title) && !/^(did-not-finish|dnf)$/i.test(get(r, status)))
    .map((r) => {
      const shelf = get(r, status).toLowerCase();
      const stars = Math.round(Number(get(r, at.rating)));
      return {
        title: get(r, title),
        author: get(r, at.author) || null,
        pages: Number(get(r, at.pages)) || null,
        status: shelf === "read" ? "finished" : shelf === "currently-reading" ? "reading" : "want",
        rating: stars >= 1 && stars <= 5 ? stars : null,
        review: plain(get(r, at.review)) || null,
        addedAt: day(get(r, at.added)),
        finishedAt: day(get(r, at.finished)),
        highlights: [],
      };
    });
}

// The Kindle's own "My Clippings.txt": entries separated by a line of equals signs.
export function parseKindle(text: string): ImportedBook[] {
  const books = new Map<string, ImportedBook>();
  for (const entry of text.replace(/\uFEFF/g, "").split(/^={5,}\s*$/m)) {
    const lines = entry.trim().split(/\r?\n/);
    if (lines.length < 3 || !lines[1].trim().startsWith("-")) continue;
    const body = lines.slice(2).join("\n").trim();
    if (!body) continue; // bookmarks have no text
    const heading = lines[0].trim();
    const m = /^(.*\S)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/.exec(heading);
    const title = m ? m[1] : heading;
    const rawAuthor = m?.[2].split(";")[0].trim() ?? "";
    const flipped = /^([^,]+),\s*([^,]+)$/.exec(rawAuthor); // "Miller, Madeline"
    const page = /\bpage\s+(\d+)/i.exec(lines[1]);
    const location = /\blocation\s+([\d-]+)/i.exec(lines[1]);
    let book = books.get(heading);
    if (!book) {
      book = {
        title,
        author: flipped ? `${flipped[2]} ${flipped[1]}` : rawAuthor || null,
        pages: null,
        status: "finished",
        rating: null,
        review: null,
        addedAt: null,
        finishedAt: null,
        highlights: [],
      };
      books.set(heading, book);
    }
    const h = { text: body, page: page ? Number(page[1]) : null, location: location?.[1] ?? null };
    // Stretching a highlight on the Kindle leaves the shorter version behind; keep the longest.
    const overlap = book.highlights.findIndex((x) => x.text.startsWith(body) || body.startsWith(x.text));
    if (overlap < 0) book.highlights.push(h);
    else if (body.length > book.highlights[overlap].text.length) book.highlights[overlap] = h;
  }
  return [...books.values()];
}
