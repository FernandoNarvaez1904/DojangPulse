import test from "node:test";
import assert from "node:assert/strict";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { serve } from "../src/server/services/files.ts";
test("School video playback restricts keys and supports mobile seeking", async () => {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      cf: false,
      r2Persist: false,
      modules: true,
      script: "export default {fetch(){return new Response()}}",
      r2Buckets: ["VIDEOS"],
    }),
  );
  try {
    const bucket = await mf.getR2Bucket("VIDEOS");
    const path = "poomsae/v1/taegeuk-1-161.mp4";
    await bucket.put(path, "abcdef");
    const read = (range, role = "student", key = path) =>
      serve(
        { roles: [role] },
        bucket,
        new Request("https://example.org/files/" + key, {
          headers: range ? { range } : {},
        }),
      );
    await assert.rejects(read(null, "other"));
    await assert.rejects(read(null, "student", path + "/other"));
    assert.equal(
      (await read(null, "guardian", "poomsae/v1/missing.mp4")).status,
      404,
    );
    assert.equal(await (await read(null, "admin")).text(), "abcdef");
    const probe = await read("bytes=0-1", "guardian");
    assert.equal(probe.status, 206);
    assert.equal(probe.headers.get("Content-Range"), "bytes 0-1/6");
    assert.equal(await probe.text(), "ab");
    assert.equal(await (await read("bytes=3-")).text(), "def");
    assert.equal(await (await read("bytes=-2")).text(), "ef");
    for (const invalid of [
      "bytes=6-",
      "bytes=4-2",
      "bytes=-",
      "bytes=-0",
      "bytes=1-2,4-5",
    ])
      assert.equal((await read(invalid)).status, 416);
  } finally {
    await mf.dispose();
  }
});
