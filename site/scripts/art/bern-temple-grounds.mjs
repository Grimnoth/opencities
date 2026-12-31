// The grounds of the Bern Switzerland Temple, in simple shapes: a flat terrace with plain walls and steps, lawns, walks, flower beds, hedges, a rock garden and the parking.
// Walks, lawns, beds, walls, hedges and parking spaces have their outlines from OpenStreetMap, in bern-temple-grounds.json. The land is swissALTI3D (Bundesamt für Landestopografie swisstopo).
// The colors of the walls and the paving are from photos on Wikimedia Commons, listed in SOURCES.md, and the rock garden and the lines of the parking from SWISSIMAGE of 2024. Which flower stands where, and which parking spaces are taken, is typical and not recorded.
//   node site/scripts/art/bern-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { back, DEG, DROP, FLOOR, L, paving, PLACE, SPOT } from "./bern-temple-plan.mjs";
import { gon, inside, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { atan2, ceil, floor, hypot, max, min, PI } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bern-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("./bern-temple-grounds.json", import.meta.url), "utf8")), PAVED = paving(), k = grounds(PLACE, SPOT, { land: (z) => z + 0.15 }), g = k.ground;
const LAWN = "lawn #557b38", LAWN2 = "lawn #628a42", DRIVE = "concrete #bcb8ae", GRANITE = "stone #a5a9ab", GRANITE2 = "stone #9a9ea1", TREAD = "stone #8f9294", WHITE = "paint #f3f2ee", SOIL = "dull #4a382b", BOX = "planting #4b6a35", BEECH = "planting #56703a", DARK = "metal #4a4744", CURB = "stone #b5b0a5";
const YELLOW = "planting #f3b81f", RED = "planting #cf2f2b", FIRE = "planting #e2532a", CREAM = "planting #f6f1e2", VIOLET = "planting #6a4bb0", LEAF = "planting #4d7a34";
const locals = (ring) => ring.map((p) => back(...p)), mid = (r) => [0, 1].map((i) => r.reduce((t, p) => t + p[i], 0) / r.length), ccw = (r) => (r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...r].reverse() : r);
/** The part of an outline on one side of a line: a*x + b*y >= c. */
const cut = (ring, a, b, c) => { const o = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], s = a * p[0] + b * p[1] - c, t = a * q[0] + b * q[1] - c; if (s >= 0) o.push(p); if ((s >= 0) !== (t >= 0)) o.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]); }); return o; };
/** A lawn in mown stripes that run toward the temple. */
function lawn(ring, h = 0.05, wide = 2.6) {
  const r = locals(ring), parts = ShapeUtils.triangulateShape(r.map((p) => new Vector2(...p)), []).map((q) => ccw(q.map((i) => r[i])));
  for (const c of parts) { const lo = min(...c.map((p) => p[0])), hi = max(...c.map((p) => p[0])); for (let i = floor(lo / wide); i * wide < hi; i++) { const s = cut(cut(c, 1, 0, i * wide), -1, 0, -(i + 1) * wide); if (s.length > 2) k.area(i & 1 ? LAWN : LAWN2, s.map((p) => L(...p)), h, { cell: 16 }); } }
}

// ---- Lawns ----
for (const [id, r] of Object.entries(plan.lawns)) lawn(r, 0.05, id === "w1157268527" ? 2.6 : 3);
lawn([[-12.2, 48.6], [-3, 50.8], [43, 49.2], [43.8, 30.6], [51.5, 29.5], [51.5, 9], [44.5, 9.5], [43, -8], [53, -11], [53.5, -16.5], [67, -17], [66, -26], [60, -32], [50, -39.5], [40, -43.6], [25.5, -45.6], [20.5, -40.6], [15.5, -36.9], [12.2, -36.2], [12.6, -25.6], [16.4, 24.2], [-11.4, 26.4]]);
lawn([[-24.4, -48], [-14, -43.1], [-6.7, -41.6], [-6.4, -37.2], [-15.8, -36.4], [-21, -37.6], [-26, -43]]); lawn([[1.5, -41.8], [6.6, -42.2], [20.4, -45.2], [20.6, -42.6], [16, -38.8], [10.4, -37.6], [1.7, -38]]);

// ---- Walks and the drive ----
const WIDE = { w44773624: 4.7, w44773626: 2.6, w44773628: 3.1, w44773629: 2.9, w44773639: 2.2, w1157268523: 2.3, w1157276536: 1.6, w1157276537: 1.8, w1157276538: 1.6, w1157276539: 1.4, w1157276542: 1.4, w1157476062: 1.5 };
for (const [id, w] of Object.entries(WIDE)) k.walk(plan.walks[id].length > 4 ? smooth(plan.walks[id], 1.8) : plan.walks[id], w, { m: DRIVE, h: 0.1 + (id === "w44773624" ? 0.012 : id === "w44773628" ? 0.006 : 0), every: 0 });
k.area(DRIVE, [[-5.4, -41], [0.9, -41.4], [1.3, -44], [-5.6, -43.6]], 0.106, { cell: 16 });
for (const s of [-1, 1]) { const line = smooth(plan.walks.w44773624, 1.8).filter(([, y]) => y < -39), [l, r] = k.ribbon(line, 4.9); k.curb(s < 0 ? l : r, { m: CURB, h: 0.13, thick: 0.14 }); }

// ---- The terrace: one flat slab, and plain steps up to the doors and down to the drive ----
const put = (list) => list.map((p) => L(...p)), block = (m, u0, u1, v0, v1, low, high) => k.prism(m, ccw(put([[u0, v0], [u1, v0], [u1, v1], [u0, v1]])), PAVED + low, PAVED + high);
const RIM = [...locals(plan.walks.w1157369253).filter(([u]) => u < -4), ...locals(plan.walks.w1157369254).filter(([u]) => u > 3).reverse()].map(([u, v]) => { const f = 1 + 0.75 / hypot(u, v + 36); return [u * f, -36 + (v + 36) * f]; });
k.prism(GRANITE, ccw(put([[-13, -36.9], [13, -36.9], [13, -35.2], ...RIM.reverse(), [-13, -35.2]])), PAVED - 1.4, PAVED);
for (let i = 0; i < 4; i++) block(TREAD, -3, 3, -29.42 + i * 0.35, -26.6, -1, ((i + 1) * FLOOR) / 4);
block(TREAD, -4.4, 4.4, -26.6, -24.32, -1, FLOOR);
for (let i = 0; i < 4; i++) block(TREAD, -4.2, 4.2, -37.98 - i * 0.92, -36.9, -1.6, 0.02 - ((i + 1) * DROP) / 4);

// ---- The two ramps behind the walls ----
for (const id of ["w1157369253", "w1157369254"]) {
  const line = locals(plan.walks[id]).slice(0, -1), far = line.map((p, i) => line.slice(0, i).reduce((t, q, j) => t + hypot(line[j + 1][0] - q[0], line[j + 1][1] - q[1]), 0)), all = far.at(-1), up = (i) => PAVED + 0.02 + FLOOR * min(1, max(0, far[i] - 1.6) / (all - 2.4)); const [l, r] = k.ribbon(line, 1.5);
  for (let i = 0; i + 1 < line.length; i++) { const a = [...L(...l[i]), up(i)], b = [...L(...l[i + 1]), up(i + 1)], c = [...L(...r[i + 1]), up(i + 1)], d = [...L(...r[i]), up(i)]; k.quad(GRANITE2, d, c, b, a); }
  const s = Math.sign(line[3][0]), side = s < 0 ? l : r; for (const e of [side]) for (let i = 0; i + 1 < e.length; i++) { const q = [[...L(...e[i]), PAVED - 0.5], [...L(...e[i + 1]), PAVED - 0.5], [...L(...e[i + 1]), up(i + 1)], [...L(...e[i]), up(i)]]; k.quad(GRANITE2, ...q); k.quad(GRANITE2, ...q.reverse()); }
}

// ---- The walls around the terrace, plain and of one height ----
for (const id of ["w1157369249", "w1157369250"]) k.prism(WHITE, ccw(plan.walls[id]), PAVED - 0.3, PAVED + 0.8);

// ---- Plants ----
/** Flowers in a bed. `color(x, y)` picks each one. */
function sow(ring, color, { step = 0.36, high = 0.3, level = (x, y) => g(x, y) + 0.1, edge = 0.12 } = {}) {
  k.area(SOIL, ring, 0, { level, cell: 16 }); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = 0;
  for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + (i++ % 2 ? step : step / 2); y < max(...ys); y += step) {
    const q = [x + (roll(x * 7 + y) - 0.5) * 0.16, y + (roll(y * 5 + x) - 0.5) * 0.16]; if (!inside(q, ring)) continue; const v = min(...ring.map((a, j) => { const b = ring[(j + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l / l)); return hypot(a[0] + (b[0] - a[0]) * t - q[0], a[1] + (b[1] - a[1]) * t - q[1]); })); if (v < edge) continue;
    const c = color(...q, v); if (!c) continue; const z = level(...q), h = high * (0.8 + 0.45 * roll(x * 3 + y * 11)), r = step * 0.56, turn = roll(x + y) * 90; k.skin(LEAF, [[gon(...q, r * 0.75, 5, turn), z], [gon(...q, r, 5, turn), z + h * 0.6]], { cap: false }); k.skin(c, [[gon(...q, r, 5, turn), z + h * 0.58], [gon(...q, r * 0.86, 5, turn), z + h], [gon(...q, r * 0.2, 5, turn), z + h * 1.12]]);
  }
}
/** A clipped mass of leaves over an outline. */
function mass(ring0, high, m, level = g) { const ring = ccw(ring0), long = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 1.1)); for (let j = 0; j < n; j++) long.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }); const e = (p, s) => high * (0.96 + 0.08 * roll(p[0] * 5 + p[1] * 9 + s)); long.forEach((a, i) => { const b = long[(i + 1) % long.length], q = [[...a, level(...a) - 0.1], [...b, level(...b) - 0.1], [...b, level(...b) + e(b, 0)], [...a, level(...a) + e(a, 0)]]; k.quad(m, ...q); }); k.area(m, ring, high * 0.985, { level, cell: 4 }); }

// Every bed has the same mixed flowers.
const mixed = (x, y) => [YELLOW, RED, CREAM, VIOLET, FIRE][floor(roll(x * 13 + y * 7) * 5)];
for (const id of ["w1157369262", "w1157369263", "w1157369264", "w1157369266", "w1157369267", "w1157369268"]) sow(gon(...mid(plan.beds[id]), 1.5, 22), mixed);
for (const id of ["w1157369270", "w1157369271", "w1157369272"]) { sow(plan.beds[id], mixed); k.leafy(plan.beds[id], { closed: true, wide: 0.42, high: 0.42, m: BOX }); }
sow(plan.beds.w1157369273, mixed, { edge: 0.06 });
for (const [id, w] of [["w1157268521", 1.45], ["w1157268522", 1.75], ["w1157268520", 1.5]]) k.walk(smooth(plan.walks[id], 1), w, { m: DRIVE, h: 0.095, every: 0 });
for (const id of ["w1157369255", "w1157369260"]) { const r = ccw(plan.beds[id]); k.prism(CURB, r, PAVED - 0.6, PAVED + 0.4); sow(r, mixed, { level: () => PAVED + 0.42, edge: 0.3 }); }
for (const id of ["w1157369248", "w1157369259"]) mass(plan.beds[id], 0.5, BOX);
for (const id of ["w1157489700", "w1157489701", "w1157489702", "w1157489705", "w1157489706", "w1157489707", "w1157489708", "w1157489709", "w1157489710"]) sow(plan.beds[id], mixed, { edge: 0.04 });
// Clipped columns beside the steps and where the walks part.
for (const [u, v, h] of [[-5.2, -38.4, 2.5], [-6.9, -37.9, 2.6], [5.1, -38.4, 2.5], [6.8, -37.9, 2.6], [-17.8, -34.6, 2.9], [-19.6, -35.4, 2.8], [-21.4, -36.6, 2.7], [19.6, -35.0, 2.9], [21.8, -36.2, 2.8], [23.9, -37.6, 2.7]]) k.cone(...L(u, v), 0.42, h, "planting #3f6137", { column: true });

// ---- Hedges, low walls ----
for (const [id, r] of Object.entries(plan.hedges)) if (id !== "w1371898549") mass(r, id === "w1157497272" || id === "w1157497273" ? 1.5 : 1.2, roll(r[0][0]) < 0.6 ? BEECH : BOX);
k.hold(plan.low.w1157268528, (x, y) => g(x, y) + 0.34, { m: "concrete #c2beb4", cap: "concrete #cfcbc1", thick: 0.24, joint: "concrete #aaa69c", every: 2.4, deep: 0.6 }); k.hold(plan.low.w1157476066, (x, y) => g(x, y) + 0.5, { m: "concrete #c2beb4", cap: "concrete #cfcbc1", thick: 0.24, joint: "concrete #aaa69c", every: 2.4, deep: 0.6 });

// ---- A low block beside the building ----
block("concrete #c9c6be", 13.3, 20.3, 4.2, 14.6, -1, 0.3);

// ---- Plain lamps along the walks, the flagpole ----
const lamp = (x, y) => { const z = g(x, y); k.box(DARK, x, y, 0.2, 0.2, z - 0.2, z + 0.75, DEG); k.box("lamp #ffe6b8", x, y, 0.2, 0.2, z + 0.75, z + 1, DEG); };
for (const q of [[-17.3, -42.9], [11.8, -43], [26.4, -44.8], [45, -42.3], [60.4, -33], [-30.1, -51.3], [-12.5, 32.9], [-12.8, 47.4], [2, 55], [22, 53.8], [42.5, 52.4], [-32.4, 4.8], [-48.6, 14.4], [-65.6, 20], [-33.4, -66], [-38.8, -76.5]]) lamp(...q);
{ const [x, y] = plan.flagpole; k.disc("dull #7a4a35", x, y, 0, 0.65, 0.09, 18); k.post("paint #eceeee", x, y, [[0.11, -0.2], [0.1, 1], [0.05, 11]], 10); k.post("metal #c9cdcf", x, y, [[0.02, 10.98], [0.1, 11.06], [0.1, 11.12], [0.02, 11.2]], 10); }

// ---- The rock garden beside the church ----
{
  const ring = [[44.6, 9.4], [49.6, 10.2], [50.2, 0], [49.4, -9.4], [46.4, -9.8], [43, -5], [42.4, 0.4], [44, 4]]; k.area("dull #8d8576", ring, 0.09, { cell: 16 }); 
  for (let i = 0; i < 190; i++) { const q = [42.4 + 7.8 * roll(i * 3.7), -9.8 + 20 * roll(i * 5.3)]; if (!inside(q, ring)) continue; const r = 0.16 + 0.42 * roll(i * 7.7) ** 2, z = g(...q); k.skin(["stone #d8d1c0", "stone #c5bcaa", "stone #e2dccd"][i % 3], [[gon(...q, r, 6, i * 31), z], [gon(...q, r * (0.85 + 0.2 * roll(i)), 6, i * 31 + 14), z + r * 0.55], [gon(...q, r * 0.42, 6, i * 31), z + r * (0.8 + 0.4 * roll(i * 2))]]); }
  for (const [x, y, r, h, m] of [[46.2, 6.6, 0.95, 2.3, "planting #3d6236"], [44.9, -3.4, 0.3, 2.9, "planting #6d8f35"], [47.6, 1.8, 0.28, 3.1, "planting #6d8f35"], [48.6, -6.2, 0.3, 2.8, "planting #5b8038"], [48.9, 8.4, 0.34, 3.4, "planting #48693c"]]) r > 0.5 ? k.cone(x, y, r, h, m) : k.cone(x, y, r, h, m, { column: true });
  for (const [x, y, r, h, m] of [[45.4, 1.2, 0.5, 0.75, BOX], [47.4, -2.2, 0.45, 0.7, BOX], [46.8, 4.2, 0.42, 0.65, "planting #56763c"], [44.4, -1, 0.8, 0.34, "planting #7f9a96"], [48.8, 4.2, 0.9, 0.32, "planting #86a19c"], [47.4, -7.6, 0.8, 0.36, "planting #7f9a96"], [46.2, -5.4, 0.5, 0.3, "planting #c59a34"], [49.2, -1, 0.42, 0.7, BOX]]) k.bush(x, y, r, h, m, { sides: 9 });
}

// ---- Parking: the bays along the streets ----
const TONES = ["#f0f1f0", "#23272b", "#9da3a7", "#5b6066", "#8c2a2c", "#2f4a68", "#c9c4b8", "#dfe2e4", "#3c4a40"];
for (const id of ["w1157370603", "w1157503373", "w1157503374"]) {
  const r = plan.parking[id], c = mid(r); let best = [0, 0, 0]; r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l > best[0]) best = [l, a, b]; }); const [l, a, b] = best, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n0 = [-d[1], d[0]], s = (c[0] - a[0]) * n0[0] + (c[1] - a[1]) * n0[1] > 0 ? 1 : -1, n = n0.map((v) => v * s), many = floor(l / 2.55), turn = (atan2(n[1], n[0]) * 180) / PI, q = (u, v) => [a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v]; k.area("dull #8a8984", r, 0.07, { cell: 16 });
  for (let i = 0; i <= many; i++) { const u = (l * i) / many, f = [q(u - 0.05, 0.1), q(u + 0.05, 0.1), q(u + 0.05, 4.7), q(u - 0.05, 4.7)].map((p) => [...p, g(...p) + 0.09]); k.quad("paint #e5cf4a", ...(s > 0 ? f : f.reverse())); if (i < many && roll(i * 3.3 + l) < 0.5) k.car(...q(u + l / many / 2, 2.5), turn + (roll(i * 7) < 0.6 ? 180 : 0), TONES[floor(roll(i * 2.3 + l) * TONES.length)], roll(i * 9) < 0.4); }
}
k.save(out);
