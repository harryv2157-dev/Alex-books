// Turning recognised speech into note text. Shared by the website and the phone app.

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Joins recognised phrases. Some phones (notably Android Chrome) resend everything said so far as a
// new result after a pause, so a phrase that repeats or extends the previous one replaces it.
export function joinPhrases(phrases: string[]): string {
  const out: string[] = [];
  for (const raw of phrases) {
    const p = raw.trim();
    if (!p) continue;
    const prev = out[out.length - 1];
    if (prev !== undefined) {
      const a = norm(prev);
      const b = norm(p);
      if (b.startsWith(a)) {
        out[out.length - 1] = p;
        continue;
      }
      if (a.startsWith(b) || norm(out.join(" ")).endsWith(b)) continue;
    }
    out.push(p);
  }
  return out.join(" ");
}

export function joinNote(base: string, spoken: string): string {
  if (!spoken) return base;
  if (!base.trim()) return spoken.charAt(0).toUpperCase() + spoken.slice(1);
  return `${base.replace(/\s+$/, "")} ${spoken}`;
}
