import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";

export type Draft = { page: string; note: string; startedAt: number | null; savedMs: number };
const EMPTY: Draft = { page: "", note: "", startedAt: null, savedMs: 0 };

// A session in progress: page, note and reading timer. Kept on the phone so closing the app loses nothing.
export function useDraft(bookId: number) {
  const key = `draft:${bookId}`;
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [now, setNow] = useState(Date.now());
  const loaded = useRef(false);

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(key)
      .then((raw) => live && raw && setDraft((d) => (d === EMPTY ? { ...EMPTY, ...(JSON.parse(raw) as Draft) } : d)))
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
      });
    return () => {
      live = false;
    };
  }, [key]);
  useEffect(() => {
    if (!loaded.current) return;
    const blank = !draft.page && !draft.note && !draft.startedAt && !draft.savedMs;
    (blank ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, JSON.stringify(draft))).catch(() => {});
  }, [draft, key]);
  useEffect(() => {
    if (!draft.startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [draft.startedAt]);

  const elapsed = draft.savedMs + (draft.startedAt ? Math.max(0, now - draft.startedAt) : 0);
  const toggle = () => {
    const t = Date.now();
    setNow(t);
    setDraft((d) => (d.startedAt ? { ...d, savedMs: d.savedMs + t - d.startedAt, startedAt: null } : { ...d, startedAt: t }));
  };
  return { draft, setDraft, elapsed, toggle, clear: () => setDraft({ ...EMPTY }) };
}
