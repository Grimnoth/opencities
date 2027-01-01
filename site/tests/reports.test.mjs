import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DAY, HOUR } from "../src/lib/limits.ts";
import { FITS, NOTE, parse, spotId, spotIn, TAGS } from "../src/lib/report.ts";
import { clean, KEPT, LIMITS, newest, receive, reported, wrong } from "../src/lib/reports.ts";
import { linesOf } from "../scripts/reports.mjs";

const places = new Set(["pt/lisbon"]), id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const report = { id: id(1), place: "pt/lisbon", on: "w123", tags: ["shape", "name"], version: "" };

/** A database in memory with the same rules: all of it or none. */
function base() {
  const docs = new Map(), b = { docs, secret: "s", clock: 1_800_000_000_000, now: () => b.clock, list: () => [...docs.keys()].filter((k) => k.startsWith("reports/")) };
  b.store = {
    async get(path) { return docs.get(path) ?? null; },
    async find(list, field, is, value, limit, most) {
      const all = [...docs].filter(([k, d]) => k.startsWith(`${list}/`) && (is === "EQUAL" ? d[field] === value : is === "LESS_THAN" ? d[field] < value : d[field] > value)).map(([k, data]) => ({ id: k.split("/")[1], data }));
      return (most ? all.sort((x, y) => y.data[field] - x.data[field]) : all).slice(0, limit);
    },
    async commit(writes) {
      if (writes.some((w) => ("add" in w && docs.has(w.add)) || ("drop" in w && !docs.has(w.drop)))) return null;
      return writes.flatMap((w) => { if ("add" in w) docs.set(w.add, w.data); else if ("drop" in w) docs.delete(w.drop); else { const n = (docs.get(w.count)?.n ?? 0) + w.by; docs.set(w.count, { ...docs.get(w.count), ...w.data, n }); return [n]; } return []; });
    },
  };
  return b;
}
const send = (b, body, { site = "same-origin", from = "1.2.3.4" } = {}) => receive(new Request("https://x.test/api/reports", { method: "POST", headers: { "Sec-Fetch-Site": site, "x-real-ip": from }, body: typeof body === "string" ? body : JSON.stringify(body) }), b, async () => places);
/** The nth report, each about a building of its own. */
const nth = (n) => ({ ...report, id: id(n), on: `w${n}` });

test("a report is read only when every part of it makes sense", () => {
  assert.deepEqual(parse({ ...report, note: "hello" }, places), report, "words are left out without Something else");
  assert.deepEqual(parse({ ...report, tags: ["name", "shape", "name"] }, places), report, "a tag counts once");
  assert.deepEqual(parse({ ...report, tags: [...FITS.building], version: "a".repeat(40) }, places)?.tags, [...FITS.building]);
  for (const [why, x] of Object.entries({ nothing: null, text: "hi", "a bad id": { ...report, id: "../own/secret" }, "an unknown place": { ...report, place: "pt/porto" }, "a map id with words": { ...report, on: "w12 hi" }, "no building": { ...report, on: "" }, "no tags": { ...report, tags: [] }, "an unknown tag": { ...report, tags: ["shape", "ugly"] }, "tags as text": { ...report, tags: "shape" }, "too many tags": { ...report, tags: Array(8).fill("shape") }, "words as the version": { ...report, version: "hello" } })) assert.equal(parse(x, places), null, why);
});
test("anything on the map can be reported, with words, by its kind and its spot", () => {
  for (const [kind, tags] of Object.entries(FITS)) {
    const on = spotId(kind, [38.7139123, -9.1394]), sent = { ...report, on, tags: ["other"], note: "It floats" };
    assert.deepEqual(parse(sent, places), sent, kind);
    assert.deepEqual(parse({ ...report, on, tags: [...tags] }, places)?.tags, TAGS.filter((t) => tags.includes(t)), kind);
  }
  assert.equal(spotId("tree", [38.7139123, -9.1394]), "tree@38.71391,-9.13940");
  assert.deepEqual(spotIn("tree@38.71391,-9.13940"), { kind: "tree", at: [38.71391, -9.1394] });
  for (const on of ["cat@38.71391,-9.13940", "tree@98.71391,-9.13940", "tree@38.7,-9.1", "tree@38.71391,-9.13940 hi", "constructor@38.71391,-9.13940"]) assert.equal(parse({ ...report, on, tags: ["other"] }, places), null, on);
  assert.equal(parse({ ...report, on: "tree@38.71391,-9.13940", tags: ["name"] }, places), null, "a tree has no name to get wrong");
});
test("a report is kept once, and nothing says who sent it", async () => {
  const b = base();
  assert.deepEqual(await Promise.all([send(b, report), send(b, report)]), [202, 202]);
  assert.equal(await send(b, report), 202);
  assert.deepEqual(await newest(b.store, 5), [{ report, at: b.clock }]);
  assert.ok(!JSON.stringify([...b.docs]).includes("1.2.3.4"));
  for (let i = 2; i <= LIMITS.hour; i++) assert.equal(await send(b, nth(i)), 202, "it counted once");
  assert.equal(await send(b, nth(99)), 429);
});
test("other sites, long texts and nonsense are refused, and without a database nothing is taken", async () => {
  const b = base();
  assert.equal(await send(b, report, { site: "cross-site" }), 403);
  assert.equal(await send(b, { ...report, note: "x".repeat(2000) }), 403);
  assert.equal(await send(b, "{"), 400);
  assert.equal(await send(null, report), 503);
  assert.equal(b.docs.size, 0);
});
test("one connection has a limit for an hour and a day, also when all come at once", async () => {
  const b = base();
  b.clock = Math.ceil(b.clock / DAY) * DAY;
  const got = await Promise.all(Array.from({ length: 25 }, (_, i) => send(b, nth(i))));
  assert.ok(got.filter((s) => s === 202).length <= LIMITS.hour); assert.equal(b.list().length, got.filter((s) => s === 202).length);
  let n = 100;
  for (let h = 1; h < 8; h++) { b.clock += HOUR; for (let i = 0; i < LIMITS.hour; i++) await send(b, nth(n++)); }
  assert.equal(b.list().length, LIMITS.day);
  assert.equal(await send(b, nth(998), { from: "9.9.9.9" }), 202, "others go on");
  b.clock += DAY; assert.equal(await send(b, nth(999)), 202);
});
test("everybody together has a limit for a day, and whoever is refused uses up nothing", async () => {
  const b = base();
  for (let i = 0; i < LIMITS.all; i++) assert.equal(await send(b, nth(i), { from: `c${i % 60}` }), 202);
  assert.equal(await send(b, nth(900), { from: "new" }), 429);
  assert.equal([...b.docs.values()].filter((d) => d.n > 0).reduce((sum, d) => sum + d.n, 0), LIMITS.all * 3);
});
test("reports go after 180 days", async () => {
  const b = base(); await send(b, report); b.clock += KEPT; assert.equal(await clean(b), 0); b.clock += 1; assert.equal(await clean(b), 1); assert.equal(b.list().length, 0);
});
test("maintainers read one line for each building, the most reported first", () => {
  const at = Date.UTC(2026, 11, 29), one = (n, on, tags) => ({ report: { ...nth(n), on, tags }, at });
  assert.deepEqual(linesOf([one(1, "w5", ["name"]), one(2, "w9", ["shape"]), one(3, "w9", ["place", "shape"])], "https://x.test"), ["2  shape x2, place  2026-12-29  https://x.test/lisbon?building=w9", "1  name  2026-12-29  https://x.test/lisbon?building=w5"]);
});
test("one connection counts once a day for each building, also when two reports come at once", async () => {
  const b = base(), more = (n) => ({ ...report, id: id(n) });
  assert.deepEqual((await Promise.all([send(b, more(1)), send(b, more(2))])).sort(), [202, 409]);
  assert.equal(await send(b, more(3)), 409); assert.equal(b.list().length, 1);
  assert.equal(await send(b, more(4), { from: "9.9.9.9" }), 202, "somebody else counts");
  assert.ok(!JSON.stringify([...b.docs].filter(([k]) => k.startsWith("limits/"))).includes("w123"), "nothing says which building a connection reported");
  b.clock += DAY; assert.equal(await send(b, more(5)), 202);
});
test("a building's page shows how often each tag was sent, until the building is improved", async () => {
  const b = base(), none = new Map();
  await send(b, report); await send(b, { ...report, id: id(2), tags: ["shape"] }, { from: "9.9.9.9" }); await send(b, nth(7));
  assert.deepEqual(await reported(b.store, "pt/lisbon", none), { w123: { shape: 2, name: 1 }, w7: { shape: 1, name: 1 } });
  assert.deepEqual(await reported(b.store, "pt/porto", none), {});
  assert.deepEqual(await reported(b.store, "pt/lisbon", new Map([["w123", b.clock + HOUR]])), { w7: { shape: 1, name: 1 } });
  assert.deepEqual(Object.keys(await reported(b.store, "pt/lisbon", new Map([["w123", b.clock - DAY]]))).sort(), ["w123", "w7"], "a report about the improved building counts");
});
test("the live server has the files that the reports of a place are made from", () => {
  const settings = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8"), files = settings.match(/const CREDITS = \[(.*?)\]/s)?.[1] ?? "";
  assert.match(settings, /"\/api\/reports\/\*\*": CREDITS/);
  for (const f of ["index.json", "works.json", "merged.json"]) assert.ok(files.includes(f), f);
});
test("the list on Contribute has the most reported building first, and leaves out improved ones", async () => {
  const b = base();
  await send(b, nth(7)); await send(b, report); await send(b, { ...report, id: id(2), tags: ["shape"] }, { from: "9.9.9.9" });
  assert.deepEqual(await wrong(b.store, new Map()), [{ place: "pt/lisbon", on: "w123", n: 2, tags: { shape: 2, name: 1 } }, { place: "pt/lisbon", on: "w7", n: 1, tags: { shape: 1, name: 1 } }]);
  assert.deepEqual((await wrong(b.store, new Map([["w123", b.clock]]))).map((w) => w.on), ["w7"]);
});
test("what someone writes for Something else is kept for maintainers, and is in no open answer", async () => {
  const b = base(), other = { ...report, tags: ["other"], note: "  The door\n is \u202e on the wrong side " };
  assert.equal(await send(b, other), 202); assert.equal(await send(b, { ...nth(7), tags: ["shape", "other"], note: "SECRET" }), 202);
  const kept = await newest(b.store, 5);
  assert.equal(kept.find((k) => k.report.on === "w123").report.note, "The door is on the wrong side");
  assert.match(linesOf(kept, "https://x.test").join("\n"), /building=w123\n {5}"The door is on the wrong side"/);
  const open = [await reported(b.store, "pt/lisbon", new Map()), await wrong(b.store, new Map())];
  assert.ok(!/door|SECRET|note/.test(JSON.stringify(open)));
  assert.deepEqual(open[1].map((w) => w.on), ["w7"], "Something else alone is not in the list on Contribute");
  assert.equal(parse({ ...other, note: "x".repeat(NOTE + 1) }, places), null);
  assert.equal(await send(base(), { ...other, note: "\u5efa".repeat(NOTE) }), 202, "a full text fits in any script");
  assert.ok(parse({ ...other, note: undefined }, places), "an older page sends no words");
});
