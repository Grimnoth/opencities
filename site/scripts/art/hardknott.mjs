// Hardknott Roman Fort and its bath house in the Lake District, as the low stone walls that stand there today.
// The lines of the walls, with the gaps at the four gates, come from OpenStreetMap (hardknott.json), under the ODbL.
// The fort's walls stand up to 2 m high, and the bath house's up to 1 m. The thickness of every wall and the height of the buildings inside are estimates.
// The walls follow the map's ground, so run it again after the ground changes:
//   node site/scripts/art/hardknott.mjs hardknott.glb
//   npm run landmark -- places/gb/lake-district-national-park hardknott.glb --building w43060434 --at "54.4027,-3.20535" --name "Hardknott Roman Fort" --by dirk1978 --source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/hardknott.mjs" --license ODbL-1.0
import { readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const AT = [54.4027, -3.20535], read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const lines = read("hardknott.json"), folder = "../../../places/gb/lake-district-national-park/", { center } = read(`${folder}place.json`), ground = groundFrom(read(`${folder}scene.json`).hills);
const { from } = project(center), kx = from([2, 0]).lon - center[1], ky = from([0, 2]).lat - center[0];
/** Meters east and north of the map's center. */
const spot = ([lat, lon]) => [(lon - center[1]) / kx, (lat - center[0]) / ky], middle = spot(AT), up = ([x, y]) => ground([x * 2, y * 2]), foot = up(middle);
/** Height above the ground, thickness, and how far apart the wall is fitted to the slope, in meters. */
const WALLS = { fort: [2, 1.5, 3], towers: [2, 0.9, 3], inside: [1, 0.8, 3], bath: [1, 0.7, 2] };
const STONE = [0.29, 0.29, 0.26, 1], TURF = [0.13, 0.17, 0.06, 1], soup = { ashlar: { at: [], normal: [] }, stone: { at: [], normal: [] } };

const face = (kind, a, b, c, d) => {
  const [u, v] = [b, d].map((p) => p.map((q, i) => q - a[i])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
  for (const p of [a, b, c, a, c, d]) { soup[kind].at.push(...p); soup[kind].normal.push(...n.map((q) => q / l)); }
};
/** One straight piece of wall with a level across its top, sunk into the ground so no gap shows on a slope. */
function piece(p, q, [tall, thick]) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]), side = [(-(q[1] - p[1]) / long) * (thick / 2), ((q[0] - p[0]) / long) * (thick / 2)];
  const corner = ([x, y], s, h) => [x + side[0] * s - middle[0], h - foot, -(y + side[1] * s - middle[1])];
  const [a, b] = [p, q].map((e) => [up(e) - 1.2, up(e) + tall]), [pl, pr, ql, qr] = [[p, 1], [p, -1], [q, 1], [q, -1]].map(([e, s]) => [0, 1].map((k) => corner(e, s, (e === p ? a : b)[k])));
  face("ashlar", ql[0], pl[0], pl[1], ql[1]);
  face("ashlar", pr[0], qr[0], qr[1], pr[1]);
  face("ashlar", pl[0], pr[0], pr[1], pl[1]);
  face("ashlar", qr[0], ql[0], ql[1], qr[1]);
  face("stone", pl[1], pr[1], qr[1], ql[1]);
}
for (const [kind, ways] of Object.entries(lines)) for (const way of Object.values(ways)) {
  const [, thick, step] = WALLS[kind], line = way.map(spot);
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]], long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(long / step)), over = thick * 0.35;
    // Each stretch reaches a little past its corners, so they close.
    const e = [((q[0] - p[0]) / long) * over, ((q[1] - p[1]) / long) * over], a = [p[0] - e[0], p[1] - e[1]], b = [q[0] + e[0], q[1] + e[1]], on = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k < n; k++) piece(on(k / n), on((k + 1) / n), WALLS[kind]);
  }
}

// A plain glTF Binary file.
const parts = [], views = [], accessors = [];
let size = 0;
const add = (list, limits) => { const b = Buffer.from(new Float32Array(list).buffer), axis = (f) => [0, 1, 2].map((j) => list.reduce((m, v, i) => (i % 3 === j ? f(m, Math.fround(v)) : m), f === Math.min ? Infinity : -Infinity)); views.push({ buffer: 0, byteOffset: size, byteLength: b.length }); parts.push(b); size += b.length; return accessors.push({ bufferView: views.length - 1, componentType: 5126, count: list.length / 3, type: "VEC3", ...(limits && { min: axis(Math.min), max: axis(Math.max) }) }) - 1; };
const primitives = Object.values(soup).map((s, material) => ({ attributes: { POSITION: add(s.at, true), NORMAL: add(s.normal) }, material }));
const json = Buffer.from(JSON.stringify({ asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives }], materials: [["ashlar", STONE], ["stone", TURF.map((v, i) => (v + STONE[i]) / 2)]].map(([name, baseColorFactor]) => ({ name, pbrMetallicRoughness: { baseColorFactor } })), accessors, bufferViews: views, buffers: [{ byteLength: size }] }));
const text = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]), word = (...n) => { const b = Buffer.alloc(n.length * 4); n.forEach((v, i) => b.writeUInt32LE(v, i * 4)); return b; };
writeFileSync(process.argv[2] ?? "hardknott.glb", Buffer.concat([word(0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a), text, word(size, 0x004e4942), ...parts]));
console.log(`${Object.values(soup).reduce((n, s) => n + s.at.length / 9, 0)} triangles, on ground ${foot.toFixed(1)} m above the map's lowest.`);
