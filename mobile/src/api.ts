import type { AppApi } from "../../lib/appApi";

export const SERVER = (process.env.EXPO_PUBLIC_API_URL || "https://alex-books-production.up.railway.app").replace(/\/$/, "");

// The server's own types, minus the "who is asking" argument it fills in itself.
type Args<K extends keyof AppApi> = AppApi[K] extends (reader: never, ...rest: infer A) => unknown ? A : [];
type Value<K extends keyof AppApi> = Awaited<ReturnType<AppApi[K]>>;

export type Book = Value<"books">[number];
export type BookPage = NonNullable<Value<"book">>;
export type You = Value<"you">;
export type Profile = NonNullable<You["profile"]>;
export type SearchResult = Value<"search">[number];
export type Me = Value<"me">;

let token: string | null = null;
let onSignedOut: () => void = () => {};
export const setToken = (t: string | null) => {
  token = t;
};
export const whenSignedOut = (fn: () => void) => {
  onSignedOut = fn;
};
export const authHeaders = (): Record<string, string> => (token ? { Authorization: `Bearer ${token}` } : {});
export const coverSource = (bookId: number) => ({ uri: `${SERVER}/api/cover/${bookId}`, headers: authHeaders() });

async function post<T>(path: string, body: unknown): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 120_000); // Claude can take a while over a long journal
  let res: Response;
  try {
    res = await fetch(SERVER + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch {
    throw new Error("Can't reach your library. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (res.status === 401 && token) onSignedOut();
  if (!res.ok || !data) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data;
}

export async function call<K extends keyof AppApi>(name: K, ...args: Args<K>): Promise<Value<K>> {
  return (await post<{ value: Value<K> }>("/api/app/call", { name, args })).value;
}

export const tradeForToken = (proof: { provider: "google" | "apple"; idToken: string; code?: string | null; name?: string | null }) =>
  post<{ token: string }>("/api/app/signin", proof).then((r) => r.token);

export const message = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Please try again.");
