import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { call, message, type SearchResult } from "../src/api";
import { pickCover } from "../src/photo";
import { Button, Card, Field, Page, Problem, Row, T, color } from "../src/ui";

type Draft = { title: string; author: string; pages: string; coverUrl: string | null; photo: string | null };

export default function AddBook() {
  const { isbn, q: start } = useLocalSearchParams<{ isbn?: string; q?: string }>();
  const [q, setQ] = useState(start ?? "");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState<"reading" | "want" | null>(null);

  useEffect(() => {
    if (isbn) setQ(isbn);
  }, [isbn]);
  useEffect(() => {
    const term = q.trim();
    setResults(null);
    if (term.length < 3) return setSearching(false);
    let live = true;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const found = await call("search", term);
        if (live) {
          setResults(found);
          setError(null);
        }
      } catch (err) {
        if (live) setError(message(err));
      }
      if (live) setSearching(false);
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q]);

  const byHand = () => setDraft({ title: /^[\d\s-]+$/.test(q) ? "" : q.trim(), author: "", pages: "", coverUrl: null, photo: null });

  if (draft) {
    const cover = draft.photo ?? draft.coverUrl;
    const photo = async (from: "camera" | "library") => {
      try {
        const image = await pickCover(from);
        if (image) setDraft({ ...draft, photo: image });
      } catch (err) {
        setError(message(err));
      }
    };
    const save = async (as: "reading" | "want") => {
      if (!draft.title.trim()) return setError("Give the book a title");
      setSaving(as);
      setError(null);
      try {
        const id = await call("createBook", {
          title: draft.title,
          author: draft.author,
          totalPages: Number(draft.pages) || null,
          coverUrl: draft.coverUrl,
          photo: draft.photo,
          want: as === "want",
        });
        if (as === "want") router.back();
        else router.replace(`/book/${id}`);
      } catch (err) {
        setError(message(err));
        setSaving(null);
      }
    };
    return (
      <Page>
        <Card>
          {cover ? <Image source={{ uri: cover }} style={{ width: 110, height: 165, borderRadius: 4, alignSelf: "center" }} accessibilityLabel="Cover" /> : null}
          <Row style={{ flexWrap: "wrap" }}>
            <Button label={draft.photo ? "Retake photo" : "Photograph the cover"} onPress={() => photo("camera")} />
            <Button label="Choose a photo" onPress={() => photo("library")} />
          </Row>
          <Field label="Title" value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} />
          <Field label="Author" value={draft.author} onChangeText={(author) => setDraft({ ...draft, author })} />
          <Field label="Number of pages" value={draft.pages} onChangeText={(t) => setDraft({ ...draft, pages: t.replace(/\D/g, "") })} keyboardType="number-pad" />
          <Problem>{error}</Problem>
          <Button label="I’m reading it" tone="primary" busy={saving === "reading"} disabled={saving !== null} onPress={() => save("reading")} />
          <Button label="Save for later" busy={saving === "want"} disabled={saving !== null} onPress={() => save("want")} />
          <Button label="Back to search" tone="quiet" onPress={() => setDraft(null)} />
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <Field label="Search by title, author or ISBN" value={q} onChangeText={setQ} autoFocus={!isbn && !start} autoCorrect={false} returnKeyType="search" />
      <Button label="Scan the barcode" onPress={() => router.push("/scan")} />
      {searching ? <T kind="muted">Searching…</T> : null}
      <Problem>{error}</Problem>
      <View>
        {results?.map((r) => (
          <Pressable
            key={r.key}
            accessibilityRole="button"
            onPress={() => setDraft({ title: r.title, author: r.author ?? "", pages: r.pages ? String(r.pages) : "", coverUrl: r.coverUrl, photo: null })}
            style={({ pressed }) => ({ flexDirection: "row", gap: 14, paddingVertical: 10, alignItems: "center", opacity: pressed ? 0.7 : 1 })}
          >
            {r.coverUrl ? (
              <Image source={{ uri: r.coverUrl.replace("-L.jpg", "-M.jpg") }} style={{ width: 44, height: 66, borderRadius: 3 }} />
            ) : (
              <View style={{ width: 44, height: 66, borderRadius: 3, backgroundColor: color.line }} />
            )}
            <View style={{ flex: 1 }}>
              <T kind="bold">{r.title}</T>
              <T kind="small">{[r.author, r.year, r.pages ? `${r.pages} pages` : null].filter(Boolean).join(" · ")}</T>
            </View>
          </Pressable>
        ))}
      </View>
      {results?.length === 0 ? <T kind="muted">No match for that one. Add it yourself: photograph the cover and type the title and page count.</T> : null}
      <Button label="Add it myself" tone={results?.length === 0 ? "primary" : "quiet"} onPress={byHand} />
    </Page>
  );
}
