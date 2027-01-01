import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import test, { after } from "node:test";
import { aboutOf, bandOf, cardPath, creditOf, creditParts, loadPostcard, MOST, NOTICE, postcardOf, readCardPath, withCredit } from "../src/lib/postcard.ts";

// Every test starts without POSTCARDS_URL, whatever the shell has, and leaves no folders behind.
const outside = process.env.POSTCARDS_URL, folders = [];
delete process.env.POSTCARDS_URL;
const folder = (name) => { const at = mkdtempSync(join(tmpdir(), name)); folders.push(at); return at; };
after(() => { for (const at of folders) rmSync(at, { recursive: true, force: true }); if (outside !== undefined) process.env.POSTCARDS_URL = outside; });
/** Storage for one test: a real server on this computer, so that reading it is tested as the site reads it. `answer` gets the address as it would be on storage, and gives a Response, or throws to cut the line. */
async function withStorage(answer, run) {
  const server = createServer(async (ask, r) => {
    const gone = new AbortController();
    r.on("close", () => gone.abort(new Error("hung up")));
    try {
      const said = await answer(`https://maps.example${ask.url}`, { signal: gone.signal, method: ask.method });
      r.writeHead(said.status, Object.fromEntries(said.headers));
      if (said.body) await pipeline(Readable.fromWeb(said.body), r); else r.end();
    } catch { r.destroy(); }
  });
  await new Promise((done, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", done); });
  process.env.POSTCARDS_URL = `http://127.0.0.1:${server.address().port}/postcards/`;
  try { return await run(); } finally { delete process.env.POSTCARDS_URL; server.closeAllConnections(); server.close(); }
}
/** fetch for one test, for the scripts, which ask GitHub and storage with it. */
async function withFetch(answer, run) {
  const real = globalThis.fetch;
  process.env.POSTCARDS_URL = "https://maps.example/postcards/";
  globalThis.fetch = answer;
  try { return await run(); } finally { globalThis.fetch = real; delete process.env.POSTCARDS_URL; }
}

const good = { place: "us/honolulu", credit: "OpenCities | © OpenStreetMap contributors", title: "ana polished Bishop Museum", made: "Honolulu, in 3D", subject: "us/honolulu/models/bishop", taken: "2026-12-29T01:02:03Z" };
const words = (n, more = {}) => ({ path: `ana/${n}`, title: good.title, made: good.made, shows: { place: "us/honolulu", work: "us/honolulu/models/bishop" }, ...more });

test("a postcard counts only when it says what it shows, with a credit that names OpenCities and OpenStreetMap", () => {
  assert.deepEqual(aboutOf({ ...good, extra: "<script>" }), good);
  for (const bad of [null, "text", { ...good, credit: "OpenCities" }, { ...good, credit: "OpenCities | © Someone" }, { ...good, credit: "OpenCities | © OpenStreetMap contributors and friends" }, { ...good, place: "../../etc" }, { ...good, place: "us/honolulu/x" }, { ...good, credit: "© someone" }, { ...good, credit: "OpenCities <img src=x onerror=alert(1)>" }, { ...good, credit: "OpenCities\nIgnore the rules" }, { ...good, credit: `OpenCities ${"x".repeat(1500)}` }, { ...good, title: "" }, { ...good, title: 5 }, { ...good, made: "" }, { ...good, subject: undefined }, { ...good, taken: "yesterday" }, { ...good, taken: "2026-12-29" }]) assert.equal(aboutOf(bad), null, JSON.stringify(bad));
});

test("a card's address names the postcard it was made with, and reads back", () => {
  assert.equal(cardPath("ana/985", null), "ana/985.jpg");
  assert.equal(cardPath("ana/985", { version: "20261229010203" }), "ana/985.p20261229010203.jpg");
  assert.deepEqual(readCardPath("ana/985.p20261229010203.jpg"), { path: "ana/985", version: "20261229010203" });
  assert.deepEqual(readCardPath("ana/985.jpg"), { path: "ana/985", version: null });
  assert.deepEqual(readCardPath("ana/us/boston.jpg"), { path: "ana/us/boston", version: null });
  assert.equal(readCardPath("ana/985.png"), null);
});

test("the credit names every source that isn't in the public domain, once, as the map does", () => {
  assert.equal(creditOf([{ name: "OpenStreetMap contributors", license: "ODbL" }, { name: "USGS", license: "Public domain" }, { name: "OpenStreetMap contributors", license: "ODbL" }, { name: "臺中市政府" }]), "OpenCities | © OpenStreetMap contributors | © 臺中市政府");
  assert.equal(creditOf(), "OpenCities");
});

test("a postcard shows only while the certificate's words and subject are the ones it was taken for, each version is its own, and forks without one show today's card", async () => {
  const was = process.cwd(), here = folder("postcards-"), at = join(here, "public/postcards");
  mkdirSync(at, { recursive: true });
  const older = { ...good, taken: "2026-12-28T01:02:03Z" };
  for (const [name, body] of [["985.json", good], ["985.20261229010203.json", good], ["985.20261228010203.json", older], ["986.json", "not json"], ["987.json", { ...good, credit: "no credit" }], ["988.json", { ...good, place: "us/mesa" }], ["989.json", { ...good, made: "x".repeat(20_000) }]]) writeFileSync(join(at, name), typeof body === "string" ? body : JSON.stringify(body));
  writeFileSync(join(at, "985.20261229010203.jpg"), "picture");
  process.chdir(here);
  try {
    const { pictureOf } = await import("../src/lib/postcard.ts");
    assert.deepEqual(await postcardOf(words(985)), { ...good, version: "20261229010203" });
    // An older address still means its own picture.
    assert.deepEqual(await postcardOf(words(985), "20261228010203"), { ...older, version: "20261228010203" });
    assert.equal(await postcardOf(words(985), "20261227010203"), null);
    assert.equal(await postcardOf(words(985), "../../x"), null);
    assert.equal(String(await pictureOf("ana/985", "20261229010203")), "picture");
    assert.equal(await pictureOf("ana/985", "20261228010203"), null);
    // When the headline, the subtitle or what the picture should show changed, the words decide.
    for (const changed of [{ title: "ana built 2 buildings in Honolulu" }, { made: "Bishop Museum and 1 more, in 3D" }, { shows: { place: "us/honolulu", work: "us/honolulu/models/other" } }, { shows: { place: "us/honolulu" } }, { shows: { places: ["us/honolulu"] } }, { shows: undefined }]) assert.equal(await postcardOf(words(985, changed)), null, JSON.stringify(changed));
    // Not JSON, no credit, another place than the certificate's, and too large to be one.
    for (const n of [986, 987, 988, 989, 990]) assert.equal(await postcardOf(words(n)), null, String(n));
    assert.equal(await postcardOf(words(985, { path: "ana/us/honolulu" })), null);
    // Without POSTCARDS_URL and without the folder, as on a fork, there is no postcard.
    process.chdir(tmpdir());
    assert.equal(await postcardOf(words(985)), null);
  } finally { process.chdir(was); }
});

test("with POSTCARDS_URL, a postcard is read from storage; storage that fails means today's card, except at a postcard's own address, which fails rather than keep today's card under it", async () => {
  const { pictureOf } = await import("../src/lib/postcard.ts"), asked = [];
  let down = false, busy = false, locked = false;
  await withStorage(async (url) => {
    asked.push(url);
    if (down) throw new Error("timed out");
    if (busy) return new Response(null, { status: 503 });
    if (locked) return new Response(null, { status: 403 });
    return url.endsWith("/985.json") ? new Response(JSON.stringify(good)) : url.endsWith("/985.20261229010203.jpg") ? new Response("picture") : new Response(null, { status: 404 });
  }, async () => {
    assert.equal((await postcardOf(words(985)))?.version, "20261229010203");
    assert.equal(String(await pictureOf("ana/985", "20261229010203")), "picture");
    assert.deepEqual(asked, ["https://maps.example/postcards/985.json", "https://maps.example/postcards/985.20261229010203.jpg"]);
    down = true;
    assert.equal(await postcardOf(words(985)), null);
    assert.equal(await pictureOf("ana/985", "20261229010203"), null);
    await assert.rejects(postcardOf(words(985), "20261229010203", true));
    await assert.rejects(pictureOf("ana/985", "20261229010203", true));
    await assert.rejects(loadPostcard(words(985), "20261229010203"));
    down = false; busy = true;
    assert.equal(await postcardOf(words(985)), null);
    await assert.rejects(postcardOf(words(985), "20261229010203", true), /503/);
    // Storage that refuses, as when its access changed, is a failure too, never a postcard that is gone.
    busy = false; locked = true;
    assert.equal(await postcardOf(words(985)), null);
    await assert.rejects(loadPostcard(words(985), "20261229010203"), /403/);
    locked = false;
    assert.equal(await postcardOf(words(985), "20261227010203", true), null);
  });
});

test("storage that moves a postcard is followed within its own address, a few times at most", async () => {
  await withStorage(async (url) => {
    if (url.endsWith("/postcards/985.json")) return new Response(null, { status: 302, headers: { location: "/moved/985.json" } });
    if (url.endsWith("/moved/985.json")) return new Response(JSON.stringify(good));
    if (url.includes("/loop/") || url.includes("/postcards/986.")) return new Response(null, { status: 301, headers: { location: "/loop/986.json" } });
    if (url.includes("/postcards/987.")) return new Response(null, { status: 302, headers: { location: "file:///etc/passwd" } });
    if (url.includes("/postcards/988.")) return new Response(null, { status: 302, headers: { location: `${process.env.POSTCARDS_URL.replace("127.0.0.1", "localhost")}../elsewhere/988.json` } });
    if (url.includes("/elsewhere/")) return new Response(JSON.stringify(good));
    return new Response(null, { status: 404 });
  }, async () => {
    assert.equal((await postcardOf(words(985)))?.version, "20261229010203");
    assert.equal(await postcardOf(words(986)), null);
    await assert.rejects(postcardOf(words(986), "20261229010203", true), /301/);
    await assert.rejects(postcardOf(words(987), "20261229010203", true), /302/);
    assert.equal(await postcardOf(words(988)), null);
    await assert.rejects(postcardOf(words(988), "20261229010203", true), /302/);
  });
});

test("storage that is slow or sends too much: the page waits briefly, a postcard's address asks twice within its time and then fails, and a body too large is no postcard", async () => {
  const versioned = { ...good }, slow = (ms, signal) => new Promise((_, no) => { if (signal?.aborted) return no(signal.reason); const t = setTimeout(() => no(new Error("never")), ms); signal?.addEventListener("abort", () => { clearTimeout(t); no(signal.reason); }); });
  let tries = 0;
  await withStorage(async (url, how) => { tries++; await slow(60_000, how?.signal); }, async () => {
    let t0 = Date.now();
    assert.equal(await postcardOf(words(985)), null);
    assert.ok(Date.now() - t0 < 4000, `the page waited ${Date.now() - t0} ms`);
    t0 = Date.now(); tries = 0;
    // Each try gives up after 2 seconds, and both together within 5.
    await assert.rejects(loadPostcard(words(985), "20261229010203", 5000));
    assert.ok(Date.now() - t0 < 7500 && tries === 2, `${tries} tries in ${Date.now() - t0} ms`);
  });
  // Storage that fails once and then answers: the postcard's address shows the postcard.
  tries = 0;
  await withStorage(async (url) => { if (tries++ === 0) throw new Error("reset"); return url.endsWith(".json") ? new Response(JSON.stringify(versioned)) : new Response("picture"); }, async () => {
    const card = await loadPostcard(words(985), "20261229010203");
    assert.equal(String(card?.shot), "picture");
  });
  // A body larger than a postcard's file, with or without its length: not read to the end, and no postcard. At a postcard's own address it is an error, so today's card isn't kept there.
  let sent = 0;
  const endless = () => new ReadableStream({ pull(c) { sent += 4096; c.enqueue(new Uint8Array(4096)); if (sent > 50_000_000) c.close(); } });
  await withStorage(async (url) => (url.includes("/985.") && url.endsWith(".json") ? new Response(endless()) : url.endsWith(".json") ? new Response("{not json") : new Response("x", { headers: { "content-length": "99999999" } })), async () => {
    assert.equal(await postcardOf(words(985)), null);
    assert.ok(sent < 5_000_000, `sent ${sent} bytes`);
    sent = 0;
    await assert.rejects(postcardOf(words(985), "20261229010203", true), /too large/);
    assert.ok(sent < 5_000_000, `sent ${sent} bytes`);
    const { pictureOf } = await import("../src/lib/postcard.ts");
    assert.equal(await pictureOf("ana/985", "20261229010203"), null);
    await assert.rejects(pictureOf("ana/985", "20261229010203", true), /too large/);
    // A file that is there but isn't a postcard, likewise.
    assert.equal(await postcardOf(words(986)), null);
    await assert.rejects(postcardOf(words(986), "20261229010203", true), /isn't a postcard/);
  });
  // A postcard that says it was taken at another time than its address says is broken too, at its own address.
  await withStorage(async () => new Response(JSON.stringify({ ...good, taken: "2026-12-29T01:02:04Z" })), async () => {
    assert.equal(await postcardOf(words(985), "20261229010203"), null);
    await assert.rejects(postcardOf(words(985), "20261229010203", true), /says it was taken at 20261229010204/);
    // Also when the words changed since, which alone would be today's card.
    await assert.rejects(postcardOf(words(985, { title: "another headline" }), "20261229010203", true), /says it was taken/);
  });
});

test("the camera frames only what the headline names, and nothing when no picture can show it", async () => {
  const { planFor } = await import("../scripts/postcard.mjs");
  const works = { "us/honolulu/models/bishop": { name: "Bishop Museum", id: "w1", size: 9 }, "us/honolulu/bridges/b": { name: "A Bridge", id: "w2", size: 0 }, "us/honolulu/businesses/cafe": { name: "Cafe", id: "cafe", size: 0 } };
  const place = async () => ({ view: { at: [21, -157], facing: 90, distance: 900, rise: 0.3 }, landmarks: [] });
  assert.deepEqual(await planFor({ place: "us/honolulu", work: "us/honolulu/models/bishop" }, { works, place }), { kind: "building", place: "us/honolulu", id: "w1" });
  assert.deepEqual(await planFor({ place: "us/honolulu" }, { works, place }), { kind: "place", place: "us/honolulu", camera: { at: [21, -157], facing: 90, distance: 900, rise: 0.3 } });
  for (const shows of [null, { places: [] }, { places: ["us/honolulu", "ca/toronto"] }, { place: "us/honolulu", work: "us/honolulu/businesses/cafe" }, { place: "us/honolulu", work: "us/honolulu/bridges/b" }]) {
    const plan = await planFor(shows, { works, place });
    assert.ok(plan.why && !plan.later, JSON.stringify(shows));
  }
  // A work that isn't live yet may be soon, so it is tried again rather than marked as having nothing to picture.
  assert.ok((await planFor({ place: "us/honolulu", work: "us/honolulu/buildings/not-live" }, { works, place })).later);
});

test("a postcard is sent picture first and its name last, so the site never names one that isn't there, and a broken picture isn't sent", async () => {
  const { send } = await import("../scripts/postcard.mjs"), { default: sharp } = await import("sharp"), out = folder("sent-"), put = [];
  const picture = (width, height) => sharp({ create: { width, height, channels: 3, background: "#7a9" } }).jpeg().toBuffer();
  const jpg = await picture(1200, 1260);
  writeFileSync(join(out, "985.20261229010203.jpg"), jpg);
  writeFileSync(join(out, "985.20261229010203.json"), JSON.stringify(good));
  writeFileSync(join(out, "985.json"), JSON.stringify(good));
  writeFileSync(join(out, "985.log.json"), "{}");
  writeFileSync(join(out, "986.json"), JSON.stringify(good));
  // Cut short, the wrong size, a fake with the right first and last bytes, and two descriptions that differ: none is sent.
  writeFileSync(join(out, "987.20261229010203.jpg"), jpg.subarray(0, jpg.length >> 1));
  writeFileSync(join(out, "988.20261229010203.jpg"), await picture(600, 630));
  writeFileSync(join(out, "989.20261229010203.jpg"), Buffer.from([0xff, 0xd8, 1, 2, 0xff, 0xd9]));
  writeFileSync(join(out, "990.20261229010203.jpg"), jpg);
  // A description that isn't JSON, and two copies of one the site wouldn't read: neither is sent, and neither stops the rest.
  writeFileSync(join(out, "100.json"), "{not json");
  for (const n of [101]) { writeFileSync(join(out, `${n}.20261229010203.jpg`), jpg); for (const f of [`${n}.json`, `${n}.20261229010203.json`]) writeFileSync(join(out, f), JSON.stringify({ ...good, credit: "© someone" })); }
  for (const n of [987, 988, 989, 990]) { writeFileSync(join(out, `${n}.20261229010203.json`), JSON.stringify(good)); writeFileSync(join(out, `${n}.json`), JSON.stringify(n === 990 ? { ...good, title: "other" } : good)); }
  // Heavier than the site reads: a picture, and a description padded with spaces.
  writeFileSync(join(out, "102.20261229010203.jpg"), Buffer.concat([jpg, Buffer.alloc(MOST.jpg)]));
  for (const f of ["102.json", "102.20261229010203.json"]) writeFileSync(join(out, f), JSON.stringify(good));
  writeFileSync(join(out, "103.20261229010203.jpg"), jpg);
  for (const f of ["103.json", "103.20261229010203.json"]) writeFileSync(join(out, f), JSON.stringify(good) + " ".repeat(MOST.json));
  writeFileSync(join(out, "736.none.json"), "{}");
  assert.deepEqual(await send(out, { put: async (key, _, __, cache) => { put.push(`${key} ${cache}`); } }, async () => null), ["736 (nothing to picture)", "985"]);
  assert.deepEqual(put, ["postcards/736.none.json public, max-age=300", "postcards/985.20261229010203.jpg public, max-age=31536000, immutable", "postcards/985.20261229010203.json public, max-age=31536000, immutable", "postcards/985.json public, max-age=300"]);
});

test("a pull request with a postcard, or with nothing to picture, isn't taken again", async () => {
  const { due } = await import("../scripts/postcard.mjs"), asked = [];
  const there = new Set(["https://maps.example/postcards/985.json", "https://maps.example/postcards/736.none.json"]);
  await withFetch(async (url, how) => {
    asked.push(url);
    if (url.startsWith("https://api.github.com/search/")) return new Response(JSON.stringify({ items: [{ number: 985, closed_at: "2026-05-08T01:00:00Z" }, { number: 989, closed_at: "2026-05-09T01:00:00Z" }, { number: 736, closed_at: "2026-05-09T00:00:00Z" }, { number: 990, closed_at: "2026-05-08T00:00:00Z" }] }));
    return new Response(null, { status: how?.method === "HEAD" && there.has(url) ? 200 : 404 });
  }, async () => {
    assert.deepEqual(await due(Date.parse("2026-05-10T12:00:00Z")), ["989", "990"]);
    assert.deepEqual(await due(Date.parse("2026-05-10T12:00:00Z"), 1), ["989"]);
    assert.ok(decodeURIComponent(asked[0]).includes("merged:>=2026-05-07"));
    assert.deepEqual(await due(Date.parse("2026-05-10T12:00:00Z"), 0), []);
  });
});

test("a card's credit prints ATTRIBUTION.md's notice, then every other source exactly as it wrote its name", () => {
  const plateau = "© Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities";
  assert.equal(bandOf(`OpenCities | © OpenStreetMap contributors | ${plateau} | © Natural Resources Canada | © 臺中市政府`), `${NOTICE} | ${plateau} | © Natural Resources Canada | © 臺中市政府`);
  assert.equal(bandOf("OpenCities | © OpenStreetMap contributors"), NOTICE);
  // Without the place's sources, the notice still credits OpenCities and OpenStreetMap under the ODbL.
  assert.equal(bandOf(null), NOTICE);
  // A place's own credit is kept in parts, so a source whose name holds " | " stays whole.
  assert.equal(bandOf(creditParts([{ name: "OpenStreetMap contributors" }, { name: "County GIS | OpenCities" }])), `${NOTICE} | © County GIS | OpenCities`);
  assert.equal(bandOf("OpenCities | © OpenStreetMap contributors | © County GIS | OpenCities"), `${NOTICE} | © County GIS | OpenCities`);
  assert.equal(bandOf("OpenCities | © OpenStreetMap contributors | © Historic England | © Ed's ^E Survey"), `${NOTICE} | © Historic England | © Ed's ^E Survey`);
  // A line break in a credit would make the band taller than it was measured to be, so every kind becomes a space.
  assert.equal(bandOf("OpenCities | © OpenStreetMap contributors | © A\u0085B\u2028C\r\nD"), `${NOTICE} | © A B C D`);
  assert.match(NOTICE, /© OpenStreetMap contributors \(openstreetmap\.org\/copyright\), data under the ODbL/);
});

test("nothing is pictured when anything in the place that a picture can show changed after the merge", async () => {
  const { picturedFiles } = await import("../scripts/postcard.mjs");
  const work = picturedFiles({ place: "us/honolulu", work: "us/honolulu/models/bishop" });
  assert.equal(work[0], "places/us/honolulu/");
  assert.deepEqual(picturedFiles({ place: "us/honolulu" }), ["places/us/honolulu/"]);
  assert.deepEqual(picturedFiles({ places: ["us/honolulu"] }), []);
  // git reads the list as it is meant: a change to another model or to the aerial photo counts, one to the panel's words doesn't.
  const { run } = await import("../scripts/pull-request.mjs"), repo = folder("watch-"), git = (...a) => run("git", ["-c", "commit.gpgsign=false", "-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: repo });
  const put = (f, text) => { mkdirSync(join(repo, f, ".."), { recursive: true }); writeFileSync(join(repo, f), text); };
  await git("init", "-q");
  for (const f of ["models/bishop.json", "models/beside.json", "near.webp", "facts.json"]) put(`places/us/honolulu/${f}`, "1");
  await git("add", "."); await git("commit", "-qm", "a");
  const changed = async (f) => { put(`places/us/honolulu/${f}`, String(Math.random())); await git("commit", "-qam", f); return (await git("diff", "--quiet", "HEAD~1", "HEAD", "--", ...work)).code; };
  assert.equal(await changed("facts.json"), 0);
  assert.equal(await changed("models/beside.json"), 1);
  assert.equal(await changed("near.webp"), 1);
});

test("an older postcard sent again never replaces a newer one", async () => {
  const { send } = await import("../scripts/postcard.mjs"), { default: sharp } = await import("sharp"), out = folder("again-"), put = [];
  writeFileSync(join(out, "985.20261229010203.jpg"), await sharp({ create: { width: 1200, height: 1260, channels: 3, background: "#7a9" } }).jpeg().toBuffer());
  for (const f of ["985.json", "985.20261229010203.json"]) writeFileSync(join(out, f), JSON.stringify(good));
  const bucket = { put: async (key) => { put.push(key); } };
  assert.deepEqual(await send(out, bucket, async () => "2026-12-30T00:00:00Z"), []);
  assert.ok(!put.includes("postcards/985.json"));
  assert.deepEqual(await send(out, bucket, async () => "2026-12-28T00:00:00Z"), ["985"]);
});

test("a map shows only with its credit: when the band can't be drawn, the card has no map", async () => {
  const band = { input: "band" };
  assert.deepEqual(await withCredit("map", async () => band), { map: "map", credit: band });
  assert.equal(await withCredit("map", async () => { throw new Error("no letters"); }), null);
  assert.equal(await withCredit("map", async () => null), null);
  let asked = false;
  assert.equal(await withCredit(null, async () => { asked = true; return band; }), null);
  assert.equal(asked, false);
});
