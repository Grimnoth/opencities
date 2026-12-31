import assert from "node:assert/strict";
import test from "node:test";
import { leaders, listed, matches, onMap, ranked, typeOf } from "../src/lib/leaders.ts";

const place = (id, more = {}) => ({ id, added: "2026-12-01", center: [0, 0], ...more });
const adds = (user, places, founder = false) => ({ user, founder, places: places.map((p) => ({ place: p, did: { added: 1 } })) });
const say = (people, by) => ranked(leaders(people), by).map((l) => `${l.rank} ${l.user} ${Math.round(l.scores[by])}`);
const days = (user, dates, founder) => adds(user, dates.map((added, i) => place(`${user}/${i}`, { added })), founder);

test("the most places come first, and the founder is left out", () => {
  assert.deepEqual(say([days("ana", ["2026-12-01"]), days("boss", ["2026-01-01", "2026-01-02", "2026-01-03"], true), days("ben", ["2026-12-02", "2026-12-03"])], "places"), ["1 ben 2", "2 ana 1"]);
});
test("a tie shares a rank, with whoever got there first on top", () => {
  assert.deepEqual(say([days("late", ["2026-12-09"]), days("top", ["2026-12-01", "2026-12-02"]), days("early", ["2026-12-03"]), days("last", ["2026-12-10"])], "places"), ["1 top 2", "2 early 1", "2 late 1", "2 last 1"]);
});
test("improving a place is not adding one, and still counts as custom buildings", () => {
  const people = [{ user: "ana", founder: false, places: [{ place: place("a"), did: { buildings: 4, bridges: 1, businesses: 3 } }] }];
  assert.deepEqual(say(people, "places"), []);
  assert.deepEqual(say(people, "custom"), ["1 ana 5"]);
});
test("each place knows how much somebody did there, so the globe can show it", () => {
  const [ana] = leaders([{ user: "ana", founder: false, places: [{ place: place("a"), did: { added: 1, buildings: 2 } }, { place: place("b"), did: { bridges: 1 } }, { place: place("c"), did: { businesses: 4 } }] }]);
  assert.deepEqual(ana.made, { places: { a: 1 }, custom: { a: 2, b: 1 } });
});
test("a place without a date is on the map from the start", () => {
  assert.deepEqual([null, undefined, "1970-01-03", "1970-01-05"].map((d) => onMap(d, 3)), [true, true, true, false]);
  assert.equal(onMap("1970-01-05", null), true);
});
test("a change is a new place, buildings or something else", () => {
  assert.deepEqual([{ added: 1 }, { added: 1, buildings: 4 }, { buildings: 2 }, { bridges: 1 }, { businesses: 3 }, undefined].map((did) => typeOf({ did })), ["added", "added", "buildings", "buildings", "buildings", "other"]);
});
test("the founder's other changes are left out, and nobody else's", () => {
  const all = [{ user: "Boss", title: "Site" }, { user: "Boss", did: { buildings: 1 } }, { user: "Boss", did: { added: 1 } }, { user: "ana", title: "Engine" }];
  assert.deepEqual(listed(all, "boss"), all.slice(1));
});
test("a search finds a username, a place or a building, and all of its words have to fit", () => {
  const found = (typed, text = "sao paulo brazil 圣保罗 museum of art") => matches("Ana-Lee", text, typed);
  assert.deepEqual(["", "na-l", "são", "museum paulo", "ana museum", "保罗", " Art "].map((t) => found(t)), Array(7).fill(true));
  assert.deepEqual(["aulo", "museum rome", "ana rome", "?!"].map((t) => found(t)), Array(4).fill(false));
});
