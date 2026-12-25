import { cookies } from "next/headers";
import { encode } from "next-auth/jwt";
import { currentReader } from "@/lib/auth";

const MAX_AGE = 24 * 60 * 60;

// Lets the phone app's built-in 3D shelf open signed in: it arrives with the app's token and leaves with a day-long cookie.
export async function GET(req: Request) {
  if (!req.headers.get("authorization")?.startsWith("Bearer ")) return new Response("Not signed in", { status: 401 });
  const reader = await currentReader();
  if (!reader) return new Response("Not signed in", { status: 401 });
  const secure = process.env.NEXTAUTH_URL?.startsWith("https://") ?? false;
  const value = await encode({ token: { userId: reader.id, sub: String(reader.id), email: reader.email }, secret: process.env.NEXTAUTH_SECRET!, maxAge: MAX_AGE });
  (await cookies()).set(`${secure ? "__Secure-" : ""}next-auth.session-token`, value, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: MAX_AGE });
  return new Response(null, { status: 303, headers: { Location: "/embed/shelf" } });
}
