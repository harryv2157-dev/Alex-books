import { currentReader } from "@/lib/auth";
import { searchBooks } from "@/lib/bookSearch";

export async function GET(req: Request) {
  if (!(await currentReader())) return Response.json({ results: [] }, { status: 401 });
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 200);
  if (!q) return Response.json({ results: [] });
  try {
    return Response.json({ results: await searchBooks(q) });
  } catch (err) {
    console.error("Book search failed:", err);
    return Response.json({ results: [], error: "Book search is unavailable right now" }, { status: 502 });
  }
}
