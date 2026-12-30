import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  kickSections,
  kickFamilies,
  poomsaeKicks,
} from "../src/modules/kick-families.ts";
import { strikes } from "../src/modules/strikes.ts";
import { techniques } from "../src/modules/poomsae-techniques.ts";
import { chapters, chapterNames } from "../src/modules/lessons.ts";
import { extra, searchSchema } from "../src/lib/navigation.ts";

test("Both portals have a kicks-only library with Spanish references", () => {
  for (const pages of Object.values(extra)) assert.ok(pages.includes("golpes"));
  assert.equal(searchSchema.parse({ page: "golpes" }).page, "golpes");
  const kicks = strikes.filter((t) => t.category === "Patadas");
  assert.equal(kicks.filter((t) => t.kind === "Principal").length, 32);
  assert.equal(kicks.filter((t) => t.kind === "Variante").length, 51);
  assert.equal(kicks.filter((t) => t.form).length, 9);
  assert.equal(kicks.filter((t) => t.clip).length, 63);
  assert.equal(new Set(kicks.map((t) => t.korean)).size, kicks.length);
  for (const name of [
    "Dwi-chagi",
    "Naeryeo-chagi",
    "Pichagui",
    "720° Dolgae-chagi",
    "Gawi-chagi se bang",
  ])
    assert.ok(
      kicks.some((t) => t.korean === name && !t.form),
      name,
    );

  assert.equal(kicks.length, strikes.length);
  assert.equal(new Set(strikes.map((t) => t.clip).filter(Boolean)).size, 63);
  for (const t of strikes) {
    assert.ok(t.instructions && t.name);
    if (t.form) assert.ok(techniques[t.form]);
    assert.equal(!!t.clip, !!t.poster);
    if (t.clip) {
      assert.ok(existsSync("public" + t.poster), t.poster);
      assert.match(t.clip, /^[a-z]+(?:-[0-9]+){1,2}$/);
    }
    assert.match(t.korean, /chagi|^Jitjjiki$|^Pichagui$/);
    if (t.page === null)
      assert.ok(
        [
          "Dubal-chagi",
          "Bandae-dollyeo-chagi",
          "Momdollyeo-yeop-chagi",
        ].includes(t.korean),
      );
    else assert.ok(t.page >= 15 && t.page <= 29);
  }
});

test("All eleven punches appear once in the poomsae punch category", () => {
  const moves = Object.values(techniques).flatMap((group) => group.moves);
  const punches = moves.filter((t) => t.category === "Puñetazos");
  assert.equal(new Set(punches.map((t) => t.korean)).size, 11);
  assert.deepEqual(
    punches,
    moves.filter((t) => /(?:^|[- ])jireugi$/i.test(t.korean)),
  );
  for (const t of punches) assert.ok(t.page >= 44 && t.page <= 48);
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
  assert.equal(new Set(sources.map(([id]) => id)).size, 44);
  for (const [id, korean, youtubeId, start, end, posterTime] of sources) {
    assert.ok(id >= 20 && id <= 64);
    const kick = strikes.find((t) => t.clip === "patada-" + id);
    assert.equal(kick?.korean, korean);
    if (id >= 54) {
      assert.equal(kick.youtubeId, youtubeId);
      assert.ok(
        kick.source &&
          kick.source !== "Kukkiwon" &&
          kick.source !== "World Taekwondo",
      );
    }
    assert.equal(kick.poster, "/golpes/patada-" + id + ".jpg");
    assert.match(youtubeId, /^[a-zA-Z0-9_-]{11}$/);
    assert.ok(start >= 0 && start <= posterTime && posterTime < end);
  }
});

test("The three sections route each kick once and show only selected variations", () => {
  assert.deepEqual(
    kickSections.map((s) => s.title),
    ["Patadas fundamentales", "Patadas de combate", "Patadas avanzadas"],
  );
  for (const kick of kickFamilies.flatMap((f) => [f.main, ...f.variants]))
    assert.ok(!["Gawi-chagi", "Modum-chagi"].includes(kick.korean));
  for (const kick of kickFamilies.flatMap((f) => [f.main, ...f.variants]))
    assert.ok(kick.clip && kick.poster, kick.korean);
  assert.equal(new Set(kickFamilies.map((f) => f.id)).size, 25);
  assert.ok(kickFamilies.every((f) => f.main.kind === "Principal"));
  for (const { id, variants } of kickFamilies) {
    assert.equal(searchSchema.parse({ page: "golpes", id }).id, id);
    assert.ok(variants.length <= 3);
    assert.ok(variants.every((t) => t.kind === "Variante"));
  }
  const selected = kickFamilies.flatMap((f) => f.variants);
  assert.equal(selected.length, 11);
  assert.equal(new Set(selected).size, selected.length);
  assert.ok(
    selected.some(
      (t) => t.source === "World Taekwondo" && t.clip === "patada-53",
    ),
  );
});

test("The spinning hook kick has its own page with only the jumping variation", () => {
  const family = kickFamilies.find((f) => f.id === "dwi-huryeo-chagi");
  assert.equal(family.main.clip, "patada-12");
  assert.deepEqual(
    family.variants.map((t) => [t.korean, t.clip]),
    [["Ttwieo dwi-huryeo-chagi", "patada-49"]],
  );
});

test("Only the requested kicks with a documented lesson move to poomsae", () => {
  const visible = new Set(
    kickFamilies.flatMap((f) => [f.main, ...f.variants]).map((t) => t.korean),
  );
  assert.deepEqual(
    poomsaeKicks.map((t) => [t.korean, t.form, t.clip]),
    [
      ["Pyojeok-chagi", "taegeuk-7", "patada-4"],
      ["Ttwieo ap-chagi", "taegeuk-8", "patada-6"],
      ["Geodeup yeop-chagi", "koryo", "patada-7"],
      ["Oesanteul yeop-chagi", "ilyeo", "patada-8"],
      ["Ttwieo yeop-chagi", "ilyeo", "patada-9"],
    ],
  );
  for (const name of [
    "Pyojeok-chagi",
    "Geodeup yeop-chagi",
    "Oesanteul yeop-chagi",
    "Ieo-chagi",
    "Gongjung-jebi-chagi",
    "Dabangyang-chagi",
    "Bada-chagi",
    "360° Dwi-huryeo-chagi",
    "Apbal bada-chagi",
    "Dwitbal bada-chagi",
  ])
    assert.ok(!visible.has(name), name);
});

test("Pichagui is visible on the Bandal-chagi card and detail page", () => {
  const bandal = kickFamilies.find((f) => f.id === "bandal-chagi");
  assert.equal(bandal.main.korean, "Pichagui");
  assert.match(bandal.main.aliases, /Bandal-chagi/);
  assert.equal(bandal.main.clip, "patada-64");
  assert.equal(bandal.main.youtubeId, "6nrA83NPCA0");
});

test("Blue belt kicks have dedicated lessons and both jumping kicks reuse the poomsae clips", () => {
  for (const [name, clip] of [
    ["Dubal-chagi", 61],
    ["Bandae-dollyeo-chagi", 62],
    ["Momdollyeo-yeop-chagi", 63],
  ]) {
    const main = kickFamilies.find((f) => f.main.korean === name).main;
    assert.equal(main.clip, "patada-" + clip);
    assert.equal(main.page, null);
  }
  for (const [id, name] of [
    ["ap-chagi", "Ttwieo ap-chagi"],
    ["yeop-chagi", "Ttwieo yeop-chagi"],
  ]) {
    const shared = poomsaeKicks.find((t) => t.korean === name);
    assert.ok(
      shared && kickFamilies.find((f) => f.id === id).variants.includes(shared),
    );
  }
});
