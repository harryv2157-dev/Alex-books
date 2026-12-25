import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import { useEffect, useRef, useState } from "react";
import { joinNote, joinPhrases } from "../../lib/speech";

type Session = { base: string; phrases: string[]; live: string };

// The phone's own speech recognition, typing into `value` as words arrive.
// Only the field that started listening reacts, since every screen hears the same events.
export function useDictation(value: string, onChange: (text: string) => void, opts?: { words?: string[]; onDone?: (base: string, spoken: string) => void }) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const session = useRef<Session | null>(null);
  const latest = useRef({ value, onChange, opts });
  latest.current = { value, onChange, opts };

  const spoken = () => (session.current ? joinPhrases([...session.current.phrases, session.current.live]) : "");

  useSpeechRecognitionEvent("result", (e) => {
    const s = session.current;
    if (!s) return;
    const heard = e.results[0]?.transcript ?? "";
    if (e.isFinal) {
      s.phrases.push(heard);
      s.live = "";
    } else s.live = heard;
    latest.current.onChange(joinNote(s.base, spoken()));
  });
  useSpeechRecognitionEvent("end", () => {
    const s = session.current;
    if (!s) return;
    const said = spoken();
    session.current = null;
    setListening(false);
    if (said) latest.current.opts?.onDone?.(s.base, said);
  });
  useSpeechRecognitionEvent("error", (e) => {
    if (!session.current || e.error === "aborted" || e.error === "no-speech") return;
    setError(
      e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "The microphone is blocked. Allow it for this app in your phone's Settings."
        : e.error === "network"
          ? "Speech recognition needs an internet connection right now."
          : "I didn't catch that. Tap the mic to try again.",
    );
  });
  useEffect(
    () => () => {
      if (session.current) ExpoSpeechRecognitionModule.abort();
    },
    [],
  );

  const start = async () => {
    setError(null);
    const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!granted) return setError("The microphone is blocked. Allow it for this app in your phone's Settings.");
    session.current = { base: latest.current.value, phrases: [], live: "" };
    setListening(true);
    try {
      ExpoSpeechRecognitionModule.start({
        lang: Intl.DateTimeFormat().resolvedOptions().locale,
        interimResults: true,
        continuous: true,
        addsPunctuation: true,
        contextualStrings: latest.current.opts?.words,
      });
    } catch {
      session.current = null;
      setListening(false);
      setError("Speech recognition isn't available on this phone.");
    }
  };
  return { listening, error, start, stop: () => ExpoSpeechRecognitionModule.stop() };
}
