import assert from "node:assert/strict";
import { linkSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { connect } from "node:net";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { deadProxy, fence, isM2Vulkan, proveSandbox, sandboxed, within } from "../scripts/frame-sandbox.mjs";
import { middle, paired, percentile, spread, verdict } from "../scripts/frame-stats.mjs";
import { serve } from "../scripts/frames.mjs";

const seven = (n) => Array(7).fill(n), base = seven(100);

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
test("a gain of 20% is believed at once", () => {
  assert.equal(verdict(base, seven(80), base, base), "faster");
  assert.equal(verdict(seven(0.3), seven(0.24), base, base), "faster");
  assert.equal(verdict(base, [80, 80, 80, 80, 110, 110, 110], base, base), "faster");
  assert.equal(verdict(base, [80, 80, 80, 81, 110, 110, 110], base, base), "noise");
  // The middle of the pairs, not the change between the two middles.
  assert.equal(verdict([10, 20, 30, 40, 50, 60, 70], [20, 30, 40, 30, 60, 70, 80], base, base), "noise");
});
test("a small change counts only when all seven pairs agree twice", () => {
  assert.equal(verdict(base, seven(99.9), base, seven(99)), "faster");
  assert.equal(verdict(base, seven(100.1), base, seven(101)), "hold");
  assert.equal(verdict(base, seven(99), base, [99, 99, 99, 99, 99, 99, 100]), "noise");
  assert.equal(verdict(base, seven(150), base, [150, 150, 150, 150, 150, 150, 100]), "noise");
  assert.equal(verdict(base, seven(99), base, seven(101)), "noise");
  assert.equal(verdict(base, base, base, base), "noise");
});
test("a missing or broken run gives no verdict", () => {
  assert.throws(() => verdict(base, base), /7 runs/);
  assert.throws(() => verdict(base, base.slice(1), base, base), /7 runs/);
  assert.throws(() => verdict(base, base, base, seven(NaN)), /positive/);
});

const GOOD = "Sandbox Status\nLayer 1 Sandbox\tNamespace\nPID namespaces\tYes\nNetwork namespaces\tYes\nSeccomp-BPF sandbox\tYes\nSeccomp-BPF sandbox supports TSYNC\tYes\nPtrace Protection with Yama LSM (Broker)\tNo\n\nYou are adequately sandboxed.";
const CHIP = "ANGLE (Apple, Vulkan 1.4.335 (Apple M2 (G14G B0) (0x00000000)), Honeykrisp)";
test("only namespaces and seccomp together count as a sandbox", () => {
  assert.ok(sandboxed(GOOD));
  for (const [from, to] of [["Namespace", "SUID"], ["Namespace", "None"], ["PID namespaces\tYes", "PID namespaces\tNo"], ["Network namespaces\tYes", "Network namespaces\tNo"], ["Seccomp-BPF sandbox\tYes", "Seccomp-BPF sandbox\tNo"], ["are adequately", "are NOT adequately"]]) assert.ok(!sandboxed(GOOD.replace(from, to)), to);
  assert.ok(!sandboxed(""));
});
test("only the M2 through Vulkan counts as the right chip", () => {
  assert.ok(isM2Vulkan(CHIP));
  for (const chip of ["", "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)", "ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)", CHIP.replace("M2", "M1"), "ANGLE (Mesa, Vulkan 1.4 (llvmpipe), Apple M2)"]) assert.ok(!isM2Vulkan(chip), chip);
});
test("the sandbox is proved before the chip, and a bad answer stops everything", async () => {
  const pretend = (text, chip) => {
    const went = [];
    const page = { goto: async (url) => void went.push(url) };
    const wire = { send: async (_, { expression }) => ({ result: { value: expression.includes("innerText") ? text : chip } }) };
    return { went, newContext: async () => ({ newPage: async () => page, newCDPSession: async () => wire, close: async () => {} }) };
  };
  const good = pretend(GOOD, CHIP);
  assert.equal((await proveSandbox(good)).chip, CHIP);
  assert.deepEqual(good.went, ["chrome://sandbox", "about:blank"]);
  const open = pretend(GOOD.replace("are adequately", "are NOT adequately"), CHIP);
  await assert.rejects(proveSandbox(open), /sandbox isn't fully on/);
  assert.deepEqual(open.went, ["chrome://sandbox"]);
  await assert.rejects(proveSandbox(pretend(GOOD, "SwiftShader")), /Not the M2/);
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
