import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { techniques, categories } from "../src/modules/poomsae-techniques.ts";
test("Kukkiwon technique index links every non-kick entry to its still and demonstration", () => {
  const names = new Set(),
    videos = new Set();
  const files = new Set(readdirSync("public/poomsae"));
  const forms = [
    ...Array.from({ length: 8 }, (_, index) => "taegeuk-" + (index + 1)),
    "koryo",
    "keumgang",
    "taebaek",
    "pyongwon",
    "sipjin",
    "jitae",
    "cheonkwon",
    "hansu",
    "ilyeo",
  ];
  assert.deepEqual(Object.keys(techniques), forms);
  for (const form of forms) {
    const { moves, video } = techniques[form];
    assert.match(video, /^[a-zA-Z0-9_-]{11}$/);
    videos.add(video);
    assert.ok(moves.length > 0);
    let previous = 0;
    for (const t of moves) {
      assert.ok(!names.has(t.korean), t.korean);
      names.add(t.korean);
      assert.doesNotMatch(t.korean + " " + t.name, /chagi|patada/i);
      assert.ok(categories.includes(t.category));
      assert.ok(t.name && t.instructions && t.page >= 1 && t.page <= 124);
      assert.ok(Number.isInteger(t.start) && t.start > previous);
      previous = t.start;
      const file = form + "-" + t.start + ".jpg";
      assert.ok(files.delete(file), file);
      assert.equal(
        readFileSync("public/poomsae/" + file).readUInt16BE(0),
        0xffd8,
      );
    }
  }
  // PDF pages in the Spanish edition published by Kukkiwon.
  assert.equal(techniques["taegeuk-1"].moves[0].page, 54);
  assert.equal(techniques.ilyeo.moves.at(-1).page, 84);
  assert.equal(files.size, 0);
  assert.equal(videos.size, 17);
});
