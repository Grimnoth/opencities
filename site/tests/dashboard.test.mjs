import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { change, coverageOf, gainHighlights, joinedAt, placeHighlights, realismOf, speedOf, windowOf, wider } from "../src/lib/dashboard.ts";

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

test("speed is the slowest place timed, held to the limits in BUILDING.md", () => {
  const t = (place, metric, value, date = "2026-12-29") => ({ place, metric, value, machine: "Mac mini (M4)", date, commit: "399c4517", runs: 9 });
  const s = speedOf([t("pl/warsaw", "open", 1012), t("pl/warsaw", "freeze", 107), t("fr/paris", "open", 605), t("fr/paris", "freeze", 79), t("gb/london", "open", 2400), t("gb/london", "freeze", 84)]);
  assert.equal(s.timed, 3);
  assert.equal(s.within, 2);
  assert.deepEqual(s.slowest, [{ day: "2026-12-29", value: 2400 }]);
  assert.equal(s.latest[0].place, "gb/london");
  assert.equal(s.runs, 9);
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

test("speed keeps each place's last timing, and a place without a freeze isn't within both limits", () => {
  const t = (place, metric, value, date) => ({ place, metric, value, machine: "m", date, commit: "c", runs: 9 });
  const s = speedOf([t("pl/warsaw", "open", 1012, "2026-12-29"), t("pl/warsaw", "freeze", 107, "2026-12-29"), t("fr/paris", "open", 605, "2026-12-30")]);
  assert.equal(s.timed, 2, "Warsaw still counts on the day Paris is timed");
  assert.deepEqual(s.slowest, [{ day: "2026-12-29", value: 1012 }, { day: "2026-12-30", value: 1012 }]);
  assert.equal(s.within, 1, "Paris has no freeze measured");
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
