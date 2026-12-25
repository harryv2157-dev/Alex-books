import { createRemoteJWKSet, jwtVerify } from "jose";
import { appleRefreshToken } from "@/lib/apple";
import { makeAppToken } from "@/lib/appToken";
import { saveReader } from "@/lib/auth";
import { query } from "@/lib/db";

const GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const APPLE_KEYS = createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys"));

const refuse = (error: string, status = 401) => Response.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

// The phone signs in with Google or Apple itself, then trades their signed proof for one of our tokens.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const idToken = text(body?.idToken, 10_000);
  if (!body || !idToken) return refuse("Sign-in details were missing.", 400);
  try {
    if (body.provider === "google") {
      const audience = process.env.GOOGLE_CLIENT_ID;
      if (!audience) return refuse("Google sign-in isn't set up yet.", 503);
      const { payload } = await jwtVerify(idToken, GOOGLE_KEYS, { audience, issuer: ["https://accounts.google.com", "accounts.google.com"] });
      if (typeof payload.email !== "string" || payload.email_verified !== true) return refuse("That Google account has no verified email.");
      const id = await saveReader({ email: payload.email, name: text(payload.name, 200), image: text(payload.picture, 1000) });
      return Response.json({ token: await makeAppToken(id) });
    }
    if (body.provider === "apple") {
      const audience = process.env.APPLE_APP_ID;
      if (!audience) return refuse("Apple sign-in isn't set up yet.", 503);
      const { payload } = await jwtVerify(idToken, APPLE_KEYS, { audience, issuer: "https://appleid.apple.com" });
      const [known] = await query<{ email: string }>(`SELECT email FROM users WHERE apple_sub = $1`, [payload.sub]);
      const verified = payload.email_verified === true || payload.email_verified === "true";
      const email = known?.email ?? (verified && typeof payload.email === "string" ? payload.email : null);
      if (!email) return refuse("Apple didn't share an email address. Try again and allow it.");
      const code = text(body.code, 2000);
      const id = await saveReader({
        email,
        name: text(body.name, 200), // Apple only gives the name to the phone, the first time
        appleSub: payload.sub,
        appleToken: code ? await appleRefreshToken(code, audience).catch(() => null) : null,
        appleClientId: audience,
      });
      return Response.json({ token: await makeAppToken(id) });
    }
    return refuse("Unknown sign-in method.", 400);
  } catch (err) {
    console.error("Phone sign-in failed:", err instanceof Error ? err.message : err);
    return refuse("That sign-in couldn't be checked. Please try again.");
  }
}
