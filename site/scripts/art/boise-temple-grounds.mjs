// The grounds of the Boise Idaho Temple: the west plaza with its slate planters, the round black fountain in the north garden, curved walks between lawns and flower beds, the round plaza under the tallest spire, the stepped entry from the street, the gray iron fence with its slanted granite posts, the name stone, and the parking.
// Walks, lawns, beds, hedges, benches, fences and every parking space have their outlines from OpenStreetMap. The land is the bare ground of the public domain USGS 3DEP laser scan of 2024. All of it is in boise-temple-grounds.json.
// The fountain, planters, lamps, fence, name stone and planting follow the photos on Wikimedia Commons that boise-temple.mjs lists, and "gate garden", "corner garden", "Street garden" and "side gate garden" (2020, CC BY-SA 4.0).
// Which spaces are taken and which flower stands where are typical, not recorded.
//   node site/scripts/art/boise-temple-grounds.mjs OUT.glb   Once it is on the map, run boise-floors.mjs, so that people walk on its terraces.
import { readFileSync } from "node:fs";
import { BOISE, lift, terraces } from "./boise.mjs";
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";
import { text } from "./temple-letters.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/boise-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("./boise-temple-grounds.json", import.meta.url), "utf8")), k = grounds(...BOISE, { land: terraces() }), g = k.ground, UP = lift();
const LAWN = "dull #587f40", LAWN2 = "dull #5f8745", WALK = "concrete #d5d1c7", JOINT = "concrete #b9b5ab", ASPHALT = "dull #a9a69e", LOT = "dull #8f8d87", CURB = "stone #cfcbc1", STONE = "slate #6d7371", CAP = "slate #868c8a", GRANITE = "stone #bdb9b3", IRON = "metal #a3a7a8", STEEL = "metal #c3c7c9", WHITE = "paint #eef0ee", BLACK = "metal #17191b", BARK = "dull #5a4534";
const LEAF = ["paint #49703a", "paint #587d42", "paint #3f6236"], SAGE = ["paint #8aa07c", "paint #9caf8e", "paint #6f8a63"], STRAW = "paint #c2ac78", LIME = "paint #a3ae3f";
const BLOOMS = [["paint #f0b929", "paint #e8862f", "paint #f4d04a"], ["paint #c9344d", "paint #f0b929", "paint #f4efe8"], ["paint #a86bb8", "paint #d8548c", "paint #f4efe8"], ["paint #e8862f", "paint #c9344d", "paint #8a5bb8"]];
const bed = (id) => plan.beds.find((b) => b.id === id)?.ring, area = (r) => abs(r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

/** A clump of tall grass with pale plumes. */
function plume(x, y, high = 1.3) { const z = g(x, y); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + roll(x + i), r = 0.25 + 0.42 * roll(y * 3 + i), h = high * (0.72 + 0.35 * roll(x * 5 + i)), d = [cos(a), sin(a)], p = (t, w) => [x + d[0] * r * t - d[1] * w, y + d[1] * r * t + d[0] * w, z + h * (t < 0.6 ? t * 1.4 : 0.84 + (t - 0.6) * 0.4)]; const m = i % 3 ? "paint #8d9a57" : STRAW; k.tri(m, p(0, -0.06), p(0, 0.06), p(0.6, 0.03)); k.tri(m, p(0, 0.06), p(0, -0.06), p(0.6, 0.03)); k.skin(STRAW, [[gon(p(0.6, 0)[0], p(0.6, 0)[1], 0.025, 4), p(0.6, 0)[2] - 0.05], [gon(p(0.85, 0)[0], p(0.85, 0)[1], 0.06, 4), p(0.85, 0)[2]], [gon(p(1, 0)[0], p(1, 0)[1], 0.01, 4), p(1, 0)[2] + 0.14]], { cap: false }); } }
/** Daylilies: a tuft of leaves with a few flowers over it. */
function lilies(ring, colors, step = 0.95) { k.area(BARK, ring, 0.09); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = 0; for (let x = min(...xs) + 0.4; x < max(...xs); x += step) for (let y = min(...ys) + (i++ % 2 ? step : step / 2); y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * 0.3, y + (roll(y * 5 + x) - 0.5) * 0.3]; if (!inside(q, ring)) continue; k.bush(...q, 0.42, 0.5, "paint #6c8f43", { sides: 6, rings: 2 }); for (let j = 0; j < 3; j++) { const a = roll(x + j * 3 + y) * TAU, r = 0.12 + 0.22 * roll(y + j), c = colors[floor(roll(x * 3 + y * 7 + j) * colors.length)], z = g(...q) + 0.5 + 0.14 * roll(x * j + y); k.skin(c, [[gon(q[0] + r * cos(a), q[1] + r * sin(a), 0.02, 5), z - 0.08], [gon(q[0] + r * cos(a), q[1] + r * sin(a), 0.11, 5), z]]); } } }
/** A raised planter with slate sides and a coping, full of flowers, with something green in the middle. */
function planter(ring, high, { colors = BLOOMS[0], step = 0.5, green } = {}) {
  const base = max(...ring.map((p) => g(...p))), top = base + high; k.hold(ring, top, { m: STONE, cap: CAP, thick: 0.34, joint: "slate #565b5a", every: 1.3, deep: 0.6, closed: true });
  const inner = k.inset(ring, area(ring) > 0 && ring.reduce((t, p, i) => { const q = ring[(i + 1) % ring.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 0.24 : -0.24), level = () => top - 0.2; k.area(BARK, inner, 0.02, { level });
  if (green) k.cover(inner, { m: green, step: 0.95, high: 0.55, level, h: 0.02 }); else k.flowers(inner, { colors, step, high: 0.36, level, edge: null }); return top;
}

// ---- The land: lawn under everything inside the fence and around it ----
k.area(LAWN, [[-49.5, -30.6], [73, -30.6], [73, 36.4], [-46, 36.4], [-46, 30], [-49.5, 18]], 0.04, { cell: 2 });
k.area(LAWN, [[-46, 36.4], [73, 36.4], [73, 45], [-46, 45]], 0.04, { cell: 4 });
k.area(LAWN, [[73, -40], [76.2, -34], [76.2, 40], [73, 40]], 0.05, { cell: 3 });
k.area(LAWN, [[-49.5, -34], [73, -34], [73, -30.6], [-49.5, -30.6]], 0.04, { cell: 3 });
for (const l of plan.lawns) { k.area((x, y) => ((floor(x / 2.4) & 1) ? LAWN : LAWN2), l, 0.07, { cell: 2 }); k.curb([...l, l[0]], { m: "stone #d9d5cb", h: 0.13, thick: 0.13 }); }

// ---- Beds. The largest ones wind around a lawn and get low shrubs, the others flowers ----
const PLAZA = ["w1184567332", "w1184567333", "w1184567334", "w1184567335", "w1184567336", "w1184567337", "w1184567338", "w1184567339", "w1184567340", "w1184567331"];
const SHADE = ["w1184567328", "w1184567306", "w1184567302"], lot = (r) => r.every(([x]) => x < -81);
let turn = 0; for (const b of plan.beds) {
  if (PLAZA.includes(b.id) || lot(b.ring) || b.id === "w1184666936" || b.id === "w1184666932") continue;
  if (SHADE.includes(b.id)) { const around = (x, y) => !plan.lawns.some((l) => inside([x, y], l)); let xs = b.ring.map((p) => p[0]), ys = b.ring.map((p) => p[1]), i = 0; k.area((x, y) => (around(x, y) ? BARK : null), b.ring, 0.055, { cell: 1 }); for (let x = min(...xs) + 0.5; x < max(...xs); x += 1.15) for (let y = min(...ys) + (i++ % 2 ? 0.9 : 0.3); y < max(...ys); y += 1.15) { if (!inside([x, y], b.ring) || !around(x, y) || !around(x + 0.4, y) || !around(x - 0.4, y)) continue; const v = roll(x * 3 + y * 5); k.bush(x, y, 0.5 + 0.2 * v, 0.45 + 0.35 * roll(x + y * 2), v < 0.16 ? LIME : v < 0.4 ? SAGE[floor(v * 7) % 3] : LEAF[floor(v * 9) % 3], { sides: 6, rings: 2 }); } continue; }
  k.flowers(b.ring, { colors: BLOOMS[turn++ % 4], step: 0.54, high: 0.38, band: 0.7, edge: "stone #d9d5cb" });
  // Taller things among the flowers: grasses with plumes, sage and round shrubs.
  const xs = b.ring.map((p) => p[0]), ys = b.ring.map((p) => p[1]); for (let i = 0; i < area(b.ring) / 4.5; i++) { const q = [min(...xs) + (max(...xs) - min(...xs)) * roll(i * 3.7 + turn), min(...ys) + (max(...ys) - min(...ys)) * roll(i * 5.1 + turn * 2)]; if (!inside(q, b.ring)) continue; const v = roll(i * 9 + turn); if (v < 0.35) plume(...q, 1.1 + 0.6 * roll(i)); else k.bush(...q, 0.6, 0.8 + 0.3 * v, v < 0.6 ? SAGE[i % 3] : LEAF[i % 3]); }
}

// ---- Walks ----
const WIDE = { w1184564225: 2.6, w1184564232: 2.4, w1184564237: 2.0, w1184564230: 2.1, w1184564228: 2.4, w1184564227: 1.9, w1184564229: 1.9, w1184564231: 2, w1184564238: 2.6, w1184564233: 2, w1184564223: 2.4, w1184564224: 2.4 }, FOUNTAIN = [15.1, 23.8], ROUND = [55.6, -4.35];
k.area(WALK, gon(...FOUNTAIN, 7.1, 28), 0.115, { cell: 2 }); k.area(WALK, gon(...ROUND, 5.3, 32), 0.115, { cell: 2 }); for (const r of plan.plazas) k.area(WALK, r, 0.115, { cell: 2 });
for (const w of plan.walks) { if (!WIDE[w.id] || w.line.every(([x]) => x < -73)) continue; k.walk(w.line.length > 4 && w.id !== "w1184564223" ? smooth(w.line, 1.6) : w.line, WIDE[w.id], { m: WALK, h: 0.125, joint: JOINT, every: 1.8 }); }
k.area(WALK, [[12.6, 44.6], [15.3, 47], [18, 44.6], [18.6, 41], [16.5, 38.6], [16.5, 30.4], [13.7, 30.4], [13.7, 38.6], [12, 41]], 0.12, { cell: 2 });
{ // the step up from the fountain to the garden along the wall, between two slate planters
  k.stairs([14.9, 17.4], [14.9, 15.4], 2.6, { m: CAP, from: g(14.9, 17.6) + 0.13, to: g(14.9, 15.2) + 0.13 }); for (const s of [-1, 1]) { const x = 14.9 + s * 1.2; for (const [a, b] of [[[x, 17.7], [x, 15.2]]]) { const p = (q, h) => [...q, g(...q) + h]; k.bar(STEEL, p(a, 0.98), p(b, 0.98), 0.05); k.bar(STEEL, p(a, 0.1), p(a, 0.98), 0.05); k.bar(STEEL, p(b, 0.1), p(b, 0.98), 0.05); } }
  for (const line of [[[7.4, 20.4], [10.9, 16.9], [13.2, 17.5]], [[22.7, 20.2], [19.2, 16.7], [16.7, 17.3]]]) k.hold(line, (x, y) => g(x, y) + 0.55, { m: STONE, cap: CAP, thick: 0.36, joint: "slate #565b5a", every: 1.3, deep: 0.5 });
}

// ---- The fountain: a black bowl that spills over its rim into a ring of water, inside a wall of gray stone ----
{
  const [x, y] = FOUNTAIN, z = g(x, y), c = (r, h, n = 48) => [gon(x, y, r, n), z + h];
  k.skin(GRANITE, [c(3.5, -0.3), c(3.5, 0.52)], { cap: false }); k.skin("stone #cbc7c1", [c(3.58, 0.52), c(3.58, 0.66), c(2.95, 0.66), c(2.95, 0.35)], { cap: false }); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, p = (r, h, o) => [x + r * cos(a) - sin(a) * o, y + r * sin(a) + cos(a) * o, z + h]; k.quad("stone #98948e", p(3.51, 0, -0.012), p(3.51, 0, 0.012), p(3.51, 0.52, 0.012), p(3.51, 0.52, -0.012)); }
  k.flat("metal #2b4450", gon(x, y, 2.96, 48), z + 0.36);
  k.skin(BLACK, [c(2.35, 0.3), c(2.5, 0.86), c(2.62, 1.0), c(2.6, 1.05), c(2.45, 1.06)], { cap: false }); k.flat("metal #33505d", gon(x, y, 2.46, 48), z + 1.055);
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, p = (r, h) => [x + r * cos(a), y + r * sin(a), z + h]; k.bar("paint #dcebf0", p(2.62, 1.03), p(2.7, 0.8), 0.035); k.bar("paint #dcebf0", p(2.7, 0.8), p(2.73, 0.38), 0.05); }
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.flat("lamp #ffeccb", gon(x + s * 2.78 * 0.72, y + e * 2.78 * 0.72, 0.09, 8), z + 0.37);
}

// ---- The west plaza: pale paving with dark frames set into it, slate planters and two steps up to the doors ----
{
  const ring = [[-74.5, -20.5], [-49.4, -20.9], [-46.8, -11.4], [-46.8, 3.4], [-49.6, 6.4], [-49.6, 16], [-56, 16], [-66, 15.9], [-73.4, 12.6]];
  k.area(WALK, ring, 0.11, { cell: 2 }); for (let i = 0; i < 9; i++) { const y = -18 + i * 4; k.walk([[-73.6, y], [-50, y]], 0.05, { m: JOINT, h: 0.122, every: 0 }); } for (let i = 0; i < 6; i++) { const x = -72 + i * 4; k.walk([[x, -19.5], [x, 13]], 0.05, { m: JOINT, h: 0.122, every: 0 }); }
  for (const [x, y, r] of [[-68, -3.8, 2.7], [-61.1, 3.6, 2.6], [-61.1, -11.1, 2.6], [-54.6, -3.8, 0]]) if (r) { const d = gon(x, y, r, 4, 0); k.area("slate #8d8a88", d, 0.135, { cell: 2 }); k.area("concrete #cbcdbd", gon(x, y, r - 0.55, 4, 0), 0.15, { cell: 2 }); }
  k.area("slate #8b7f76", [[-52.4, M(5)], [-48.9, M(5)], [-48.9, M(-5)], [-52.4, M(-5)]], 0.13, { cell: 2 }); function M(v) { return -3.95 + v; }
  const top = planter(bed("w1184567332"), 0.62, { colors: BLOOMS[0] }); k.spruce(-60.9, -3.75, 2.9, 0.85, "paint #7f9ba0", { z: top - 0.2 });
  for (const id of ["w1184567333", "w1184567334"]) { planter(bed(id), 0.62, { colors: BLOOMS[id.endsWith("3") ? 1 : 3] }); }
  for (const id of ["w1184567336", "w1184567337", "w1184567338", "w1184567339"]) planter(bed(id), 0.5, { green: [...LEAF, "paint #7a2f3c", LIME] });
  for (const id of ["w1184567335", "w1184567340", "w1184567331"]) k.flowers(bed(id), { colors: BLOOMS[2], step: 0.62, high: 0.4 });
  for (const s of [-1, 1]) { // the steps, on both sides of the middle planter
    const a = [-58.7, M(s * 4.9)], b = [-57.5, M(s * 3.6)], from = g(-60, a[1]) + 0.12, to = from + 0.32; void b; k.prism(CAP, rect(-57.2, M(s * 3.9), 1.1, 3.4, 0), from - 0.4, from + 0.16); k.prism(CAP, rect(-56.7, M(s * 3.9), 0.75, 3.4, 0), from - 0.4, to);
    for (const v of [2.4, 5.4]) { const y = M(s * v), p = (x, z) => [x, y, z]; k.bar(STEEL, p(-57.9, from), p(-57.9, from + 0.92), 0.05); k.bar(STEEL, p(-56.2, to - 0.2), p(-56.2, to + 0.92), 0.05); k.bar(STEEL, p(-57.9, from + 0.92), p(-56.2, to + 0.92), 0.05); k.bar(STEEL, p(-57.9, from + 0.5), p(-56.2, to + 0.5), 0.04); }
  }
}

// ---- The east entry: two walks from the street, with a stepped planter of slate between them ----
{
  for (const [x0, x1, h] of [[62.6, 65.8, 0.62], [66.2, 69.6, 0.55], [70, 71.7, 0.45]]) { const r = [[x0, -5.7], [x1, -5.7], [x1, -2.8], [x0, -2.8]]; planter(r, h, { colors: BLOOMS[x0 > 66 ? 3 : 0], step: 0.55, green: x0 < 66 ? [...SAGE, ...LEAF] : undefined }); }
  k.flowers([[73.4, -6.2], [75.6, -6.6], [75.6, -2.1], [73.4, -2.5]], { colors: BLOOMS[0], step: 0.5 });
  for (const y of [-1.2, -8.3]) for (const s of [-0.9, 0.9]) { const p = (x, h) => [x, y + s + (x > 70 ? (y > -4 ? 0.3 : -0.3) : 0) - (y > -4 ? 0.4 : -1.1), g(x, y) + h]; k.bar(STEEL, p(66.5, 0.1), p(66.5, 0.95), 0.05); k.bar(STEEL, p(69.5, 0.1), p(69.5, 0.95), 0.05); k.bar(STEEL, p(66.2, 0.95), p(69.8, 0.95), 0.05); }
}

// ---- The fence: gray iron between granite posts with slanted tops, on a low granite curb ----
function fence(line, { every = 4.6, high = 1.95, ends = true } = {}) {
  const post = (x, y, t) => { const z = g(x, y), r = rect(x, y, 0.55, 0.42, t); k.prism(GRANITE, r, z - 0.4, z + high - 0.05, { cap: false }); const [a, b, c, d] = r, lo = z + high - 0.05, hi = z + high + 0.42; k.quad(GRANITE, [...a, hi], [...b, lo + 0.1], [...c, lo + 0.1], [...d, hi]); k.quad(GRANITE, [...a, lo], [...b, lo], [...b, lo + 0.1], [...a, hi]); k.quad(GRANITE, [...c, lo], [...d, lo], [...d, hi], [...c, lo + 0.1]); k.quad(GRANITE, [...d, lo], [...a, lo], [...a, hi], [...d, hi]); k.quad(GRANITE, [...b, lo], [...c, lo], [...c, lo + 0.1], [...b, lo + 0.1]); };
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]), t = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; if (L < 0.8) continue; const n = max(1, Math.round(L / every)), q = (v) => [a[0] + ((b[0] - a[0]) * v) / L, a[1] + ((b[1] - a[1]) * v) / L];
    for (let j = 0; j <= n; j++) if (ends || (j && j < n)) post(...q((L * j) / n), t);
    for (let j = 0; j < n; j++) {
      const u0 = (L * j) / n + 0.3, u1 = (L * (j + 1)) / n - 0.3, w = u1 - u0; if (w < 0.4) continue; const P = (v, h) => { const p = q(u0 + v), e = g(...q(u0)) * (1 - v / w) + g(...q(u1)) * (v / w); return [...p, e + h]; }, c = q((u0 + u1) / 2);
      k.prism(GRANITE, rect(...c, w + 0.1, 0.32, t), min(g(...q(u0)), g(...q(u1))) - 0.4, max(g(...q(u0)), g(...q(u1))) + 0.3); for (const h of [0.45, 1.5]) k.bar(IRON, P(0, h), P(w, h), 0.05); const m = max(3, Math.round(w / 0.24));
      for (let v = 0; v <= m; v++) { const u = (w * v) / m; k.bar(IRON, P(u, 0.3), P(u, 1.78), 0.026); k.skin(IRON, [[gon(...P(u, 0).slice(0, 2), 0.045, 4), P(u, 1.76)[2]], [gon(...P(u, 0).slice(0, 2), 0.005, 4), P(u, 1.95)[2]]], { cap: false }); }
      for (const s of [-1, 1]) k.bar(IRON, P(w / 2 + s * 0.42, 1.5), P(w / 2, 1.95), 0.035);
    }
  }
}
for (const f of plan.fences) fence(f);
fence([[-46.5, -29.8], [-46.5, -27.4]]); fence([[-46.5, -21.2], [-46.5, -18.2]]);
// Beds outside it: daylilies along the street and the freeway side, dark columns between them and the fence.
for (const [y0, y1] of [[-22, -9.5], [1, 27.5]]) { lilies([[73.5, y0], [75.4, y0], [75.4, y1], [73.5, y1]], ["paint #d9543e", "paint #e8a23a", "paint #e9b9a8"]); for (let y = y0 + 1.2; y < y1; y += 2.3) k.cone(73.35, y, 0.34, 1.9, "paint #42623f", { column: true }); }
lilies([[42, -33], [64, -33], [64, -31.2], [42, -31.2]], ["paint #f0c22e", "paint #f4d04a"]);

// ---- The name stone at the southeast corner ----
{
  const c = [70.2, -27.5], n = [sin(PI / 4), -sin(PI / 4)], d = [-n[1], n[0]], z = g(...c), slab = (w, deep, lo, hi, m, off = 0) => k.prism(m, rect(c[0] + n[0] * off, c[1] + n[1] * off, w, deep, 45), z + lo, z + hi, { base: lo > 0.05 });
  slab(7.4, 1.05, -0.4, 0.34, GRANITE); slab(6.7, 0.7, 0.34, 1.86, GRANITE); slab(6.9, 0.85, 1.86, 2.0, "stone #c9c5bf"); slab(6.1, 0.06, 0.56, 1.66, "stone #dcdad6", 0.37);
  const put = (up) => (u, v) => [c[0] + n[0] * 0.415 + d[0] * u, c[1] + n[1] * 0.415 + d[1] * u, z + up + v]; text(k, "metal #4c4a47", "THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.135, put(1.2)); text(k, "metal #4c4a47", "BOISE IDAHO TEMPLE", 0.12, put(0.86), { gap: 0.16 });
  k.flowers([[66.2, -31.2], [68, -32.6], [74.8, -25.8], [73.6, -23.8]].map(([x, y]) => [x + 0.2, y - 0.1]), { colors: BLOOMS[3], step: 0.55 });
}

// ---- Planting along the walls ----
for (const x of [10.6, 11.9, 13.1, 17, 18.2, 19.4]) k.cone(x, 11.4 + 0.25 * roll(x), 0.5, 3.1, "paint #355539", { column: true });
for (let x = -4; x < 34; x += 1.35) if (x < 10 || x > 20) k.bush(x, 9.6, 0.72, 0.85 + 0.2 * roll(x), LEAF[floor(roll(x * 3) * 3)]);
for (const s of [1, -1]) for (let i = 0; i < 11; i++) { const t = (i + 0.5) / 11, x = 49.2 - 10.8 * t, y = -4.15 + s * (3 + 12.2 * t); k.bush(x + 1.2, y + s * 1.2, 0.66, 0.8 + 0.25 * roll(i * s), i % 3 ? LEAF[i % 3] : SAGE[1]); if (i % 3 === 1) plume(x + 2.3, y + s * 2.3, 1.5); }
for (let i = 0; i < 12; i++) { const x = 41.6 + i * 0.82, y = -16.4 + i * 0.9; k.bush(x + 1.8, y - 1.8, 0.5, 0.62, "paint #7a2f3c", { sides: 6 }); }
for (const h of plan.hedges) k.leafy(h, { wide: 0.9, high: 0.95, m: "paint #3f6034" });

// ---- Benches, lamps, bollards, flagpole ----
const FACE = { N: 180, S: 0, E: 90, W: 270, NE: 135, NW: 225, SE: 45, SW: 315 };
for (const [x, y, d] of plan.benches) k.bench(x, y, FACE[d] ?? 0, { wood: "metal #8c9194", iron: "metal #6c7073" });
/** A white post that bends over at its top, with a bell-shaped shade. */
function crook(x, y, turn = 0, tall = 4.3) { const z = g(x, y), a = (turn * PI) / 180, p = (u, h) => [x + cos(a) * u, y + sin(a) * u, z + h]; k.post("stone #c9c5bc", x, y, [[0.3, -0.1], [0.3, 0.16], [0.22, 0.18]], 12); k.post(WHITE, x, y, [[0.17, 0.16], [0.13, 0.7], [0.085, 0.8], [0.07, tall - 0.5]], 10); let last = p(0, tall - 0.5); for (let i = 1; i <= 8; i++) { const t = PI - (i / 8) * PI * 0.86, q = p(0.5 + 0.5 * cos(t), tall - 0.5 + 0.5 * sin(t)); k.bar(WHITE, last, q, 0.1); last = q; } const [lx, ly, lz] = last; k.skin(WHITE, [[gon(lx, ly, 0.27, 12), lz - 0.42], [gon(lx, ly, 0.24, 12), lz - 0.32], [gon(lx, ly, 0.13, 12), lz - 0.12], [gon(lx, ly, 0.09, 12), lz + 0.05]], { base: false }); k.skin("lamp #ffe9c4", [[gon(lx, ly, 0.03, 10), lz - 0.5], [gon(lx, ly, 0.16, 10), lz - 0.43], [gon(lx, ly, 0.16, 10), lz - 0.36]]); k.lamps.push([lx, ly, tall - 0.6]); }
for (const [x, y, t] of [[-71.5, -7.2, 45], [-71.5, -0.2, -45], [-57.2, 7.2, 200], [-57.4, -15.2, 160], [-50.6, 13.4, 200], [-34, 30.4, 270], [-7, 30, 270]]) crook(x, y, t);
for (const [x, y] of [[4, 29.7], [-4.6, 29.7], [26, 29.8], [34, 29.8], [45, 27.2], [52, 20.2], [58.6, 13.6], [63.4, 5], [63, -12.6], [58.8, -21.4], [48.5, 11.2], [30.6, 13.8], [2.6, 13], [-5.4, 21.6], [9.1, 19.2], [21.3, 18.4], [60.8, -0.2], [60.8, -8.6]]) { const z = g(x, y); k.prism(WHITE, rect(x, y, 0.2, 0.2), z - 0.1, z + 0.86); k.prism(WHITE, rect(x, y, 0.28, 0.28), z + 0.86, z + 0.95); k.box("lamp #ffe9c4", x, y, 0.215, 0.215, z + 0.66, z + 0.8); k.lamps.push([x, y, 0.8]); }
k.post(STEEL, 22.6, 30.6, [[0.16, -0.2], [0.13, 1], [0.07, 14.2]], 10); k.post("gold #d9a53a", 22.6, 30.6, [[0.02, 14.18], [0.14, 14.3], [0.14, 14.4], [0.02, 14.52]], 10);
// Low black lamps that light the walls.
for (const [x, y] of [[46, 9.4], [41.8, 14.2], [57, 4.6], [57, -13], [47, -16.6], [43.6, -20.8], [2, 11.8], [26, 11.9], [-13.4, 12.4], [30, 12.4]]) { const z = g(x, y); k.bar(BLACK, [x, y, z], [x, y, z + 0.45], 0.06); k.box(BLACK, x, y, 0.42, 0.24, z + 0.42, z + 0.66); k.flat("lamp #fff3da", rect(x, y, 0.34, 0.17), z + 0.665); }

// ---- The drives, the parking, and the wall around them ----
for (const d of plan.drives) k.walk(d.length > 4 ? smooth(d, 2) : d, 6.6, { m: ASPHALT, h: 0.08, every: 0 });
k.area(ASPHALT, [[-73.5, 15], [-50, 16], [-46.8, 19], [-46.4, 29], [-52, 35], [-60, 33.4], [-74, 26]], 0.085, { cell: 3 }); k.area(LAWN, gon(-56.4, 23, 3.9, 20).map(([x, y]) => [x, 23 + (y - 23) * 0.55]), 0.13); k.area(ASPHALT, [[-49.5, -21], [-21.7, -21], [-21.7, -29.6], [-49.5, -28.6]], 0.09, { cell: 3 });
k.area(LOT, plan.lot, 0.07, { cell: 6 }); k.area(LOT, [[-86.5, -21], [-73.6, -21], [-73.6, 25], [-86.5, 29.5]], 0.075, { cell: 4 });
const paint = ["#f0f1f0", "#23272b", "#9da3a7", "#5b6066", "#8c2a2c", "#2f4a68", "#c9c4b8", "#dfe2e4", "#3c4a40"];
plan.bays.forEach((r, i) => { if (r.length !== 4) return; const L = (a, b) => hypot(r[a][0] - r[b][0], r[a][1] - r[b][1]), s = L(0, 1) > L(1, 2) ? 0 : 1, at = [0, 1, 2, 3].map((j) => r[(j + s) % 4]), c = [0, 1].map((j) => r.reduce((t, p) => t + p[j], 0) / 4), dir = (atan2(at[1][1] - at[0][1], at[1][0] - at[0][0]) * 180) / PI;
  for (const [a, b] of [[at[0], at[1]], [at[3], at[2]]]) { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [((b[1] - a[1]) / l) * 0.05, (-(b[0] - a[0]) / l) * 0.05], p = (q, e) => [q[0] + n[0] * e, q[1] + n[1] * e, g(...q) + 0.1]; k.quad("paint #ecebe5", p(a, 1), p(b, 1), p(b, -1), p(a, -1)); }
  if (roll(i * 3.1 + 5) < (c[0] > -190 ? 0.42 : 0.16)) k.car(...c, dir + (roll(i * 7) < 0.7 ? 0 : 180), paint[floor(roll(i * 2.3) * paint.length)], roll(i * 9) < 0.45); });
for (const b of plan.beds) if (lot(b.ring) || b.id === "w1184666936" || b.id === "w1184666932") { if (area(b.ring) > 900) { k.area(LAWN, b.ring, 0.09, { cell: 5 }); continue; } k.area(area(b.ring) > 60 ? LAWN : BARK, b.ring, 0.12, { cell: 3 }); k.curb([...b.ring, b.ring[0]], { h: 0.2 }); if (area(b.ring) < 60) k.cover(b.ring, { m: [...LEAF, LIME], step: 1.3, high: 0.6, h: 0.12 }); }
for (const [x, y, t] of [[-97, -8.3, 0], [-140, -8.3, 0], [-180, -4, 90], [-97, 12, 0], [-140, 12, 0], [-84, 26.5, 90]]) k.mast(x, y, t, { tall: 7 });
for (const [x, y] of [[-80, -4.5], [-80, -3.2]]) void x, y;
for (let i = 0; i < 6; i++) k.area("paint #ecebe5", [[-81.6 + i * 1.35, -5.2], [-81 + i * 1.35, -5.2], [-81 + i * 1.35, -2.4], [-81.6 + i * 1.35, -2.4]], 0.1);
const wall = (line) => k.hold(line, (x, y) => g(x, y) + 1.9, { m: "concrete #b3b0aa", cap: "concrete #c5c2bc", thick: 0.28, joint: "concrete #94918b", every: 3.2, deep: 0.5 });
wall([[-21.6, -30.3], [-49.6, -30.1], [-118.9, -29.6]]); wall([[-123.2, -29.6], [-190.2, -29.4], [-212.9, -29.7]]); wall([[-59.4, 36.6], [-208.9, 36.9]]); wall([[30, -30.3], [43, -30.3]]);
k.save(out);
