import assert from "node:assert/strict";
import test from "node:test";
import { arcadeRows, arcadesOf } from "../src/builder/arcades.mjs";
import { area, inside } from "../src/builder/geo.mjs";
import { fieldsFrom, greenFrom, plotsFrom, treesFrom } from "../src/builder/greenery.mjs";
import { riversIn } from "../src/builder/records.mjs";
import { fromGrid, readShapes } from "../src/builder/taichung.mjs";
import { isUndrawn } from "../src/builder/undrawn.mjs";

/** A shapefile and its table, with one building for each list of rings. */
function files(shapes, floors) {
  const bodies = shapes.map((rings) => {
    if (!rings) return Buffer.alloc(4);
    const all = rings.flat(), b = Buffer.alloc(44 + rings.length * 4 + all.length * 16), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    b.writeInt32LE(15, 0); [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].forEach((v, i) => b.writeDoubleLE(v, 4 + i * 8));
    b.writeInt32LE(rings.length, 36); b.writeInt32LE(all.length, 40);
    let from = 0; rings.forEach((r, i) => { b.writeInt32LE(from, 44 + i * 4); from += r.length; });
    all.flat().forEach((v, i) => b.writeDoubleLE(v, 44 + rings.length * 4 + i * 8));
    return b;
  });
  const shp = Buffer.concat([Buffer.alloc(100), ...bodies.flatMap((b, i) => { const h = Buffer.alloc(8); h.writeInt32BE(i + 1, 0); h.writeInt32BE(b.length / 2, 4); return [h, b]; })]);
  const field = (name, width) => { const f = Buffer.alloc(32); f.write(name, 0, "latin1"); f[16] = width; return f; }, head = Buffer.alloc(32);
  head.writeUInt16LE(97, 8); head.writeUInt16LE(7, 10);
  return [shp, Buffer.concat([head, field("ID", 4), field("B1D", 2), Buffer.from([13]), Buffer.from(floors.map((n, i) => ` ${String(i).padStart(4)}${String(n).padStart(2)}`).join(""), "latin1")])];
}
const square = (x, y, s) => [[x, y], [x, y + s], [x + s, y + s], [x + s, y], [x, y]];

test("the city's survey gives outlines and floors, even after an empty shape and around a courtyard", () => {
  const [shp, dbf] = files([square(0, 0, 10), null, square(20, 0, 30), square(900, 0, 10)].map((r, i) => (r ? (i === 2 ? [r, square(30, 10, 5)] : [r]) : null)), [3, 9, 12, 5]);
  const found = readShapes(shp, dbf, [-5, -5, 100, 100]);
  assert.deepEqual(found.map((q) => q.floors), [3, 12]);
  assert.deepEqual(found.map((q) => q.ring.length), [4, 4]);
});

test("Taiwan's grid lands on the right spot", () => {
  const [lon, lat] = fromGrid(221466.3025, 2682872.0036);
  assert.ok(Math.abs(lon - 120.719) < 2e-6 && Math.abs(lat - 24.2512) < 2e-6, `${lat}, ${lon}`);
});

test("shops on a named street stand back under their upper floors, on pillars at the curb", () => {
  // Two neighbors on a street that runs east, one behind them, and a low shed. Half meters.
  const house = (x, y, height = 10) => ({ ring: [[x, y], [x + 10, y], [x + 10, y + 30], [x, y + 30]], height }), row = [house(0, 12), house(10, 12)], behind = house(0, 60), shed = house(20, 12, 3);
  const out = arcadesOf([...row, behind, shed], [[[-100, 0], [100, 0]]]);
  assert.deepEqual([...out.keys()], row);
  for (const h of row) { const { shop } = out.get(h); assert.ok(Math.min(...shop.map((p) => p[1])) >= 18, "the shop stands back"); assert.ok(area(shop) < area(h.ring)); }
  assert.equal(row.reduce((n, h) => n + out.get(h).posts.length, 0), 3, "neighbors share a pillar");
  const [upper, shop, post] = arcadeRows(row[0], out.get(row[0]), 7, 0);
  assert.deepEqual([upper[0], upper[1], upper[2]], [20, 7, 6]);
  assert.deepEqual([shop[0], shop[1], post[1]], [7, 0, 0]);
});

test("a building site on the map doesn't count as a building, but an ordinary house does", () => {
  assert.ok(isUndrawn({ building: "construction" }) && isUndrawn({ building: "yes", location: "underground" }));
  assert.ok(isUndrawn({ building: "yes", man_made: "outfall" }));
  assert.ok(!isUndrawn({ building: "house" }) && !isUndrawn(undefined));
});

test("a garage below the street isn't drawn, but a layer below 0 alone hides nothing", () => {
  const garage = { building: "yes", parking: "underground", layer: "-1" };
  assert.ok(isUndrawn(garage));
  assert.ok(!isUndrawn({ ...garage, location: "surface" }) && !isUndrawn({ building: "apartments", parking: "underground" }));
  assert.ok(!isUndrawn({ building: "house", layer: "-1" }) && !isUndrawn({ building: "parking", parking: "multi-storey", layer: "-1" }));
});

test("a river the map lacks is added like one of its own, and only in its city", () => {
  const { ways, source } = riversIn([24.2525, 120.7232]);
  assert.equal(ways[0].tags.waterway, "river");
  assert.ok(ways[0].geometry.length > 10 && ways[0].geometry.every((q) => q.lat > 24.2 && q.lat < 24.3 && q.lon > 120.7 && q.lon < 120.75));
  assert.match(source.name, /Copernicus/);
  assert.equal(riversIn([51.5, -0.12]), null);
});

test("trees stand close where the satellite sees green, and nowhere on bare ground", () => {
  // The north half is leafy, the south half paved.
  const n = 10, photo = new Uint8Array(n * n * 3); for (let i = 0; i < n * n; i++) photo.set(i < (n * n) / 2 ? [200, 25, 40] : [80, 75, 70], i * 3);
  const tree = treesFrom(greenFrom(photo, n, 3, 100)), count = (sign) => { let k = 0; for (let x = -190; x < 190; x += 15) for (let y = 10; y < 190; y += 15) if (tree([x, y * sign])) k++; return k; };
  assert.ok(count(1) > 250, `${count(1)}`);
  assert.equal(count(-1), 0);
  assert.equal(tree([500, 0]), false);
});

test("green ground the map lacks gets an outline, without gaps where its squares meet", () => {
  // A green round of 300 m across, with paved ground in the middle.
  const green = (x, y) => (Math.hypot(x, y) < 300 && Math.hypot(x, y) > 60 ? 0.8 : 0.1), rings = fieldsFrom(green, 400), total = rings.reduce((s, r) => s + area(r), 0);
  assert.ok(rings.length > 4 && rings.every((r) => area(r) > 0));
  assert.ok(total > 60_000 && total < 73_000, `${total}`);
  for (const q of [[199, 7], [201, 7], [7, 199], [-150, -150]]) assert.equal(rings.filter((r) => inside(q, r)).length, 1, `${q}`);
  assert.deepEqual(fieldsFrom(() => 0.1, 400), []);
});

test("farmland is cut into plots, shaded by how green they are", () => {
  // Lush in the west, bare in the east, and houses in the north.
  const plots = plotsFrom((x) => (x < 0 ? 0.7 : 0.15), (x, y) => y < 0, 300), middle = ([, ...r]) => [0, 1].map((k) => (r[k] + r[k + 4]) / 2);
  assert.ok(plots.length > 100);
  for (const p of plots) { const [x, y] = middle(p); assert.ok(y < 0); if (Math.abs(x) > 60) assert.equal(p[0], x < 0 ? 2 : 0); }
});
