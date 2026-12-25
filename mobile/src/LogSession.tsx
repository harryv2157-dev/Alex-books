import Ionicons from "@expo/vector-icons/Ionicons";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { joinNote } from "../../lib/speech";
import { useAi } from "./ai";
import { call, message, type Book } from "./api";
import { useDictation } from "./dictation";
import { Button, Paper, Problem, Row, T, color, serif } from "./ui";
import { useDraft } from "./useDraft";

const clock = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(total / 3600);
  return `${h ? `${h}:` : ""}${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
};

export function LogSession({ book, onSaved }: { book: Book; onSaved: () => void }) {
  const { draft, setDraft, elapsed, toggle, clear } = useDraft(book.id);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [tidying, setTidying] = useState(false);
  const [undo, setUndo] = useState<string | null>(null);
  const ai = useAi();
  const note = useRef(draft.note);
  note.current = draft.note;
  const setNote = (text: string) => setDraft((d) => ({ ...d, note: text }));

  // After speaking, Claude fixes punctuation and misheard names, unless the note was edited meanwhile.
  const tidy = async (base: string, spoken: string) => {
    const raw = joinNote(base, spoken);
    setTidying(true);
    const res = await ai(() => call("tidyNote", book.id, spoken), { passive: true });
    if (res.ok && res.value && res.value !== spoken && note.current === raw) {
      setNote(joinNote(base, res.value));
      setUndo(raw);
    }
    setTidying(false);
  };
  const voice = useDictation(
    draft.note,
    (t) => {
      setUndo(null);
      setNote(t);
    },
    { words: [book.title, book.author ?? ""].filter(Boolean), onDone: tidy },
  );

  const page = draft.page ? Number(draft.page) : null;
  const total = book.total_pages;
  const pct = total ? Math.min(100, Math.round((book.current_page / total) * 100)) : null;
  const minutes = Math.round(elapsed / 60000);

  const save = async () => {
    setError(null);
    if (page === null) return setError("Which page did you get to?");
    if (total && page > total) return setError(`This book only has ${total} pages.`);
    if (voice.listening) voice.stop();
    setSaving(true);
    try {
      await call("logSession", book.id, page, draft.note, minutes || null);
      const read = Math.max(0, page - book.current_page);
      setSaved(`Saved: ${read} page${read === 1 ? "" : "s"}${minutes ? ` in ${minutes} min` : ""}`);
      setTimeout(() => setSaved(null), 4000);
      clear();
      setUndo(null);
      onSaved();
    } catch (err) {
      setError(message(err));
    }
    setSaving(false);
  };

  return (
    <Paper style={{ gap: 16 }}>
      {pct !== null ? (
        <View style={{ gap: 6 }}>
          <View style={s.track}>
            <View style={[s.fill, { width: `${pct}%` }]} />
          </View>
          <T kind="small" ink>
            {pct}% · page {book.current_page} of {total}
          </T>
        </View>
      ) : null}
      <Row style={s.timer}>
        <View>
          <T kind="small" ink>
            Reading time
          </T>
          <T kind="title" ink style={{ fontVariant: ["tabular-nums"] }}>
            {clock(elapsed)}
          </T>
        </View>
        <Button label={draft.startedAt ? "Pause" : elapsed ? "Carry on" : "Start reading"} tone="primary" onPress={toggle} />
      </Row>
      <Row>
        <T kind="heading" ink>
          I got to page
        </T>
        <TextInput
          style={s.page}
          value={draft.page}
          onChangeText={(t) => setDraft((d) => ({ ...d, page: t.replace(/\D/g, "").slice(0, 5) }))}
          keyboardType="number-pad"
          placeholder={String(book.current_page)}
          placeholderTextColor={color.inkMuted}
          accessibilityLabel="Page you got to"
        />
      </Row>
      <TextInput
        style={s.note}
        multiline
        value={draft.note}
        onChangeText={(t) => {
          setUndo(null);
          setNote(t);
        }}
        editable={!voice.listening}
        maxLength={10_000}
        placeholder="Tap the mic and just talk: what happened, what you loved, what annoyed you. Or type here."
        placeholderTextColor={color.inkMuted}
        accessibilityLabel="Your thoughts"
      />
      {tidying ? (
        <T kind="small" ink>
          Tidying your note…
        </T>
      ) : undo !== null ? (
        <Row>
          <T kind="small" ink>
            Tidied by Claude.
          </T>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => {
              setNote(undo);
              setUndo(null);
            }}
          >
            <T kind="small" ink style={{ textDecorationLine: "underline" }}>
              Use my exact words
            </T>
          </Pressable>
        </Row>
      ) : null}
      <View style={{ alignItems: "center", gap: 6 }}>
        <Pressable
          onPress={voice.listening ? voice.stop : voice.start}
          accessibilityRole="button"
          accessibilityLabel={voice.listening ? "Stop listening" : "Speak your thoughts"}
          style={({ pressed }) => [s.mic, voice.listening && s.micOn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name={voice.listening ? "stop" : "mic"} size={32} color="#fff" />
        </Pressable>
        <T kind="small" ink>
          {voice.listening ? "Listening. Tap when you’re done." : "Tap to talk"}
        </T>
      </View>
      {voice.error || error ? <T style={{ color: color.mic }}>{voice.error ?? error}</T> : null}
      {saved ? (
        <T kind="bold" ink accessibilityLiveRegion="polite">
          {saved}
        </T>
      ) : null}
      <Button label="Save to journal" tone="ink" busy={saving} onPress={save} />
    </Paper>
  );
}

const s = StyleSheet.create({
  track: { height: 8, borderRadius: 4, backgroundColor: color.paperLine, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4, backgroundColor: "#d08c36" },
  timer: { justifyContent: "space-between", backgroundColor: "#efe4d0", borderRadius: 14, padding: 14 },
  page: { flex: 1, maxWidth: 130, fontFamily: serif.bold, fontSize: 28, color: color.ink, textAlign: "center", borderBottomWidth: 2, borderBottomColor: "#d08c36", paddingVertical: 4 },
  note: { minHeight: 130, textAlignVertical: "top", backgroundColor: "#fffaf1", borderWidth: 1, borderColor: color.paperLine, borderRadius: 14, padding: 14, fontFamily: serif.regular, fontSize: 18, lineHeight: 27, color: color.ink },
  mic: { width: 76, height: 76, borderRadius: 38, backgroundColor: color.mic, alignItems: "center", justifyContent: "center" },
  micOn: { borderWidth: 5, borderColor: "#e9b8ae" },
});
