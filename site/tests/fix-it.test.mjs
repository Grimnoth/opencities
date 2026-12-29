import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { invitedTo } from "../src/lib/invite.ts";
import { jpegIn, linkOf, parse, TAGS } from "../src/lib/fix-it.ts";
import { clean, DAY, KEPT, LIMITS, newest, receive } from "../src/lib/fix-its.ts";
import { pageOf } from "../scripts/fix-its.mjs";

const places = new Set(["pt/lisbon"]), id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const mark = { tag: "shape", x: 500, y: 250, on: "w123", lat: 38.7, lon: -9.14 };
const report = { id: id(1), place: "pt/lisbon", eye: { lat: 38.71, lon: -9.13, y: 120.5, facing: -1.2, tilt: -0.4 }, marks: [mark], version: "" };
const jpeg = await sharp({ create: { width: 4, height: 3, channels: 3, background: "#88a" } }).jpeg().toBuffer(), picture = jpeg.toString("base64");

/** A database in memory with the same rules: all of it or none. */
function memory() {
  const docs = new Map();
  return { docs,
    async get(path) { return docs.get(path) ?? null; },
    async find(list, field, is, value, limit, most) {
      const all = [...docs].filter(([k, d]) => k.startsWith(`${list}/`) && (is === "LESS_THAN" ? d[field] < value : d[field] > value)).map(([k, data]) => ({ id: k.split("/")[1], data }));
      return (most ? all.sort((a, b) => b.data[field] - a.data[field]) : all).slice(0, limit);
    },
    async commit(writes) {
      if (writes.some((w) => ("add" in w && docs.has(w.add)) || ("drop" in w && !docs.has(w.drop)))) return null;
      return writes.flatMap((w) => { if ("add" in w) docs.set(w.add, w.data); else if ("drop" in w) docs.delete(w.drop); else { const n = (docs.get(w.count)?.n ?? 0) + w.by; docs.set(w.count, { ...docs.get(w.count), ...w.data, n }); return [n]; } return []; });
    },
  };
}
function base() { const b = { store: memory(), secret: "s", clock: 1_800_000_000_000, now: () => b.clock }; b.list = (name) => [...b.store.docs.keys()].filter((k) => k.startsWith(`${name}/`)); return b; }
const post = (body, { site = "same-origin", from = "1.2.3.4", length } = {}) => new Request("https://x.test/api/fix-its", { method: "POST", headers: { "Sec-Fetch-Site": site, "x-real-ip": from, ...(length && { "Content-Length": String(length) }) }, body: typeof body === "string" ? body : JSON.stringify(body) });
const send = (b, body, how) => receive(post(body, how), b, async () => places);

test("a card is read only when every part of it makes sense", () => {
  assert.deepEqual(parse(report, places), report);
  assert.deepEqual(parse({ ...report, note: "hello", marks: [{ ...mark, text: "hello" }] }, places), report, "words are left out");
  assert.deepEqual(parse({ ...report, version: "a".repeat(40), marks: TAGS.slice(0, 3).map((tag) => ({ ...mark, tag, on: "" })) }, places)?.marks.length, 3);
  const eye = (e) => ({ ...report, eye: { ...report.eye, ...e } }), marks = (m) => ({ ...report, marks: [{ ...mark, ...m }] });
  for (const [why, x] of Object.entries({
    nothing: null, text: "card", list: [], "a bad id": { ...report, id: "../own/secret" }, "an unknown place": { ...report, place: "pt/porto" }, "a place that is no text": { ...report, place: ["pt/lisbon"] },
    "no marks": { ...report, marks: [] }, "four marks": { ...report, marks: [mark, mark, mark, mark] }, "marks that are no list": { ...report, marks: { length: 1, 0: mark } },
    "an unknown tag": marks({ tag: "ugly" }), "half a step": marks({ x: 1.5 }), "a mark outside": marks({ y: 1001 }), "a map id with words": marks({ on: "w12 hi" }), "a spot off the Earth": marks({ lat: 91 }), "a number as text": marks({ lon: "3" }), "no number": marks({ lat: null }),
    "an eye off the Earth": eye({ lon: 181 }), "an endless height": eye({ y: Infinity }), "a wild turn": eye({ facing: 9 }), "no eye": { ...report, eye: null }, "words as the version": { ...report, version: "hello" },
  })) assert.equal(parse(x, places), null, why);
});
test("only a whole JPEG of a fair size is a picture", () => {
  // A note of 0, 1 or 2 letters moves the end of the file to each of the three ways that base64 can end.
  const noted = (n) => Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xfe, 0, 2 + n]), Buffer.alloc(n), jpeg.subarray(2)]);
  for (const n of [0, 1, 2]) {
    const whole = noted(n), text = whole.toString("base64");
    assert.equal(jpegIn(text), text, `${n} letters`);
    for (const end of [1, 2, 3, 200]) assert.equal(jpegIn(whole.subarray(0, -end).toString("base64")), null, `${n} letters without the last ${end}`);
  }
  for (const x of [undefined, 5, "", "/9j/", "/9j/4AAQSkZJRgABAQAA", "iVBORw0KGgoAAAANSUhEUgAA", `data:image/jpeg;base64,${picture}`, `${picture}"><b>`, Buffer.concat([jpeg.subarray(0, -2), Buffer.alloc(600_000), jpeg.subarray(-2)]).toString("base64")]) assert.equal(jpegIn(x), null, String(x).slice(0, 40));
});
test("a card and its picture are kept apart, and nothing says who sent it", async () => {
  const b = base();
  assert.equal(await send(b, { report, picture }), 202);
  assert.deepEqual([b.list("fixits"), b.list("fixpictures"), b.store.docs.get(`fixpictures/${id(1)}`)], [[`fixits/${id(1)}`], [`fixpictures/${id(1)}`], { picture, at: b.clock }]);
  assert.deepEqual(await newest(b.store, 5), [{ report, at: b.clock }]);
  assert.ok(!JSON.stringify([...b.store.docs]).includes("1.2.3.4"));
});
test("the same card twice is kept once and counts once", async () => {
  const b = base();
  for (let i = 0; i < LIMITS.connection + 3; i++) assert.equal(await send(b, { report, picture }), 202);
  assert.equal(b.list("fixits").length, 1);
  // Twice at the same moment, before the first is there.
  const two = { report: { ...report, id: id(2) }, picture };
  assert.deepEqual(await Promise.all([send(b, two), send(b, two)]), [202, 202]);
  for (let i = 3; i <= LIMITS.connection; i++) assert.equal(await send(b, { report: { ...report, id: id(i) }, picture }), 202);
  assert.equal(await send(b, { report: { ...report, id: id(99) }, picture }), 429);
});
test("one connection has a limit for an hour", async () => {
  const b = base(), one = (n, from) => send(b, { report: { ...report, id: id(n) }, picture }, { from });
  for (let i = 0; i < LIMITS.connection; i++) assert.equal(await one(i), 202);
  assert.equal(await one(50), 429); assert.equal(await one(51, "9.9.9.9"), 202);
  assert.equal(b.list("fixits").length, LIMITS.connection + 1);
  b.clock += 3_600_000; assert.equal(await one(50), 202);
});
test("cards sent all at once can't get past the limit", async () => {
  const b = base(), got = await Promise.all(Array.from({ length: 25 }, (_, i) => send(b, { report: { ...report, id: id(i) }, picture })));
  assert.equal(got.filter((s) => s === 202).length, LIMITS.connection);
  assert.deepEqual([b.list("fixits").length, b.list("fixpictures").length], [LIMITS.connection, LIMITS.connection]);
});
test("a yes means that the card is there for good, whatever else arrives meanwhile", async () => {
  const card = (n, from) => [{ report: { ...report, id: id(n) }, picture }, { from }];
  // The last free spot of the connection, and then of the day.
  for (const [most, from] of [[LIMITS.connection, () => "1.2.3.4"], [LIMITS.all, (n) => `10.0.${n >> 8}.${n & 255}`]]) {
    const almost = base();
    for (let i = 1; i < most; i++) await send(almost, ...card(i, from(i)));
    // No card takes more steps than this.
    const steps = 8;
    for (let other = 1; other <= steps; other++) for (let again = other; again <= steps; again++) {
      const b = base(), said = [], x = card(500, from(500));
      for (const [k, d] of almost.store.docs) b.store.docs.set(k, d);
      // Before one step of a card someone else takes the last spot, and before the same step or a later one the card itself is sent again.
      let step = 0;
      const store = Object.fromEntries(["get", "commit"].map((what) => [what, async (...asked) => {
        step++;
        if (step === other) await send(b, ...card(501, from(501)));
        if (step === again) said.push(await send(b, ...x));
        return b.store[what](...asked);
      }]));
      said.push(await send({ ...b, store }, ...x));
      assert.ok(step < steps, `a card took ${step} steps`);
      const why = `the other card before step ${other}, the same one before step ${again}: ${said}`, kept = b.list("fixits");
      if (said.includes(202)) assert.ok(b.store.docs.has(`fixits/${id(500)}`) && b.store.docs.has(`fixpictures/${id(500)}`), why);
      assert.deepEqual([kept.length, b.list("fixpictures").length], [most, most], why);
      // What was refused or came twice is counted back.
      assert.equal([...b.store.docs].filter(([k]) => k.startsWith("limits/")).reduce((sum, [, d]) => sum + d.n, 0), 2 * most, why);
    }
  }
});
test("everybody together has a limit for a day", async () => {
  const b = base(), one = (n) => send(b, { report: { ...report, id: id(n) }, picture }, { from: `10.0.${n >> 8}.${n & 255}` });
  for (let i = 0; i < LIMITS.all; i++) assert.equal(await one(i), 202);
  assert.equal(await one(1000), 429);
  b.clock += DAY; assert.equal(await one(1000), 202);
});
test("without the settings nothing is taken", async () => assert.equal(await receive(post({ report, picture }), null, async () => places), 503));
test("another site can't send a card, and nobody can send a huge one", async () => {
  const b = base();
  assert.equal(await send(b, { report, picture }, { site: "cross-site" }), 403);
  assert.equal(await send(b, { report, picture }, { length: 5_000_000 }), 403);
  assert.equal(await send(b, { report, picture, more: "x".repeat(800_000) }), 403);
  assert.equal(b.store.docs.size, 0);
});
test("a card that makes no sense is refused and counts for nothing", async () => {
  const b = base();
  for (const body of ["{", "null", { report }, { report, picture: "iVBORw0KGgoAAAANSUhEUgAA" }, { report: { ...report, place: "pt/porto" }, picture }]) assert.equal(await send(b, body), 400);
  assert.equal(b.store.docs.size, 0);
});
test("cards go after 180 days, with their pictures", async () => {
  const b = base();
  await send(b, { report, picture }); b.clock += KEPT - DAY;
  await send(b, { report: { ...report, id: id(2) }, picture });
  assert.equal(await clean(b), 0);
  b.clock += 1.1 * DAY;
  assert.equal(await clean(b), 1);
  assert.deepEqual([b.list("fixits"), b.list("fixpictures")], [[`fixits/${id(2)}`], [`fixpictures/${id(2)}`]]);
});
test("a link from a card leads to its spot, also from very high up", () => {
  const read = (link) => invitedTo(new URL(link).search), link = linkOf("https://x.test", report);
  assert.equal(new URL(link).pathname, "/lisbon");
  assert.deepEqual(read(link), { at: [38.71, -9.13], y: 120.5, facing: -1.2 });
  assert.ok(read(linkOf("https://x.test", { ...report, eye: { ...report.eye, y: 31_000 } })));
});
test("the maintainers' page shows only what the checks let through", () => {
  const page = pageOf([{ report, at: 1_800_000_000_000, picture }, { report: { ...report, id: id(2), marks: [{ ...mark, on: "" }] }, at: 1_800_000_000_000, picture: `x" onerror="alert(1)` }], "https://x.test/?a=1&b=<script>");
  assert.ok(page.includes(`src="data:image/jpeg;base64,${picture}"`) && page.includes("w123") && page.includes("Wrong shape"));
  assert.ok(!page.includes("onerror") && !page.includes("b=<script>"));
});
