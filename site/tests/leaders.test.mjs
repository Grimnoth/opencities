import assert from "node:assert/strict";
import test from "node:test";
import { landOf, leaders, onMap, ranked } from "../src/lib/leaders.ts";

const place = (id, more = {}) => ({ id, added: "2026-12-01", center: [0, 0], ...more });
const adds = (user, places, founder = false) => ({ user, founder, places: places.map((p) => ({ place: p, did: { added: 1 } })) });
const size = (more = {}) => ({ reach: 1000, drawn: 0, mapped: 0, population: 0, ...more });
const say = (people, sizes, by) => ranked(leaders(people, sizes), by).map((l) => `${l.rank} ${l.user} ${Math.round(l.scores[by])}`);
const days = (user, dates, founder) => adds(user, dates.map((added, i) => place(`${user}/${i}`, { added })), founder);

test("the most places come first, and the founder is left out", () => {
  assert.deepEqual(say([days("ana", ["2026-12-01"]), days("boss", ["2026-01-01", "2026-01-02", "2026-01-03"], true), days("ben", ["2026-12-02", "2026-12-03"])], {}, "places"), ["1 ben 2", "2 ana 1"]);
});
test("a tie shares a rank, with whoever got there first on top", () => {
  assert.deepEqual(say([days("late", ["2026-12-09"]), days("top", ["2026-12-01", "2026-12-02"]), days("early", ["2026-12-03"]), days("last", ["2026-12-10"])], {}, "places"), ["1 top 2", "2 early 1", "2 late 1", "2 last 1"]);
});
test("improving a place is not adding one, and still counts as custom buildings", () => {
  const people = [{ user: "ana", founder: false, places: [{ place: place("a"), did: { buildings: 4, bridges: 1, businesses: 3 } }] }];
  assert.deepEqual(say(people, { a: size() }, "places"), []);
  assert.deepEqual(say(people, { a: size() }, "land"), []);
  assert.deepEqual(say(people, { a: size() }, "custom"), ["1 ana 5"]);
});
test("a map is a square, twice its reach wide", () => {
  assert.ok(Math.abs(landOf([{ center: [60, 10], reach: 5000 }]) - 100) < 0.5);
});
test("ground that two maps of one person share counts once", () => {
  const one = { center: [48, 2], reach: 3000 };
  assert.ok(Math.abs(landOf([one, one]) - 36) < 0.2);
  // The second lies half a map further north.
  assert.ok(Math.abs(landOf([one, { center: [48 + 3000 / 111320, 2], reach: 3000 }]) - 54) < 0.3);
});
test("buildings and people add up, and density takes the densest place", () => {
  const people = [adds("ana", [place("a"), place("b")]), adds("ben", [place("c")])], sizes = { a: size({ drawn: 10, mapped: 400, population: 5 }), b: size({ drawn: 20, mapped: 40, population: 6 }), c: size({ drawn: 25, mapped: 800, population: 100 }) };
  assert.deepEqual(say(people, sizes, "buildings"), ["1 ana 30", "2 ben 25"]);
  assert.deepEqual(say(people, sizes, "population"), ["1 ben 100", "2 ana 11"]);
  assert.deepEqual(say(people, sizes, "density"), ["1 ben 200", "2 ana 100"]);
});
test("reach is the distance between the two places farthest apart, so one place has none", () => {
  const people = [adds("ana", [place("a"), place("b", { center: [0, 90] }), place("c", { center: [0, 10] })]), adds("ben", [place("d")])];
  assert.deepEqual(say(people, {}, "reach"), ["1 ana 10008"]);
});
test("a place without sizes, such as one from an older build, breaks nothing", () => {
  assert.deepEqual(say([adds("ana", [place("a")])], {}, "land"), []);
});
test("the places behind a score come with the one that counts most first", () => {
  const [ana] = leaders([{ ...adds("ana", [place("a"), place("b", { center: [0, 90] }), place("c", { center: [0, 10] })]), places: [...adds("ana", [place("a"), place("b", { center: [0, 90] }), place("c", { center: [0, 10] })]).places, { place: place("d"), did: { buildings: 2 } }] }], { a: size({ mapped: 1 }), b: size({ mapped: 9, population: 1 }), c: size({ mapped: 5, population: 8 }) });
  assert.deepEqual([ana.places.density, ana.places.population[0], ana.places.reach, ana.places.custom], [["b", "c", "a"], "c", ["a", "b", "c"], ["d"]]);
});
test("people who show the same number share a rank, also when the exact land differs", () => {
  const people = [adds("late", [place("a", { added: "2026-12-09" })]), adds("early", [place("b", { added: "2026-12-02" })]), adds("small", [place("c")])];
  const sizes = { a: size({ reach: 6003 }), b: size({ reach: 6000 }), c: size({ reach: 5000 }) };
  assert.deepEqual(say(people, sizes, "land"), ["1 early 144", "1 late 144", "3 small 100"]);
});
test("a place without a date was there from the start", () => {
  assert.deepEqual([undefined, null, "2026-12-01", "2026-12-03"].map((added) => onMap(added, Date.parse("2026-12-02") / 864e5)), [true, true, true, false]);
  assert.equal(onMap("2026-12-03", null), true);
});
