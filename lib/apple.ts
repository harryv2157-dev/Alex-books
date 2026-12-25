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
export async function appleClientSecret(): Promise<string> {
  const { clientId, teamId, keyId, privateKey } = cfg();
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: keyId! })
    .setIssuer(teamId!)
    .setIssuedAt()
    .setExpirationTime("1h")
    .setAudience("https://appleid.apple.com")
    .setSubject(clientId!)
    .sign(await importPKCS8(privateKey!, "ES256"));
}

// Apple requires the link to be revoked when someone deletes their account.
export async function revokeApple(refreshToken: string): Promise<void> {
  if (!appleEnabled()) return;
  const res = await fetch("https://appleid.apple.com/auth/revoke", {
    method: "POST",
    body: new URLSearchParams({
      client_id: cfg().clientId!,
      client_secret: await appleClientSecret(),
      token: refreshToken,
      token_type_hint: "refresh_token",
    }),
  });
  if (!res.ok) console.error("Apple revoke failed:", res.status);
}
