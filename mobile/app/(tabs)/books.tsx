import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { call, type Book } from "../../src/api";
import { Button, Cover, Loading, Problem, Row, T, color } from "../../src/ui";
import { useLoad } from "../../src/useLoad";

const TABS: { key: Book["status"]; label: string; empty: string }[] = [
  { key: "reading", label: "Reading", empty: "Nothing on the go." },
  { key: "want", label: "Want to read", empty: "Nothing saved for later yet." },
  { key: "finished", label: "Finished", empty: "No finished books yet." },
];

const detail = (b: Book) =>
  [
    b.author,
    b.status === "reading" && b.total_pages ? `${Math.min(100, Math.round((b.current_page / b.total_pages) * 100))}%` : null,
    b.status === "finished" && b.rating ? "★".repeat(b.rating) : null,
  ]
    .filter(Boolean)
    .join(" · ");

export default function Books() {
  const { data, error, refreshing, pull } = useLoad(() => call("books"));
  const [tab, setTab] = useState<Book["status"]>("reading");
  if (!data && !error) return <Loading />;
  const books = data ?? [];
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: color.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
      data={books.filter((b) => b.status === tab)}
      keyExtractor={(b) => String(b.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} tintColor={color.accent} />}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 8 }}>
          <Row style={{ flexWrap: "wrap", gap: 8 }} accessibilityRole="tablist">
            {TABS.map((t) => {
              const on = t.key === tab;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setTab(t.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={{ paddingHorizontal: 14, minHeight: 44, justifyContent: "center", borderRadius: 22, borderWidth: 1, borderColor: on ? color.accent : color.line, backgroundColor: on ? color.accent : "transparent" }}
                >
                  <T kind="bold" style={{ fontSize: 15, color: on ? color.onAccent : color.muted }}>
                    {t.label} {books.filter((b) => b.status === t.key).length}
                  </T>
                </Pressable>
              );
            })}
          </Row>
          <Problem>{error}</Problem>
        </View>
      }
      ListEmptyComponent={
        <View style={{ gap: 14, paddingVertical: 16 }}>
          <T kind="muted">{TABS.find((t) => t.key === tab)!.empty}</T>
          {tab === "want" ? <Button label="What to read next" onPress={() => router.push("/next")} /> : null}
        </View>
      }
      renderItem={({ item: b }) => (
        <Pressable
          onPress={() => router.push(`/book/${b.id}`)}
          accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: "row", gap: 14, alignItems: "center", paddingVertical: 10, opacity: pressed ? 0.7 : 1 })}
        >
          <Cover book={b} width={44} />
          <View style={{ flex: 1 }}>
            <T kind="bold" numberOfLines={2}>
              {b.title}
            </T>
            <T kind="small">{detail(b)}</T>
          </View>
        </Pressable>
      )}
    />
  );
}
