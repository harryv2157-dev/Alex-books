"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { isAdminEmail } from "@/lib/adminEmail";
import { query } from "@/lib/db";
import { eraseReader } from "@/lib/eraseReader";

export async function setUnlocked(id: number, on: boolean) {
  await requireAdmin();
  await query(`UPDATE users SET unlock_all = $2 WHERE id = $1`, [id, on]);
  revalidatePath("/admin");
}

export async function setClaudePaused(id: number, on: boolean) {
  await requireAdmin();
  await query(`UPDATE users SET ai_paused = $2 WHERE id = $1`, [id, on]);
  revalidatePath("/admin");
}

export async function resetClaudeToday(id: number) {
  await requireAdmin();
  await query(`DELETE FROM ai_usage WHERE user_id = $1 AND day = CURRENT_DATE`, [id]);
  revalidatePath("/admin");
}

// The email has to be typed out, and must match, so the wrong person can't be deleted by a stray tap.
export async function deleteReader(id: number, typed: string): Promise<{ error?: string }> {
  await requireAdmin();
  const [row] = await query<{ email: string }>(`SELECT email FROM users WHERE id = $1`, [id]);
  if (!row) return { error: "That account has already gone." };
  if (isAdminEmail(row.email)) return { error: "An admin account can't be deleted from here." };
  if (typed.trim().toLowerCase() !== row.email.toLowerCase()) return { error: "That doesn't match their email." };
  await eraseReader(id);
  revalidatePath("/admin");
  return {};
}

export async function sendAnnouncement(input: { title: string; intro: string; items: { name: string; text: string }[] }): Promise<{ error?: string }> {
  await requireAdmin();
  const title = input.title.trim().slice(0, 80);
  const intro = input.intro.trim().slice(0, 600);
  const items = input.items
    .slice(0, 8)
    .map((i) => ({ name: i.name.trim().slice(0, 80), text: i.text.trim().slice(0, 300) }))
    .filter((i) => i.name || i.text);
  if (!title || (!intro && !items.length)) return { error: "Add a title and something to say." };
  await query(`INSERT INTO announcements (title, intro, items) VALUES ($1, $2, $3)`, [title, intro, JSON.stringify(items)]);
  revalidatePath("/admin");
  return {};
}

export async function stopAnnouncement(id: number) {
  await requireAdmin();
  await query(`UPDATE announcements SET live = false WHERE id = $1`, [id]);
  revalidatePath("/admin");
}
