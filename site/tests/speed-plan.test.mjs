import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { decide, draws, EVERYWHERE, jump, SEEN, seenIn, words } from "../scripts/speed-plan.mjs";

const top = new URL("../../", import.meta.url), engine = (f) => `packages/opencities/src/engine/${f}`;
const visit = (id, side, calls, triangles) => ({ place: id, side, visits: [{ shapes: 50e6, parts: { turn: { draws: calls, triangles }, low: { draws: 10, triangles: 1e6 } } }] });
const pair = (id, a, b) => [visit(id, "a", ...a), visit(id, "b", ...b)];

test("only the drawing code counts as drawing", () => {
  for (const f of ["view.ts", "explore/signs/world.js", "surfaces.webp", "fence.mjs"]) assert.ok(draws(engine(f)), f);
  for (const f of [engine("explore/signs/FONTS.md"), engine("explore/signs/LICENSE"), engine("explore/signs/names.d.ts"), "packages/opencities/src/builder/scene.mjs", "places/fr/paris/scene.json"]) assert.ok(!draws(f), f);
});
test("a change is timed where it can be seen", () => {
  assert.deepEqual(seenIn([engine("rails.ts")]), { places: ["pl/warsaw"], walk: false, night: false });
  assert.deepEqual(seenIn([engine("explore/fences.ts")]), { places: ["gb/edinburgh"], walk: true, night: false });
  assert.deepEqual(seenIn([engine("neon.ts")]), { places: ["us/las-vegas"], walk: false, night: true });
  assert.deepEqual(seenIn([engine("shaders.ts")]).places, EVERYWHERE);
  assert.deepEqual(seenIn([engine("rails.ts"), engine("new-thing.ts")]).places, [...EVERYWHERE, "pl/warsaw"], "nobody knows where a new file is seen, so everywhere");
  assert.deepEqual(seenIn(["places/kz/astana/scene.json"]), { places: [], walk: false, night: false });
});
test("every line of the list names a file and places that exist", () => {
  const files = readdirSync(new URL(engine(""), top), { recursive: true });
  for (const [path, places] of SEEN) {
    assert.ok(files.some((f) => path.test(f)), `${path} fits no file`);
    for (const id of places) assert.ok(existsSync(new URL(`places/${id}`, top)), id);
  }
});
test("a new city elsewhere needs no test, and neither does a small step", () => {
  const files = ["places/kz/astana/scene.json"], asked = ["kz/astana"];
  const one = decide(files, [visit("kz/astana", "b", 300, 5e6)], asked);
  assert.deepEqual([one.places, one.missing], [[], []]);
  // Solar panels in Honolulu, 129 to 160 draw calls, cost no time that the Mac mini could measure.
  assert.deepEqual(decide(files, pair("kz/astana", [129, 1.9e6], [160, 1.94e6]), asked).places, []);
  assert.match(words(one, [visit("kz/astana", "b", 300, 5e6)]), /^### No speed test needed\n[^]*\| kz\/astana \| 300 \| 5\.00 \| 50\.0 \|/);
});
test("a jump in the counts needs a test, in that place alone", () => {
  const files = ["places/kz/astana/scene.json", "places/us/boston/scene.json"], asked = ["kz/astana", "us/boston"];
  const answer = decide(files, [...pair("kz/astana", [100, 2e6], [101, 4e6]), ...pair("us/boston", [100, 2e6], [100, 2e6])], asked);
  assert.deepEqual(answer.places, ["kz/astana"]);
  assert.match(answer.why[0], /triangles went from 2\.0 million to 4\.0 million/);
  assert.match(jump(...pair("a/b", [100, 1e6], [160, 1e6]).map((r) => r.visits[0])), /draw calls went from 100 to 160/);
  assert.match(jump(undefined, visit("a/b", "b", 700, 1e6).visits[0]), /700 draw calls/);
});
test("drawing code always needs a test, also when it draws as much as before", () => {
  const answer = decide([engine("near-shaders.ts")], EVERYWHERE.flatMap((id) => pair(id, [100, 2e6], [100, 2e6])), EVERYWHERE);
  assert.deepEqual(answer.places, EVERYWHERE);
  const more = decide([engine("rails.ts"), "places/a/b/rails.json", "places/a/c/rails.json"], [...pair("a/b", [9, 1e6], [9, 1e6]), ...pair("a/c", [9, 3e6], [9, 3e6])], ["pl/warsaw", "a/b", "a/c"]);
  assert.deepEqual([more.places, more.missing], [["a/c", "pl/warsaw"], ["pl/warsaw"]], "with the heaviest place that it changes");
});
test("a place that couldn't be counted is never called fine", () => {
  const answer = decide(["places/kz/astana/scene.json"], [], ["kz/astana"]);
  assert.match(words(answer, []), /^### Decide by hand[^]*Couldn't be counted: kz\/astana/);
});
