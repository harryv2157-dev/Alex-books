import { appApi, type AppApi } from "@/lib/appApi";
import { currentReader } from "@/lib/auth";

const MAX_BODY = 4_000_000;

// One door for the phone app: { "name": "books", "args": [] } in, { "value": ... } out.
export async function POST(req: Request) {
  // Only the app's own token counts here, never a website cookie, so other sites can't trigger calls.
  if (!req.headers.get("authorization")?.startsWith("Bearer ")) return Response.json({ error: "Please sign in." }, { status: 401 });
  const reader = await currentReader();
  if (!reader) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const raw = await req.text();
  if (raw.length > MAX_BODY) return Response.json({ error: "That's too big to send." }, { status: 413 });
  let body: { name?: unknown; args?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const { name, args } = body ?? {};
  if (typeof name !== "string" || !Object.hasOwn(appApi, name) || (args !== undefined && !Array.isArray(args))) {
    return Response.json({ error: "This version of the app is out of date. Please update it." }, { status: 404 });
  }
  try {
    const run = appApi[name as keyof AppApi] as (...a: unknown[]) => Promise<unknown>;
    return Response.json({ value: (await run(reader, ...((args as unknown[]) ?? []))) ?? null });
  } catch (err) {
    // Database errors carry a code and stay in the log; the rest are our own messages, meant for the reader.
    const internal = !(err instanceof Error) || "code" in err || err.constructor !== Error;
    if (internal) console.error(`Phone call "${name}" failed:`, err);
    return Response.json({ error: internal ? "Something went wrong. Please try again." : err.message }, { status: internal ? 500 : 400 });
  }
}
