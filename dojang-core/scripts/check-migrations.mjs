import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const { entries } = JSON.parse(
  readFileSync("migrations/meta/_journal.json", "utf8"),
);
assert.deepEqual(
  [...entries.map((e) => e.tag + ".sql"), "0003_00_history_guards.sql"].sort(),
  readdirSync("migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort(),
);
for (const [idx, entry] of entries.entries()) {
  assert.equal(idx, entry.idx);
  const prefix = entry.tag.slice(0, 4);
  const snapshot = JSON.parse(
    readFileSync("migrations/meta/" + prefix + "_snapshot.json", "utf8"),
  );
  if (idx)
    assert.equal(
      snapshot.prevId,
      JSON.parse(
        readFileSync(
          "migrations/meta/" +
            entries[idx - 1].tag.slice(0, 4) +
            "_snapshot.json",
          "utf8",
        ),
      ).id,
    );
}
console.log(entries.length + 1, "migrations in order");
