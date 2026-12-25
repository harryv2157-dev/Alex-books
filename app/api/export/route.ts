import { currentReader } from "@/lib/auth";
import { query } from "@/lib/db";
import { listSkills } from "@/lib/skills";

// Everything a reader has put in, as one file they can keep.
export async function GET() {
  const reader = await currentReader();
  if (!reader) return new Response("Not signed in", { status: 401 });
  const books = await query(
    `SELECT b.title, b.author, b.total_pages, b.status, b.rating, b.review, b.synthesis AS claude_summary,
            b.started_at, b.finished_at, b.past_finishes, b.created_at AS added_at,
            encode(b.cover_data, 'base64') AS cover_photo_base64, b.cover_type AS cover_photo_type,
            encode(b.back_data, 'base64') AS back_photo_base64, b.back_type AS back_photo_type,
            COALESCE((SELECT json_agg(json_build_object('page', s.page, 'note', s.note, 'minutes', s.minutes, 'read', s.read_no, 'at', s.created_at) ORDER BY s.created_at)
                      FROM reading_sessions s WHERE s.book_id = b.id), '[]') AS sessions,
            COALESCE((SELECT json_agg(json_build_object('page', h.page, 'location', h.location, 'text', h.text) ORDER BY h.id)
                      FROM highlights h WHERE h.book_id = b.id), '[]') AS highlights
     FROM books b WHERE b.user_id = $1 ORDER BY b.created_at`,
    [reader.id],
  );
  const [profile] = await query(`SELECT profile, created_at FROM reader_profiles WHERE user_id = $1`, [reader.id]);
  const steps = await query(`SELECT thread, step, done_at FROM thread_steps_done WHERE user_id = $1 ORDER BY done_at`, [reader.id]);
  const years = await query(`SELECT year, story, highlights FROM year_reviews WHERE user_id = $1 ORDER BY year`, [reader.id]);
  const [shelf] = await query(
    `SELECT shelf_style AS style, encode(frame_data, 'base64') AS frame_photo_base64, frame_type AS frame_photo_type FROM users WHERE id = $1`,
    [reader.id],
  );
  const skills = await listSkills(reader.id);
  const body = { name: reader.name, email: reader.email, exported_at: new Date(), books, reader_profile: profile ?? null, steps_done: steps, years, skills, shelf };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="bookself.json"',
      "Cache-Control": "no-store",
    },
  });
}
