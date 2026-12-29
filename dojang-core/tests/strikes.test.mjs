import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { strikes } from "../src/modules/strikes.ts";
import { techniques } from "../src/modules/poomsae-techniques.ts";
import { chapters, chapterNames } from "../src/modules/lessons.ts";
import { extra, searchSchema } from "../src/lib/navigation.ts";

test("Both portals have a separate kick and punch library with Spanish references", () => {
  for (const pages of Object.values(extra)) assert.ok(pages.includes("golpes"));
  assert.equal(searchSchema.parse({ page: "golpes" }).page, "golpes");
  assert.equal(strikes.filter((t) => t.category === "Patadas").length, 9);
  assert.equal(strikes.filter((t) => t.category === "Puñetazos").length, 11);
  assert.equal(new Set(strikes.map((t) => t.clip)).size, strikes.length);
  for (const t of strikes) {
    assert.ok(techniques[t.form] && t.instructions && t.name);
    assert.ok(existsSync("public" + t.poster), t.poster);
    assert.match(t.clip, /^[a-z]+(?:-[0-9]+){1,2}$/);
    if (t.category === "Patadas") {
      assert.match(t.korean, /chagi$/);
      assert.ok(t.page >= 15 && t.page <= 29);
    } else {
      assert.doesNotMatch(t.korean, /jjireugi/);
      assert.ok(t.page >= 44 && t.page <= 48);
    }
  }
});
test("Narrated full classes include ordered chapters through the final practice", () => {
  const durations = {
    keumgang: 1187,
    pyongwon: 1508,
    sipjin: 1791,
    jitae: 1105,
    cheonkwon: 1343,
    ilyeo: 1015,
  };
  assert.deepEqual(Object.keys(chapters), Object.keys(durations));
  for (const [form, times] of Object.entries(chapters)) {
    assert.equal(times.length, chapterNames.length);
    assert.ok(
      times.every(
        (time, i) => time > (times[i - 1] ?? 0) && time < durations[form],
      ),
    );
    assert.ok(times.at(-1) > durations[form] * 0.85);
  }
});
