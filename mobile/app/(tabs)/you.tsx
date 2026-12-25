import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { useAi } from "../../src/ai";
import { call, message, type You } from "../../src/api";
import { Ask } from "../../src/Ask";
import { Button, Card, Loading, Page, Paper, Problem, Row, T, color } from "../../src/ui";
import { useLoad } from "../../src/useLoad";

const KIND = { read: "Read", do: "Try", go: "Go", make: "Make", watch: "Watch" } as const;

export default function YouScreen() {
  const { data, setData, error: loadError } = useLoad(() => call("you"));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ai = useAi();
  if (!data) return loadError ? <Page><Problem>{loadError}</Problem></Page> : <Loading />;
  const { profile, done, voiced, stale } = data;

  const build = async () => {
    setBusy(true);
    setError(null);
    const res = await ai(() => call("buildReaderProfile"));
    if (res.ok) setData((d) => (d ? { ...d, profile: res.value, stale: false } : d));
    else setError(res.error);
    setBusy(false);
  };
  const tick = async (thread: string, step: string, on: boolean) => {
    if (on && Platform.OS !== "web") void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const change = (add: boolean) => (d: You | null) =>
      d ? { ...d, done: add ? [{ thread, step }, ...d.done] : d.done.filter((x) => x.step !== step) } : d;
    setData(change(on));
    try {
      await call("toggleThreadStep", thread, step, on);
    } catch (err) {
      setData(change(!on));
      setError(message(err));
    }
  };

  if (!profile) {
    return (
      <Page>
        <Paper>
          <T kind="reading" ink>
            {voiced >= 2
              ? "There’s enough in your journal now to see a pattern. Claude can read it back and show you what kind of reader you are, and the interests running underneath your books."
              : "Once you’ve logged thoughts on two books, this page will show what kind of reader you are and the interests running underneath your books."}
          </T>
          <Problem>{error}</Problem>
          {voiced >= 2 ? <Button label={busy ? "Reading your journal…" : "Show me"} tone="ink" busy={busy} onPress={build} /> : null}
        </Paper>
        {voiced > 0 ? <Ask /> : null}
      </Page>
    );
  }

  const live = new Set(profile.threads.flatMap((t) => t.steps.map((s) => s.text)));
  const earlier = done.filter((d) => !live.has(d.step));
  return (
    <Page>
      <Paper>
        <T kind="heading" ink style={{ fontSize: 25, lineHeight: 32 }}>
          {profile.headline}
        </T>
        {profile.traits.map((t) => (
          <View key={t.trait}>
            <T kind="bold" ink>
              {t.trait}
            </T>
            <T kind="muted" ink>
              {t.evidence}
            </T>
          </View>
        ))}
        {profile.loves.length ? (
          <T ink>
            <T kind="bold" ink>
              You light up at{" "}
            </T>
            {profile.loves.join(", ")}.
          </T>
        ) : null}
        {profile.putsOff.length ? (
          <T ink>
            <T kind="bold" ink>
              You lose patience with{" "}
            </T>
            {profile.putsOff.join(", ")}.
          </T>
        ) : null}
      </Paper>

      <View>
        <T kind="title">Threads</T>
        <T kind="muted">Interests that keep surfacing in what you read, and small ways to follow them off the page.</T>
      </View>
      {profile.threads.map((t) => (
        <Card key={t.name}>
          <T kind="heading">{t.name}</T>
          <T>{t.why}</T>
          {t.books.length ? <T kind="small">From {t.books.join(", ")}</T> : null}
          <View>
            {t.steps.map((s) => {
              const on = done.some((d) => d.step === s.text);
              return (
                <Pressable
                  key={s.text}
                  onPress={() => tick(t.name, s.text, !on)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={{ borderTopWidth: 1, borderTopColor: color.line, paddingVertical: 12 }}
                >
                  <Row style={{ alignItems: "flex-start", gap: 12 }}>
                    <Ionicons name={on ? "checkmark-circle" : "ellipse-outline"} size={26} color={on ? color.accent : color.muted} />
                    <T style={{ flex: 1, color: on ? color.muted : color.text }}>
                      <T kind="bold" style={{ color: color.accent }}>
                        {KIND[s.kind]}{" "}
                      </T>
                      {s.text}
                    </T>
                  </Row>
                </Pressable>
              );
            })}
          </View>
        </Card>
      ))}
      {earlier.length ? (
        <Card>
          <T kind="heading">Things your books got you to do</T>
          {earlier.map((d) => (
            <T key={d.step} kind="muted">
              {d.step}
            </T>
          ))}
        </Card>
      ) : null}
      <Problem>{error}</Problem>
      <Button label={busy ? "Reading your journal…" : stale ? "Update with your latest reading" : "Look again"} busy={busy} onPress={build} />
      <Ask />
    </Page>
  );
}
