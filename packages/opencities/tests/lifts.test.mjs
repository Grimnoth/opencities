import assert from "node:assert/strict";
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { KNOWN, liftsFrom } from "../src/builder/lifts.mjs";
import { checkLifts } from "../src/check.mjs";
import { gondolas, supportsOf } from "../src/engine/gondolas.ts";
import { withLifts } from "../src/engine/rails.ts";

const about = { center: [0, 0], reach: 2000 }, D = 111320;
/** A line on the map: its supports as [meters north, kind], and what the map says about it. */
const line = (id, spots, tags, east = 0) => {
  const at = ([north, kind, side = 0]) => ({ lat: north / D, lon: (east + side) / D, kind });
  return [{ type: "way", id, tags, geometry: spots.map(at).map(({ lat, lon }) => ({ lat, lon })) }, ...spots.map(at).filter((p) => p.kind).map(({ lat, lon, kind }, i) => ({ type: "node", id: id * 100 + i, lat, lon, tags: { aerialway: kind } }))];
};

test("a cable car goes back and forth, and a gondola goes around", () => {
  const made = liftsFrom([...line(1, [[0, "station"], [200, "pylon"], [500, "station"]], { aerialway: "cable_car", "aerialway:occupancy": "40" }), ...line(2, [[0, "station"], [200, "pylon"], [500, "station"]], { aerialway: "gondola", "aerialway:occupancy": "8" }, 300)], about);
  assert.deepEqual(made.map((l) => [l.id, l.shuttle, l.holds, l.points.map((p) => p[2])]), [[1, 1, 40, [1, 0, 1]], [2, undefined, 8, [1, 0, 1]]]);
  assert.deepEqual(checkLifts({ lifts: made }, about), []);
});

test("many small cabins go around, even if the map says cable car", () => {
  const spots = [[0, "station"], [100, "pylon"], [200, "pylon"], [300, "pylon"], [400, "pylon"], [500, "station"]];
  assert.equal(liftsFrom(line(1, spots, { aerialway: "cable_car", "aerialway:occupancy": "10" }), about)[0].shuttle, undefined);
});

test("two ropes on the map are one lift, and so is a rope drawn there and back", () => {
  const tags = { aerialway: "gondola" }, spots = [[0, "station"], [200, "pylon"], [500, "station"]];
  assert.equal(liftsFrom([...line(1, spots, tags), ...line(2, [...spots].reverse(), tags, 10)], about).length, 1);
  const [round] = liftsFrom(line(3, [[0], [200, "pylon"], [500], [500, undefined, 8], [200, "pylon", 8], [0, undefined, 8], [0]], tags), about);
  assert.ok(round.points.length <= 4 && round.points[0][2] === 1 && round.points.at(-1)[2] === 1, JSON.stringify(round.points));
});

test("a short lift and a closed one are left out, and a cable car cut by the edge of the map too", () => {
  const spots = [[0, "station"], [500, "station"]];
  assert.equal(liftsFrom(line(1, [[0, "station"], [50, "station"]], { aerialway: "gondola" }), about).length, 0);
  assert.equal(liftsFrom(line(1, spots, { aerialway: "gondola", abandoned: "yes" }), about).length, 0);
  const far = [[1500, "station"], [1900, "pylon"], [2600, "station"]];
  assert.equal(liftsFrom(line(1, far, { aerialway: "cable_car" }), about).length, 0);
  assert.deepEqual(liftsFrom(line(1, far, { aerialway: "gondola" }), about)[0].points.map((p) => p[2]), [1, 0]);
});

test("a tower right at a station doesn't take its place", () => {
  assert.deepEqual(liftsFrom(line(1, [[0, "station"], [300, "pylon"], [498, "pylon"], [500, "station"]], { aerialway: "gondola" }), about)[0].points.map((p) => p[2]), [1, 0, 1]);
});

test("a station inside a building takes its height, and one beside it doesn't", () => {
  const made = liftsFrom(line(1, [[0, "station"], [500, "station"]], { aerialway: "gondola" }), about, (_, north) => (north > 400 ? 40 : 0));
  assert.deepEqual(made[0].points.map((p) => p[3]), [undefined, 39]);
});

test("lifts.json is checked, and its lines take the place of the same ones in rails.json", () => {
  const good = { id: 1, points: [[0, 0, 1], [0.004, 0, 0, 40], [0.008, 0, 1]] };
  assert.deepEqual(checkLifts({ lifts: [good] }, about), []);
  for (const odd of [{ ...good, shuttle: 0 }, { ...good, shuttle: 2, group: 3 }, { ...good, holds: 900 }, { ...good, speed: 40 }, { ...good, paint: "red" }, { ...good, points: [[0, 0, 1]] }, { ...good, points: [[0, 0, 1], [0, 0, 1]] }, { ...good, points: [[0, 0, 1], [1, 0, 1]] }, { ...good, points: [[0, 0, 1], [0.004, 0, 1, 900]] }]) assert.ok(checkLifts({ lifts: [odd] }, about).length, JSON.stringify(odd));
  assert.ok(checkLifts({ lifts: [good, good] }, about).length);
  const both = withLifts({ gondolas: [{ id: 1, points: [[0, 0, 1], [9, 9, 1]] }, { id: 2, points: [[0, 0, 1], [9, 9, 1]] }], tracks: [] }, { lifts: [good] }, [0, 0]);
  assert.deepEqual(both.gondolas.map((g) => [g.id, g.points.length]), [[2, 2], [1, 3]]);
  assert.ok(Math.abs(both.gondolas[1].points[2][1] - 0.008 * D) < 0.01);
  assert.equal(withLifts(null, { lifts: [good] }, [0, 0]).gondolas.length, 1);
});

test("nothing that is written down about a line is lost: each is on a map, or left out on purpose", () => {
  const drawn = new Set(), root = join(import.meta.dirname, "../../../places");
  for (const land of readdirSync(root, { withFileTypes: true })) if (land.isDirectory()) for (const place of readdirSync(join(root, land.name))) { const f = join(root, land.name, place, "lifts.json"); if (existsSync(f)) for (const l of JSON.parse(readFileSync(f, "utf8")).lifts) drawn.add(l.id); }
  // Fira's comes with Santorini.
  for (const [id, known] of Object.entries(KNOWN)) if (known && id !== "627462333") assert.ok(drawn.has(+id), `${id} is on no map`);
});

const skin = { defines: {}, uniforms: {} };
/** Every face looks the way its normals say, so none is missing from the outside. */
const facing = (g) => {
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) {
    const u = [0, 1, 2].map((k) => p[i + 3 + k] - p[i + k]), v = [0, 1, 2].map((k) => p[i + 6 + k] - p[i + k]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...c) < 1e-6) continue;
    assert.ok(c[0] * (n[i] + n[i + 3] + n[i + 6]) + c[1] * (n[i + 1] + n[i + 4] + n[i + 7]) + c[2] * (n[i + 2] + n[i + 5] + n[i + 8]) > 0, `a face at ${i / 9} looks inward`);
  }
};

test("every face of towers, halls and cabins looks outward", () => {
  for (const up of [undefined, 70]) {
    const made = gondolas([{ id: 1, points: [[0, 0, 1], [90, 200, 0, up], [150, 420, 1]] }], () => 0, skin), [still, , cabins] = made.group.children;
    facing(still.geometry); facing(cabins.geometry);
  }
});

test("a station inside a building has the rope at its height and no hall, and a tall tower stands on four legs", () => {
  const size = (points) => gondolas([{ id: 1, points }], () => 5, skin).group.children[0].geometry.attributes.position.count;
  const { stops } = supportsOf({ id: 1, points: [[0, 0, 1, 30], [0, 300, 0, 80], [0, 600, 1]] }, () => 5, () => 4);
  assert.deepEqual(stops.map((s) => s.y - s.base).slice(0, 2), [30, 80]);
  assert.ok(size([[0, 0, 1, 12], [0, 300, 0], [0, 600, 1]]) < size([[0, 0, 1], [0, 300, 0], [0, 600, 1]]));
  assert.ok(size([[0, 0, 1], [0, 300, 0, 80], [0, 600, 1]]) > size([[0, 0, 1], [0, 300, 0], [0, 600, 1]]) + 500);
});

test("cabins in groups stay in a row, and a rider stays on the same one all the way around", () => {
  const made = gondolas([{ id: 1, group: 5, holds: 6, points: [[0, 0, 1], [0, 700, 1]] }], () => 0, skin), n = made.movers.length;
  assert.equal(n % 5, 0);
  made.move(40);
  const near = made.movers.map((a) => made.movers.filter((b) => b !== a && Math.hypot(a.x - b.x, a.z - b.z) < 14).length);
  assert.ok(near.every((k) => k >= 1), near.join());
  let last = made.movers.map((m) => [m.x, m.z]);
  for (let t = 40.1; t < 400; t += 0.1) { made.move(t); made.movers.forEach((m, i) => { assert.ok(Math.hypot(m.x - last[i][0], m.z - last[i][1]) < 1.2, `cabin ${i} jumps at ${t}`); last[i] = [m.x, m.z]; }); }
});
