import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { isAdminEmail } from "./adminEmail";
import { query } from "./db";

// `code` lets the screen react: ask permission ("consent"), stay quiet ("off"), or just show the message.
export type ClaudeResult<T = string> =
  | { ok: true; value: T }
  | { ok: false; error: string; code?: "consent" | "off" | "limit" };

type Ask = {
  userId: number;
  system: string;
  prompt: string;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
};

const limit = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && process.env[name]?.trim() ? n : fallback;
};
// How many Claude requests one reader, and everyone together, can make in a day.
export const dailyLimit = () => limit("AI_DAILY_LIMIT", 40);
export const dailyTotalLimit = () => limit("AI_DAILY_TOTAL_LIMIT", 500);

// Nothing reaches Claude without the reader's permission and room in today's allowance.
async function admit(userId: number): Promise<ClaudeResult<null>> {
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, error: "Claude isn't switched on yet (no ANTHROPIC_API_KEY on the server)." };
  const [user] = await query<{ ai_consent: boolean | null; ai_paused: boolean; email: string }>(`SELECT ai_consent, ai_paused, email FROM users WHERE id = $1`, [userId]);
  if (!user?.ai_consent) {
    return { ok: false, code: user?.ai_consent === false ? "off" : "consent", error: "Claude features are off. You can switch them on in Account." };
  }
  if (user.ai_paused) return { ok: false, code: "limit", error: "Claude is switched off for your account at the moment." };
  // Each statement only counts the request if it's still under the limit, so parallel taps can't slip past.
  const mine = await query(
    `INSERT INTO ai_usage (user_id, calls) SELECT $1, 1 WHERE $2 > 0
     ON CONFLICT (user_id, day) DO UPDATE SET calls = ai_usage.calls + 1 WHERE ai_usage.calls < $2 RETURNING calls`,
    [userId, isAdminEmail(user.email) ? dailyTotalLimit() : dailyLimit()],
  );
  if (mine.length === 0) return { ok: false, code: "limit", error: "You've used today's Claude allowance. It resets tomorrow." };
  const total = await query(
    `INSERT INTO ai_usage_total (calls) SELECT 1 WHERE $1 > 0
     ON CONFLICT (day) DO UPDATE SET calls = ai_usage_total.calls + 1 WHERE ai_usage_total.calls < $1 RETURNING calls`,
    [dailyTotalLimit()],
  );
  if (total.length === 0) return { ok: false, code: "limit", error: "Claude is resting for today. Try again tomorrow." };
  return { ok: true, value: null };
}

let client: Anthropic | null = null;

async function call({ system, prompt, effort = "medium", maxTokens = 16000 }: Ask, schema?: Record<string, unknown>) {
  client ??= new Anthropic();
  const response = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: maxTokens,
    thinking: { type: "adaptive" },
    output_config: schema ? { effort, format: { type: "json_schema", schema } } : { effort },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason === "refusal") return null;
  return response.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
}

function explain(err: unknown): ClaudeResult<never> {
  if (err instanceof Anthropic.AuthenticationError) return { ok: false, error: "The Claude API key on the server was rejected." };
  if (err instanceof Anthropic.RateLimitError) return { ok: false, error: "Claude is busy right now. Try again in a minute." };
  if (err instanceof Anthropic.APIError) {
    console.error("Claude error:", err.status, err.message);
    return { ok: false, error: `Claude returned an error (${err.status ?? "network"}).` };
  }
  throw err;
}

export async function askText(ask: Ask): Promise<ClaudeResult> {
  const allowed = await admit(ask.userId);
  if (!allowed.ok) return allowed;
  try {
    const text = await call(ask);
    if (text === null) return { ok: false, error: "Claude couldn't help with this one." };
    if (!text) return { ok: false, error: "Claude's answer came back empty. Try again." };
    return { ok: true, value: text };
  } catch (err) {
    return explain(err);
  }
}

// Asks for JSON matching `schema` (structured outputs guarantee the shape).
export async function askJson<T>(ask: Ask, schema: Record<string, unknown>): Promise<ClaudeResult<T>> {
  const allowed = await admit(ask.userId);
  if (!allowed.ok) return allowed;
  try {
    const text = await call(ask, schema);
    if (text === null) return { ok: false, error: "Claude couldn't help with this one." };
    return { ok: true, value: JSON.parse(text) as T };
  } catch (err) {
    if (err instanceof SyntaxError) return { ok: false, error: "Claude's answer was cut short. Try again." };
    return explain(err);
  }
}
