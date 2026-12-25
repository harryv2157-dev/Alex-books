import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import AppleProvider from "next-auth/providers/apple";
import GoogleProvider from "next-auth/providers/google";
import { redirect } from "next/navigation";
import { appleClientSecret, appleEnabled } from "./apple";
import { query } from "./db";

const secure = () => process.env.NEXTAUTH_URL?.startsWith("https://") ?? false;

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/", error: "/" },
  logger: {
    error(code, metadata) {
      console.error("Auth error:", code, metadata);
    },
  },
  callbacks: {
    // Accounts are matched by email, so only accept addresses the provider has verified.
    signIn({ account, profile }) {
      if (!profile?.email) return false;
      const verified = (profile as { email_verified?: boolean | string }).email_verified;
      return account?.provider === "google" ? verified === true || verified === "true" : verified !== false && verified !== "false";
    },
    async jwt({ token, user, account }) {
      // First sign-in: make sure the reader has a row, and remember their id.
      if (user?.email) {
        try {
          const [row] = await query<{ id: number }>(
            `INSERT INTO users (email, name, image, apple_refresh_token) VALUES ($1, $2, $3, $4)
             ON CONFLICT (email) DO UPDATE SET name = COALESCE(EXCLUDED.name, users.name),
               image = COALESCE(EXCLUDED.image, users.image),
               apple_refresh_token = COALESCE(EXCLUDED.apple_refresh_token, users.apple_refresh_token)
             RETURNING id`,
            [
              user.email.toLowerCase(),
              user.name ?? null,
              user.image ?? null,
              account?.provider === "apple" ? (account.refresh_token ?? null) : null,
            ],
          );
          token.userId = row.id;
        } catch (err) {
          console.error("Sign-in: couldn't save the reader to the database", err);
          throw err;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.id = token.userId as number;
      return session;
    },
  },
};

// The full options for the sign-in routes, with Apple added when it's configured.
export async function signInOptions(): Promise<NextAuthOptions> {
  if (!appleEnabled()) return authOptions;
  return {
    ...authOptions,
    providers: [
      ...authOptions.providers,
      AppleProvider({ clientId: process.env.APPLE_CLIENT_ID!, clientSecret: await appleClientSecret() }),
    ],
    // Apple returns with a cross-site POST, so its check cookies must be allowed to travel with it.
    cookies: secure()
      ? {
          pkceCodeVerifier: {
            name: "__Secure-next-auth.pkce.code_verifier",
            options: { httpOnly: true, sameSite: "none", path: "/", secure: true, maxAge: 900 },
          },
          callbackUrl: {
            name: "__Secure-next-auth.callback-url",
            options: { sameSite: "none", path: "/", secure: true },
          },
        }
      : undefined,
  };
}

export type Reader = { id: number; name: string | null; email: string; image: string | null; aiConsent: boolean | null };

export async function currentReader(): Promise<Reader | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  // Looked up every time so a deleted account's old sign-in stops working at once.
  const [row] = await query<{ id: number; name: string | null; email: string; image: string | null; ai_consent: boolean | null }>(
    `SELECT id, name, email, image, ai_consent FROM users WHERE id = $1`,
    [session.user.id],
  );
  return row ? { id: row.id, name: row.name, email: row.email, image: row.image, aiConsent: row.ai_consent } : null;
}

export async function requireReader(): Promise<Reader> {
  const reader = await currentReader();
  if (!reader) redirect("/");
  return reader;
}
