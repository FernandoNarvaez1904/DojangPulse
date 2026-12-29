import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { strikes } from "../src/modules/strikes.ts";
import { techniques } from "../src/modules/poomsae-techniques.ts";
import { chapters, chapterNames } from "../src/modules/lessons.ts";
import { extra, searchSchema } from "../src/lib/navigation.ts";

test("Both portals have a separate kick and punch library with Spanish references", () => {
  for (const pages of Object.values(extra)) assert.ok(pages.includes("golpes"));
  assert.equal(searchSchema.parse({ page: "golpes" }).page, "golpes");
  const kicks = strikes.filter((t) => t.category === "Patadas");
  assert.equal(kicks.filter((t) => t.kind === "Principal").length, 28);
  assert.equal(kicks.filter((t) => t.kind === "Variante").length, 52);
  assert.equal(kicks.filter((t) => t.form).length, 9);
  assert.equal(kicks.filter((t) => t.clip).length, 52);
  assert.equal(new Set(kicks.map((t) => t.korean)).size, kicks.length);
  for (const name of [
    "Dwi-chagi",
    "Naeryeo-chagi",
    "Bandal-chagi",
    "720° Dolgae-chagi",
    "Gawi-chagi se bang",
  ])
    assert.ok(
      kicks.some((t) => t.korean === name && !t.form),
      name,
    );

  assert.equal(strikes.filter((t) => t.category === "Puñetazos").length, 11);
  assert.equal(new Set(strikes.map((t) => t.clip).filter(Boolean)).size, 63);
  for (const t of strikes) {
    assert.ok(t.instructions && t.name);
    if (t.form) assert.ok(techniques[t.form]);
    assert.equal(!!t.clip, !!t.poster);
    if (t.clip) {
      assert.ok(existsSync("public" + t.poster), t.poster);
      assert.match(t.clip, /^[a-z]+(?:-[0-9]+){1,2}$/);
    }
    if (t.category === "Patadas") {
      assert.match(t.korean, /chagi|^Jitjjiki$/);
      assert.ok(t.page >= 15 && t.page <= 29);
    } else {
      assert.ok(t.form && t.clip);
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

test("New kick media matches the catalog and has a traceable source and poster frame", () => {
  const sources = JSON.parse(
    readFileSync(new URL("./kick-sources.json", import.meta.url), "utf8"),
  );
  assert.equal(new Set(sources.map(([id]) => id)).size, 33);
  for (const [id, korean, youtubeId, start, end, posterTime] of sources) {
    assert.ok(id >= 20 && id <= 52);
    const kick = strikes.find((t) => t.clip === "patada-" + id);
    assert.equal(kick?.korean, korean);
    assert.equal(kick.poster, "/golpes/patada-" + id + ".jpg");
    assert.match(youtubeId, /^[a-zA-Z0-9_-]{11}$/);
    assert.ok(start >= 0 && start <= posterTime && posterTime < end);
  }
});
