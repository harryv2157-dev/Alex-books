import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { setToken, whenSignedOut } from "./api";

const KEY = "library-token";
// The phone keeps the token in its keychain; the browser build (used only for testing) has no equivalent.
const store =
  Platform.OS === "web"
    ? {
        get: async () => window.localStorage.getItem(KEY),
        set: async (t: string) => window.localStorage.setItem(KEY, t),
        clear: async () => window.localStorage.removeItem(KEY),
      }
    : {
        get: () => SecureStore.getItemAsync(KEY),
        set: (t: string) => SecureStore.setItemAsync(KEY, t),
        clear: () => SecureStore.deleteItemAsync(KEY),
      };

type Session = { status: "loading" | "in" | "out"; signIn: (token: string) => Promise<void>; signOut: () => Promise<void> };
const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const s = useContext(SessionContext);
  if (!s) throw new Error("useSession needs SessionProvider");
  return s;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Session["status"]>("loading");

  const signIn = useCallback(async (token: string) => {
    await store.set(token);
    setToken(token);
    setStatus("in");
  }, []);
  const signOut = useCallback(async () => {
    setToken(null);
    setStatus("out");
    await store.clear().catch(() => {});
  }, []);

  useEffect(() => {
    whenSignedOut(() => void signOut());
    store
      .get()
      .catch(() => null)
      .then((t) => {
        setToken(t);
        setStatus(t ? "in" : "out");
      });
  }, [signOut]);

  const value = useMemo(() => ({ status, signIn, signOut }), [status, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
