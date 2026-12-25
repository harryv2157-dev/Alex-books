import { query } from "./db";

// Book lookups all go through this file, so the source can be swapped without touching the app.
// Today that's Open Library: fine for a small app, but its rules rule out high-traffic commercial use.

export type SearchResult = {
  key: string;
  title: string;
  author: string | null;
  pages: number | null;
  year: number | null;
  coverUrl: string | null;
};

type Doc = {
  key: string;
  title: string;
  author_name?: string[];
  number_of_pages_median?: number;
  cover_i?: number;
  first_publish_year?: number;
};

const FIELDS = "key,title,author_name,number_of_pages_median,cover_i,first_publish_year";
const CACHE_DAYS = 14;

export const isKnownCoverUrl = (url: string) => /^https:\/\/covers\.openlibrary\.org\/b\/id\/\d+-[SML]\.jpg$/.test(url);

export function sourceHeaders(): HeadersInit {
  const who = [process.env.NEXTAUTH_URL, process.env.BOOK_API_CONTACT].filter(Boolean).join("; ");
  return { "User-Agent": `YourLibrary/1.0 (${who || "personal reading journal"})` };
}

async function search(params: Record<string, string>, limit: number): Promise<SearchResult[]> {
  const url = new URL("https://openlibrary.org/search.json");
  for (const [k, v] of Object.entries({ ...params, limit: String(limit), fields: FIELDS })) url.searchParams.set(k, v);
  const cacheKey = url.search.toLowerCase();
  const [hit] = await query<{ results: SearchResult[] }>(
    `SELECT results FROM book_search_cache WHERE q = $1 AND created_at > now() - make_interval(days => $2)`,
    [cacheKey, CACHE_DAYS],
  );
  if (hit) return hit.results;

  const res = await fetch(url, { headers: sourceHeaders(), signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Book search returned ${res.status}`);
  const { docs } = (await res.json()) as { docs: Doc[] };
  const results = docs.map((d) => ({
    key: d.key,
    title: d.title,
    author: d.author_name?.[0] ?? null,
    pages: d.number_of_pages_median ?? null,
    year: d.first_publish_year ?? null,
    coverUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : null,
  }));
  await query(
    `INSERT INTO book_search_cache (q, results) VALUES ($1, $2)
     ON CONFLICT (q) DO UPDATE SET results = EXCLUDED.results, created_at = now()`,
    [cacheKey, JSON.stringify(results)],
  );
  return results;
}

export function searchBooks(q: string): Promise<SearchResult[]> {
  const isbn = q.replace(/[\s-]/g, "");
  return /^(\d{9}[\dXx]|\d{13})$/.test(isbn) ? search({ isbn }, 5) : search({ q }, 12);
}

export async function lookupBook(title: string, author: string): Promise<SearchResult | null> {
  try {
    return (await search({ title, author }, 1))[0] ?? null;
  } catch {
    return null;
  }
}
