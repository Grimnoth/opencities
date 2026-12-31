// Girona's five landmarks, drawn for the map: the Cathedral, the Basilica of Sant Feliu, the Arab Baths, Sant Pere de Galligants and the Pont de les Peixateries Velles.
//   node site/scripts/art/girona.mjs places/es/girona
// Run it again after the place is built again, and then run `npm run roads -- places/es/girona`. A second run changes nothing.
// Outlines come from OpenStreetMap. Heights, photos and what is estimated are in places/es/girona/SOURCES.md.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cutTo } from "../../../packages/opencities/src/builder/cities/es-girona.mjs";
import { cross, dot, glb, shape, sub } from "./tools.mjs";

const folder = process.argv[2];
if (!folder) throw new Error("Say which place: node site/scripts/art/girona.mjs places/es/girona");
const { PI, cos, hypot, sin } = Math, BY = "gonzalolebron", CHECKED = "2026-12-30", HOME = [41.987, 2.826], NORTH = 111320, EAST = NORTH * cos((HOME[0] * PI) / 180);
const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = json("place.json"), under = groundFrom(json("scene.json").hills);
const spot = ([e, n]) => [HOME[0] + n / NORTH, HOME[1] + e / EAST];
/** The map's own ground at a spot, in meters above its zero. */
const ground = (p) => { const [lat, lon] = spot(p); return under([(lon - center[1]) * 2 * NORTH * cos((center[0] * PI) / 180), (lat - center[0]) * 2 * NORTH]); };

/** Drawing in meters east and north of `HOME`, and up from the map's zero, for a model that stands at `o`. */
function kit(o) {
  const s = shape(), zero = ground(o), P = ([u, v, y]) => [u - o[0], y - zero, o[1] - v];
  /** A flat piece with straight edges, seen from the side that `out` points to. */
  const flat = (m, corners, out) => {
    const q = corners.map(P), d = sub(P(out), P([0, 0, 0]));
    if (dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), d) < 0) q.reverse();
    for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]);
  };
  /** Walls up from an outline of [u, v] corners, with a flat top. Heights can differ from corner to corner, and `open` names the sides without a wall. */
  const prism = (m, line, y0, y1, top = m, open = () => false) => {
    const area = line.reduce((a, [x, y], i) => { const [p, q] = line[(i + 1) % line.length]; return a + x * q - p * y; }, 0), r = area > 0 ? line : [...line].reverse(), low = (p) => (typeof y0 === "function" ? y0(p) : y0), high = (p) => (typeof y1 === "function" ? y1(p) : y1);
    r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (!open(a, b)) flat(m, [[...a, low(a)], [...b, low(b)], [...b, high(b)], [...a, high(a)]], [b[1] - a[1], a[0] - b[0], 0]); });
    for (const f of ShapeUtils.triangulateShape(r.map(([x, y]) => new Vector2(x, y)), [])) flat(top, f.map((i) => [...r[i], high(r[i])]), [0, 0, 1]);
  };
  const box = (m, u0, u1, v0, v1, y0, y1) => prism(m, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y0, y1);
  /** A solid with `n` sides around a spot, as [radius, height] from the bottom up. */
  const lathe = (m, list, n, { at: [u, v] = [0, 0], start = 0, cap = true } = {}) => s.skin(m, list.map(([r, y]) => Array.from({ length: n }, (_, i) => P([u + r * cos(start + (i / n) * 2 * PI), v + r * sin(start + (i / n) * 2 * PI), y]))), { cap });
  /** Things on a wall from `a` to `b`, seen from its right side: `s` runs along it, and `d` out of it. */
  const wall = (a, b) => {
    const long = hypot(b[0] - a[0], b[1] - a[1]), c = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [c[1], -c[0]], at = (q, d, y) => [a[0] + c[0] * q + n[0] * d, a[1] + c[1] * q + n[1] * d, y];
    return { long, /* The map keeps whole decimeters, so layers that lie closer than that are spread out */ plate: (m, near, list) => { const d = near < 0.5 ? near * 2 : near + 0.1; flat(m, list.map(([q, y]) => at(q, d, y)), [...n, 0]); }, block: (m, s0, s1, d0, d1, y0, y1) => prism(m, [[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([q, d]) => at(q, d, 0).slice(0, 2)), y0, y1) };
  };
  /** Walls from an outline, down into the slope that they stand on. */
  const body = (m, line, y1, top = m) => prism(m, line, (p) => ground(p) - 1.5, y1, top);
  /** A hall with a ridge from `a` to `b`: how far its sides stand from the ridge, and how high its eaves and ridge are. */
  const hall = (m, roof, a, b, half, eave, ridge) => {
    const w = wall(a, b), c = [(b[0] - a[0]) / w.long, (b[1] - a[1]) / w.long], n = [c[1] * half, -c[0] * half], at = (p, k, y, out = 0) => [p[0] + n[0] * k + c[0] * out, p[1] + n[1] * k + c[1] * out, y];
    body(m, [at(a, -1), at(a, 1), at(b, 1), at(b, -1)].map((p) => p.slice(0, 2)), eave);
    for (const [p, k] of [[a, -1], [b, 1]]) flat(m, [at(p, -1, eave), at(p, 1, eave), at(p, 0, ridge)], [c[0] * k, c[1] * k, 0]);
    for (const k of [-1, 1]) flat(roof, [at(a, k * 1.04, eave, -0.3), at(b, k * 1.04, eave, 0.3), at(b, 0, ridge + 0.1, 0.3), at(a, 0, ridge + 0.1, -0.3)], [n[0] * k, n[1] * k, half]);
  };
  /** A square post with a point on top. */
  const pinnacle = (m, u, v, y0, y1, r) => { lathe(m, [[r, y0], [r, y0 + (y1 - y0) * 0.45]], 4, { at: [u, v], start: PI / 4 }); lathe(m, [[r * 1.25, y0 + (y1 - y0) * 0.45], [0.05, y1]], 4, { at: [u, v], start: PI / 4 }); };
  /** The corners of a round or many-sided tower, counterclockwise from above. */
  const sides = ([u, v], r, n, start = 0) => Array.from({ length: n }, (_, i) => [u + r * cos(start + (i / n) * 2 * PI), v + r * sin(start + (i / n) * 2 * PI)]);
  /** Each side of an outline as a wall seen from outside, or from inside with `inner`. */
  const around = (line, inner) => line.map((a, i) => { const b = line[(i + 1) % line.length]; return inner ? wall(b, a) : wall(a, b); });
  return { s, P, flat, prism, box, lathe, wall, body, hall, pinnacle, sides, around };
}
/** The outline of an opening with a round head. */
const arch = (q, half, y0, y1) => [[q - half, y0], [q + half, y0], ...Array.from({ length: 9 }, (_, i) => [q + half * cos((i / 8) * PI), y1 - half + half * sin((i / 8) * PI)])];
const disc = (q, r, y) => Array.from({ length: 12 }, (_, i) => [q + r * cos((i / 12) * 2 * PI), y + r * sin((i / 12) * 2 * PI)]);
const scratch = mkdtempSync(join(tmpdir(), "girona-"));
async function put(k, at, o) {
  const file = join(scratch, "model.glb");
  writeFileSync(file, glb(k.s));
  await addLandmark(folder, file, { by: BY, at: spot(at), source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/girona.mjs", license: "MIT", ...o }, console.log);
}
/** A round window: a ring, dark glass and thin spokes. */
const rose = (w, stone, dark, q, y, r, n) => { w.plate(stone, 0.1, disc(q, r * 1.25, y)); w.plate(dark, 0.16, disc(q, r, y)); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, c = [cos(a), sin(a)], e = [-c[1] * 0.09 * r, c[0] * 0.09 * r]; w.plate(stone, 0.2, [[q + e[0], y + e[1]], [q - e[0], y - e[1]], [q + c[0] * r - e[0], y + c[1] * r - e[1]], [q + c[0] * r + e[0], y + c[1] * r + e[1]]]); } w.plate(stone, 0.22, disc(q, r * 0.22, y)); };
const DARK = "stone #3d3630", GLASS = "glass #4a5561", TILE = "tile #a87050";

// The Cathedral: one wide Gothic nave behind a Baroque front, a choir with chapels around it, and the cloister with its round tower
{
  const at = [10, 40], k = kit(at), STONE = "stone #cdc1a8", PALE = "stone #d9cfba", OLD = "stone #b9a988", ROOF = "stone #b3a58c";
  k.body(STONE, [[-15.3, 24.4], [38.4, 24.4], [38.4, 48.4], [-15.3, 48.4]], 90); k.flat(ROOF, [[-14.6, 24.4, 90], [38.4, 24.4, 90], [38.4, 36.4, 93.4], [-14.6, 36.4, 93.4]], [0, -1, 4]); k.flat(ROOF, [[-14.6, 48.4, 90], [38.4, 48.4, 90], [38.4, 36.4, 93.4], [-14.6, 36.4, 93.4]], [0, 1, 4]); k.flat(STONE, [[38.4, 24.4, 90], [38.4, 48.4, 90], [38.4, 36.4, 93.4]], [1, 0, 0]);
  // The unfinished north tower, the chapels between the buttresses, and the old bell tower, which holds up the nave
  k.body(STONE, [[-15.1, 48.4], [-8.4, 48.4], [-8.4, 54.6], [-15.1, 54.6]], 78); k.body(STONE, [[-8.4, 48.4], [38.4, 48.4], [38.4, 51.8], [-8.4, 51.8]], 69, ROOF); k.body(STONE, [[1, 18.7], [38.3, 18.7], [38.3, 24.4], [1, 24.4]], 68, ROOF); k.body(STONE, [[16.2, 18.8], [38.3, 18.8], [38.3, 24.4], [16.2, 24.4]], 76.5, ROOF);
  for (const u of [2, 13.7]) { k.body(STONE, [[u - 1, 48.4], [u + 1, 48.4], [u + 1, 54.7], [u - 1, 54.7]], (p) => (p[1] > 50 ? 80 : 88)); k.body(STONE, [[u - 0.6, 15.6], [u + 1.4, 15.6], [u + 1.4, 24.4], [u - 0.6, 24.4]], (p) => (p[1] < 20 ? 78 : 88)); }
  for (const u of [28.6, 37.1]) k.body(STONE, [[u - 1.1, 18], [u + 1.1, 18], [u + 1.1, 24.4], [u - 1.1, 24.4]], (p) => (p[1] < 20 ? 82 : 88));
  k.body(OLD, [[25.4, 48.4], [34.8, 48.4], [34.8, 55.2], [25.4, 55.2]], 86.4); for (const w of k.around([[25.4, 48.4], [34.8, 48.4], [34.8, 55.2], [25.4, 55.2]]).slice(1)) for (const y of [70, 75.3, 80.6]) { w.plate(PALE, 0.06, [[0, y + 4.4], [w.long, y + 4.4], [w.long, y + 4.8], [0, y + 4.8]]); for (const q of [0.33, 0.67]) w.plate(DARK, 0.08, arch(w.long * q, 0.7, y, y + 3)); }
  const south = k.wall([-0.5, 24.4], [38.4, 24.4]), north = k.wall([38.4, 48.4], [-8, 48.4]);
  for (const q of [8.3, 22, 33]) { south.plate(PALE, 0.08, arch(q, 1.8, 77.5, 87.8)); south.plate(GLASS, 0.14, arch(q, 1.4, 78, 87.4)); } for (const q of [18.8, 30.5]) { north.plate(PALE, 0.08, arch(q, 1.8, 72, 87.4)); north.plate(GLASS, 0.14, arch(q, 1.4, 72.5, 87)); }
  // The west front: three stories of columns, the rose window and a row of small arches
  const w = k.wall([-15.3, 48.4], [-15.3, 24.4]), M = 12;
  w.block(STONE, 0, 24, -1.2, 0, 88, 92.7);
  w.block(PALE, -0.3, 24.3, 0, 0.5, 92.6, 93.8); w.block(PALE, 0, 24, 0, 0.25, 86, 86.5); for (let i = 0; i < 9; i++) { const q = 3.2 + i * 2.2; w.plate(PALE, 0.08, arch(q, 0.85, 87.1, 91.4)); w.plate(DARK, 0.14, arch(q, 0.6, 87.4, 91.1)); }
  rose(w, PALE, GLASS, M, 79.6, 3.6, 12);
  for (const [y0, y1, half] of [[47, 57, 8], [57, 65.4, 7.4], [65.4, 73, 5.6]]) { w.block(PALE, M - half, M + half, 0, 0.7, y0, y1); w.block(PALE, M - half - 0.4, M + half + 0.4, 0, 1.6, y1 - 0.9, y1); for (const q of [half - 0.7, half - 2.1, 2.9]) for (const e of [-1, 1]) { w.block(PALE, M + e * q - 0.4, M + e * q + 0.4, 0.7, 1.5, y0 + 0.4, y1 - 0.9); if (q === 2.9 && half > 6) w.plate(DARK, 0.75, arch(M + e * (half - 3.55), 0.55, y0 + 2.4, y1 - 2.4)); } }
  w.plate(DARK, 0.76, arch(M, 1.9, 47.5, 54.8)); w.plate(DARK, 0.76, arch(M, 1.5, 59, 63.4)); w.plate(DARK, 0.76, arch(M, 1.2, 66.8, 71));
  // The bell tower with its eight sides, its clock and its small dome
  const T = [-6.4, 19.9], S = PI / 8, face = (r, f) => k.around(k.sides(T, r, 8, S)).forEach(f);
  k.body(STONE, k.sides(T, 6.3, 8, S), 94); k.lathe(PALE, [[6.3, 93.4], [6.8, 94], [6.8, 94.6], [5.7, 95.1]], 8, { at: T, start: S }); k.lathe(STONE, [[5.6, 94.6], [5.6, 98.2], [5.75, 98.4], [5.6, 98.8], [5.6, 109.6]], 8, { at: T, start: S }); k.lathe(PALE, [[5.6, 109], [6.2, 109.6], [6.2, 110.3], [5.8, 110.4]], 8, { at: T, start: S });
  face(5.6, (f) => { f.plate(PALE, 0.08, arch(f.long / 2, 1.15, 99.3, 107.9)); f.plate(DARK, 0.14, arch(f.long / 2, 0.85, 99.6, 107.6)); f.plate(DARK, 0.1, arch(f.long / 2, 0.35, 96, 97.4)); for (const q of [0.2, f.long - 0.2]) f.block(PALE, q - 0.25, q + 0.25, 0, 0.2, 98.8, 109); for (let q = 0.4; q < f.long; q += 0.7) f.block(PALE, q - 0.1, q + 0.1, 0.05, 0.25, 110.3, 111.2); f.block(PALE, 0, f.long, 0, 0.3, 111.2, 111.45); });
  k.lathe(STONE, [[3.1, 110.3], [3.1, 113.6], [3.5, 113.9], [3.4, 114.2], [2.9, 115.4], [1.9, 116.5], [0.6, 117.1], [0.45, 117.6], [0.5, 118], [0.15, 119]], 16, { at: T }); k.around(k.sides(T, 3.1, 8, S)).forEach((f) => f.plate(DARK, 0.12, arch(f.long / 2, 0.55, 111, 113.2)));
  face(6.3, (f, i) => { if (i !== 3 && i !== 4) return; f.plate(PALE, 0.1, disc(f.long / 2, 1.75, 84.5)); f.plate("paint #efe8d6", 0.15, disc(f.long / 2, 1.4, 84.5)); f.plate(DARK, 0.2, [[f.long / 2 - 0.08, 84.5], [f.long / 2 + 0.08, 84.5], [f.long / 2 + 0.08, 85.7], [f.long / 2 - 0.08, 85.7]]); f.plate(DARK, 0.2, [[f.long / 2, 84.4], [f.long / 2 + 0.85, 84.4], [f.long / 2 + 0.85, 84.6], [f.long / 2, 84.6]]); f.plate(DARK, 0.1, arch(f.long / 2, 0.5, 87.6, 89.6)); });
  // The choir, the walk around it, its ring of chapels and the arches that hold it up
  const mid = [54, 36.3], ring = (r) => Array.from({ length: 9 }, (_, i) => [mid[0] + r * cos(-PI / 2 + (i / 8) * PI), mid[1] + r * sin(-PI / 2 + (i / 8) * PI)]), long = (r) => [[38.3, mid[1] - r], ...ring(r), [38.3, mid[1] + r]];
  k.body(STONE, long(16.6), 65.5, ROOF); k.body(STONE, long(11.6), 72, ROOF); k.body(STONE, long(6.1), 80, ROOF);
  for (const f of k.around(long(6.1)).slice(0, -1)) { const n = f.long > 5 ? 3 : 1; for (let i = 0; i < n; i++) { const q = (f.long * (i + 0.5)) / n; f.plate(PALE, 0.06, arch(q, 0.8, 73, 78.8)); f.plate(GLASS, 0.12, arch(q, 0.58, 73.3, 78.5)); } f.block(PALE, 0, f.long, -0.1, 0.25, 79.6, 80.7); }
  for (const f of k.around(long(16.6)).slice(0, -1)) { const n = f.long > 7 ? 3 : 1; for (let i = 0; i < n; i++) { const q = (f.long * (i + 0.5)) / n; f.plate(PALE, 0.06, arch(q, 1, 58.4, 63.6)); f.plate(GLASS, 0.12, arch(q, 0.75, 58.7, 63.3)); } f.block(PALE, 0, f.long, -0.1, 0.25, 65.2, 65.9); }
  for (const [p, q, e] of [...ring(6.2).map((p, i) => [p, ring(11.3)[i], ring(16.4)[i]]), ...[43, 48.5].flatMap((u) => [-1, 1].map((g) => [[u, mid[1] + g * 6.2], [u, mid[1] + g * 11.3], [u, mid[1] + g * 16.4]]))]) { k.pinnacle(PALE, ...p, 79, 85, 0.6); k.lathe(STONE, [[1, 64], [0.9, 77]], 4, { at: q, start: PI / 4 }); k.pinnacle(PALE, ...q, 77, 81.5, 0.7); k.pinnacle(PALE, ...e, 64, 70, 0.6); for (let i = 0; i < 4; i++) { const at = (t) => k.P([q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t, 74 + 4 * sin((t * PI) / 2)]); k.s.bar(STONE, at(i / 4), at((i + 1) / 4), 0.5, 0.7); } }
  // The sacristy, the chapter house, and the cloister around its garden
  k.body(OLD, [[32.4, 12.1], [40.1, 12.1], [40.1, 9.3], [48.8, 8.7], [48.5, 19.4], [32.4, 18.8]], 73, TILE); k.body(OLD, [[39.6, 53], [52.7, 53.5], [54.2, 59.1], [59.1, 72.3], [62.2, 71], [63.1, 74.7], [49.4, 79.7], [45.8, 73], [39.6, 57]], 69, TILE);
  k.body(OLD, [[-8.4, 54.7], [0.4, 54.6], [11.9, 89.4], [13.5, 97.5], [4.8, 94.5], [2.1, 86.9]], 65, TILE); k.body(OLD, [[11.9, 89.4], [19.5, 85.9], [44.1, 73.4], [49.4, 79.7], [42.3, 81.1], [22.3, 92.4], [13.5, 97.5]], 65, TILE);
  const court = [[18.3, 63.1], [38.7, 59.1], [44.1, 73.4], [33.5, 78.9], [23.8, 83.9], [20.6, 71.7]];
  k.body(OLD, [[0.4, 54.6], [14, 54.8], [39.6, 55.4], [38.7, 59.1], [18.3, 63.1]], 59.5, TILE); k.body(OLD, [[0.4, 54.6], [18.3, 63.1], [20.6, 71.7], [23.8, 83.9], [19.5, 85.9], [11.9, 89.4]], 59.5, TILE); k.body(OLD, [[38.7, 59.1], [39.6, 57], [45.8, 73], [44.1, 73.4]], 59.5, TILE);
  for (const f of k.around(court, true)) { const n = Math.round(f.long / 2.1); for (let i = 0; i < n; i++) f.plate(DARK, 0.06, arch((f.long * (i + 0.5)) / n, 0.72, 53.9, 57.2)); }
  k.body(OLD, k.sides([8.5, 98.7], 5.5, 24), 64); k.lathe(TILE, [[5.8, 63.9], [0.1, 65.4]], 24, { at: [8.5, 98.7] }); for (const f of k.around(k.sides([8.5, 98.7], 5.5, 24)).filter((_, i) => i % 4 === 2)) f.plate(DARK, 0.08, [[0.3, 60.8], [1.1, 60.8], [1.1, 62.2], [0.3, 62.2]]);
  k.body(OLD, k.sides([12.3, 81.8], 3.5, 8, S), 65.5); k.lathe(TILE, [[3.8, 65.3], [0.1, 67]], 8, { at: [12.3, 81.8], start: S });
  await put(k, at, { id: "girona-cathedral", building: "r1012115", name: "Girona Cathedral", notes: "The outlines are OpenStreetMap's. The nave, choir, chapels, cloister and towers are as high as the national laser scan saw them (IGN, CC BY 4.0), and the bell tower is as tall as OpenStreetMap says. The windows, columns, pinnacles, flying arches and colors are estimated from openly licensed photos. The angel on top is left out." });
}

// The Basilica of Sant Feliu: a Gothic church with a bell tower whose spire lost its tip
{
  const at = [-92, 108], k = kit(at), STONE = "stone #cbbd9f", PALE = "stone #d8ccb2", ROOF = "stone #b09f83", S = PI / 8, T = [-107.6, 125.2];
  k.body(STONE, [[-93.5, 117.1], [-86.9, 112.2], [-85.3, 117.5], [-70.5, 142.7], [-59.4, 140.9], [-65.2, 99.8], [-70.1, 90.4], [-73.5, 85], [-80.6, 81.5], [-85.5, 79.5], [-90.3, 75.1], [-105.9, 87.1], [-103.5, 90.2], [-123.8, 105.8], [-124.3, 109.5], [-122.1, 112.5], [-118.5, 113], [-115.2, 110.5], [-109.1, 117.5], [-101, 122.7]].reverse(), 44.5, TILE);
  k.hall(STONE, ROOF, [-111.9, 113.8], [-74, 85.5], 10.2, 49, 51.5); k.hall(STONE, ROOF, [-112, 113.9], [-74, 85.5], 5.3, 55, 57.8); k.body(STONE, k.sides([-73.6, 85.2], 6.2, 12), 47.5, ROOF); k.body(STONE, k.sides([-73.8, 85.4], 5.3, 12), 54.6); k.lathe(ROOF, [[5.5, 54.5], [0.1, 57]], 12, { at: [-73.8, 85.4] }); k.body(STONE, k.sides([-88.5, 79.2], 3.4, 12), 42); k.lathe(TILE, [[3.6, 41.9], [0.1, 43.4]], 12, { at: [-88.5, 79.2] });
  for (const g of [-1, 1]) { const w = g > 0 ? k.wall([-112, 113.9], [-74, 85.5]) : k.wall([-74, 85.5], [-112, 113.9]); for (let q = 5; q < w.long - 2; q += 6.8) { w.block(STONE, q - 0.4, q + 0.4, 5.2, 9.8, 48, 53.4); w.plate(GLASS, 5.36, arch(q + 3.4, 0.7, 51.2, 54.3)); } }
  // The chapel of Sant Narcís, with a wide low roof, and the Gothic cloister's side
  const oval = (r) => Array.from({ length: 20 }, (_, i) => [-77 + r * cos((i / 20) * 2 * PI), 120 + r * 1.12 * sin((i / 20) * 2 * PI)]); k.body(STONE, oval(9.4), 54.6); k.s.skin(TILE, [[9.8, 54.5], [0.2, 58]].map(([r, y]) => oval(r).map((p) => k.P([...p, y])))); k.body(STONE, [[-72, 130], [-63.6, 129], [-62.6, 137], [-69, 138]], 50, TILE);
  // The west front between the tower and a small fortified one
  const w = k.wall([-107.9, 118.6], [-116, 109.2]), M = w.long / 2; w.block(STONE, 0, w.long, -2, 0, ground([-113, 115]) - 1.5, 56.8); w.block(PALE, -0.2, w.long + 0.2, -2.1, 0.5, 56.8, 57.6); for (const q of [0.4, M, w.long - 0.4]) w.block(PALE, q - 0.35, q + 0.35, -0.6, 0.1, 57.6, 59.6); for (let q = 1.5; q < w.long; q += 1.6) w.block(PALE, q - 0.3, q + 0.3, -0.5, 0, 57.6, 58.5);
  rose(w, PALE, GLASS, M, 50.5, 2, 8); w.block(PALE, M - 3.6, M + 3.6, 0.2, 0.7, 28, 38.4); w.block(PALE, M - 4, M + 4, 0.2, 1.1, 37.6, 38.4); w.block(PALE, M - 2, M + 2, 0.2, 0.7, 38.4, 43.6); w.plate(DARK, 0.76, arch(M, 1.5, 29, 35)); w.plate(DARK, 0.76, arch(M, 0.7, 39.4, 42.6)); for (const q of [-2.9, -2.1, 2.1, 2.9]) w.block(PALE, M + q - 0.28, M + q + 0.28, 0.7, 1.1, 28, 37.6);
  k.body(STONE, k.sides([-121, 109.4], 2.9, 12), 46.5); k.lathe(PALE, [[2.9, 45.4], [3.3, 46], [3.3, 47.2]], 12, { at: [-121, 109.4] });
  // The tower: eight sides, two open stories, eight small points and the broken spire
  const post = (r) => k.sides(T, r, 8, S); k.body(STONE, post(6.2), 52, PALE); k.lathe(STONE, [[5.9, 51.8], [5.7, 69.6]], 8, { at: T, start: S }); for (const y of [40, 51.6, 60.4, 69.2]) k.lathe(PALE, [[y < 52 ? 6.2 : 5.75, y], [y < 52 ? 6.55 : 6.2, y + 0.4], [y < 52 ? 6.2 : 5.75, y + 0.9]], 8, { at: T, start: S, cap: y > 69 });
  k.around(post(5.8)).forEach((f) => { for (const [y0, y1] of [[53.6, 59.4], [62, 68.2]]) { f.plate(PALE, 0.04, arch(f.long / 2, 1.1, y0 - 0.3, y1 + 0.3)); f.plate(DARK, 0.1, arch(f.long / 2 - 0.45, 0.38, y0, y1 - 0.4)); f.plate(DARK, 0.1, arch(f.long / 2 + 0.45, 0.38, y0, y1 - 0.4)); } }); k.around(post(6.2)).forEach((f) => f.plate(DARK, 0.1, arch(f.long / 2, 0.6, 43.5, 49.5)));
  for (const p of post(5.6)) { k.lathe(STONE, [[0.75, 51], [0.65, 69.6]], 4, { at: p }); k.pinnacle(PALE, ...p, 69.6, 77.5, 0.6); }
  k.lathe(STONE, [[4.2, 70], [4, 74.4], [1.7, 87.4], [1.8, 87.6], [1.75, 88]], 8, { at: T, start: S }); k.around(post(4.1)).forEach((f) => f.plate(DARK, 0.08, arch(f.long / 2, 0.45, 70.8, 73.8)));
  await put(k, at, { id: "sant-feliu", building: "r1009233", name: "Basilica of Sant Feliu", notes: "The outlines are OpenStreetMap's, and the heights are the national laser scan's (IGN, CC BY 4.0). The windows, the west front, the points of the tower and the colors are estimated from openly licensed photos." });
}

// The Arab Baths, a Romanesque bathhouse with vaults and an open lantern on eight columns
{
  const at = [-25, 118], k = kit(at), STONE = "stone #b7a07c", PALE = "stone #cdbb99", LEAD = "tile #7d5444", L = [-23.9, 129.3], S = PI / 8;
  k.body(STONE, [[-39.2, 103.9], [-23.4, 102.4], [-22.2, 106.2], [-18.5, 115], [-31.9, 117], [-33.1, 107.7], [-38.6, 108.6]], 37, TILE); k.body(STONE, [[-31.9, 117], [-18.5, 115], [-16.2, 120.6], [-30.9, 121.8]], 38.4, TILE); k.body(STONE, [[-30.9, 121.8], [-16.2, 120.6], [-15.1, 122.5], [-11.1, 129.2], [-15.4, 131], [-26.7, 135.5], [-30.7, 124.8]], 39.4, PALE);
  k.lathe(LEAD, [[4.9, 39.3], [2.1, 40.4]], 8, { at: L, start: S }); k.lathe(PALE, [[2.1, 40.2], [2.1, 40.7]], 8, { at: L, start: S });
  for (const [u, v] of k.sides(L, 1.75, 8, S)) k.lathe(PALE, [[0.2, 40.7], [0.13, 40.95], [0.13, 42.4], [0.27, 42.75]], 8, { at: [u, v] });
  // Between two columns, the wall over the open arch, from both sides
  k.around(k.sides(L, 1.9, 8, S)).forEach((f) => { const q = f.long / 2, n = 8, r = q - 0.14, p = (i) => [q + r * cos(PI - (i / n) * PI), 42.75 + r * 0.95 * sin((i / n) * PI)]; for (let i = 0; i < n; i++) f.block(PALE, p(i)[0], p(i + 1)[0], -0.3, 0, (p(i)[1] + p(i + 1)[1]) / 2, 44.1); for (const e of [0.07, f.long - 0.07]) f.block(PALE, e - 0.07, e + 0.07, -0.3, 0, 42.75, 44.1); });
  k.lathe(LEAD, [[2.25, 44], [2.25, 44.2], [1.3, 45.1], [0.12, 45.7]], 16, { at: L }); k.lathe(PALE, [[0.12, 45.6], [0.09, 46.1], [0.17, 46.25], [0.04, 46.6]], 8, { at: L });
  for (const [u, v, y] of [[-28, 111, 37], [-25, 118.5, 38.4], [-20, 118, 38.4]]) k.lathe(PALE, [[0.75, y - 0.1], [0.7, y + 0.7], [0.1, y + 1.1]], 8, { at: [u, v] });
  const w = k.wall([-39.2, 103.9], [-23.4, 102.4]); w.plate(PALE, 0.05, arch(9, 1.25, 33.4, 36.4)); w.plate(DARK, 0.1, arch(9, 0.95, 33.4, 36.1)); const e = k.around([[-30.9, 121.8], [-16.2, 120.6], [-15.1, 122.5], [-11.1, 129.2], [-15.4, 131], [-26.7, 135.5], [-30.7, 124.8]]); for (const i of [2, 4]) for (const q of [0.3, 0.7]) e[i].plate(DARK, 0.06, arch(e[i].long * q, 0.25, 37.2, 38.4));
  await put(k, at, { id: "arab-baths", building: "r1012911", name: "Arab Baths", notes: "The outlines are OpenStreetMap's, and the heights of the walls are the national laser scan's (IGN, CC BY 4.0). The lantern, the skylights, the door and the colors are estimated from openly licensed photos." });
}

// The monastery church of Sant Pere de Galligants, Romanesque, with a bell tower of eight sides
{
  const at = [47, 194], k = kit(at), STONE = "stone #c2b08d", PALE = "stone #d1c2a2", SLAB = "stone #8f8069", S = PI / 8;
  k.body(STONE, [[25.2, 195.2], [33, 190.8], [31.6, 188.5], [57.2, 173.8], [62, 182.1], [30, 203.6]], 37.6, SLAB); k.body(STONE, [[30, 203.6], [62, 186], [66, 193], [59.6, 200.2], [58.8, 198.8], [34.8, 212.3]], 36, SLAB); k.hall(STONE, SLAB, [30.5, 204.6], [61.2, 186.3], 5.1, 41, 43.6);
  for (const [p, r, y, z] of [[[64.7, 184.6], 5.5, 36.8, 40.2], [[66, 198.2], 3.4, 33.4, 35.4], [[67.8, 191.4], 3.2, 34, 36], [[58.9, 175.6], 2.6, 33, 34.8]]) { k.body(STONE, k.sides(p, r, 20), y); k.lathe(SLAB, [[r + 0.25, y - 0.1], [r + 0.25, y + 0.15], [0.1, z]], 20, { at: p }); k.around(k.sides(p, r, 20)).forEach((f, i) => { if (i === 19 || i === 2 || i === 16) f.plate(DARK, 0.08, arch(f.long / 2, 0.32, y - 4.6, y - 2.4)); }); }
  const T = [61.8, 194.6]; k.body(STONE, k.sides(T, 5, 4, PI / 4 - 0.54), 42.4, SLAB); k.lathe(STONE, [[3.9, 42.2], [3.9, 51.2]], 8, { at: T, start: S }); for (const y of [42.3, 46.6, 50.8]) k.lathe(PALE, [[3.9, y], [4.1, y + 0.2], [3.9, y + 0.45]], 8, { at: T, start: S, cap: false }); k.lathe(SLAB, [[4.3, 51.1], [4.3, 51.4], [0.1, 53.4]], 8, { at: T, start: S });
  k.around(k.sides(T, 3.9, 8, S)).forEach((f) => { for (const y of [43.4, 47.6]) for (const e of [-0.52, 0.52]) f.plate(DARK, 0.06, arch(f.long / 2 + e, 0.4, y, y + 2.5)); });
  const w = k.wall([33, 209.1], [28, 200.1]), M = w.long / 2; rose(w, PALE, DARK, M, 38.4, 1.7, 8); for (const [r, d, m] of [[2.5, 0.08, PALE], [2.1, 0.14, STONE], [1.75, 0.2, PALE], [1.3, 0.26, DARK]]) w.plate(m, d, arch(M, r, 26.4, 30 + r)); w.plate(PALE, 0.08, arch(M - 3.6, 0.6, 32.4, 34.8)); w.plate(DARK, 0.14, arch(M - 3.6, 0.32, 32.7, 34.5));
  const side = k.wall([30.4, 199.5], [59, 182.4]); for (let q = 4; q < side.long; q += 6) side.plate(DARK, 0.7, arch(q, 0.35, 38.7, 40.4));
  await put(k, at, { id: "sant-pere-de-galligants", building: "w63912713", name: "Sant Pere de Galligants", notes: "The outlines are OpenStreetMap's, and the heights are the national laser scan's (IGN, CC BY 4.0). The bell tower's place, the windows, the rose window, the door and the colors are estimated from the scan and from openly licensed photos." });
}

// The Pont de les Peixateries Velles of 1877: people walk inside a red iron lattice
const A = [-191.9, -265.3], B = [-155.1, -279.3], DECK = 24.6;
{
  const at = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], k = kit(at), RED = "metal #b03a30", w = k.wall(A, B), L = w.long, half = 1.5, H = 3.5, low = DECK - 0.35, c = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], P = (q, d, y) => k.P([A[0] + c[0] * q + c[1] * d, A[1] + c[1] * q - c[0] * d, y]);
  w.block("stone #b9ada0", 0, L, -1.31, 1.31, DECK - 0.15, DECK + 0.02); for (const q of [-0.9, L]) w.block("stone #a89a84", q, q + 0.9, -2, 2, 20, DECK);
  const n = 14, step = L / n;
  for (const d of [-half, half]) {
    for (const [y, t] of [[low, 0.28], [low + H, 0.28]]) k.s.bar(RED, P(0, d, y), P(L, d, y), 0.3, t); k.s.bar(RED, P(0, d, DECK + 1.05), P(L, d, DECK + 1.05), 0.07);
    // Three sets of slanting bars cross each other
    for (let i = -2; i < n * 2; i++) for (const e of [1, -1]) { let [q0, q1, y0, y1] = [(i * step) / 2, (i * step) / 2 + step * 1.5, low, low + H]; const cut = (q) => low + (H * (q - q0)) / (step * 1.5); let a = [q0, y0], b = [q1, y1]; if (q0 < 0) a = [0, cut(0)]; if (q1 > L) b = [L, cut(L)]; if (b[0] - a[0] < 0.2) continue; const f = (q) => (e > 0 ? q : L - q); k.s.bar(RED, P(f(a[0]), d + e * 0.06, a[1]), P(f(b[0]), d + e * 0.06, b[1]), 0.05, 0.13); }
    for (const q of [0, L]) k.s.bar(RED, P(q, d, low), P(q, d, low + H), 0.3);
  }
  for (let i = 0; i <= n; i++) { const q = i * step; k.s.bar(RED, P(q, -half, low), P(q, half, low), 0.15, 0.25); k.s.bar(RED, P(q, -half, low + H + 0.1), P(q, half, low + H + 0.1), 0.14, 0.12); for (let j = 0; j < 4; j++) { const p = (t) => P(q, -half + 2 * half * t, low + H - 0.55 + 0.45 * sin(t * PI)); k.s.bar(RED, p(j / 4), p((j + 1) / 4), 0.1, 0.12); } }
  const ends = [A, B].map((p) => spot(p).map((v) => +v.toFixed(6)));
  await put(k, at, { id: "peixateries-velles", building: "w61946755", name: "Pont de les Peixateries Velles", road: { height: DECK, width: 2.6, ends, along: ends.map((p) => [...p, DECK]) }, notes: "The line is OpenStreetMap's, and the lattice is as deep and the footway as wide as Catalan Wikipedia says. The number of bars, the arches over the footway, the banks and the color are estimated from openly licensed photos." });
}

// The Castle of Montjuïc is a ruin without roofs, on a hillside that drops 25 m. Its walls, bastions and outworks are cut into pieces that follow the slope.
{
  // The castle, its two ravelins and the covered way around them, each with the height of its walls
  const RUIN = [
    [4, [[41.9930652, 2.8312218], [41.9928836, 2.8312456], [41.9927183, 2.830739], [41.9931569, 2.8308034], [41.9931967, 2.8309857], [41.9938905, 2.8308355], [41.9938586, 2.8306531], [41.9942772, 2.830401], [41.9942094, 2.8309857], [41.9940858, 2.8310179], [41.9941603, 2.8318203], [41.9940747, 2.8318313], [41.9939971, 2.8310182], [41.993912, 2.8308853], [41.993195, 2.8310423], [41.9931229, 2.8311995], [41.9931698, 2.8316978], [41.9932121, 2.8321476], [41.9933459, 2.8322112], [41.9940862, 2.8320429], [41.9941735, 2.8319621], [41.994329, 2.8319031], [41.9944765, 2.8324073], [41.9941137, 2.8323751], [41.9940779, 2.8321713], [41.9933602, 2.8323322], [41.9933682, 2.8325253], [41.9929593, 2.8327799], [41.9929854, 2.8322088], [41.9931489, 2.8321552], [41.993109, 2.8317103]]],
    [2, [[41.9943138, 2.8309615], [41.9948381, 2.8312297], [41.994856, 2.8312458], [41.994854, 2.8312753], [41.9944513, 2.8318734], [41.9944274, 2.8318734], [41.9943955, 2.8317822], [41.9943357, 2.831455], [41.9942839, 2.8313075]]],
    [2, [[41.9934531, 2.8326533], [41.9934631, 2.8327914], [41.9938309, 2.8332125], [41.99408, 2.8326493], [41.9940731, 2.8325245], [41.993786, 2.8324964]]],
    [2, [[41.9928856, 2.8321927], [41.9927712, 2.8323512], [41.9927455, 2.8331338], [41.9932551, 2.832884], [41.9938672, 2.8336111], [41.9941645, 2.832982], [41.9942822, 2.8326795], [41.9943298, 2.8326395], [41.9947501, 2.8326582], [41.9946202, 2.8321554], [41.9945053, 2.8320927], [41.9946044, 2.8324141], [41.9945786, 2.8325075], [41.994536, 2.8325448], [41.9942347, 2.8325315], [41.9938857, 2.8333223], [41.993861, 2.8333504], [41.9938292, 2.8333557], [41.9937936, 2.8333464], [41.9932682, 2.8327529], [41.9929639, 2.8328889], [41.9929114, 2.8328876], [41.9928787, 2.8328636], [41.9928648, 2.8328195]]],
  ].map(([high, line]) => [high, line.map(([lat, lon]) => [(lon - HOME[1]) * EAST, (lat - HOME[0]) * NORTH])]);
  const all = RUIN.flatMap(([, line]) => line), [w, e, s, n] = [0, 1].flatMap((i) => [Math.min(...all.map((p) => p[i])), Math.max(...all.map((p) => p[i]))]), at = [(w + e) / 2, (s + n) / 2], k = kit(at), cell = 12;
  // Walls stand on the outline only. Where a piece was cut, the next one goes on.
  for (const [high, line] of RUIN) for (let u = w; u < e; u += cell) for (let v = s; v < n; v += cell) for (const piece of cutTo(line, [u, v, u + cell, v + cell])) k.prism("stone #a99a80", piece, (p) => ground(p) - 1.5, (p) => ground(p) + high, "stone #b5a78c", (a, b) => [u, u + cell].some((x) => a[0] === x && b[0] === x) || [v, v + cell].some((y) => a[1] === y && b[1] === y));
  await put(k, at, { id: "castell-de-montjuic", building: "w226118430", name: "Castell de Montjuïc", replaces: ["w305160230", "w305160235", "w305160240"], terrainFit: true, notes: "The outlines are OpenStreetMap's. The castle is a ruin, and its height of 4 m, the 2 m of its outworks and its colors are estimated." });
}
rmSync(scratch, { recursive: true });

const facts = json("facts.json"), FACTS = {
  r1012115: { name: "Girona Cathedral", height: 67, wikidata: "Q2261322" }, r1009233: { name: "Basilica of Sant Feliu", wikidata: "Q9007068" }, r1012911: { name: "Arab Baths", use: "museum", wikidata: "Q8245078" },
  w63912713: { name: "Sant Pere de Galligants", use: "museum", wikidata: "Q932383" }, w61946755: { name: "Pont de les Peixateries Velles", use: "bridge", wikidata: "Q19368177" },
};
for (const [id, more] of Object.entries(FACTS)) facts[id] = { ...facts[id], ...more };
writeFileSync(join(folder, "facts.json"), `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
mkdirSync(join(folder, "buildings"), { recursive: true });
for (const [id, value, source, notes] of [
  ["r1012115", 67, "https://www.openstreetmap.org/way/999991414", "The bell tower, from the ground beside it."],
  ["w61946755", 3.5, "https://ca.wikipedia.org/wiki/Pont_de_les_Peixateries_Velles", "The depth of the iron lattice. The footway lies about 7 m over the river bed."],
]) writeFileSync(join(folder, "buildings", `${id}.json`), `${JSON.stringify({ id, name: facts[id].name, by: BY, facts: { height: { value, source, checked: CHECKED } }, notes }, null, 1)}\n`);
