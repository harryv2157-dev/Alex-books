import { emailsFrom } from "./loveNote";

// Whoever runs the app: ADMIN_EMAIL, or the note's editor when that isn't set.
export function isAdminEmail(email: string): boolean {
  const named = emailsFrom("ADMIN_EMAIL");
  return (named.length ? named : emailsFrom("LOVE_NOTE_EDITOR_EMAIL")).includes(email.toLowerCase());
}
