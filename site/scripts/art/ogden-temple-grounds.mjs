// The gardens of the Ogden Utah Temple: the oval garden with its mirror pool in the west, the oval plaza with its granite fountain in the east, walks between lawns and flower beds, stone planters along the walls, the two name stones, the iron fence between stone piers, and the drive on the south side.
// With `north` at the end it makes the other half of the block: the park beside the Ogden Tabernacle, its round garden, and the parking.
// The fence, lawns, ovals and the drive have their outlines from OpenStreetMap. The land is the bare ground of the public domain USGS 3DEP laser scan of 2018. All of it is in ogden-temple-grounds.json.
// Walks, beds, planters and pools were measured in the public domain aerial photo (USDA NAIP). The fountain, fence, lamps, name stones and planting follow photos on Wikimedia Commons, listed in places/us/ogden/SOURCES.md.
// Which spaces are taken and which flower stands where are typical, not recorded.
//   node site/scripts/art/ogden-temple-grounds.mjs OUT.glb [north]   Once both are on the map, run ogden-floors.mjs, so that people walk on the paving.
import { readFileSync } from "node:fs";
import { lift, OGDEN, terraces } from "./ogden.mjs";
import { gon, inside, rect, roll } from "./temple-kit.mjs";
import { text } from "./temple-letters.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out, half] = process.argv.slice(2), NORTH = half === "north", { abs, atan2, cos, floor, hypot, max, min, PI, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/ogden-temple-grounds.mjs OUT.glb [north]");
const plan = JSON.parse(readFileSync(new URL("./ogden-temple-grounds.json", import.meta.url), "utf8")), k = grounds(...OGDEN, { land: terraces() }), g = k.ground, UP = lift(), CUT = 35.6;
const LAWN = "lawn #4f7d3a", LAWN2 = "lawn #568541", WALK = "concrete #d8d4ca", PALE = "stone #e4ddcf", JOINT = "concrete #bcb8ae", LOT = "concrete #b4b3ae", STONE = "stone #e0d8c8", CAP = "stone #ebe4d6", GRANITE = "stone #c9bba6", WET = "stone #b5a791", IRON = "metal #1f2224", BARK = "dull #5b4636", WATER = "metal #35566a", FOAM = "paint #eef6f9";
const LEAF = ["planting #47703a", "planting #56803f", "planting #3c6235"], SAGE = ["planting #7f9a74", "planting #93a883"], LIME = "planting #8fa348", PLUM = "planting #5f2f3a", STRAW = "planting #c9b071", GOLD = "planting #e2b53a";
const BLOOMS = [["planting #c8324a", "planting #f3eee6", "planting #d9588a"], ["planting #f0b52c", "planting #c8324a", "planting #f3eee6"], ["planting #8a5bb8", "planting #d9588a", "planting #f3eee6"], ["planting #f3eee6", "planting #e9a13a", "planting #b72c44"]];
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], area = (r) => abs(r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
/** Spots along an oval, between two angles in degrees. */
const oval = (x, y, rx, ry, a0 = 0, a1 = 360, n = 48) => Array.from({ length: n + (a1 - a0 < 360 ? 1 : 0) }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * PI) / 180; return [x + rx * cos(a), y + ry * sin(a)]; });
/** The part of an oval band between two angles, `thick` meters from its outer edge to its inner one. */
const band = (x, y, rx, ry, thick, a0, a1, n = 20) => [...oval(x, y, rx, ry, a0, a1, n), ...oval(x, y, rx - thick, ry - thick, a0, a1, n).reverse()];
const each = (ring, step, f) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = 0, n = 0; for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + (i++ % 2 ? step : step / 2); y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * step * 0.5, y + (roll(y * 5 + x) - 0.5) * step * 0.5]; if (inside(q, ring)) f(...q, roll(x * 3.3 + y * 9.1), n++); } };

/** A low round shrub: widest a third of the way up, with uneven leaves. */
k.bush = (x, y, r, high, m, { z = g(x, y) } = {}) => { const n = 6; k.skin(m, [[0.68, 0], [1.02, 0.34], [0.88, 0.7], [0.4, 0.98]].map(([q, t], i) => [Array.from({ length: n }, (_, j) => { const a = ((j + (i % 2) * 0.5) / n) * TAU + x, e = r * q * (0.86 + 0.3 * roll(x * 13.7 + y * 7.1 + i * 31 + j * 5.3)); return [x + e * cos(a), y + e * sin(a)]; }), z + high * t * (0.92 + 0.16 * roll(x + i * 3 + y))])); };
/** A clump of tall grass with pale plumes. */
function plume(x, y, high = 1.2) { const z = g(x, y); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + roll(x + i), r = 0.25 + 0.4 * roll(y * 3 + i), h = high * (0.72 + 0.35 * roll(x * 5 + i)), d = [cos(a), sin(a)], p = (t, w) => [x + d[0] * r * t - d[1] * w, y + d[1] * r * t + d[0] * w, z + h * (t < 0.6 ? t * 1.4 : 0.84 + (t - 0.6) * 0.4)], m = i % 3 ? "planting #7f9a4c" : STRAW; k.tri(m, p(0, -0.06), p(0, 0.06), p(0.7, 0.02)); k.tri(m, p(0, 0.06), p(0, -0.06), p(0.7, 0.02)); if (i % 2) k.skin(STRAW, [[gon(p(0.7, 0)[0], p(0.7, 0)[1], 0.025, 4), p(0.7, 0)[2] - 0.05], [gon(p(0.9, 0)[0], p(0.9, 0)[1], 0.05, 4), p(0.9, 0)[2]], [gon(p(1, 0)[0], p(1, 0)[1], 0.01, 4), p(1, 0)[2] + 0.12]], { cap: false }); } }
/** A bed with shrubs, grasses and a few flowers. */
function mixed(ring, { step: step0 = 1.15, grass = 0.18, red = 0.1, lime = 0.09, high = 0.7 } = {}) { const step = step0 * 1.08; k.area(BARK, ring, 0.09, { cell: 2 }); each(ring, step, (x, y, v, n) => { if (v < grass) plume(x, y, 0.9 + 0.5 * roll(n)); else k.bush(x, y, step * (0.36 + 0.18 * roll(n * 3)), high * (0.7 + 0.7 * roll(n * 7)), v < grass + red ? PLUM : v < grass + red + lime ? LIME : v < 0.62 ? SAGE[n % 2] : LEAF[n % 3], { sides: 6, rings: 2 }); }); }
const flowers = (ring, i = 0, o = {}) => k.flowers(ring, { colors: BLOOMS[i % 4], leaves: "planting #4d7238", step: 0.55, high: 0.36, band: 0.7, edge: null, ...o });
/** Long narrow beds between two walks: grasses, day lilies and salvia, with a low light now and then. */
function median(x, y0, y1, w = 1.9, lights = 1) { const ring = box(x - w / 2, y0, x + w / 2, y1); k.area(BARK, ring, 0.15, { cell: 2 }); k.curb([...ring, ring[0]], { m: JOINT, h: 0.17, thick: 0.1 }); each(k.inset(ring, 0.25), 0.72, (a, b, v, n) => { if (v < 0.2) plume(a, b, 0.95); else k.bush(a, b, 0.42, 0.34 + 0.2 * roll(n), v < 0.34 ? "planting #7a55a8" : v < 0.44 ? PLUM : ["planting #6b9440", "planting #5f8a3c", "planting #78a04a"][n % 3], { sides: 6, rings: 2 }); }); if (lights) for (const t of y1 - y0 > 9 ? [0.12, 0.88] : [0.5]) bollard(x, y0 + (y1 - y0) * t); }
/** The black path light: a round post with a glass head under a low cap. */
function bollard(x, y) { const z = g(x, y), f = (r, h) => [gon(x, y, r, 9), z + h]; k.skin(IRON, [f(0.15, 0), f(0.15, 0.08), f(0.1, 0.1), f(0.1, 0.78), f(0.13, 0.8), f(0.13, 0.84)]); k.skin("lamp #ffe7bd", [f(0.05, 0.84), f(0.07, 1)]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; k.bar(IRON, [x + 0.11 * cos(a), y + 0.11 * sin(a), z + 0.82], [x + 0.17 * cos(a), y + 0.17 * sin(a), z + 1.04], 0.02); } k.skin(IRON, [f(0.19, 1.03), f(0.19, 1.07), f(0.1, 1.13), f(0.02, 1.15)]); }
/** A tall black lamp with one lantern. */
function lantern(x, y, tall = 4.4) { const z = g(x, y), f = (r, h, n = 8) => [gon(x, y, r, n), z + h]; k.skin(IRON, [f(0.22, 0), f(0.22, 0.25), f(0.13, 0.4), f(0.11, 1), f(0.075, 1.1), f(0.06, tall - 0.6), f(0.12, tall - 0.5)]); k.skin("lamp #ffeccb", [f(0.12, tall - 0.5), f(0.22, tall - 0.08)]); k.skin(IRON, [f(0.27, tall - 0.08), f(0.27, tall - 0.03), f(0.1, tall + 0.14), f(0.02, tall + 0.22)]); k.lamps.push([x, y, tall]); }
const bench = (x, y, turn) => k.bench(x, y, turn, { wood: "metal #2a2d2f", iron: IRON });
/** A strip of paving, cut along the land, with joints. */
const pave = (x0, y0, x1, y1, m = WALK, h = 0.125) => { k.area(m, box(x0, y0, x1, y1), h, { cell: 2 }); const long = abs(x1 - x0) > abs(y1 - y0), L = long ? x1 - x0 : y1 - y0; for (let t = 2.4; t < L; t += 2.4) { const a = long ? [x0 + t, y0 + 0.03] : [x0 + 0.03, y0 + t], b = long ? [x0 + t, y1 - 0.03] : [x1 - 0.03, y0 + t]; k.along([a, b], 2.5, (p, q) => { const n = long ? [0.02, 0] : [0, 0.02], v = (c, s) => [c[0] + n[0] * s, c[1] + n[1] * s, g(...c) + h + 0.008]; const r = [v(p, 1), v(q, 1), v(q, -1), v(p, -1)], up = (r[1][0] - r[0][0]) * (r[2][1] - r[0][1]) - (r[1][1] - r[0][1]) * (r[2][0] - r[0][0]) > 0; k.quad(JOINT, ...(up ? r : r.reverse())); }); } };
/** A low stone wall with a coping that holds a planter. */
const planterWall = (line, high = 0.6, o = {}) => k.hold(line, (x, y) => g(x, y) + high, { m: STONE, cap: CAP, thick: 0.34, joint: "stone #c9c0af", every: 1.8, deep: 0.5, ...o });

// ---- The fence: stone piers with a carved cap, and iron panels whose tops step up and down ----
const GATES = [[74, -1, 9.5], [-94.5, -53, 6], [35.5, -55.5, 6], [-58.7, -52, 3.4], [-119.9, 1.2, 5.2], [44.2, 146, 6], [-119, 62.9, 6], [57.9, 145.7, 4.6], [81.1, 78.4, 4.8], [-55.6, 148.2, 4.6]];
function pier(x, y, t = 0, high = 2.55) { const z = g(x, y), r = (w) => rect(x, y, w, w, t); k.skin(STONE, [[r(1.02), z - 0.4], [r(1.02), z + 0.3], [r(0.9), z + 0.38], [r(0.9), z + high - 0.42]], { cap: false }); k.skin(CAP, [[r(0.94), z + high - 0.42], [r(0.94), z + high - 0.16], [r(0.98), z + high - 0.14], [r(0.98), z + high - 0.06], [r(0.8), z + high + 0.06], [r(0.8), z + high + 0.14]]); for (let i = 0; i < 4; i++) { const a = ((t + i * 90) * PI) / 180, n = [cos(a), sin(a)], d = [-n[1], n[0]], q = (u, v, o) => [x + n[0] * o + d[0] * u, y + n[1] * o + d[1] * u, z + v]; for (const u of [-0.12, 0.12]) k.bar(CAP, q(u, 0.7, 0.45), q(u, high - 0.75, 0.45), 0.05, 0.05); for (const u of [-0.3, -0.1, 0.1, 0.3]) { k.bar("paint #cfc5b2", q(u - 0.08, high - 0.38, 0.475), q(u, high - 0.2, 0.475), 0.025, 0.02); k.bar("paint #cfc5b2", q(u + 0.08, high - 0.38, 0.475), q(u, high - 0.2, 0.475), 0.025, 0.02); } } }
function fence(line) {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]), t = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; if (L < 1.4) continue; const n = max(1, round(L / 8.4)), at = (v) => [a[0] + ((b[0] - a[0]) * v) / L, a[1] + ((b[1] - a[1]) * v) / L], off = (p) => GATES.some(([x, y, r]) => hypot(p[0] - x, p[1] - y) < r) || (p[1] > CUT) !== NORTH;
    for (let j = 0; j <= n; j++) { const p = at((L * j) / n); if (!off(p) && (j || !i)) pier(...p, t); }
    const many = max(2, round(L / 0.36)); for (let j = 0; j < many; j++) {
      const u = (L * j) / many, v = (L * (j + 1)) / many, p = at(u), q = at(v); if (off(p) || off(q)) continue; const P = (c, h) => [...c, g(...c) + h], cell = j % 4, top = cell === 0 ? 1.95 : cell === 2 ? 1.5 : 1.7; k.bar(IRON, P(p, 0.12), P(p, cell < 2 ? 1.95 : 1.7), cell < 2 ? 0.055 : 0.03); k.bar(IRON, P(p, top), P(q, top), 0.045); k.bar(IRON, P(p, 0.22), P(q, 0.22), 0.045); if (cell % 2) { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; k.bar(IRON, P(p, 1.42), P(m, 1.68), 0.022); k.bar(IRON, P(q, 1.42), P(m, 1.68), 0.022); k.bar(IRON, P(m, 0.22), P(m, 1.68), 0.022); }
    }
  }
}
fence([...plan.fence]);

const inHalf = (r) => { // the part of an outline on this side of the cut
  const keep = (p) => (p[1] > CUT) === NORTH, o = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (keep(p)) o.push(p); if (keep(p) !== keep(q)) { const t = (CUT - p[1]) / (q[1] - p[1]); o.push([p[0] + (q[0] - p[0]) * t, CUT]); } }); return o; };
const mown = (x, y) => (x > 40.5 && x < 47 && y > -12 && y < 9.6 ? null : (floor((x + y) / 2.6) & 1) ? LAWN : LAWN2);
for (const l of plan.lawns) { const r = inHalf(l); if (r.length > 2) k.area(mown, r, 0.05, { cell: 2.4 }); }
// The strips along the streets, outside the fence.
if (!NORTH) { k.area(LAWN, box(-122.5, -56, -120.4, CUT), 0.04, { cell: 3 }); }

/** Both walks from north to south in one garden, with planted beds between them. */
const pairOf = (x0, x1, x2, x3, y0, y1) => { pave(x0, y0, x1, y1); pave(x2, y0, x3, y1); };

if (!NORTH) {
  // ==== The west garden ====
  const [cx, cy, RX, RY] = [-68.6, 0.6, 33.4, 23.4], POOL = [-58.4, 0.6];
  pave(-111.6, -37.6, -109.6, CUT); pave(-109.6, -38, 57, -35.6); // along its west and south sides
  pairOf(-61.5, -59, -56.5, -54, -35.6, -11.5); pairOf(-61.5, -59, -56.5, -54, 13, CUT);
  for (const y of [-6.9, 9.2]) pave(-109.6, y - 1.25, -71, y + 1.25);
  k.walk(oval(cx, cy, RX - 1.2, RY - 1.2, 0, 360, 72), 2.4, { m: WALK, h: 0.13, joint: JOINT, every: 2.4, closed: true });
  pave(-119.5, -2.4, -111.6, 5); pave(-111.6, -8, -106.2, 10.4); // the entrance from Grant Avenue
  // The plaza around the pool has stepped corners.
  const steps = [[-73, -5.6], [-71.4, -5.6], [-71.4, -8.4], [-69, -8.4], [-69, -10.4], [-65.6, -10.4], [-65.6, -12], [-51.4, -12], [-51.4, -10.4], [-48, -10.4], [-48, -8.4], [-44.2, -8.4], [-44.2, 9.6], [-46.4, 9.6], [-46.4, 11.4], [-49.6, 11.4], [-49.6, 13.4], [-67, 13.4], [-67, 12], [-70.4, 12], [-70.4, 10.4], [-73, 10.4]];
  k.area(WALK, steps, 0.12, { cell: 2 }); for (let i = 1; i < 6; i++) k.walk(oval(...POOL, 9.6 + i * 0.01 + (i - 1) * 0.9, 6.9 + (i - 1) * 0.9, 0, 360, 40), 0.05, { m: JOINT, h: 0.128, every: 0, closed: true });
  k.area(PALE, [[-44.2, -8.4], [-40, -9.8], [-33.4, -9.8], [-32.4, -8.4], [-32.4, 7.2], [-33.4, 10.4], [-40, 10.4], [-44.2, 8.6]], 0.135, { cell: 2 }); // before the west doors
  { // The mirror pool: a low step, a round wall and still water level with its rim.
    const z = g(...POOL), r = (a, b, h) => [oval(...POOL, a, b, 0, 360, 56), z + h]; k.skin(PALE, [r(10, 7.2, 0), r(10, 7.2, 0.24), r(8.9, 6.1, 0.27)], { cap: false }); k.skin(GRANITE, [r(8.5, 5.75, 0.2), r(8.5, 5.75, 0.62), r(8.4, 5.65, 0.7), r(7.75, 5.05, 0.72), r(7.7, 5, 0.64)], { cap: false }); k.flat("metal #3c5868", oval(...POOL, 7.72, 5.02, 0, 360, 56), z + 0.67);
    for (let i = 0; i < 56; i += 2) { const [p, q] = [oval(...POOL, 8.52, 5.77, 0, 360, 56)[i], oval(...POOL, 7.8, 5.1, 0, 360, 56)[i]]; k.bar("stone #a99b86", [...p, z + 0.28], [...p, z + 0.62], 0.02); k.bar("stone #a99b86", [...p, z + 0.7], [...q, z + 0.722], 0.02, 0.01); } k.lamps.push([...POOL, 0.8, "water"]);
  }
  // The middle lawn, with rows of flowers and two clumps of tall grass.
  k.area(mown, box(-99.6, -5.6, -73, 7.9), 0.075, { cell: 2.4 });
  for (const y of [6.6, -4.4]) flowers(box(-98.6, y - 0.75, -74.6, y + 0.75), y > 0 ? 0 : 1, { step: 0.5 }); for (const [x0, x1] of [[-97, -88.6], [-85.6, -77.6]]) { const r = box(x0, 0, x1, 2.4); k.area("stone #b9ada0", k.inset(r, -0.4), 0.11, { cell: 2 }); k.area(BARK, r, 0.13, { cell: 2 }); each(r, 0.9, (x, y) => plume(x, y, 1.25)); }
  for (const x of [-98.4, -90.4, -82.4, -74.8]) for (const y of [8.6, -6.3]) if (x > -80) bollard(x, y + (y > 0 ? -0.9 : 0.9));
  for (const s of [1, -1]) { // the two halves inside the oval: a band of flowers along the walk, and planted strips
    const A = (a, b) => (s > 0 ? [a, b] : [360 - b, 360 - a]), c0 = s > 0 ? cy : cy, inner = band(cx, c0, RX - 2.6, RY - 2.6, 1.5, ...A(103, 152), 22), outer = band(cx, c0, RX - 4.1, RY - 4.1, 1.5, ...A(103, 150), 22); flowers(inner, s > 0 ? 0 : 3, { step: 0.52 }); k.area(BARK, outer, 0.1, { cell: 2 }); each(outer, 1, (x, y, v, n) => (v < 0.55 ? plume(x, y, 1.1) : k.bush(x, y, 0.45, 0.55, n % 2 ? PLUM : LEAF[n % 3], { sides: 6, rings: 2 })));
    const y = (v) => (s > 0 ? v : 1.2 - v), strip = (x0, x1, a, b) => (s > 0 ? box(x0, a, x1, b) : box(x0, y(b), x1, y(a))); mixed(strip(-69.4, -67.2, 13.4, 20), { step: 0.9 }); flowers(strip(-64.4, -62, 14.2, 21.4), s > 0 ? 2 : 0); k.area(mown, strip(-67.2, -64.4, 13.6, 20.6), 0.075);
    const bed = [[-53.6, 14], [-53.6, 20.4], [-49, 19.4], [-44, 16.6], [-39.6, 12.4], [-38.4, 10.6], [-44.6, 10.2], [-44.6, 11.8], [-48.6, 11.8], [-48.6, 13.8]].map(([a, b]) => [a, y(b)]); mixed(bed, { step: 1.2, high: 0.9, red: 0.2 }); planterWall([[-49.2, 13.9], [-49.2, 11.9], [-45.6, 11.9], [-45.6, 10.3], [-41, 10.3]].map(([a, b]) => [a, y(b)]), 0.55);
    for (const [bx, by, t] of [[-72.4, 9.4, 90], [-66.4, 13.9, 180], [-50.6, 13.9, 180]]) void bx, by, t; bench(-64.8, y(12.6), s > 0 ? 180 : 0); bench(-52, y(12.6), s > 0 ? 180 : 0); lantern(-69.8, y(11.6)); lantern(-47.2, y(10.8)); lantern(-84, y(11.4)); lantern(-101.4, y(11.6));
  }
  for (const [y0, y1] of [[-34.4, -24.4], [-20.6, -13], [14.2, 21.2], [25, 34.6]]) median(-57.75, y0, y1, 1.9);
  // The name stone toward Grant Avenue, in its bed.
  mixed(box(-105.6, -4.6, -102.6, 7.4), { step: 0.9, grass: 0.5 }); flowers(box(-108, -3.4, -106.2, 6.2), 0, { step: 0.46, edge: JOINT });
  // Shrubs under the spruces in both western corners, beyond a curved edge.
  const NW = [[-109, 23.4], [-102, 30.4], [-94, 35.2], [-93, CUT], [-109, CUT]], SW = [[-109.4, -19.6], [-102, -26.8], [-94, -32.6], [-88, -35.4], [-109.4, -35.4]]; for (const r of [NW, SW]) mixed(r, { step: 1.45, high: 0.85, grass: 0.1 }); k.curb([[-109.4, 23.2], [-102, 30.4], [-94, 35.2]], { m: "stone #cfc8ba", h: 0.14 }); k.curb([[-109.4, -19.6], [-102, -26.8], [-94, -32.6], [-88, -35.4]], { m: "stone #cfc8ba", h: 0.14 });
  mixed(box(-119, -50, -112.2, -3), { step: 2.2, high: 0.7, grass: 0.1 }); mixed(box(-119, 6, -112.2, CUT), { step: 2.2, high: 0.7, grass: 0.1 }); mixed(box(-109, -46, -99, -39), { step: 2 });

  // ==== The east plaza ====
  const F = [54.9, -1.5], [ex, ey, EX, EY] = [54.8, -1.4, 17.1, 26.6];
  k.area(PALE, [[24.2, -6.6], [27, -6.6], [31.8, -6.6], [33.4, -8], [35, -10], [42.6, -10.8], [42.6, 8.2], [35, 7.6], [33.4, 6], [31.8, 4.4], [24.2, 4.4]], 0.12, { cell: 2 }); k.area(PALE, box(24.2, -7.3, 32.2, 5.3), 0.118, { cell: 2 });
  const plaza = [[44.4, -10.6], [46.8, -10.6], [46.8, -12.6], [49, -12.6], [49, -14.8], [50.8, -14.8], [50.8, -17.8], [52, -17.8], [59.4, -17.8], [59.4, -15], [61, -15], [61, -12.8], [63, -12.8], [63, -10.8], [73.6, -10.4], [73.6, 7.6], [63.4, 7.6], [63.4, 9.8], [61, 9.8], [61, 12.8], [59.4, 12.8], [59.4, 16], [52, 16], [52, 13.4], [50.4, 13.4], [50.4, 10.6], [48, 10.6], [48, 8.2], [44.4, 8.2]];
  k.area(WALK, plaza, 0.12, { cell: 2 }); k.walk(oval(ex, ey, EX - 1.2, EY - 1.2, -66, 66, 34), 2.5, { m: WALK, h: 0.13, joint: JOINT, every: 2.4 }); k.walk(oval(ex, ey, EX - 1.2, EY - 1.2, 114, 246, 34), 2.5, { m: WALK, h: 0.13, joint: JOINT, every: 2.4 }); k.walk(oval(ex, ey, EX - 1.2, EY - 1.2, 66, 114, 14), 2.5, { m: WALK, h: 0.131, every: 0 }); k.walk(oval(ex, ey, EX - 1.2, EY - 1.2, 246, 294, 14), 2.5, { m: WALK, h: 0.131, every: 0 });
  pairOf(52, 54.4, 56.9, 59.4, -57.2, -17.8); pairOf(52, 54.4, 56.9, 59.4, 16, CUT);
  for (const [y0, y1] of [[-55.6, -40], [-34.6, -28.6], [-26, -19.2], [16, 22.8], [25.6, 34.8]]) median(55.65, y0, y1, 1.95);
  { // Steps down from the doors, in two flights beside a planter full of flowers.
    const hi = UP + 1.45 + 0.12, lo = g(45.2, -7) + 0.12, N = max(2, round((hi - lo) / 0.16)); for (const [y0, y1] of [[-10.6, -4.2], [2.2, 8]]) for (let i = 0; i < N; i++) k.prism(PALE, box(42.6 + i * 0.42 - 0.02, y0, 42.6 + (i + 1) * 0.42, y1), lo - 0.6, max(hi - ((i + 1) * (hi - lo)) / (N + 0.5), ...[y0, (y0 + y1) / 2, y1].map((y) => g(42.6 + (i + 0.5) * 0.42, y) + 0.06)));
    for (const [y0, y1] of [[-10.6, -4.2], [2.2, 8]]) k.area(PALE, box(42.6 + N * 0.42 - 0.1, y0, 44.6, y1), 0.124, { cell: 2 });
    for (const y of [-10.3, -7.4, -4.5, 2.5, 5.1, 7.7]) { const p = (x, z) => [x, y, z]; k.bar(IRON, p(42.5, hi), p(42.5, hi + 0.92), 0.05); k.bar(IRON, p(44.7, lo), p(44.7, lo + 0.92), 0.05); k.bar(IRON, p(42.3, hi + 0.92), p(42.5, hi + 0.92), 0.05); k.bar(IRON, p(42.5, hi + 0.92), p(44.7, lo + 0.92), 0.05); k.bar(IRON, p(42.5, hi + 0.5), p(44.7, lo + 0.5), 0.035); }
    const A = box(38.4, -3.9, 43.2, 1.8), B = box(43.2, -4.1, 45.8, 2), tier = (r, top, i) => { k.hold(r, top, { m: STONE, cap: CAP, thick: 0.3, joint: "stone #c9c0af", every: 1.4, deep: 0.8, closed: true }); flowers(k.inset(r, 0.2), i, { level: () => top - 0.18, step: 0.42, high: 0.42 }); }; tier(A, hi + 0.42, 1); tier(B, hi + 0.02, 0); tier(box(69.2, -4, 72.6, 1), g(71, -1.5) + 0.52, 2);
  }
  for (const s of [1, -1]) { // four beds between the oval walk and the plaza, and planters outside it by the temple
    const m = (v) => (s > 0 ? v : -2.6 - v), wb = [[42.4, 8.8], [47.4, 8.8], [47.4, 11.2], [49.8, 11.2], [49.8, 14], [51.6, 14], [51.6, 22.2], [47.4, 19], [44, 14.4], [42, 10]].map(([a, b]) => [a, m(b)]), eb = [[59.8, 22], [59.8, 13.4], [61.6, 13.4], [61.6, 10.4], [64, 10.4], [64, 8.2], [68.6, 8.2], [67.4, 12.4], [64.6, 17.6]].map(([a, b]) => [a, m(b)]); mixed(wb, { step: 1.1, red: 0.24, high: 0.85 }); mixed(eb, { step: 1.1, red: 0.24, high: 0.85 });
    flowers([[42.8, 9], [47.2, 9], [47.2, 11], [43.6, 11]].map(([a, b]) => [a, m(b)]), s > 0 ? 1 : 0); flowers([[60, 13.6], [61.4, 13.6], [61.4, 18.6], [60, 20.6]].map(([a, b]) => [a, m(b)]), 2);
    for (const [x, y] of [[49, 14.8], [52.6, 17.6]]) void x, y; bench(62.4, m(11.6), s > 0 ? 180 : 0); bench(60.4, m(14.6), s > 0 ? 180 : 0); bench(49.2, m(12.4), s > 0 ? 180 : 0); for (const p of [[45.4, 9.6], [66.4, 8.8], [73, 14.8], [78.6, 14.8]]) lantern(p[0], m(p[1]), 4.6);
    const arc = oval(ex, ey, EX + 1.2, EY + 1.2, s > 0 ? 100 : 206, s > 0 ? 154 : 260, 14); planterWall(arc, 0.75); const back = oval(ex, ey, EX + 4.4, EY + 4.2, s > 0 ? 102 : 208, s > 0 ? 152 : 258, 14); mixed([...arc, ...back.reverse()], { step: 1.15, high: 0.8, red: 0.3 });
    planterWall([[24.6, 7.4], [34.2, 7.4], [36.2, 8.6], [40.4, 9.4], [40.4, 12.4]].map(([a, b]) => [a + (b < 8 ? 7.6 : 0), m(b)]), 0.6);
  }
  { // The fountain: an oval basin, and in it a broad dome of polished granite in four leaves, with columns of water on top.
    const z = g(...F), r = (a, b, h, n = 56) => [oval(...F, a, b, 0, 360, n), z + h]; k.skin(PALE, [r(7.1, 10.6, 0), r(7.1, 10.6, 0.2), r(6.7, 10.2, 0.22)], { cap: false }); k.skin(PALE, [r(6.6, 10.1, 0.1), r(6.6, 10.1, 0.42), r(6.05, 9.55, 0.44), r(6, 9.5, 0.1)], { cap: false }); k.flat(WATER, oval(...F, 6.02, 9.52, 0, 360, 56), z + 0.27);
    const bx = 3.9, by = 4.9, p = (t, a, h) => [F[0] + bx * t * cos(a), F[1] + by * t * sin(a), z + h], N = 14; k.skin(WET, [[oval(...F, bx * 0.94, by * 0.94, 0, 360, 48), z + 0.1], [oval(...F, bx * 0.94, by * 0.94, 0, 360, 48), z + 0.98], [oval(...F, bx * 0.3, by * 0.3, 0, 360, 48), z + 1.3]]); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; k.bar("stone #d8ccb8", p(0.945, a, 0.2), p(0.945, a, 0.95), 0.02); }
    for (let l = 0; l < 4; l++) { const a0 = (l / 4) * TAU - 0.6, a1 = a0 + 1.2; for (let i = 0; i < N; i++) { const [u, v] = [i, i + 1].map((j) => a0 + ((a1 - a0) * j) / N), e = (j) => 1.04 - 0.1 * abs((2 * j) / N - 1) ** 6, line = [[1, 0.9], [1.03, 0.97], [1.03, 1.08], [0.98, 1.15], [0.62, 1.34], [0.26, 1.47]]; for (let q = 0; q + 1 < line.length; q++) { const [[t0, h0], [t1, h1]] = [line[q], line[q + 1]]; k.quad(GRANITE, p(t0 * e(i), u, h0), p(t0 * e(i + 1), v, h0), p(t1 * (q < 3 ? e(i + 1) : 1), v, h1), p(t1 * (q < 3 ? e(i) : 1), u, h1)); } k.quad(WET, p(0.94, u, 0.9), p(0.94, v, 0.9), p(1 * e(i + 1), v, 0.9), p(1 * e(i), u, 0.9)); } for (const [a, f] of [[a0, 1], [a1, -1]]) { const w = [p(0.94, a, 0.9), p(0.98, a, 1.15), p(0.62, a, 1.34), p(0.26, a, 1.47), p(0.26, a, 1.2)]; for (let i = 1; i + 1 < w.length; i++) { const t = [w[0], w[i], w[i + 1]]; k.tri(GRANITE, ...t); k.tri(GRANITE, ...t.slice().reverse()); } void f; } }
    k.skin(WET, [[oval(...F, 1.05, 1.3, 0, 360, 24), z + 1.2], [oval(...F, 1.05, 1.3, 0, 360, 24), z + 1.4]]); const jets = [[0, 0, 2.6], ...Array.from({ length: 4 }, (_, i) => [0.42 * cos(i * 1.57 + 0.4), 0.5 * sin(i * 1.57 + 0.4), 1.9 + 0.35 * roll(i)]), ...Array.from({ length: 7 }, (_, i) => [0.85 * cos((i / 7) * TAU), 1.05 * sin((i / 7) * TAU), 1 + 0.45 * roll(i * 3)])];
    jets.forEach(([dx, dy, h], i) => { const x = F[0] + dx, y = F[1] + dy, c = (w, v) => [Array.from({ length: 8 }, (_, j) => { const a = (j / 8) * TAU, q = w * (0.8 + 0.45 * roll(i * 9 + j * 3 + v * 5)); return [x + q * cos(a), y + q * sin(a)]; }), z + 1.35 + v]; k.skin(FOAM, [c(0.24, 0), c(0.2, h * 0.25), c(0.21, h * 0.5), c(0.15, h * 0.75), c(0.09, h * 0.92), c(0.02, h)]); });
    for (let i = 0; i < 4; i++) for (const e of [-0.12, 0, 0.12]) { const a = (i / 4) * TAU + PI / 4 + e; k.bar(FOAM, p(0.97, a, 0.98), p(1.06, a, 0.7), 0.12); k.bar(FOAM, p(1.06, a, 0.7), p(1.1, a, 0.3), 0.16); } k.lamps.push([...F, 1.5, "water"]);
  }
  // The gates, the drop-off before them, and the two curved name stones on Washington Boulevard.
  k.area(LOT, [[74.4, -9], [77, -14.6], [81.6, -19], [82, -19], [82, 13.6], [80, 13], [76.6, 8.4], [74.4, 6.4]], 0.09, { cell: 2 }); for (const y of [-9.6, -5, 2.6, 7.4]) pier(73.6, y, 0, 2.7);
  for (const [y, s] of [[-8.6, 1], [-6, -1], [3.6, 1], [6.4, -1]]) for (let i = 0; i < 8; i++) { const x = 73.4 - i * 0.24, z = g(x, y); k.bar(IRON, [x, y, z + 0.15], [x, y, z + 1.95], 0.03); if (i < 7) for (const h of [0.2, 1.5, 1.93]) k.bar(IRON, [x, y, z + h], [x - 0.24, y, z + h], 0.04); void s; }
  const stone = (x, y, face, bend) => { // a curved granite wall with a carved band and the name in a sunk panel
    const a = (face * PI) / 180, n = [cos(a), sin(a)], d = [-n[1], n[0]], W = 2.55, z = g(x, y), P = (u, o, h) => { const b = bend * (u * u) / (W * W); return [x + d[0] * u + n[0] * (o + b), y + d[1] * u + n[1] * (o + b), z + h]; }, N = 14;
    const profile = [[0.32, -0.3], [0.32, 0.18], [0.24, 0.24], [0.24, 1.1], [0.28, 1.12], [0.28, 1.16], [0.25, 1.18], [0.25, 1.36], [0.28, 1.38], [0.28, 1.42], [0.2, 1.5], [0.18, 1.66], [-0.18, 1.66], [-0.24, 1.4], [-0.24, 0.24], [-0.32, 0.18], [-0.32, -0.3]]; for (let i = 0; i < N; i++) { const [u, v] = [i, i + 1].map((j) => -W + (2 * W * j) / N); for (let q = 0; q + 1 < profile.length; q++) { const [[o0, h0], [o1, h1]] = [profile[q], profile[q + 1]]; k.quad(q > 5 && q < 8 ? CAP : STONE, P(u, o0, h0), P(v, o0, h0), P(v, o1, h1), P(u, o1, h1)); } }
    for (const u of [-W, W]) for (let i = 1; i + 1 < profile.length; i++) { const t = [profile[0], profile[i], profile[i + 1]].map(([o, h]) => P(u, o, h)); k.tri(STONE, ...t); k.tri(STONE, ...t.reverse()); } for (let i = 0; i < 26; i++) { const u = -W + 0.1 + (i * (2 * W - 0.2)) / 26, s = (2 * W - 0.2) / 52; k.bar("paint #bfb39e", P(u, 0.26, 1.2), P(u + s, 0.26, 1.35), 0.02); k.bar("paint #bfb39e", P(u + s, 0.26, 1.35), P(u + 2 * s, 0.26, 1.2), 0.02); }
    for (const [u0, h0, u1, h1] of [[-2.1, 0.42, 2.1, 0.42], [-2.1, 1.02, 2.1, 1.02], [-2.1, 0.42, -2.1, 1.02], [2.1, 0.42, 2.1, 1.02]]) for (let i = 0; i < 6; i++) k.bar(CAP, P(u0 + ((u1 - u0) * i) / 6, 0.25, h0 + ((h1 - h0) * i) / 6), P(u0 + ((u1 - u0) * (i + 1)) / 6, 0.25, h0 + ((h1 - h0) * (i + 1)) / 6), 0.035);
    text(k, "metal #4a4338", "THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.105, (u, v) => P(u, 0.262, 0.78 + v)); text(k, "metal #4a4338", "OGDEN UTAH TEMPLE", 0.085, (u, v) => P(u, 0.262, 0.57 + v), { gap: 0.2 }); k.box(IRON, x + n[0] * 1.1, y + n[1] * 1.1, 0.24, 1.8, z + 0.02, z + 0.2, face); k.quad("lamp #fff0d0", ...rect(x + n[0] * 1.06, y + n[1] * 1.06, 0.12, 1.7, face).map((p) => [...p, z + 0.205])); };
  stone(76.4, 12.2, -40, 0.35); stone(75.7, -15.9, 38, 0.35); stone(-105.7, 1.4, 180, 0); flowers([[76, 9], [77.6, 8.6], [80.6, 12.8], [79.2, 13.4], [77.4, 11.6]], 3, { step: 0.48 }); flowers([[75.6, -13], [77.2, -13.8], [79.6, -17.4], [78, -17.6], [76.6, -15.4]], 3, { step: 0.48 });
  mixed([[75.6, 9.8], [73.2, 9.4], [73.2, 21.4], [78.6, 21.4], [78.6, 15.4]], { step: 1.4 }); mixed([[74.6, -13], [72.2, -12.6], [71, -23.6], [77.6, -24.6], [77.4, -20.4]], { step: 1.4 });
  // The flagpole, without a flag.
  k.post("stone #cfc8ba", 66.2, -30, [[0.5, -0.1], [0.5, 0.14], [0.2, 0.16]], 16); k.post("metal #d5d8da", 66.2, -30, [[0.12, 0.1], [0.1, 6], [0.06, 15]], 10); k.post("gold #d9a53a", 66.2, -30, [[0.02, 14.98], [0.13, 15.1], [0.13, 15.2], [0.02, 15.32]], 10);

  // ==== Along the temple's walls ====
  const bedN = box(-32.4, 28.6, 36.4, 34.4), bedS1 = box(-31.4, -34.2, -13.4, -30.4), bedS2 = box(4.6, -34.6, 34.4, -31), bedE1 = box(35.2, 10.4, 39.6, 28.4), bedE2 = box(33.6, -30.6, 39, -12.6), bedW1 = box(-33.8, 11.4, -29.6, 28.6), bedW2 = box(-34.2, -29.8, -29.8, -10.4);
  for (const [r, i] of [[bedN, 0], [bedS1, 1], [bedS2, 2], [bedE1, 3], [bedE2, 4], [bedW1, 5], [bedW2, 6]]) { mixed(r, { step: 1.3, high: 0.8, grass: 0.14, red: 0.2, lime: 0.2 }); void i; }
  planterWall([[-34.4, 34.6], [-15, 34.6]], 0.6); planterWall([[15, 34.4], [25, 34.4]], 0.6); planterWall([[27, 34.4], [37.4, 34.2], [37.4, 18.6], [40.6, 18.6]], 0.7); planterWall([[36.6, -31.4], [36.6, -21.4], [40.4, -21.4]], 0.7); planterWall([[-34.4, 33.8], [-34.4, 20.4]], 0.6); planterWall([[-35, -20.4], [-35, -31.4]], 0.6); planterWall([[-34.4, 15.2], [-34.4, 11.4]], 0.7);
  for (const [x, y] of [...[-26, -21, 21, 26].map((v) => [v + 3, 29.6]), ...[-25, -17.6, 10, 18.6, 26].map((v) => [v, -31.6]), [35.6, 26.4], [35.6, 21.4], [35.4, 12.4], [34.2, -14.6], [34, -22.8], [34, -28], [-30.4, 26.6], [-30.4, 19.4], [-30.6, 13], [-30.8, -12], [-31, -19.4], [-31.2, -27.6]]) k.cone(x, y, 0.75, 5.2 + 1.2 * roll(x * 3 + y), "planting #37593a", { column: true });
  for (const [x, y] of [[-24, 31.8], [-12, 31.6], [0, 31.6], [12, 31.4], [24, 31.2], [-24, -32.4], [10, -33], [22, -33.4], [37.4, 14], [36.4, -17]]) { const z = g(x, y); k.box(IRON, x, y, 0.36, 0.22, z + 0.12, z + 0.38); k.flat("lamp #fff3da", rect(x, y, 0.3, 0.16), z + 0.385); }
  k.area(WALK, box(-9.4, -35.6, -3, -30.4), 0.125, { cell: 2 }); k.area(LOT, box(-13, -35.6, -9.4, -30), 0.11, { cell: 2 });

  // ==== The drive on the south side ====
  k.walk(k.smooth(plan.drive.filter((p) => p[1] > -57), 2.5), 6.8, { m: LOT, h: 0.085, every: 0 }); k.area(LOT, box(-51.6, -51.4, 23.4, -44.4), 0.08, { cell: 3 }); k.area(LOT, [[-86, -50], [-70.4, -50], [-66, -43], [-84, -43]], 0.08, { cell: 3 });
  k.bays([[-51, -45.4], [23, -45.4]], -0.2, { step: 2.75, deep: 5.4, full: 0.62, seed: 4, h: 0.1 }); k.bays([[-83, -44.2], [-69, -44.2]], -0.2, { step: 2.8, deep: 5, full: 0.5, seed: 9, h: 0.1 });
  mixed(box(-50, -55.4, 32, -52.4), { step: 1.5, high: 0.8 }); mixed(box(-88, -51.6, -60.4, -50.6), { step: 1.4 }); for (const [x, y] of [[-48, -52], [-30, -52], [-12, -52.4], [6, -52.6], [24, -52.8], [-72, -39.6], [40, -38.6]]) lantern(x, y, 4.6);
  for (const x of [-100, -90, -80, -70, -46, -34, -22, 40, 48]) bollard(x, -34.9); for (const y of [-30, -20, 16, 26]) bollard(-108.9, y);
} else {
  // ==== Tabernacle Park ====
  pave(-111.6, CUT, -109.6, 47); pave(-119.4, 44.6, 52, 47); pairOf(-61.5, -59, -56.5, -54, CUT, 44.6); pairOf(-61.5, -59, -56.5, -54, 47, 101.8); pairOf(-59.6, -57.2, -54.8, -52.4, 104.6, 147.6); pave(-62, 101.8, 60, 104.4);
  pairOf(52, 54.4, 56.9, 59.6, CUT, 72.6); pairOf(52.6, 55.1, 57.6, 60.3, 85.6, 146); pave(26.6, 47, 28.8, 101.8); pave(28.8, 75.4, 49.4, 77.7); pave(28.8, 80, 49.4, 82.3); pave(62.8, 75.4, 80.6, 77.7); pave(62.8, 80, 80.6, 82.3); pave(17.6, 73.4, 26.6, 85.8);
  const C = [56.2, 79]; k.area(PALE, gon(...C, 7.3, 40), 0.14, { cell: 2 }); for (const r of [4.2, 5.8]) k.walk(gon(...C, r, 36), 0.05, { m: JOINT, h: 0.148, every: 0, closed: true }); flowers(gon(...C, 2.7, 20), 0, { step: 0.44, edge: CAP }); k.bush(...C, 0.9, 1.6, PLUM);
  for (const [y0, y1] of [[36.6, 43.6], [49.4, 64], [66.6, 71], [87, 91.2], [93.8, 100.6], [106, 110.6], [113.4, 126], [128.6, 142]]) median(y0 < 72 ? 55.65 : 56.35, y0, y1, 1.9); flowers(box(55.4, 87.2, 57.3, 91), 2); for (const [x0, x1] of [[33.4, 48.6], [63.6, 79]]) { const r = box(x0, 77.9, x1, 79.8); mixed(r, { step: 0.8, high: 0.5 }); }
  for (const [y0, y1] of [[36.4, 43.4], [49, 64.6], [69.4, 88.6], [93, 101], [106, 113.4], [125.4, 145]]) median(y0 < 104 ? -57.75 : -56, y0, y1, 1.9);
  for (const [x, y, t] of [[49.2, 84.4, 135], [63.4, 84.2, 225], [49.4, 73.4, 45], [63.2, 73.6, 315]]) bench(x, y, t - 90 + 90); for (const s of [-1, 1]) mixed([[C[0] + s * 5.4, C[1] + 7], [C[0] + s * 8.4, C[1] + 3.8], [C[0] + s * 11.4, C[1] + 3.8], [C[0] + s * 9.6, C[1] + 7.6], [C[0] + s * 4.6, C[1] + 10.4]], { step: 0.95, red: 0.3 });
  // The oval before the Tabernacle's south door, around one dark red tree.
  const O = [2.2, 47.2]; k.area(WALK, oval(...O, 13.2, 8.2, 0, 360, 40), 0.127, { cell: 2 }); mixed(oval(...O, 7.6, 4.8, 0, 360, 30), { step: 0.9, red: 0.4, high: 0.6 }); k.curb([...oval(...O, 7.7, 4.9, 0, 360, 30), oval(...O, 7.7, 4.9)[0]], { m: CAP, h: 0.3, thick: 0.3 }); pave(7, 54, 11.2, 63.8); pave(-14.8, 47, -11.2, 58.2);
  for (const r of [[[-10.6, 54], [-6, 55.4], [6.4, 56], [6.4, 63.4], [-10.6, 63.4]], [[11.8, 55.4], [16, 52], [21.4, 48], [21.4, 63], [11.8, 63]], [[-11, 41], [-4, 38.6], [8, 38.6], [15.4, 41], [21, 44], [21, 36], [-15, 36], [-15, 44]]]) mixed(r, { step: 1.35, high: 0.9, red: 0.22, lime: 0.18 }); for (const [x, t] of [[-6, 0], [2, 0], [10, 0]]) bench(x, 39.9, t); for (const x of [6.6, 11.6]) lantern(x, 57);
  mixed([[-93, CUT], [-84, 38.6], [-76, 40.2], [-62.4, 40], [-62.4, 44.2], [-109, 44.2], [-109, CUT]], { step: 1.45, high: 0.9, grass: 0.08 }); k.curb([[-94, 35.4], [-84, 38.6], [-76, 40.2], [-62, 40]], { m: "stone #cfc8ba", h: 0.14 }); mixed(box(-119, CUT, -112.2, 44), { step: 1.9 });
  mixed(box(-38, 54.6, -15.4, 57.8), { step: 1.2 }); mixed(box(-44, 98.8, 22, 101.4), { step: 1.3, red: 0.35, high: 1 }); mixed(box(22.2, 64, 26.2, 73), { step: 1.2 }); mixed(box(22.2, 86, 26.2, 97), { step: 1.2 }); for (const y of [66, 70, 88, 92]) k.cone(24, y, 0.7, 5.2, "planting #37593a", { column: true });
  for (const x of [-48, -36, -24, 24, 34, 44]) bollard(x, 48); for (const y of [54, 62, 70, 90, 98]) bollard(29.6, y); for (const [x, y] of [[31, 74], [47, 74.2], [66, 74.2], [78, 74.2], [51, 60], [51, 96], [61.6, 112], [61.6, 130], [-63, 60], [-63, 84]]) lantern(x, y, 4.4);

  // ---- The parking, with planted islands, and the ramp to the level below ----
  k.area(LOT, [[-116, 51], [-62.6, 50.4], [-61.2, 104.8], [50.4, 104.8], [50.4, 142.4], [-114, 146]], 0.07, { cell: 6 }); k.area(LOT, box(40.4, 142, 47.8, 148), 0.075, { cell: 3 }); k.area(LOT, box(-121.6, 59.4, -114, 66.4), 0.075, { cell: 3 });
  const row = (a, b, off, seed, full = 0.62) => k.bays([a, b], off, { step: 2.75, deep: 5.4, full, seed, h: 0.1 });
  for (const x of [-102.6, -82.4]) { row([x, 69], [x, 101], 0.1, x + 1); row([x, 69], [x, 101], -0.1, x + 2); row([x, 109], [x, 129.6], 0.1, x + 3, 0.5); row([x, 109], [x, 129.6], -0.1, x + 4, 0.5); for (const [y0, y1] of [[65.8, 68.6], [101.4, 108.6], [130, 133]]) { const r = box(x - 5.6, y0, x + 5.6, y1); k.area(LAWN, r, 0.16, { cell: 3 }); k.curb([...r, r[0]], { h: 0.2 }); mixed(k.inset(r, 0.6), { step: 1.1, high: 0.6 }); } }
  row([-69.4, 60], [-69.4, 136], -0.2, 11); row([-114.6, 57.4], [-73, 57.4], -0.2, 12, 0.75); row([-113, 140.6], [-64, 140.6], 0.2, 13, 0.4); row([-47, 122.6], [36, 122.6], 0.1, 14); row([-20, 134.6], [38, 134.6], 0.2, 15, 0.4); row([-50, 110.6], [-9, 110.6], -0.2, 16); row([16, 110.6], [42, 110.6], -0.2, 17); row([45.4, 112], [45.4, 138], -0.1, 18, 0.55);
  { const r = box(-48, 128.6, -24.6, 137.4); k.area("concrete #8f8e8a", box(-47, 131.6, -25, 136.6), 0.11, { cell: 3 }); planterWall([[-24.8, 137.2], [-48, 137.2], [-48, 128.8]], 0.9); planterWall([[-48, 131], [-28, 131]], 0.9); k.area("dull #2a2b2c", box(-47.6, 131.4, -45.4, 136.8), 0.13); mixed(box(-46.6, 128.8, -29, 130.6), { step: 1.1 }); void r; }
  { const r = box(34, 117, 39, 126); k.area(LAWN, r, 0.16); k.curb([...r, r[0]], { h: 0.2 }); mixed(k.inset(r, 0.6), { step: 1.1 }); } for (const [x, y] of [[-92.6, 85], [-92.6, 120], [-73.6, 100], [-30, 116.6], [6, 116.6], [40, 128]]) k.mast(x, y, 90, { tall: 7 });
  { // the small stone house over the stairs
    const r = box(-69.6, 49.2, -63.3, 56.8), z = g(-66.4, 53); r.forEach((a, i) => { const b = r[(i + 1) % 4], w = k.wall(STONE, a, b, z - 1, z + 3.5), n = w.long > 7 ? 2 : 1; for (let j = 0; j < n; j++) w.window((w.long * (j + 0.5)) / n, z + (i === 1 ? 0.15 : 1), z + 2.5, 1.2, { deep: 0.25, glass: "glass #39504f", frame: IRON, bars: 2 }); w.done(); }); k.skin(CAP, [[k.inset(r, -0.1), z + 3.5], [k.inset(r, -0.1), z + 3.8], [k.inset(r, 0.4), z + 3.8], [k.inset(r, 0.4), z + 3.5]], { cap: false }); k.quad("dull #dedbd3", ...k.inset(r, 0.4).map((p) => [...p, z + 3.5])); }
}
k.save(out);
