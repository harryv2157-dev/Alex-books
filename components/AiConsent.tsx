"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { setAiConsent } from "@/app/actions";
import type { ClaudeResult } from "@/lib/claude";

type Run = <T>(call: () => Promise<ClaudeResult<T>>, opts?: { passive?: boolean }) => Promise<ClaudeResult<T>>;

const AiContext = createContext<Run | null>(null);

// Runs a Claude request, stopping to ask permission first if the reader hasn't given it.
// `passive` is for things that happen by themselves: those never nag someone who has said no.
export function useAi(): Run {
  const run = useContext(AiContext);
  if (!run) throw new Error("useAi needs AiConsentProvider");
  return run;
}

export default function AiConsentProvider({ children }: { children: React.ReactNode }) {
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const allow = useRef<HTMLButtonElement>(null);

  const settle = useCallback(async (yes: boolean) => {
    setSaving(true);
    try {
      await setAiConsent(yes);
    } catch {
      yes = false;
    }
    setSaving(false);
    setAsking(false);
    answer.current?.(yes);
    answer.current = null;
  }, []);

  useEffect(() => {
    if (asking) allow.current?.focus();
  }, [asking]);

  const run = useCallback<Run>(async (call, opts) => {
    const first = await call();
    if (first.ok || (first.code !== "consent" && (first.code !== "off" || opts?.passive))) return first;
    if (answer.current) return first; // already asking
    const yes = await new Promise<boolean>((resolve) => {
      answer.current = resolve;
      setAsking(true);
    });
    return yes ? call() : { ok: false, code: "off", error: "No problem, Claude stays off. You can switch it on in Account." };
  }, []);

  return (
    <AiContext.Provider value={run}>
      {children}
      {asking ? (
        <div className="overlay">
          <div className="love-note" role="dialog" aria-modal="true" aria-labelledby="ai-ask">
            <h2 id="ai-ask">Can Claude read your notes?</h2>
            <p>
              Tidying voice notes, recaps, book picks, your reader profile and practice ideas are written by Claude, an AI made
              by Anthropic. To do it, the notes, reviews, highlights, ratings and book titles involved are sent to Anthropic.
            </p>
            <p>Everything else works without it, and you can change your mind in Account whenever you like.</p>
            <button ref={allow} className="btn btn-primary" disabled={saving} onClick={() => settle(true)}>
              Yes, that&rsquo;s fine
            </button>
            <button className="btn" disabled={saving} onClick={() => settle(false)}>
              No thanks
            </button>
            <Link href="/privacy" target="_blank" className="link-btn small">
              How your data is handled
            </Link>
          </div>
        </div>
      ) : null}
    </AiContext.Provider>
  );
}
