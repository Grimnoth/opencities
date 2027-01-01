import assert from "node:assert/strict";
import { test } from "node:test";
import { treesIn, volumesIn } from "../src/builder/buenos-aires.mjs";

const BOX = [-34.65, -58.42, -34.57, -58.34];
/** A square, clockwise as the outside of a shape is, or the other way for a courtyard. The last corner repeats the first. */
const square = (lon, lat, s, hole = false) => { const r = [[lon, lat], [lon, lat + s], [lon + s, lat + s], [lon + s, lat], [lon, lat]]; return hole ? r.reverse() : r; };
/** A shapefile and its table, from [rings, parcel, height] for each volume. */
function files(volumes) {
  const shapes = volumes.map(([rings]) => {
    const points = rings.flat(), b = Buffer.alloc(8 + 44 + rings.length * 4 + points.length * 16);
    b.writeInt32BE((b.length - 8) / 2, 4); b.writeInt32LE(5, 8); b.writeInt32LE(rings.length, 44); b.writeInt32LE(points.length, 48);
    [Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[0])), Math.max(...points.map((p) => p[1]))].forEach((v, i) => b.writeDoubleLE(v, 12 + i * 8));
    let at = 0;
    rings.forEach((r, i) => { b.writeInt32LE(at, 52 + i * 4); at += r.length; });
    points.forEach(([x, y], i) => { b.writeDoubleLE(x, 52 + rings.length * 4 + i * 16); b.writeDoubleLE(y, 60 + rings.length * 4 + i * 16); });
    return b;
  });
  const head = Buffer.alloc(97), rows = Buffer.from(volumes.map(([, smp, m]) => ` ${smp.padEnd(12)}${String(m).padStart(8)}`).join(""));
  head.writeUInt16LE(97, 8); head.writeUInt16LE(21, 10); head.write("smp", 32, "latin1"); head[48] = 12; head.write("altura", 64, "latin1"); head[80] = 8; head[96] = 13;
  return [Buffer.concat([Buffer.alloc(100), ...shapes]), Buffer.concat([head, rows])];
}

test("a volume keeps its height, its parcel and its courtyard", () => {
  const [q, ...rest] = volumesIn(...files([[[square(-58.38, -34.6, 0.001), square(-58.3797, -34.5997, 0.0002, true)], "03-012-004", 33.1]]), BOX);
  assert.equal(rest.length, 0);
  assert.deepEqual([q.m, q.home, q.ring.length, q.holes.length, q.holes[0].length, q.main], [33.1, "03-012-004", 4, 1, 4, true]);
});

test("a shape with two outsides becomes two volumes, and a courtyard stays with its own", () => {
  const out = volumesIn(...files([[[square(-58.38, -34.6, 0.001), square(-58.37, -34.6, 0.001), square(-58.3697, -34.5997, 0.0002, true)], "a", 12]]), BOX);
  assert.deepEqual(out.map((q) => q.holes.length), [0, 1]);
});

test("heights that can't be right and volumes outside the box are left out", () => {
  // Barracas has one of 830 m. The city's tallest tower is about 235 m.
  const here = [square(-58.38, -34.6, 0.001)];
  assert.deepEqual(volumesIn(...files([[here, "a", 830], [here, "b", 280], [here, "c", 0.5], [here, "d", 221.4], [[square(-58.6, -34.6, 0.001)], "e", 9]]), BOX).map((q) => q.home), ["d"]);
});

test("a height that is only a count of floors gets their usual height here", () => {
  // The city wrote 2.8 m for each floor. Buildings with a height on the map have about 3.05 m.
  const here = [square(-58.38, -34.6, 0.001)];
  assert.deepEqual(volumesIn(...files([[here, "a", 84], [here, "b", 5.6], [here, "c", 13.5]]), BOX).map((q) => [q.m, q.counted]), [[91.5, true], [6.1, true], [13.5, false]]);
});

test("a shed is no house of its own", () => {
  assert.equal(volumesIn(...files([[[square(-58.38, -34.6, 0.00003)], "a", 3]]), BOX)[0].main, false);
});

test("trees get their spot, height and shape, also from a line with a comma in quotes", () => {
  const csv = 'long,lat,direccion,nombre_cientifico,altura_arbol\n-58.38,-34.6,"PELLEGRINI, CARLOS 1345",Platanus x acerifolia,14.0\n-58.381,-34.6,X,Jacaranda mimosifolia,\n-58.6,-34.6,X,Tilia x moltkei,8\n-58.382,-34.6,X,Tipuana tipu,90\n';
  const out = treesIn(csv, { lon: "long", lat: "lat", name: "nombre_cientifico", tall: "altura_arbol" }, BOX);
  assert.deepEqual(out.map((t) => [t.lon, t.tall]), [[-58.38, 14], [-58.381, 8], [-58.382, 8]]);
  assert.ok(out.every((t) => "shape" in t));
});
