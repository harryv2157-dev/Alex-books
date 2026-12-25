import { revokeApple } from "./apple";
import { query } from "./db";

// Removes an account and everything attached to it, for good.
export async function eraseReader(id: number) {
  const [row] = await query<{ apple_refresh_token: string | null; apple_client_id: string | null }>(
    `SELECT apple_refresh_token, apple_client_id FROM users WHERE id = $1`,
    [id],
  );
  if (row?.apple_refresh_token) await revokeApple(row.apple_refresh_token, row.apple_client_id ?? undefined).catch((err) => console.error("Apple revoke failed", err));
  await query(`DELETE FROM users WHERE id = $1`, [id]);
}
