import test from "node:test";
import assert from "node:assert/strict";
import { maskGrid } from "../src/engine/area-window.ts";
import { boxesOf, tilesFor, wholeOf } from "../src/engine/whole.ts";

// Two maps side by side on the equator, whose line runs north and south where the viewer blends them.
const wide = 111320, areas = [{ id: "a", center: [0, 0], reach: 1000 }, { id: "b", center: [0, 1500 / wide], reach: 1000 }], grid = maskGrid(areas[0].center, boxesOf(areas));
/** The line that people see, in meters east of the first map's middle. */
const line = (() => {
  const whole = (x) => wholeOf(areas, [[[box(x - 1, x + 1, 0, 10)]], []]);
  for (let x = 650; x < 850; x++) if (whole(x).a) return x;
  throw new Error("There is no line.");
})();
/** A house from west to east and south to north in meters, in the half meters of a map whose middle is `from` meters further east. */
function box(w, e, s, n, from = 0) { return [w - from, s, e - from, s, e - from, n, w - from, n].map((v) => v * 2); }

test("a house on the line that only one map has is drawn whole by that map", () => {
  assert.ok(Math.abs(line - 750) < 40);
  assert.deepEqual(wholeOf(areas, [[[box(line - 10, line + 10, 0, 12)]], []]), { a: [box(line - 10, line + 10, 0, 12)] });
  // The same from the other map, in the first one's meters.
  assert.deepEqual(wholeOf(areas, [[], [[box(line - 10, line + 10, 0, 12, 1500)]]]), { b: [box(line - 10, line + 10, 0, 12)] });
});

test("a house that both maps have is still cut, and one beside the line isn't listed", () => {
  const both = [[[box(line - 10, line + 10, 0, 12)]], [[box(line - 10, line + 10, 0, 12, 1500)]]];
  assert.deepEqual(wholeOf(areas, both), {});
  assert.deepEqual(wholeOf(areas, [[[box(line - 40, line - 20, 0, 12)]], []]), {});
  // A shed in the way takes less than a third of the part across the line.
  assert.deepEqual(Object.keys(wholeOf(areas, [[[box(line - 10, line + 10, 0, 12)]], [[box(line + 7, line + 12, 0, 5, 1500)]]])), ["a"]);
});

test("the tiles say how far a spot is from the walls of a house, and whose it is", async () => {
  const [w, e] = [line - 10, line + 10], tiles = await tilesFor({ a: [box(w, e, 0, 12)] }, ["a", "b"], grid), side = tiles.dots + 1, all = tiles.of([0]);
  /** The number at a spot, blended like the graphics chip does. */
  const at = (x, north, channel) => {
    const u = (x - grid.x0) / grid.dx, v = (-north - grid.z0) / grid.dz, i = Math.floor(u), j = Math.floor(v), n = tiles.at.get(j * grid.cols + i);
    if (n === undefined) return 0;
    const p = (u - i) * tiles.dots, q = (v - j) * tiles.dots, a = Math.min(tiles.dots - 1, Math.floor(p)), b = Math.min(tiles.dots - 1, Math.floor(q)), dot = (c, d) => all[((n * side + d) * side + c) * 4 + channel];
    return ((dot(a, b) * (1 - p + a) + dot(a + 1, b) * (p - a)) * (1 - q + b) + (dot(a, b + 1) * (1 - p + a) + dot(a + 1, b + 1) * (p - a)) * (q - b)) / 255;
  };
  // The open map's own houses are in the fourth number.
  for (const [x, y] of [[line, 6], [w, 6], [e, 6], [line, 0], [line, 12], [w, 0], [e, 12], [e, 0]]) assert.ok(at(x, y, 3) > 0.49, `${x} ${y} is part of the house`);
  for (const [x, y] of [[w - 1.2, 6], [e + 1.2, 6], [line, -1.2], [line, 13.2]]) assert.ok(at(x, y, 3) < 0.5, `${x} ${y} is outside`);
  assert.equal(at(line, 6, 0), 0);
  // A map that isn't open draws nothing, so its houses don't count.
  assert.ok((await tilesFor({ b: [box(w, e, 0, 12)] }, ["a", "b"], grid)).of([-1]).every((v) => v === 0));
});
