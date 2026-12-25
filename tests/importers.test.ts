import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCsv, parseGoodreads, parseKindle } from "../lib/importers.ts";

test("CSV keeps commas, quotes and line breaks inside quotes", () => {
  assert.deepEqual(parseCsv('a,"b, ""c""\nd"\r\n1,2'), [["a", 'b, "c"\nd'], ["1", "2"]]);
});

test("Goodreads export maps shelves, ratings, dates and reviews", () => {
  const csv = `Title,Author,ISBN13,My Rating,Number of Pages,Date Read,Date Added,Exclusive Shelf,My Review
"Circe",Madeline Miller,"=""9780316556347""",5,393,2026/03/02,2026/01/05,read,"Loved it<br/>so &amp; so"
Dune,Frank Herbert,,0,,,2026/02/01,to-read,
Emma,Jane Austen,,0,474,,2026/02/30,currently-reading,`;
  const [circe, dune, emma] = parseGoodreads(csv);
  assert.equal(circe.status, "finished");
  assert.equal(circe.rating, 5);
  assert.equal(circe.finishedAt?.slice(0, 10), "2026-03-02");
  assert.equal(circe.review, "Loved it\nso & so");
  assert.deepEqual([dune.status, dune.rating, dune.pages], ["want", null, null]);
  assert.deepEqual([emma.status, emma.addedAt], ["reading", null]); // 30 Feb isn't a date
});

test("StoryGraph export is understood too", () => {
  const [b] = parseGoodreads("Title,Authors,Read Status,Star Rating,Last Date Read\nCirce,Madeline Miller,read,4.5,2026/03/02");
  assert.deepEqual([b.status, b.author, b.rating], ["finished", "Madeline Miller", 5]);
});

test("a random CSV imports nothing", () => assert.deepEqual(parseGoodreads("name,age\nBo,3"), []));

test("Kindle clippings: groups by book, skips bookmarks, keeps the longest version", () => {
  const txt = `\uFEFFCirce (Miller, Madeline)\r
- Your Highlight on page 12 | Location 180-182 | Added on Friday, 2 January 2026 10:00:00\r
\r
When I was born,\r
==========\r
Circe (Miller, Madeline)\r
- Your Highlight on page 12 | Location 180-185 | Added on Friday, 2 January 2026 10:01:00\r
\r
When I was born, the name for what I was did not exist.\r
==========\r
Circe (Miller, Madeline)\r
- Your Bookmark on page 20 | Location 300 | Added on Friday, 2 January 2026 10:02:00\r
\r
\r
==========\r
Dune (Deluxe Edition) (Frank Herbert)\r
- Your Note on Location 44 | Added on Friday, 2 January 2026 10:03:00\r
\r
fear quote\r
==========\r
`;
  const [circe, dune] = parseKindle(txt);
  assert.equal(circe.author, "Madeline Miller");
  assert.equal(circe.highlights.length, 1);
  assert.match(circe.highlights[0].text, /did not exist/);
  assert.deepEqual([circe.highlights[0].page, circe.highlights[0].location], [12, "180-185"]);
  assert.deepEqual([dune.title, dune.author, dune.highlights[0].page], ["Dune (Deluxe Edition)", "Frank Herbert", null]);
});
