import { query } from "./db";
import type { PracticeLog } from "./practice";

export type Step = {
  id: number;
  title: string;
  how: string;
  sign: string | null;
  minutes: number | null;
  practices: (PracticeLog & { id: number; note: string | null })[];
};
export type Skill = { id: number; name: string; why: string | null; source: string | null; book_id: number | null; steps: Step[] };

export function listSkills(userId: number, skillId: number | null = null): Promise<Skill[]> {
  return query<Skill>(
    `SELECT k.id, k.name, k.why, k.source, k.book_id,
            COALESCE((SELECT json_agg(json_build_object('id', t.id, 'title', t.title, 'how', t.how, 'sign', t.sign, 'minutes', t.minutes,
                'practices', COALESCE((SELECT json_agg(json_build_object('id', p.id, 'felt', p.felt, 'note', p.note, 'created_at', p.created_at) ORDER BY p.created_at)
                                       FROM practices p WHERE p.step_id = t.id), '[]')) ORDER BY t.position)
              FROM skill_steps t WHERE t.skill_id = k.id), '[]') AS steps
     FROM skills k WHERE k.user_id = $1 AND ($2::int IS NULL OR k.id = $2) ORDER BY k.created_at, k.id`,
    [userId, skillId],
  );
}
