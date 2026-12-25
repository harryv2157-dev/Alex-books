import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

// Public, so it only says whether the app is up. Details go to the server log.
export async function GET() {
  try {
    await query("SELECT 1");
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Health check: database error", err);
    return Response.json({ ok: false }, { status: 500 });
  }
}
