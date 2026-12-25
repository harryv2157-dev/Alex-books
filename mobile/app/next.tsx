import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Image, View } from "react-native";
import { useAi } from "../src/ai";
import { call, message } from "../src/api";
import { Button, Card, Loading, Page, Problem, Row, T } from "../src/ui";

type Pick = { title: string; author: string; why: string; pages: number | null; coverUrl: string | null };

export default function Next() {
  const ai = useAi();
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  const load = useCallback(
    async (refresh: boolean) => {
      setBusy(true);
      setError(null);
      const res = await ai(() => call("getRecommendations", refresh));
      if (res.ok) setPicks(res.value.items);
      else setError(res.error);
      setBusy(false);
    },
    [ai],
  );
  useEffect(() => {
    void load(false);
  }, [load]);

  if (!picks && busy) return <Loading />;
  return (
    <Page>
      <Problem>{error}</Problem>
      {picks?.map((p) => (
        <Card key={p.title}>
          <Row style={{ alignItems: "flex-start", gap: 14 }}>
            {p.coverUrl ? <Image source={{ uri: p.coverUrl }} style={{ width: 76, height: 114, borderRadius: 4 }} /> : null}
            <View style={{ flex: 1, gap: 4 }}>
              <T kind="heading">{p.title}</T>
              <T kind="small">{[p.author, p.pages ? `${p.pages} pages` : null].filter(Boolean).join(" · ")}</T>
              <T>{p.why}</T>
            </View>
          </Row>
          <Row style={{ flexWrap: "wrap" }}>
            <Button
              label={saved.includes(p.title) ? "Saved" : "Save for later"}
              disabled={saved.includes(p.title)}
              onPress={async () => {
                try {
                  await call("createBook", { title: p.title, author: p.author, totalPages: p.pages, coverUrl: p.coverUrl, want: true });
                  setSaved((all) => [...all, p.title]);
                } catch (err) {
                  setError(message(err));
                }
              }}
            />
            <Button label="I’m reading it" onPress={() => router.push({ pathname: "/add", params: { q: `${p.title} ${p.author}` } })} />
          </Row>
        </Card>
      ))}
      <Button label={picks ? "Suggest different books" : "Try again"} busy={busy} onPress={() => load(Boolean(picks))} />
    </Page>
  );
}
