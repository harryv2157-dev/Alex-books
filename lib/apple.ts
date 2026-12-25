import { SignJWT, importPKCS8 } from "jose";

// Sign in with Apple switches on once these four settings exist (see README).
const cfg = () => ({
  clientId: process.env.APPLE_CLIENT_ID,
  teamId: process.env.APPLE_TEAM_ID,
  keyId: process.env.APPLE_KEY_ID,
  privateKey: process.env.APPLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
});

export const appleEnabled = () => Object.values(cfg()).every(Boolean);

// Apple wants a short-lived signed token in place of a fixed client secret.
// The website and the phone app are separate "clients" to Apple, each with its own id.
export async function appleClientSecret(clientId = cfg().clientId): Promise<string> {
  const { teamId, keyId, privateKey } = cfg();
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: keyId! })
    .setIssuer(teamId!)
    .setIssuedAt()
    .setExpirationTime("1h")
    .setAudience("https://appleid.apple.com")
    .setSubject(clientId!)
    .sign(await importPKCS8(privateKey!, "ES256"));
}

const canSign = () => Boolean(cfg().teamId && cfg().keyId && cfg().privateKey);

// Swaps the phone app's one-time code for a token we can later revoke.
export async function appleRefreshToken(code: string, clientId: string): Promise<string | null> {
  if (!canSign()) return null;
  const res = await fetch("https://appleid.apple.com/auth/token", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: await appleClientSecret(clientId),
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) return null;
  return ((await res.json()) as { refresh_token?: string }).refresh_token ?? null;
}

// Apple requires the link to be revoked when someone deletes their account.
export async function revokeApple(refreshToken: string, clientId = cfg().clientId): Promise<void> {
  if (!canSign() || !clientId) return;
  const res = await fetch("https://appleid.apple.com/auth/revoke", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: await appleClientSecret(clientId),
      token: refreshToken,
      token_type_hint: "refresh_token",
    }),
  });
  if (!res.ok) console.error("Apple revoke failed:", res.status);
}
