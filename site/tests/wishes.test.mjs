import assert from "node:assert/strict";
import test from "node:test";
import { addressOf, answer, ask, clean, DAY, firstThisHour, fits, LIMITS, weeklies, secretOf, tell, totals, wanted, WEEKLY, weekOf } from "../src/lib/wishes.ts";
import { postTotals } from "../src/lib/totals.ts";

/** A database in memory with the same rules: all of it or none. */
function memory() {
  const docs = new Map(), at = (path) => docs.get(path);
  return { docs,
    async get(path) { return at(path) ?? null; },
    async find(list, field, is, value, limit, most) {
      const fit = { EQUAL: (x) => x === value, LESS_THAN: (x) => x < value, GREATER_THAN: (x) => x > value }[is];
      const all = [...docs].filter(([k, d]) => k.startsWith(`${list}/`) && fit(d[field])).map(([k, data]) => ({ id: k.split("/")[1], data }));
      return (most ? all.sort((a, b) => b.data[field] - a.data[field]) : all).slice(0, limit);
    },
    async size(list) { return [...docs.keys()].filter((k) => k.startsWith(`${list}/`)).length; },
    async commit(writes) {
      if (writes.some((w) => ("add" in w && docs.has(w.add)) || ("drop" in w && !docs.has(w.drop)) || ("set" in w && !docs.has(w.set)))) return null;
      return writes.flatMap((w) => { if ("add" in w) docs.set(w.add, w.data); else if ("set" in w) docs.set(w.set, { ...at(w.set), ...w.data }); else if ("drop" in w) docs.delete(w.drop); else { const n = (at(w.count)?.n ?? 0) + w.by; docs.set(w.count, { ...at(w.count), ...w.data, n }); return [n]; } return []; });
    },
  };
}
function desk() {
  const store = memory(), mails = [], d = { store, mails, clock: 1_800_000_000_000, fails: false, secret: "s", site: "https://x.test", now: () => d.clock, send: async (m) => { if (d.fails) return false; mails.push(m); return true; } };
  d.lists = (name) => [...store.docs.keys()].filter((k) => k.startsWith(`${name}/`)).length;
  return d;
}
const lisbon = { email: "Ana@example.org", city: "Q597", language: "pt", from: "1.2.3.4" }, idIn = (m) => new URL(m.go).searchParams.get("w");
const here = async (city) => (city === "Q597" ? "https://x.test/lisbon" : null);

test("nobody gets more than the first email until they confirm", async () => {
  const d = desk();
  assert.equal(await ask(d, lisbon), "sent");
  assert.deepEqual([d.mails.length, d.mails[0].kind, d.lists("asked"), await wanted(d, 9)], [1, "confirm", 1, []]);
  assert.equal(await tell(d, here), 0);
});
test("whoever confirmed gets one email when the city is here, and is off the list after it", async () => {
  const d = desk();
  await ask(d, lisbon);
  assert.equal(await answer(d, idIn(d.mails[0]), false), "on");
  assert.equal(await answer(d, idIn(d.mails[0]), false), "on");
  assert.deepEqual(await wanted(d, 9), [{ city: "Q597", people: 1 }]);
  assert.equal(await tell(d, async () => null), 0);
  assert.equal(await tell(d, here), 1);
  assert.equal(await tell(d, here), 0);
  assert.deepEqual([d.mails.map((m) => m.kind), d.mails[1].go, d.lists("asked") + d.lists("waiting"), await wanted(d, 9)], [["confirm", "live"], "https://x.test/lisbon", 0, []]);
  assert.ok(![...d.store.docs.values()].some((x) => JSON.stringify(x).includes("example.org")), "no address is left");
});
test("an email that could not be sent is tried again", async () => {
  const d = desk();
  await ask(d, lisbon); await answer(d, idIn(d.mails[0]), false);
  d.fails = true; assert.equal(await tell(d, here), 0); assert.equal(d.lists("waiting"), 1);
  d.fails = false; assert.equal(await tell(d, here), 1);
});
test("someone can get off the list at any step, and twice does no harm", async () => {
  const d = desk();
  await ask(d, lisbon); const id = idIn(d.mails[0]);
  assert.equal(await answer(d, id, true), "off"); assert.equal(d.lists("asked"), 0);
  assert.equal(await answer(d, id, false), "old");
  await ask(d, lisbon); await answer(d, id, false);
  assert.equal(await answer(d, id, true), "off"); assert.equal(await answer(d, id, true), "off");
  assert.deepEqual([d.lists("waiting"), await wanted(d, 9)], [0, []]);
});
test("asking again says nothing about who is on the list, and sends nothing", async () => {
  const d = desk();
  await ask(d, lisbon); await answer(d, idIn(d.mails[0]), false);
  assert.equal(await ask(d, { ...lisbon, email: "ana@EXAMPLE.org", from: "9.9.9.9" }), "sent");
  assert.equal(d.mails.length, 1);
});
test("one connection and one inbox have their limits", async () => {
  const d = desk();
  for (let i = 0; i < LIMITS.connection; i++) assert.equal(await ask(d, { ...lisbon, email: `a${i}@example.org` }), "sent");
  assert.equal(await ask(d, { ...lisbon, email: "z@example.org" }), "often");
  const e = desk();
  for (let i = 0; i < 6; i++) await ask(e, { ...lisbon, city: `Q${i + 1}`, from: `1.1.1.${i}` });
  assert.equal(e.mails.length, LIMITS.address);
});
test("requests that nobody confirmed are deleted after 7 days, and confirmed ones stay", async () => {
  const d = desk();
  await ask(d, lisbon); await ask(d, { ...lisbon, email: "b@example.org" }); await answer(d, idIn(d.mails[1]), false);
  d.clock += 6 * DAY; await clean(d); assert.equal(d.lists("asked"), 1);
  d.clock += 1.1 * DAY; await clean(d); assert.deepEqual([d.lists("asked"), d.lists("waiting"), d.lists("limits")], [0, 1, 0]);
});
test("a link works only with its own key", async () => {
  const d = desk(); await ask(d, lisbon); const q = new URL(d.mails[0].go).searchParams;
  assert.ok(fits("s", q.get("w"), q.get("k"))); assert.ok(!fits("s", q.get("w"), "0".repeat(32))); assert.ok(!fits("t", q.get("w"), q.get("k"))); assert.ok(!fits("s", "../x", q.get("k")));
});
test("only something that can be an email address is taken", () => {
  for (const x of ["a@b.co", " ana.maria+x@mail.example.org ", "名@例え.jp"]) assert.ok(addressOf(x), x);
  for (const x of ["", "a@b", "a b@c.de", "a@b.co,c@d.ef", "<a@b.co>", "a@b.co\nBcc: x@y.zz", `${"a".repeat(260)}@b.co`, 5, null]) assert.equal(addressOf(x), null, String(x));
});
test("the round starts once an hour", async () => {
  const d = desk(); d.clock = 3_600_000 * 500_000;
  assert.deepEqual([await firstThisHour(d), await firstThisHour(d)], [true, false]);
  d.clock += 3_600_000; assert.equal(await firstThisHour(d), true);
});
test("the site makes its own secret once", async () => {
  const store = memory(), a = await secretOf(store);
  assert.match(a, /^[0-9a-f]{64}$/); assert.equal(await secretOf(store), a);
});
test("the weekly email comes once a week, from the next week on, until someone leaves", async () => {
  const d = desk(), about = { city: "Q597", go: "https://x.test/lisbon" };
  await ask(d, { ...lisbon, city: WEEKLY }); const id = idIn(d.mails[0]);
  assert.equal(await weeklies(d, about), 0);
  assert.equal(await answer(d, id, false), "on");
  assert.deepEqual([await weeklies(d, about), await wanted(d, 9), await tell(d, here)], [0, [], 0]);
  d.clock += 7 * DAY;
  assert.deepEqual([await weeklies(d, about), await weeklies(d, about), d.mails[1].kind], [1, 0, "week"]);
  await clean(d); assert.equal(d.lists("weekly"), 1);
  await answer(d, id, true); d.clock += 7 * DAY;
  assert.deepEqual([d.lists("weekly"), await weeklies(d, about)], [0, 0]);
});
test("a week begins on Saturday", () => { const at = (s) => weekOf(Date.parse(s)); assert.equal(at("2027-01-02T00:00:00Z") - at("2027-01-01T23:59:59Z"), 1); assert.equal(at("2027-01-08T12:00:00Z"), at("2027-01-02T00:00:00Z")); });
test("a trial goes only to who is marked for it, once, and changes nothing for the others", async () => {
  const d = desk(), about = { city: "Q597", go: "https://x.test/lisbon" };
  for (const email of ["a@example.org", "b@example.org"]) { await ask(d, { ...lisbon, email, city: WEEKLY }); await answer(d, idIn(d.mails.at(-1)), false); }
  assert.equal(await weeklies(d, about, true), 0);
  await d.store.commit([{ set: `weekly/${idIn(d.mails[1])}`, data: { trial: 1 } }]);
  assert.deepEqual([await weeklies(d, about, true), await weeklies(d, about, true), d.mails.at(-1).to], [1, 0, "b@example.org"]);
  d.clock += 7 * DAY; assert.equal(await weeklies(d, about), 2);
});

test("the two totals go out once a day, count only who confirmed, and say nothing about anyone", async () => {
  const d = desk(), got = [], send = async (day, n) => { got.push([day, n]); return true; };
  await ask(d, lisbon); await ask(d, { ...lisbon, city: WEEKLY }); await ask(d, { ...lisbon, email: "bo@example.org" });
  await answer(d, idIn(d.mails[0]), false); await answer(d, idIn(d.mails[1]), false);
  assert.equal(await totals(d, async () => false), false);
  await assert.rejects(totals(d, async () => { throw new Error("no answer"); }));
  assert.equal(await totals(d, send), true); assert.equal(await totals(d, send), false);
  d.clock += DAY; assert.equal(await totals(d, send), true);
  assert.deepEqual(got, [["2027-01-15", { weekly_subscribers: 1, waiting_for_city: 1 }], ["2027-01-16", { weekly_subscribers: 1, waiting_for_city: 1 }]]);
});
test("PostHog gets the two numbers and nothing else about the lists", async () => {
  const real = globalThis.fetch; let sent;
  globalThis.fetch = async (url, o) => { sent = { url, body: JSON.parse(o.body) }; return new Response("{}"); };
  try { assert.equal(await postTotals("https://us.i.posthog.com/", "t", "2026-12-28", { weekly_subscribers: 3, waiting_for_city: 5, email: "ana@example.org" }), true); } finally { globalThis.fetch = real; }
  assert.equal(sent.url, "https://us.i.posthog.com/i/v0/e/");
  assert.deepEqual(sent.body, { api_key: "t", event: "email totals", distinct_id: "opencities-server", uuid: "00000000-0000-4000-8000-000020261228", properties: { weekly_subscribers: 3, waiting_for_city: 5, $process_person_profile: false, $geoip_disable: true } });
});
