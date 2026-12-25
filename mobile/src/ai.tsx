import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Linking, Modal, View } from "react-native";
import { SERVER, call, message } from "./api";
import { Button, Card, T, color } from "./ui";

type Result<T> = { ok: true; value: T } | { ok: false; error: string; code?: "consent" | "off" | "limit" };
type Run = <T>(ask: () => Promise<Result<T>>, opts?: { passive?: boolean }) => Promise<Result<T>>;
const AiContext = createContext<Run | null>(null);

// Runs a Claude request, asking permission first if it hasn't been given.
// `passive` requests happen by themselves, so they never nag someone who has said no.
export function useAi(): Run {
  const run = useContext(AiContext);
  if (!run) throw new Error("useAi needs AiProvider");
  return run;
}

export function AiProvider({ children }: { children: React.ReactNode }) {
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const answer = useRef<((yes: boolean) => void) | null>(null);

  const settle = async (yes: boolean) => {
    setSaving(true);
    let saved = yes;
    try {
      await call("setAiConsent", yes);
    } catch {
      saved = false;
    }
    setSaving(false);
    setAsking(false);
    answer.current?.(saved);
    answer.current = null;
  };

  const run = useCallback<Run>(async (ask, opts) => {
    const attempt = async () => {
      try {
        return await ask();
      } catch (err) {
        return { ok: false as const, error: message(err) };
      }
    };
    const first = await attempt();
    if (first.ok || !("code" in first)) return first;
    if (first.code !== "consent" && (first.code !== "off" || opts?.passive)) return first;
    if (answer.current) return first;
    const yes = await new Promise<boolean>((resolve) => {
      answer.current = resolve;
      setAsking(true);
    });
    return yes ? attempt() : { ok: false, code: "off", error: "No problem, Claude stays off. You can switch it on in Account." };
  }, []);

  return (
    <AiContext.Provider value={run}>
      {children}
      <Modal visible={asking} transparent animationType="fade" onRequestClose={() => settle(false)}>
        <View style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "rgba(10,6,3,0.75)" }}>
          <Card style={{ backgroundColor: color.raised }}>
            <T kind="heading">Can Claude read your notes?</T>
            <T>
              Tidying voice notes, recaps, book picks, your reader profile and practice ideas are written by Claude, an AI made by Anthropic. To do it, the
              notes, reviews, highlights, ratings and book titles involved are sent to Anthropic.
            </T>
            <T kind="muted">Everything else works without it, and you can change your mind in Account whenever you like.</T>
            <Button label="Yes, that’s fine" tone="primary" busy={saving} onPress={() => settle(true)} />
            <Button label="No thanks" disabled={saving} onPress={() => settle(false)} />
            <Button label="How your data is handled" tone="quiet" onPress={() => Linking.openURL(`${SERVER}/privacy`)} />
          </Card>
        </View>
      </Modal>
    </AiContext.Provider>
  );
}
