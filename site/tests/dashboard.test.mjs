import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { binsOf, binWidth } from "../src/lib/window.ts";
import { change, coverageOf, gainHighlights, joinedAt, placeHighlights, realismOf, timedOf, windowOf, wider } from "../src/lib/dashboard.ts";

const NOW = new Date("2026-12-30T12:00:00Z");

test("the window comes from the address, and anything else is one day", () => {
  assert.equal(windowOf("7d"), "7d");
  assert.equal(windowOf("all"), "all");
  assert.equal(windowOf("2d"), "1d");
  assert.equal(windowOf(undefined), "1d");
  assert.equal(windowOf(["7d"]), "1d");
  assert.equal(wider("1d"), "7d");
  assert.equal(wider("all"), null);
});

test("a change needs an earlier measurement, and says which way is better", () => {
  const one = [{ day: "2026-12-29", value: 71 }];
  assert.deepEqual(change(one, "1d", NOW, true), { kind: "none" }, "one snapshot has no change");
  assert.deepEqual(change(one, "all", NOW, true), { kind: "none" });
  const two = [{ day: "2026-12-20", value: 60 }, { day: "2026-12-30", value: 66 }];
  assert.deepEqual(change([{ day: "2026-12-30", value: 66 }, { day: "2026-12-30", value: 67 }], "1d", NOW, true), { kind: "none" }, "nothing measured before the day");
  assert.deepEqual(change(two, "30d", NOW, true), { kind: "none" }, "nothing measured before thirty days ago");
  const week = change(two, "all", NOW, true);
  assert.equal(week.kind, "diff");
  assert.equal(week.diff, 6);
  assert.equal(week.pct, 10);
  assert.equal(week.better, true);
  assert.equal(change(two, "all", NOW, false).better, false, "a slower opening is worse");
  assert.deepEqual(change([{ day: "2026-12-01", value: 5 }, { day: "2026-12-02", value: 6 }], "7d", NOW, true), { kind: "same", since: "2026-12-02" });
});

test("a daily round is compared with the day before at any hour, also before today's", () => {
  const days = [["2026-12-28", 60], ["2026-12-29", 64], ["2026-12-30", 66]].map(([day, value]) => ({ day, value }));
  for (const now of ["2026-12-30T00:30:00Z", "2026-12-30T23:30:00Z", "2026-12-31T20:00:00Z"]) assert.deepEqual([change(days, "1d", new Date(now), true).since, change(days, "1d", new Date(now), true).diff], ["2026-12-29", 2], now);
  assert.equal(change([days[0], days[2]], "1d", NOW, true).diff, 6, "one missed day is no gap");
  assert.equal(change(days, "1d", new Date("2027-01-01T00:00:00Z"), true).kind, "diff");
  assert.deepEqual(change(days, "1d", new Date("2027-01-01T01:00:00Z"), true), { kind: "same", since: "2026-12-30" }, "two days without a round");
  assert.deepEqual(change([{ day: "2026-12-26", value: 1 }, days[2]], "1d", NOW, true), { kind: "none" }, "four days ago is not yesterday");
});

test("a count starts from nothing, and a percentage of nothing isn't shown", () => {
  const c = change([{ day: "2026-12-30T01:00:00Z", value: 3 }], "1d", NOW, true, true);
  assert.equal(c.kind, "diff");
  assert.equal(c.diff, 3);
  assert.equal(c.pct, null);
  const old = change([{ day: "2026-12-01T00:00:00Z", value: 3 }], "1d", NOW, true, true);
  assert.equal(old.kind, "diff");
  assert.equal(old.diff, 0);
  assert.equal(old.better, null);
});

const place = (id, more = {}) => ({ id, name: id.split("/")[1], region: null, country: id.split("/")[0], kind: "city", center: [0, 0], buildings: 100, ...more });
const PLACES = [
  place("us/boston", { center: [42.36, -71.06], buildings: 5000, added: "2026-12-01" }),
  place("jp/tokyo", { name: "Tokyo", center: [35.68, 139.69], buildings: 9000, picture: true }),
  place("us/yosemite", { kind: "park", center: [37.74, -119.59], buildings: 10 }),
  place("fi/turku", { center: [60.45, 22.27], buildings: 20000 }),
];
const MILLION = [["Tokyo", 35.69, 139.69, 37], ["Boston", 42.36, -71.06, 4.5], ["Lagos", 6.45, 3.4, 15]];
const MERGED = [
  { number: 10, merged_at: "2026-12-30T08:00:00Z", user: { login: "ana" }, files: ["+places/jp/tokyo/place.json"] },
  { number: 11, merged_at: "2026-12-26T08:00:00Z", user: { login: "bo" }, files: ["+places/us/yosemite/place.json"] },
  { number: 12, merged_at: "2026-12-30T09:00:00Z", user: { login: "cy" }, files: ["+places/fi/turku/place.json", "places/fi/turku/scene.json"] },
];

test("coverage grows as each place merges, and counts each big city once", () => {
  const c = coverageOf(PLACES, [], MILLION, MERGED, NOW);
  assert.equal(c.of, 3);
  assert.equal(c.since, "2026-12-01");
  assert.equal(c.now.cities.at(-1).value, 2);
  assert.equal(c.now.places.at(-1).value, 3);
  assert.equal(c.now.parks.at(-1).value, 1);
  assert.equal(c.now.buildings.at(-1).value, 34010);
  assert.equal(c.days.places.length, 30, "a point for each day since the first place");
  assert.equal(c.days.places.find((p) => p.day === "2026-12-29").value, 1);
  const day = change(c.now.places, "1d", NOW, true, true);
  assert.equal(day.diff, 2, "Tokyo and Turku came in the last day");
});

test("a place yet to merge isn't counted", () => {
  const c = coverageOf(PLACES, [], MILLION, MERGED, new Date("2026-12-28T00:00:00Z"));
  assert.equal(c.now.places.at(-1).value, 1);
  assert.equal(c.now.cities.at(-1).value, 1);
});

test("highlights put a new big city first, then most buildings, and change with the window", () => {
  const day = placeHighlights(PLACES, [], MILLION, MERGED, "1d", NOW);
  assert.deepEqual(day.map((h) => h.id), ["jp/tokyo", "fi/turku"]);
  assert.deepEqual(day[0].big, ["Tokyo", 37]);
  assert.equal(day[0].by, "ana");
  assert.equal(day[0].pr, 10);
  assert.equal(day[0].picture, "/places/jp/tokyo/preview-small.webp");
  assert.equal(day[1].picture, null, "no picture is made up");
  assert.deepEqual(placeHighlights(PLACES, [], MILLION, MERGED, "7d", NOW).map((h) => h.id), ["jp/tokyo", "fi/turku", "us/yosemite"]);
  assert.deepEqual(placeHighlights(PLACES, [], MILLION, MERGED, "1d", new Date("2026-12-29T00:00:00Z")), []);
});

const MACHINES = { mini: { name: "Mac mini", system: null, browser: null, graphics: null, limits: true }, butter: { name: "Butter", system: "Linux", browser: "Chromium", graphics: "Vulkan", limits: false } };
const timing = (place, metric, value, date = "2026-12-29", machine = "mini", each) => ({ place, metric, value, machine, date, commit: "c", runs: each?.length ?? 9, each });

test("load time and smoothness are separate, and computers are never mixed", () => {
  const all = [timing("pl/warsaw", "open", 1012), timing("pl/warsaw", "freeze", 107), timing("fr/paris", "open", 605), timing("fr/paris", "open", 9000, "2026-12-28", "butter"), timing("fr/paris", "frame", 39, "2026-12-28", "butter", [39, 113, 38])];
  const open = timedOf(all, "open", MACHINES);
  assert.deepEqual(open.map((x) => [x.machine.name, x.rows.map((r) => r.place)]), [["Mac mini", ["pl/warsaw", "fr/paris"]], ["Butter", ["fr/paris"]]], "the latest computer first, its slowest place first");
  assert.deepEqual(open[0].slowest, [{ day: "2026-12-29", value: 1012 }], "the other computer's slower time isn't its history");
  assert.deepEqual([open[0].visits, open[0].rows[0].each], [0, null], "no visits are made up");
  const [frames] = timedOf(all, "frame", MACHINES);
  assert.deepEqual([frames.rows[0].each, frames.stalled, frames.visits], [[38, 39, 113], 1, 3]);
  assert.deepEqual(timedOf([], "open", MACHINES), []);
});

test("realism is the median of the latest snapshot, with its weakest places and landmarks", () => {
  const m = (place, id, score) => ({ place, id, name: id, score, commit: "x" });
  const r = realismOf([{ date: "2026-12-29", judge: "j", method: "", note: "", landmarks: [m("a/x", "w1", 30), m("a/x", "w2", 50), m("b/y", "w3", 90), m("c/z", "w4", 70), m("c/z", "w5", 80)] }], 2);
  assert.deepEqual(r.median, [{ day: "2026-12-29", value: 70 }]);
  assert.equal(r.places, 3);
  assert.equal(r.low, 30);
  assert.equal(r.high, 90);
  assert.deepEqual(r.lowest.map((p) => p.place), ["a/x", "c/z"]);
  assert.deepEqual(r.highest.map((p) => p.place), ["b/y", "c/z"]);
  assert.deepEqual(r.worst.map((w) => w.id), ["w1", "w2"]);
});

test("gains show merged pull requests only, the largest first, and mark those within the judge's noise", () => {
  const g = (pr, before, after, merged) => ({ pr, place: "fi/turku", id: `w${pr}`, name: "", before, after, date: "2026-12-29", merged, by: "ana" });
  const gains = [g(1, 29, 46, "2026-12-30T01:00:00Z"), g(2, 54, 66, "2026-12-30T02:00:00Z"), g(3, 47, 65, null), g(4, 30, 36, "2026-12-20T00:00:00Z")];
  const day = gainHighlights(gains, "1d", NOW);
  assert.deepEqual(day.map((x) => [x.pr, x.noise]), [[1, false], [2, true]]);
  assert.deepEqual(gainHighlights(gains, "all", NOW).map((x) => x.pr), [1, 2, 4]);
});

test("a change over a window won't measure from a value older than the window", () => {
  const old = [{ day: "2026-12-01", value: 60 }, { day: "2026-12-30", value: 71 }];
  assert.deepEqual(change(old, "7d", NOW, true), { kind: "none" }, "a month-old score is not last week's");
  assert.equal(change([{ day: "2026-12-20", value: 60 }, { day: "2026-12-30", value: 71 }], "7d", NOW, true).diff, 11, "ten days back is within twice the week");
  assert.equal(change(old, "all", NOW, true).diff, 11);
});

test("a place joins when the list of places says, written the same way as every other moment", () => {
  const at = joinedAt([{ id: "a/b", added: "2026-12-20" }, { id: "c/d", added: "2026-12-20", joined: "2026-12-29T08:00:00Z" }], [{ number: 1, merged_at: "2026-12-21T09:00:00Z", user: { login: "x" }, files: ["+places/a/b/place.json"] }]);
  assert.equal(at({ id: "c/d", added: "2026-12-20", joined: "2026-12-29T08:00:00Z" }), "2026-12-29T08:00:00.000Z");
  assert.equal(at({ id: "a/b", added: "2026-12-20" }), "2026-12-21T09:00:00.000Z");
  assert.equal(at({ id: "e/f", added: "2026-12-22" }), "2026-12-22T12:00:00.000Z", "a day alone is its middle");
  assert.ok(at({ id: "c/d", joined: "2026-12-29T08:00:00Z" }) > new Date("2026-12-29T07:59:59Z").toISOString());
});

test("each place keeps its last timing as the days go on", () => {
  const [x] = timedOf([timing("fr/paris", "open", 605, "2026-12-30"), timing("pl/warsaw", "open", 1012), timing("fr/paris", "open", 700), timing("pl/warsaw", "open", 500, "2026-12-31")], "open", MACHINES);
  assert.deepEqual(x.rows.map((r) => [r.place, r.value]), [["fr/paris", 605], ["pl/warsaw", 500]]);
  assert.deepEqual(x.slowest, [{ day: "2026-12-29", value: 1012 }], "only the day on which both were timed is a round");
  assert.deepEqual([x.dates, x.rows.map((r) => r.date)], [["2026-12-30", "2026-12-31"], ["2026-12-30", "2026-12-31"]], "each keeps its own day");
  const [grown] = timedOf([timing("fr/paris", "open", 100), timing("pl/warsaw", "open", 200, "2026-12-30")], "open", MACHINES);
  assert.deepEqual(grown.slowest, [], "a place timed for the first time isn't a map that got slower");
  const oct = [timing("fr/paris", "open", 600, "2026-10-01"), timing("pl/warsaw", "open", 1000, "2026-10-01")];
  const slowest = (...more) => timedOf([...oct, ...more], "open", MACHINES)[0].slowest;
  assert.deepEqual(slowest(timing("pl/warsaw", "open", 500)), [{ day: "2026-10-01", value: 1000 }], "October's Paris isn't a reading of the day on which Warsaw got faster, and October stays");
  assert.deepEqual(slowest(timing("pl/warsaw", "open", 500), timing("fr/paris", "open", 590)), [{ day: "2026-10-01", value: 1000 }, { day: "2026-12-29", value: 590 }], "a whole new round can be compared");
  assert.deepEqual(slowest(timing("fr/paris", "open", 9, "2026-11-01"), timing("pl/warsaw", "open", 500), timing("fr/paris", "open", 590)).map((p) => p.day), ["2026-10-01", "2026-12-29"], "a day with only some of the places adds no point");
});

test("every timing names a computer that is described, and its middle is that of its visits", () => {
  const { timings, machines } = JSON.parse(readFileSync(new URL("../src/data/timings.json", import.meta.url)));
  for (const t of timings) {
    assert.ok(machines[t.machine], t.machine);
    if (t.each) { assert.equal(t.each.length, t.runs); const s = [...t.each].sort((a, b) => a - b), m = s.length >> 1; assert.ok(Math.abs((s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) - t.value) <= 0.051, `${t.place} ${t.metric}`); }
  }
});

test("the list of big cities holds millions of people, as the page shows them", () => {
  const { cities } = JSON.parse(readFileSync(new URL("../src/data/million.json", import.meta.url)));
  const tokyo = cities.find((c) => c[0] === "Tokyo");
  assert.ok(tokyo[3] > 10 && tokyo[3] < 100);
  assert.ok(cities.every((c) => c[3] >= 1 && c[3] < 100));
});

test("the ground of all time counts from the project's first day", () => {
  // Every place came before the shortest windows began, so without a point of its own the first day would be missing.
  const places = ["2026-11-01", "2026-11-02", "2026-11-03"].map((added, i) => ({ id: `us/p${i}`, name: `P${i}`, region: null, country: "United States", kind: "city", center: [40, -100 + i], buildings: 1, added }));
  const now = new Date("2026-12-28T00:00:00Z"), c = coverageOf(places, places.map((p) => ({ id: p.id, center: p.center, reach: 1000 })), [], [], now), all = change(c.now.km2, "all", now, true, true);
  assert.deepEqual([all.kind, all.since.slice(0, 10), all.from, all.diff], ["diff", "2026-11-01", 0, c.now.km2.at(-1).value]);
  assert.equal(change(c.now.km2, "1d", now, true, true).diff, 0);
});

test("a histogram counts every visit once, in steps that are easy to read", () => {
  assert.deepEqual(binsOf([25, 20, 22.2, 24.9, 70.3], 5), [{ from: 20, to: 25, values: [20, 22.2, 24.9] }, { from: 25, to: 30, values: [25] }, { from: 70, to: 75, values: [70.3] }], "a value on an edge goes in the bar that starts there");
  assert.deepEqual(binsOf([99, 100], 5, 100), [{ from: 95, to: 100, values: [99, 100] }], "a full score has no bar beyond the scale");
  assert.deepEqual([128, 1993, 30, 31, 0].map(binWidth), [5, 100, 1, 2, 1]);
  for (const t of JSON.parse(readFileSync(new URL("../src/data/timings.json", import.meta.url), "utf8")).timings.filter((x) => x.each)) {
    const bins = binsOf(t.each, binWidth(Math.max(...t.each)));
    assert.equal(bins.reduce((n, b) => n + b.values.length, 0), t.each.length, `${t.place} ${t.metric}: a visit is missing`);
    for (const b of bins) assert.ok(b.values.every((v) => v >= b.from && v < b.to), `${t.place} ${t.metric}: a visit is in the wrong bar`);
  }
});
