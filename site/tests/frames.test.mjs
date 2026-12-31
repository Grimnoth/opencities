import assert from "node:assert/strict";
import { linkSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { connect } from "node:net";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { deadProxy, fence, within } from "../scripts/frame-sandbox.mjs";
import { middle, paired, percentile, slower, spread } from "../scripts/frame-stats.mjs";
import { serve } from "../scripts/frames.mjs";

test("percentiles and spread don't depend on the order of the runs", () => {
  const list = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.deepEqual([percentile(list, 0.5), percentile(list, 0.95), percentile(list, 1)], [51, 96, 100]);
  assert.equal(middle([9, 1, 5]), 5);
  assert.equal(spread([12, 8, 10]), 0.4);
});
test("each run is compared with its own partner", () => {
  assert.deepEqual(paired([10, 20], [5, 30]), [-0.5, 0.5]);
  assert.throws(() => paired([1, 2], [1]), /same number/);
  for (const bad of [0, -1, NaN, Infinity, "5"]) assert.throws(() => paired([1], [bad]), /positive/);
});
test("slower means by a tenth, by a millisecond, and in four of five pairs", () => {
  const five = (n) => Array(5).fill(n), base = five(20);
  assert.ok(slower(base, five(23)));
  assert.ok(slower(base, [23, 23, 19, 23, 23]));
  assert.ok(!slower(base, [23, 23, 19, 19, 23]), "too few pairs agree");
  assert.ok(!slower(base, five(21.9)), "less than a tenth");
  assert.ok(!slower(five(5), five(5.9)), "less than a millisecond");
  assert.ok(!slower(base, five(15)));
});

test("everything but our own ports goes to a proxy that hangs up", async () => {
  const flags = fence(9000, [9001, 9002]);
  assert.ok(flags.includes("--proxy-server=http://127.0.0.1:9000"));
  assert.ok(flags.includes("--proxy-bypass-list=<-loopback>;127.0.0.1:9001;127.0.0.1:9002"));
  const proxy = await deadProxy();
  try {
    const said = await new Promise((done) => {
      let text = ""; const socket = connect(proxy.address().port, "127.0.0.1", () => socket.write("CONNECT example.com:443 HTTP/1.1\r\n\r\n"));
      socket.on("data", (d) => { text += d; }).on("error", () => {}).on("close", () => done(text));
    });
    assert.equal(said, "");
  } finally { proxy.close(); }
});
test("waiting ends", async () => {
  await assert.rejects(within(new Promise(() => {}), 10, "A visit"), /A visit took longer/);
  assert.equal(await within(Promise.resolve(5), 1000, "x"), 5);
});

test("only plain files in site/public are served", async () => {
  const cache = fileURLToPath(new URL("../../.cache/", import.meta.url));
  mkdirSync(cache, { recursive: true });
  const root = mkdtempSync(join(cache, "frames-test-")), open = join(root, "site/public");
  let server;
  try {
    mkdirSync(join(open, "places/fr/paris"), { recursive: true });
    mkdirSync(join(root, "private"));
    writeFileSync(join(root, "private/secret.txt"), "secret");
    writeFileSync(join(open, "a b.bin"), "plain");
    writeFileSync(join(open, "twice.bin"), "two names");
    writeFileSync(join(open, "places/fr/paris/place.json"), '{"name":"Paris","beside":[1]}');
    writeFileSync(join(open, "places/place.json"), "not json");
    linkSync(join(open, "twice.bin"), join(open, "hard.bin"));
    symlinkSync(join(root, "private/secret.txt"), join(open, "link.txt"));
    symlinkSync(join(root, "private"), join(open, "folder"));
    server = await serve(root);
    const { port } = server.address();
    // Not fetch, which tidies an address before it sends it.
    const ask = (path, { method = "GET", headers } = {}) => new Promise((done, fail) => request({ port, host: "127.0.0.1", path, method, headers, agent: false }, (r) => {
      const parts = []; r.on("data", (d) => parts.push(d)).on("end", () => done({ status: r.statusCode, headers: r.headers, body: Buffer.concat(parts) }));
    }).on("error", fail).end());
    const status = async (...a) => (await ask(...a)).status;

    assert.equal(String((await ask("/a%20b.bin?v=1")).body), "plain");
    assert.equal(await status("/blank.html"), 200);
    const place = await ask("/places/fr/paris/place.json");
    assert.equal(place.headers["content-encoding"], "gzip");
    assert.deepEqual(JSON.parse(gunzipSync(place.body)), { name: "Paris" });

    for (const path of ["/link.txt", "/folder/secret.txt", "/hard.bin", "/twice.bin", "/places", "/", "/missing", "/avatars/a.glb", "/places/place.json", "/a%20b.bin/"]) assert.equal(await status(path), 404, path);
    for (const path of ["/../../private/secret.txt", "/%2e%2e/%2e%2e/private/secret.txt", "/..%2f..%2fprivate/secret.txt", "/%", "/%ff", "/a%00b", "/..%5cx", "//example.com/a", "http://example.com/a"]) assert.equal(await status(path), 400, path);
    assert.equal(await status(`/${"a".repeat(3000)}`), 414);
    assert.equal(await status("/a%20b.bin", { method: "POST" }), 405);
    assert.equal(await status("/a%20b.bin", { headers: { "service-worker": "script" } }), 403);
    await assert.rejects(ask("/a%20b.bin", { headers: { connection: "Upgrade", upgrade: "websocket" } }));
    assert.equal(await status("/a%20b.bin"), 200);
  } finally {
    server?.close(); server?.closeAllConnections();
    rmSync(root, { recursive: true, force: true });
  }
});
