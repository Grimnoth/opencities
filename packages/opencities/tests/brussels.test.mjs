import assert from "node:assert/strict";
import { test } from "node:test";
import { BRUSSELS, brusselsRoofs, fromGrid, housesOf, isLeaf, mainPlanes, measurePart, onGround, roofOver, parkTreesIn, rowsOf, squaresIn, surfacesOf, toGrid } from "../src/builder/brussels.mjs";
import { planeOf } from "../src/builder/munich.mjs";
import { mostTreesIn } from "../src/builder/records.mjs";

/** A dBase file with text columns, as the region's roofs come in. */
function dbf(columns, rows) {
  const head = Buffer.alloc(32 + columns.length * 32 + 1), wide = 1 + columns.reduce((s, [, n]) => s + n, 0);
  head.writeUInt32LE(rows.length, 4); head.writeUInt16LE(head.length, 8); head.writeUInt16LE(wide, 10); head[head.length - 1] = 13;
  columns.forEach(([name, n], i) => { head.write(name, 32 + i * 32, "latin1"); head[32 + i * 32 + 16] = n; });
  return Buffer.concat([head, ...rows.map((r) => Buffer.from(` ${columns.map(([, n], i) => r[i].padEnd(n)).join("")}`, "latin1"))]);
}
/** A shapefile of multipatches. Each shape is a list of rings, and null is a row without a shape. */
function shp(shapes) {
  const out = [Buffer.alloc(100)];
  shapes.forEach((rings, n) => {
    const head = Buffer.alloc(8), points = rings?.flat() ?? [], b = Buffer.alloc(rings ? 44 + rings.length * 8 + points.length * 24 + 16 : 4);
    if (rings) {
      b.writeInt32LE(31, 0); b.writeInt32LE(rings.length, 36); b.writeInt32LE(points.length, 40);
      rings.reduce((from, r, i) => { b.writeInt32LE(from, 44 + i * 4); return from + r.length; }, 0);
      const flat = 44 + rings.length * 8;
      points.forEach(([x, y, z], i) => { b.writeDoubleLE(x, flat + i * 16); b.writeDoubleLE(y, flat + i * 16 + 8); b.writeDoubleLE(z, flat + points.length * 16 + 16 + i * 8); });
    }
    head.writeInt32BE(n + 1, 0); head.writeInt32BE(b.length / 2, 4); out.push(head, b);
  });
  return Buffer.concat(out);
}
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);

test("the grid has its datum shift, so known places land where they are", () => {
  // The Grand-Place and the Atomium. Without the shift between the datums, both would be about 100 m off.
  for (const [lat, lon, e, n] of [[50.8467, 4.3525, 148855.4, 170699.7], [50.89489, 4.34155, 148084.8, 176060.6]]) {
    const at = toGrid(lat, lon), [lon2, lat2] = fromGrid(...at);
    near(at[0], e, 2); near(at[1], n, 2); near(lat2, lat, 1e-6); near(lon2, lon, 1e-6);
  }
});

test("the squares of a box hold all of it", () => {
  const all = new Set(squaresIn(BRUSSELS).map(String));
  for (const lat of [BRUSSELS[0], BRUSSELS[2]]) for (const lon of [BRUSSELS[1], BRUSSELS[3]]) { const [e, n] = toGrid(lat, lon); assert.ok(all.has(`${Math.floor(e / 1000)},${Math.floor(n / 1000)}`)); }
});

test("roofs are read from the region's files, with their holes, above the building's floor", () => {
  const floor = [[0, 0, 20], [20, 0, 20], [20, 20, 20], [0, 20, 20], [0, 0, 20]], roof = floor.map(([x, y]) => [x, y, 32]), yard = [[5, 5, 32], [5, 15, 32], [15, 15, 32], [15, 5, 32], [5, 5, 32]];
  const rows = rowsOf(dbf([["GML_ID", 6], ["BUSOLID_ID", 24], ["TYPE", 14]], [["a", "https://x/BuSolid/7", "GROUNDSURFACE"], ["b", "https://x/BuSolid/7", "ROOFSURFACE"], ["c", "https://x/BuSolid/7", "WALLSURFACE"], ["d", "https://x/BuSolid/8", "ROOFSURFACE"]]), ["BUSOLID_ID", "TYPE"]);
  assert.deepEqual(rows[1], { BUSOLID_ID: "https://x/BuSolid/7", TYPE: "ROOFSURFACE" });
  const shapes = surfacesOf(shp([[floor], [roof, yard], [floor], null]));
  assert.equal(shapes[3], null);
  // The last corner repeats the first in the file.
  assert.deepEqual(shapes[1].map((r) => r.length), [4, 4]);
  const [h, ...more] = housesOf(rows, shapes);
  assert.equal(more.length, 0);
  assert.deepEqual([h.id, h.floor, h.m, h.ring.length], ["7", 20, 12, 4]);
  assert.deepEqual([h.planes[0].size, h.planes[0].hi, h.planes[0].holes.length], [300, 12, 1]);
});

test("heights count from the bare ground, because the survey's floors lie under it", () => {
  const h = { id: "7", floor: 20, m: 12, ring: [[0, 0], [10, 0], [10, 10], [0, 10]], planes: [{ lo: 8, hi: 12, size: 90 }, { lo: 1, hi: 1.2, size: 10 }] };
  const low = onGround(h, (x) => (x > 5 ? 21.1 : 22));
  assert.deepEqual([low.m, low.planes], [10.9, [{ lo: 6.9, hi: 10.9, size: 90 }]]);
  // Ground that is missing or lies lower than the floor changes nothing, and a hole in the scan can't swallow a house.
  assert.equal(onGround(h, () => 0).m, 12);
  assert.equal(onGround(h, () => 18).m, 12);
  assert.equal(onGround(h, () => 40).m, 7);
});

test("leaves are far brighter in infrared than in red", () => {
  assert.equal(isLeaf(180, 80), true);
  assert.equal(isLeaf(120, 110), false);
  assert.equal(isLeaf(50, 10), false);
});

test("the parks' trees come with their spot and their species", () => {
  const tree = (pos, name) => `<gml:featureMember><bru:tree><bru:geom><gml:Point><gml:pos>${pos}</gml:pos></gml:Point></bru:geom>${name ? `<bru:essence>${name}</bru:essence>` : ""}</bru:tree></gml:featureMember>`;
  assert.deepEqual(parkTreesIn(tree("148000.5 170000.25", "Fagus sylvatica") + tree("148001 170001")), [[148000.5, 170000.25, "Fagus sylvatica"]]);
});

const CENTER = [50.8467, 4.3525], [E, N] = toGrid(...CENTER), box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [E + x, N + y]);
const line = (ring) => [...ring, ring[0]].map(([e, n]) => { const [lon, lat] = fromGrid(e, n); return { lat, lon }; });
const survey = (ring, planes, color = "#777777") => ({ id: "1", m: Math.max(...planes.flat().map((c) => c[2])), ring, color, planes: planes.map((p) => planeOf(p)) }), up = (ring, h) => ring.map(([x, y], i) => [x, y, Array.isArray(h) ? h[i] : h]);
const opts = (houses) => ({ center: CENTER, read: async () => houses });

test("a house takes the roof of the survey's house on the same ground", async () => {
  const west = box(0, 0, 5, 12), east = box(5, 0, 10, 12), b = { type: "way", id: 5, tags: { building: "house" }, geometry: line(box(0, 0, 10, 12)) };
  await brusselsRoofs([b], BRUSSELS, opts([survey(box(0, 0, 10, 12), [up(west, [9, 13, 13, 9]), up(east, [13, 9, 9, 13])])]));
  assert.equal(b.tags.height, "13.0");
  assert.deepEqual([b.official.eaves, b.official.rise, b.official.shape, b.official.color], [9, 4, 3, "#777777"]);
});

test("one outline on the map around three houses of the survey becomes three", async () => {
  const b = { type: "way", id: 6, tags: { building: "yes" }, geometry: line(box(0, 0, 18, 10)) }, rows = [[0, 12], [6, 15], [12, 9]].map(([x, h]) => survey(box(x, 0, x + 6, 10), [up(box(x, 0, x + 6, 10), h)]));
  const { sections } = await brusselsRoofs([b], BRUSSELS, opts(rows));
  assert.deepEqual(sections.map((s) => s.tags.height).sort(), ["12.0", "15.0", "9.0"]);
});

test("a church keeps each of its roof planes, and a mapped height that is far too low goes", async () => {
  const b = { type: "way", id: 7, tags: { building: "church", height: "10" }, geometry: line(box(0, 0, 40, 15)) };
  const { sections, differ } = await brusselsRoofs([b], BRUSSELS, opts([survey(box(0, 0, 40, 15), [up(box(0, 0, 8, 15), 45), up(box(8, 0, 40, 7.5), [14, 14, 22, 22]), up(box(8, 7.5, 40, 15), [22, 22, 14, 14])])]));
  assert.equal(sections.length, 3);
  assert.equal(sections.filter((s) => s.tags["roof:shape"] === "skillion").length, 2);
  assert.equal(b.tags.height, "45.0");
  assert.equal(differ.length, 1);
});

test("a house with long low rooms behind it stands as high as its own roof", () => {
  const his = (list) => mainPlanes(list.map(([hi, size]) => ({ hi, size }))).map((p) => p.hi);
  assert.deepEqual(his([[33.4, 100], [30.5, 130], [5, 230]]), [33.4, 30.5]);
  // A small tower on a hall doesn't lift the hall, and a chimney isn't a roof.
  assert.deepEqual(his([[40, 60], [8, 500]]), [40, 8]);
  assert.deepEqual(his([[14, 2], [9, 80], [3, 60]]), [14, 9]);
  assert.deepEqual(his([[6, 50], [3, 60]]), [6, 3]);
});

test("a part around a yard gets the height of its own roof, not of the yard", () => {
  const wing = [[0, 0], [30, 0], [30, 10], [10, 10], [10, 30], [0, 30]], yard = [[10, 10], [30, 10], [30, 30], [10, 30]], flat = (ring, hi, size) => ({ ring, hi, lo: hi, size, tilt: 0, faces: 0 });
  assert.equal(roofOver(wing, [flat(yard, 2, 400), flat(wing, 25, 500)]), 25);
  assert.equal(roofOver(yard, [flat(yard, 2, 400), flat(wing, 25, 500)]), 2);
  assert.equal(roofOver(yard, []), 0);
});

test("parts that a mapper drew get their measured height, and can't stand far above the whole building", () => {
  const after = (tags, here, tall) => { measurePart(tags, here, tall); return tags; };
  assert.equal(after({ "building:levels": "40" }, 104.5, 104.5).height, "104.5");
  assert.equal(after({ height: "134" }, 101.2, 101.2).height, "101.2");
  assert.equal(after({ height: "118", min_height: "105", "building:part": "yes" }, 101.2, 101.2)["building:part"], "no");
  // A mast or a spire that the survey missed stays, and so does a tower that is newer than it.
  assert.equal(after({ height: "150" }, 146.5, 146.5).height, "150");
  assert.equal(after({ height: "90" }, 12, 12).height, "90");
  // Nothing measured, or a part that begins at a higher floor.
  assert.equal(after({ "building:levels": "4" }, 0, 20).height, undefined);
  assert.equal(after({ "building:levels": "7", "building:min_level": "4" }, 30, 30).height, undefined);
});

test("the map asks this file for places in Brussels, and not for its neighbors", () => {
  assert.equal(mostTreesIn([50.8467, 4.3525]), 90_000);
  // Antwerp and Lille.
  for (const at of [[51.2213, 4.3997], [50.6366, 3.0635]]) assert.notEqual(mostTreesIn(at), 90_000);
});
