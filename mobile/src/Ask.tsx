import { useState } from "react";
import { View } from "react-native";
import { useAi } from "./ai";
import { call } from "./api";
import { useDictation } from "./dictation";
import { Button, Card, Field, Problem, Row, T } from "./ui";

type Answer = { asked: string; answer: string; quotes: { quote: string; book: string }[] };

export function Ask() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const voice = useDictation(question, setQuestion);
  const ai = useAi();

  const ask = async () => {
    const asked = question.trim();
    if (!asked || busy) return;
    setBusy(true);
    setError(null);
    const res = await ai(() => call("askJournal", asked));
    if (res.ok) setAnswer({ asked, ...res.value });
    else setError(res.error);
    setBusy(false);
  };

  return (
    <Card>
      <T kind="heading">Ask your journal</T>
      <Field
        label="Answers come only from what you wrote"
        value={question}
        onChangeText={setQuestion}
        editable={!voice.listening}
        maxLength={500}
        placeholder={voice.listening ? "Listening…" : "Which books made me laugh?"}
        returnKeyType="search"
        onSubmitEditing={ask}
      />
      <Row>
        <Button label={voice.listening ? "Stop" : "Speak"} tone={voice.listening ? "danger" : "plain"} onPress={voice.listening ? voice.stop : voice.start} />
        <Button label={busy ? "Looking back…" : "Ask"} tone="primary" busy={busy} disabled={voice.listening || !question.trim()} onPress={ask} style={{ flex: 1 }} />
      </Row>
      <Problem>{voice.error ?? error}</Problem>
      {answer ? (
        <View style={{ gap: 12 }} accessibilityLiveRegion="polite">
          <T kind="small">{answer.asked}</T>
          <T kind="reading">{answer.answer}</T>
          {answer.quotes.map((q) => (
            <View key={q.quote}>
              <T kind="quote">{q.quote}</T>
              <T kind="small">{q.book}</T>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
