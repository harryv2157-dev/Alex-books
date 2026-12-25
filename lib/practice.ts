// The rules of Practice: when a step opens, when it's worth repeating, and when it has taken root.
// No app imports here, so it can be tested on its own and shared with a phone app.

export type Felt = 1 | 2 | 3; // awkward, getting there, natural
export type PracticeLog = { felt: number; created_at: string };
export type StepState = "locked" | "new" | "growing" | "rooted";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const GAP_DAYS: Record<number, number> = { 1: 1, 2: 3, 3: 7 };
const ROOTED_GAP_DAYS = 30;

const oldestFirst = (logs: PracticeLog[]) => [...logs].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));

// Rooted means it felt natural twice, on separate occasions: once can be luck.
export function isRooted(logs: PracticeLog[]): boolean {
  const natural = oldestFirst(logs).filter((l) => l.felt === 3);
  return natural.length > 1 && Date.parse(natural[natural.length - 1].created_at) - Date.parse(natural[0].created_at) >= 12 * HOUR;
}

// States for a skill's steps in order. The next step opens once the one before is "getting there".
export function stepStates(steps: { practices: PracticeLog[] }[]): StepState[] {
  let open = true;
  return steps.map(({ practices }) => {
    const state: StepState = practices.length ? (isRooted(practices) ? "rooted" : "growing") : open ? "new" : "locked";
    open = practices.some((p) => p.felt >= 2);
    return state;
  });
}

// When a step is next worth doing. Harder goes sooner; easier waits longer. Null while locked.
export function dueAt(state: StepState, practices: PracticeLog[]): number | null {
  if (state === "locked") return null;
  const last = oldestFirst(practices).at(-1);
  if (!last) return 0;
  // Counted a few hours short, so an evening practice comes round by the morning it's due.
  return Date.parse(last.created_at) + (state === "rooted" ? ROOTED_GAP_DAYS : GAP_DAYS[last.felt]) * DAY - 8 * HOUR;
}

type StepLike = { id: number; practices: PracticeLog[] };

// Up to `max` steps to do now, spread across skills, with half-learnt steps ahead of brand-new ones.
export function pickToday<K extends { id: number; steps: StepLike[] }>(skills: K[], now: number, max = 3): { skill: K; step: K["steps"][number] }[] {
  const queues = skills
    .map((skill) => {
      const states = stepStates(skill.steps);
      return skill.steps
        .map((step, i) => ({ skill, step, isNew: states[i] === "new", due: dueAt(states[i], step.practices) }))
        .filter((x) => x.due !== null && x.due <= now)
        .sort((a, b) => Number(a.isNew) - Number(b.isNew) || a.due! - b.due!);
    })
    .filter((q) => q.length);
  queues.sort((a, b) => Number(a[0].isNew) - Number(b[0].isNew) || a[0].due! - b[0].due!);
  const picked: { skill: K; step: K["steps"][number] }[] = [];
  for (let round = 0; picked.length < max && queues.some((q) => q[round]); round++) {
    for (const q of queues) if (q[round] && picked.length < max) picked.push({ skill: q[round].skill, step: q[round].step });
  }
  return picked;
}
