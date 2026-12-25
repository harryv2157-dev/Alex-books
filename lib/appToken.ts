import { SignJWT, jwtVerify } from "jose";

// Sign-in tokens for the phone app, kept apart from the website's cookie by their audience.
const AUDIENCE = "phone-app";
const key = () => {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return new TextEncoder().encode(secret);
};

export function makeAppToken(userId: number): Promise<string> {
  return new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(String(userId)).setAudience(AUDIENCE).setIssuedAt().setExpirationTime("180d").sign(key());
}

export async function readAppToken(token: string): Promise<number | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { audience: AUDIENCE, algorithms: ["HS256"] });
    return Number(payload.sub) || null;
  } catch {
    return null;
  }
}
