import assert from "node:assert/strict";
import { test } from "node:test";
import { dueAt, isRooted, pickToday, stepStates } from "../lib/practice.ts";

const at = (day: number, felt: number, hour = 12) => ({ felt, created_at: new Date(Date.UTC(2026, 0, day, hour)).toISOString() });
const now = (day: number, hour = 12) => Date.UTC(2026, 0, day, hour);
const step = (id: number, ...practices: ReturnType<typeof at>[]) => ({ id, practices });

test("feeling natural twice in one sitting doesn't count as rooted", () => {
  assert.equal(isRooted([at(1, 3, 10), at(1, 3, 11)]), false);
  assert.equal(isRooted([at(1, 3), at(2, 3)]), true);
  assert.equal(isRooted([at(2, 3), at(1, 3)]), true); // order given doesn't matter
});

test("a step opens only once the one before is getting there", () => {
  assert.deepEqual(stepStates([step(1), step(2)]), ["new", "locked"]);
  assert.deepEqual(stepStates([step(1, at(1, 1)), step(2)]), ["growing", "locked"]);
  assert.deepEqual(stepStates([step(1, at(1, 2)), step(2), step(3)]), ["growing", "new", "locked"]);
});

test("awkward steps come back sooner than easy ones", () => {
  const [hard, ok, easy] = [1, 2, 3].map((felt) => dueAt("growing", [at(1, felt)])!);
  assert.ok(hard < ok && ok < easy);
  assert.ok(hard <= now(2, 8), "an evening's practice is due again next morning");
  assert.ok(dueAt("rooted", [at(1, 3), at(2, 3)])! > now(25));
  assert.equal(dueAt("locked", []), null);
});

test("today spreads across skills and stays small", () => {
  const skills = [
    { id: 1, steps: [step(11, at(1, 2)), step(12)] },
    { id: 2, steps: [step(21)] },
    { id: 3, steps: [step(31)] },
    { id: 4, steps: [step(41)] },
  ];
  const picks = pickToday(skills, now(10)).map((p) => p.step.id);
  assert.equal(picks.length, 3);
  assert.equal(picks[0], 11, "half-learnt before brand new");
  assert.equal(new Set(pickToday(skills, now(10)).map((p) => p.skill.id)).size, 3);
  assert.deepEqual(pickToday([{ id: 1, steps: [step(1, at(9, 3))] }], now(10)), []);
});
