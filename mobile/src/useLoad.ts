import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { message } from "./api";

// Loads a screen's data each time it comes into view, keeping what's shown until the new copy arrives.
export function useLoad<V>(load: () => Promise<V>) {
  const [data, setData] = useState<V | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loader = useRef(load);
  loader.current = load;
  const turn = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const next = await loader.current();
      if (mine !== turn.current) return;
      setData(next);
      setError(null);
    } catch (err) {
      if (mine === turn.current) setError(message(err));
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  const pull = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };
  return { data, setData, error, reload, refreshing, pull };
}
