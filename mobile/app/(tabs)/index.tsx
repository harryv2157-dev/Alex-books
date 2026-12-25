import { router } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { WebView } from "react-native-webview";
import { SERVER, authHeaders, call } from "../../src/api";
import { Button, Card, Cover, Loading, Page, Problem, Row, T, color } from "../../src/ui";
import { useLoad } from "../../src/useLoad";

export default function Shelf() {
  const { data: books, error, reload } = useLoad(() => call("books"));
  const [shelfFailed, setShelfFailed] = useState(false);
  if (!books) return error ? <Retry error={error} onRetry={reload} /> : <Loading />;

  const onShelf = books.filter((b) => b.status !== "want");
  const reading = books.filter((b) => b.status === "reading");
  if (onShelf.length === 0) {
    return (
      <Page>
        <Card>
          <T kind="heading">Your shelf is empty</T>
          <T kind="muted">Add the book you’re reading now, or bring in the ones you’ve already read.</T>
          <Button label="Add a book" tone="primary" onPress={() => router.push("/add")} />
          <Button label="Import my books" onPress={() => router.push("/import")} />
        </Card>
      </Page>
    );
  }

  // Redraw the shelf only when something on it has changed.
  const key = onShelf.map((b) => `${b.id}${b.status}${b.title}${b.spine_color}${b.has_cover}`).join("|");
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      {reading[0] ? (
        <Pressable
          onPress={() => router.push(`/book/${reading[0].id}`)}
          accessibilityRole="button"
          accessibilityLabel={`Carry on with ${reading[0].title}`}
          style={{ paddingHorizontal: 16, paddingBottom: 12 }}
        >
          <Row style={{ gap: 14 }}>
            <Cover book={reading[0]} width={40} />
            <View style={{ flex: 1 }}>
              <T kind="small">Carry on with</T>
              <T kind="bold" numberOfLines={1}>
                {reading[0].title}
              </T>
              <T kind="small">
                Page {reading[0].current_page}
                {reading[0].total_pages ? ` of ${reading[0].total_pages}` : ""}
              </T>
            </View>
          </Row>
        </Pressable>
      ) : null}
      {shelfFailed || Platform.OS === "web" ? (
        <Page>
          <Row style={{ flexWrap: "wrap", gap: 14 }}>
            {onShelf.map((b) => (
              <Pressable key={b.id} onPress={() => router.push(`/book/${b.id}`)} accessibilityRole="button" accessibilityLabel={b.title}>
                <Cover book={b} width={98} />
              </Pressable>
            ))}
          </Row>
        </Page>
      ) : (
        <WebView
          key={key}
          source={{ uri: `${SERVER}/api/app/web`, headers: authHeaders() }}
          incognito
          originWhitelist={[SERVER]}
          style={{ flex: 1, backgroundColor: color.bg }}
          startInLoadingState
          renderLoading={() => (
            <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}>
              <Loading />
            </View>
          )}
          onError={() => setShelfFailed(true)}
          onHttpError={() => setShelfFailed(true)}
          onMessage={(e) => {
            const { open } = JSON.parse(e.nativeEvent.data) as { open?: number };
            if (open) router.push(`/book/${open}`);
          }}
          accessibilityLabel="Your bookshelf"
        />
      )}
    </View>
  );
}

function Retry({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <Page>
      <Problem>{error}</Problem>
      <Button label="Try again" onPress={onRetry} />
    </Page>
  );
}
