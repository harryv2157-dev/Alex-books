import { currentReader } from "@/lib/auth";
import { query } from "@/lib/db";

// The photo in the signed-in reader's own picture frame.
export async function GET() {
  const reader = await currentReader();
  if (!reader) return new Response("Not signed in", { status: 401 });
  const [row] = await query<{ frame_data: Buffer | null; frame_type: string | null }>(`SELECT frame_data, frame_type FROM users WHERE id = $1`, [reader.id]);
  if (!row?.frame_data) return new Response("No photo", { status: 404 });
  return new Response(new Uint8Array(row.frame_data), {
    headers: { "Cache-Control": "private, max-age=86400", "Content-Type": row.frame_type ?? "image/jpeg" },
  });
}
