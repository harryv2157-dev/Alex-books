import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_STYLE, ITEMS, NO_PROGRESS, SPECIAL_STYLE, arrangeBooks, cleanStyle, isUnlocked, itemsFor, toUnlock } from "../lib/shelfStyle.ts";

test("the starting shelf only uses things everyone has", () => {
  assert.deepEqual(cleanStyle(DEFAULT_STYLE, false, NO_PROGRESS), DEFAULT_STYLE);
  assert.deepEqual(cleanStyle(SPECIAL_STYLE, true, NO_PROGRESS), SPECIAL_STYLE);
});

test("the special collection is hidden from, and refused to, everyone else", () => {
  assert.ok(itemsFor(false).every((i) => !i.special));
  const rich = { books: 999, pages: 99999, notes: 999, streak: 99 };
  assert.ok(ITEMS.filter((i) => i.special).every((i) => !isUnlocked(i, rich, false)));
  const asked = cleanStyle({ ...SPECIAL_STYLE, wall: "madeira", wood: "driftwood", light: "golden" }, false, rich);
  for (const id of [asked.wall, asked.wood, asked.light, ...asked.ornaments, ...asked.extras]) assert.ok(!ITEMS.find((i) => i.id === id)!.special, id);
  assert.ok(ITEMS.every((i) => isUnlocked(i, NO_PROGRESS, true)));
});

test("locked things can't be saved, but things already placed stay", () => {
  const want = { ...DEFAULT_STYLE, wall: "stars", ornaments: ["clock", "mug", "clock", "nope"] };
  assert.equal(cleanStyle(want, false, NO_PROGRESS).wall, "green");
  assert.deepEqual(cleanStyle(want, false, NO_PROGRESS).ornaments, ["mug"]);
  const kept = cleanStyle(want, false, { ...NO_PROGRESS, books: 3 });
  assert.deepEqual(kept.ornaments, ["clock", "mug"]);
  assert.deepEqual(cleanStyle(want, false, NO_PROGRESS, kept).ornaments, ["clock", "mug"]);
});

test("nonsense becomes the starting shelf", () => {
  for (const raw of [null, 7, "x", [], { wood: {}, ornaments: "mug", arrange: "toString" }]) assert.deepEqual(cleanStyle(raw, false), DEFAULT_STYLE);
});

test("says what is left to do", () => {
  const clock = ITEMS.find((i) => i.id === "clock")!;
  assert.equal(toUnlock(clock, { ...NO_PROGRESS, books: 2 }), "Finish 1 more book");
});

test("arranges books", () => {
  const b = (title: string, author: string | null, color: string) => ({ title, author, color });
  const books = [b("A", "Donna Tartt", "#2b3f63"), b("B", null, "#7a2e2e"), b("C", "Jane Austen", "#2f4a3a")];
  assert.deepEqual(arrangeBooks(books, "author", () => 0).map((x) => x.title), ["C", "A", "B"]);
  assert.deepEqual(arrangeBooks(books, "colour", () => 0).map((x) => x.title), ["B", "C", "A"]);
  assert.equal(arrangeBooks(books, "recent", () => 0), books);
});
