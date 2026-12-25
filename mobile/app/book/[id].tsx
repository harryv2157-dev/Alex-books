import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { useAi } from "../../src/ai";
import { call, message, type Book } from "../../src/api";
import { LogSession } from "../../src/LogSession";
import { pickCover } from "../../src/photo";
import { Button, Card, Cover, Field, Loading, Page, Paper, Problem, Row, Stars, T, color } from "../../src/ui";
import { useLoad } from "../../src/useLoad";

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export default function BookScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { data, error: loadError, reload } = useLoad(async () => {
    const found = await call("book", id);
    if (!found) throw new Error("This book isn't on your shelf any more.");
    return found;
  });
  const [error, setError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [editing, setEditing] = useState(false);
  if (!data) return loadError ? <Page><Problem>{loadError}</Problem></Page> : <Loading />;
  const { book, sessions, highlights } = data;

  const act = async (job: () => Promise<unknown>) => {
    setError(null);
    try {
      await job();
      await reload();
      return true;
    } catch (err) {
      setError(message(err));
      return false;
    }
  };
  const confirmDelete = (title: string, body: string, label: string, job: () => Promise<unknown>) =>
    Alert.alert(title, body, [
      { text: "Keep it", style: "cancel" },
      { text: label, style: "destructive", onPress: () => void job() },
    ]);

  return (
    <Page>
      <Row style={{ gap: 18, alignItems: "flex-start" }}>
        <Cover book={book} width={110} />
        <View style={{ flex: 1, gap: 4 }}>
          <T kind="title" style={{ fontSize: 26, lineHeight: 32 }}>
            {book.title}
          </T>
          {book.author ? <T kind="muted">{book.author}</T> : null}
          {book.read_no > 1 ? <T kind="small">Read number {book.read_no}</T> : null}
          {book.status === "finished" && book.finished_at ? <T kind="small">Finished {day(book.finished_at)}</T> : null}
          {book.status === "finished" && book.rating ? <Stars value={book.rating} /> : null}
        </View>
      </Row>
      <Problem>{error ?? loadError}</Problem>

      {book.status === "want" ? (
        <Button label="Start reading" tone="primary" onPress={() => act(() => call("startReading", id))} />
      ) : book.status === "reading" ? (
        <>
          {book.last_note ? <Recap id={id} /> : null}
          <LogSession book={book} onSaved={reload} />
          {finishing ? (
            <Review book={book} onCancel={() => setFinishing(false)} onSave={async (r, v) => (await act(() => call("finishBook", id, r, v))) && setFinishing(false)} />
          ) : (
            <Button label="I’ve finished this book" onPress={() => setFinishing(true)} />
          )}
        </>
      ) : (
        <>
          <Thoughts id={id} synthesis={book.synthesis} onDone={reload} />
          <Review book={book} onSave={(r, v) => act(() => call("finishBook", id, r, v))} />
        </>
      )}

      {sessions.length ? (
        <Card>
          <T kind="heading">Reading journal</T>
          {sessions.map((s) => (
            <View key={s.id} style={{ borderTopWidth: 1, borderTopColor: color.line, paddingTop: 12, gap: 4 }}>
              <Row style={{ justifyContent: "space-between" }}>
                <T kind="small" style={{ flex: 1 }}>
                  Page {s.page} · {day(s.created_at)}
                  {s.minutes ? ` · ${s.minutes} min` : ""}
                </T>
                <Button
                  label="Delete"
                  tone="quiet"
                  style={{ minHeight: 32, paddingVertical: 0 }}
                  accessibilityLabel={`Delete the entry for page ${s.page}`}
                  onPress={() => confirmDelete("Delete this entry?", "Its page and note will be removed.", "Delete", () => act(() => call("deleteSession", id, s.id)))}
                />
              </Row>
              {s.note ? <T kind="reading">{s.note}</T> : null}
            </View>
          ))}
        </Card>
      ) : null}
      {highlights.length ? (
        <Card>
          <T kind="heading">Your highlights</T>
          {highlights.map((h) => (
            <View key={h.id}>
              <T kind="quote">{h.text}</T>
              {h.page ? <T kind="small">page {h.page}</T> : null}
            </View>
          ))}
        </Card>
      ) : null}

      {editing ? (
        <Edit book={book} act={act} onDone={() => setEditing(false)} />
      ) : (
        <Button label="Edit book" onPress={() => setEditing(true)} />
      )}
      {book.status === "finished" ? (
        <>
          <Button label="I’m reading it again" onPress={() => act(() => call("rereadBook", id))} />
          <Button label="Not finished after all" onPress={() => act(() => call("reopenBook", id))} />
        </>
      ) : null}
      <Button
        label="Delete book"
        tone="danger"
        onPress={() =>
          confirmDelete(`Remove “${book.title}”?`, "All its notes go with it.", "Delete book", async () => {
            try {
              await call("removeBook", id);
              router.back();
            } catch (err) {
              setError(message(err));
            }
          })
        }
      />
    </Page>
  );
}

function Recap({ id }: { id: number }) {
  const ai = useAi();
  const [recap, setRecap] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (recap) {
    return (
      <Paper>
        <T kind="heading" ink>
          Where you were
        </T>
        <T kind="reading" ink>
          {recap}
        </T>
        <T kind="small" ink>
          Written only from your own notes, so no spoilers.
        </T>
      </Paper>
    );
  }
  return (
    <>
      <Button
        label={busy ? "Reading your notes…" : "Where was I?"}
        busy={busy}
        onPress={async () => {
          setBusy(true);
          setError(null);
          const res = await ai(() => call("recapBook", id));
          if (res.ok) setRecap(res.value);
          else setError(res.error);
          setBusy(false);
        }}
      />
      <Problem>{error}</Problem>
    </>
  );
}

function Thoughts({ id, synthesis, onDone }: { id: number; synthesis: string | null; onDone: () => Promise<void> }) {
  const ai = useAi();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <T kind="heading">Your thoughts</T>
      <T kind={synthesis ? "reading" : "muted"}>{synthesis ?? "Pull together everything you noted while reading, plus your review, into one look back at the book."}</T>
      <Problem>{error}</Problem>
      <Button
        label={busy ? "Reading back through your notes…" : synthesis ? "Rewrite it" : "Summarise my thoughts"}
        tone={synthesis ? "plain" : "primary"}
        busy={busy}
        onPress={async () => {
          setBusy(true);
          setError(null);
          const res = await ai(() => call("synthesizeThoughts", id));
          if (res.ok) await onDone();
          else setError(res.error);
          setBusy(false);
        }}
      />
    </Card>
  );
}

function Review({ book, onSave, onCancel }: { book: Book; onSave: (rating: number | null, review: string) => Promise<unknown>; onCancel?: () => void }) {
  const [rating, setRating] = useState(book.rating ?? 0);
  const [review, setReview] = useState(book.review ?? "");
  const [busy, setBusy] = useState(false);
  const changed = Boolean(onCancel) || rating !== (book.rating ?? 0) || review !== (book.review ?? "");
  return (
    <Card>
      <T kind="heading">{onCancel ? "How was it?" : "Your review"}</T>
      <Stars value={rating} onChange={setRating} />
      <Field label="Final thoughts" value={review} onChangeText={setReview} multiline maxLength={10_000} style={{ minHeight: 110, textAlignVertical: "top" }} />
      <Row>
        {onCancel ? <Button label="Not yet" onPress={onCancel} /> : null}
        <Button
          label={onCancel ? "Finish book" : "Save review"}
          tone="primary"
          busy={busy}
          disabled={!changed}
          style={{ flex: 1 }}
          onPress={async () => {
            setBusy(true);
            await onSave(rating || null, review);
            setBusy(false);
          }}
        />
      </Row>
    </Card>
  );
}

function Edit({ book, act, onDone }: { book: Book; act: (job: () => Promise<unknown>) => Promise<boolean>; onDone: () => void }) {
  const [title, setTitle] = useState(book.title);
  const [author, setAuthor] = useState(book.author ?? "");
  const [pages, setPages] = useState(book.total_pages ? String(book.total_pages) : "");
  const photo = (from: "camera" | "library") =>
    act(async () => {
      const image = await pickCover(from);
      if (image) await call("setCoverPhoto", book.id, image);
    });
  return (
    <Card>
      <T kind="heading">Edit book</T>
      <Field label="Title" value={title} onChangeText={setTitle} />
      <Field label="Author" value={author} onChangeText={setAuthor} />
      <Field label="Number of pages" value={pages} onChangeText={(t) => setPages(t.replace(/\D/g, ""))} keyboardType="number-pad" />
      <Button label="Take a cover photo" onPress={() => photo("camera")} />
      <Button label="Choose a cover photo" onPress={() => photo("library")} />
      <Row>
        <Button label="Cancel" onPress={onDone} />
        <Button
          label="Save details"
          tone="primary"
          style={{ flex: 1 }}
          onPress={async () => (await act(() => call("updateBookDetails", book.id, { title, author, totalPages: Number(pages) || null }))) && onDone()}
        />
      </Row>
    </Card>
  );
}
