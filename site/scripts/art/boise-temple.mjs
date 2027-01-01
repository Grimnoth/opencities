// The Boise Idaho Temple: a long six-sided hall of light granite under one steep slate roof, its arcade on corbels, the two tall prows, five stepped towers with white spires and the tallest one before the east front, the flat annex, and the entrance with its slate hip roof and wide canopy.
// Outlines are OpenStreetMap's. Every eave, ridge, step and tower top is measured in the public domain USGS 3DEP laser scan of 2024. The published height is 112 feet.
// The temple was dedicated in 1984, so its design is from before December 1, 1990, and it may have a detailed model (BUILDING.md). The renovation of 2012 replaced its marble tiles with granite, and its windows.
// The arcade, ribs, windows, cornices and spires follow these photos on Wikimedia Commons:
//   "Boise Idaho Temple at front", "side view", "entrance view", "flowers view" (2022), "roof construction", "roof repair" (2020): CC BY-SA 4.0
//   "Boise, ID, USA - panoramio (11)", "(12)", "(13)" and "Downtown, Boise, ID 83702, USA - panoramio (24)", "(25)": CC BY-SA 3.0
// Authors and links are in places/us/boise/SOURCES.md.
//   node site/scripts/art/boise-temple.mjs OUT.glb
import { ShapeUtils, Vector2 } from "three";
import { lift } from "./boise.mjs";
import { strokes } from "./deco-letters.mjs";
import { gon, kit, rect, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { abs, cos, hypot, max, min, PI, sin, sqrt } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/boise-temple.mjs OUT.glb");
// Heights below are over the laser scan's zero. UP turns them into heights over the model's own.
const UP = lift(), Z = (v) => v + UP, LOW = Z(-3.5), MID = -4.15;
const k = kit(), bar0 = k.bar; k.bar = (m, a, b, w, h = w) => bar0(m, a, b, -w, h);
const WALL = "flood #e2dfd8", TRIM = "flood #eeebe5", BACK = "flood #d6d3cc", SLATE = "dull #7c7772", EDGE = "metal #8f8e8b", FLAT = "dull #6f7173", WHITE = "paint #f2f3f2", SPIRE = "neon #dde1e4", GLASS = "lamp #37444a", FRAME = "paint #cfcfc6", BLOCK = "concrete #aaa8a3", DOOR = "glass #20282b", BRONZE = "metal #57544d";

/** Fills an outline at heights that `z(x, y)` gives, seen from above. */
function sheet(m, ring, z) { for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const [a, b, c] = t.map((i) => ring[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; k.tri(m, ...(up ? [a, b, c] : [a, c, b]).map(([x, y]) => [x, y, z(x, y)])); } }
/** A shaped band along the top of a wall that may slope: `line` is a list of [out, over the wall's top]. */
function band(m, a, b, za, zb, line, { ends = true } = {}) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], p = (e, [o, h]) => { const [q, z] = e ? [b, zb] : [a, za]; return [q[0] + n[0] * o, q[1] + n[1] * o, z + h]; };
  for (let i = 0; i + 1 < line.length; i++) k.quad(m, p(0, line[i]), p(1, line[i]), p(1, line[i + 1]), p(0, line[i + 1]));
  if (ends) for (const e of [0, 1]) for (let i = 1; i + 1 < line.length; i++) { const t = [p(e, line[0]), p(e, line[i]), p(e, line[i + 1])]; k.tri(m, ...t); k.tri(m, ...t.reverse()); }
}
/** Courses of slate between a lower and an upper edge, in a few grays. */
const GRAYS = ["dull #7c7772", "dull #77736f", "dull #817c76", "dull #7a7671"];
function slates(a, b, c, d, { high = 0.5, long = 5 } = {}) { // a, b along the eave from left to right, c, d along the top from right to left
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), rise = hypot(...d.map((v, i) => v - a[i])), rows = max(2, Math.round(rise / high)); for (let r = 0; r < rows; r++) { const [t0, t1] = [r / rows, (r + 1) / rows], [l0, r0, l1, r1] = [mix(a, d, t0), mix(b, c, t0), mix(a, d, t1), mix(b, c, t1)], many = max(1, Math.round(hypot(...r0.map((v, i) => v - l0[i])) / long)); for (let i = 0; i < many; i++) { const [u, v] = [i / many, (i + 1) / many]; k.quad(GRAYS[Math.floor(roll(r * 7.3 + i * 3.1 + a[0]) * 4)], mix(l0, r0, u), mix(l0, r0, v), mix(l1, r1, v), mix(l1, r1, u)); } const lift = (p) => [p[0], p[1], p[2] + 0.012], e0 = mix(a, d, t0 + 0.05 / rise), e1 = mix(b, c, t0 + 0.05 / rise); if (r) k.quad("dull #67635f", lift(l0), lift(r0), lift(e1), lift(e0)); }
}
const CORNICE = [[0, -1.02], [0.1, -0.98], [0.1, -0.72], [0.2, -0.66], [0.2, -0.5], [0.42, -0.36], [0.42, -0.04]], LIP = [[0.42, -0.04], [0.47, -0.04], [0.47, 0.08], [0.2, 0.14], [-0.1, 0.05]];

// ---- The great hall ----
const RIDGE = 15.65, SLOPE = 0.722, roof = (x, y) => Z(RIDGE - SLOPE * abs(y - MID));
// Counterclockwise from the east prow. The hall's long sides have a fold in their middle, where wall and roof come forward to a point.
const N = [[50.3, -3.05], [36.7, 10.8], [34.7, 8.85], [16.9, 8.85], [15, 10.7], [13.1, 8.85], [-5.2, 8.85], [-7.1, 10.6], [-20.9, -3.05]], S = N.map(([x, y]) => [x, 2 * MID - y]).reverse(), HALL = [...N, ...S];
for (const m of [1, -1]) { // each side: the broad field, a strip under the ridge, and the three points that come forward
  const at = (x, y) => { const q = m > 0 ? y : 2 * MID - y; return [x, q, roof(x, q) + 0.06]; }, field = (x0, x1, y0, X0, X1, y1) => (m > 0 ? slates(at(x1, y0), at(x0, y0), at(X0, y1), at(X1, y1)) : slates(at(x0, y0), at(x1, y0), at(X1, y1), at(X0, y1)));
  field(-8.9, 38.65, 8.85, -20.9, 50.3, -3.05); field(-20.9, 50.3, -3.05, -20.9, 50.3, MID);
  for (const [x0, x1, x2] of [[-8.9, -7.1, -5.2], [13.1, 15, 16.9], [34.7, 36.7, 38.65]]) { const top = x1 === 15 ? 10.7 : x1 > 30 ? 10.8 : 10.6, t = [at(x0, 8.85), at(x2, 8.85), at(x1, top)]; k.tri(SLATE, ...(m > 0 ? t : t.reverse())); }
}
k.bar(EDGE, [-20.6, MID, Z(RIDGE) + 0.1], [50, MID, Z(RIDGE) + 0.1], 0.5, 0.16);
for (const x of [-14, 2, 18, 34, 46]) k.bar(EDGE, [x, MID, Z(RIDGE)], [x, MID, Z(RIDGE) + 0.75], 0.05);

/** Eleven arches on corbels, over a wall that stands 0.8 m farther in. */
function arcade(a, b) {
  const OUT = 0.8, long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = [d[1], -d[0]], p = (u, z, o = 0) => [a[0] + d[0] * u + n[0] * (o - OUT), a[1] + d[1] * u + n[1] * (o - OUT), Z(z)];
  const many = Math.round(long / 1.56), w = long / many, half = w * 0.355, spring = 4.5, top = 5.35, foot = 3.75, corbel = 2.85;
  k.quad(BACK, p(0, -3.5), p(long, -3.5), p(long, top), p(0, top));
  for (let i = 0; i < many; i++) {
    const c = (i + 0.5) * w, arc = Array.from({ length: 13 }, (_, j) => { const t = PI - (j / 12) * PI; return [c + half * cos(t), spring + half * sin(t)]; });
    k.quad(WALL, p(c - w / 2, spring, OUT), p(c - half, spring, OUT), p(c - half, top, OUT), p(c - w / 2, top, OUT)); k.quad(WALL, p(c + half, spring, OUT), p(c + w / 2, spring, OUT), p(c + w / 2, top, OUT), p(c + half, top, OUT));
    for (let j = 0; j < 12; j++) { const [q, r] = [arc[j], arc[j + 1]]; k.quad(WALL, p(...q, OUT), p(...r, OUT), p(r[0], top, OUT), p(q[0], top, OUT)); k.quad(WALL, p(...r, OUT), p(...q, OUT), p(...q, 0), p(...r, 0)); }
  }
  for (let i = 0; i <= many; i++) { // the legs between the arches, each drawn back to the wall
    const u0 = max(0, i * w - (w / 2 - half)), u1 = min(long, i * w + (w / 2 - half));
    k.quad(WALL, p(u0, foot, OUT), p(u1, foot, OUT), p(u1, spring, OUT), p(u0, spring, OUT)); k.quad(WALL, p(u0, corbel, 0), p(u1, corbel, 0), p(u1, foot, OUT), p(u0, foot, OUT));
    k.quad(WALL, p(u0, foot, 0), p(u0, foot, OUT), p(u0, spring, OUT), p(u0, spring, 0)); k.quad(WALL, p(u1, foot, OUT), p(u1, foot, 0), p(u1, spring, 0), p(u1, spring, OUT));
    k.tri(WALL, p(u0, corbel, 0), p(u0, foot, OUT), p(u0, foot, 0)); k.tri(WALL, p(u1, corbel, 0), p(u1, foot, 0), p(u1, foot, OUT));
  }
  for (const [u, e] of [[0, 1], [long, 0]]) { const t = [p(u, -3.5, 0), p(u, -3.5, OUT), p(u, top, OUT), p(u, top, 0)]; k.quad(WALL, ...(e ? t.reverse() : t)); }
}
/** A wall under the roof's edge, with its cornice. */
function under(a, b, { ribs = false } = {}) {
  const za = roof(...a), zb = roof(...b), long = hypot(b[0] - a[0], b[1] - a[1]), top = (u) => za + ((zb - za) * u) / long, w = k.wall(WALL, a, b, LOW, za, { top });
  w.done();
  if (ribs) { // five slim ribs with four arches between them, stepping down with the roof
    const down = za > zb, from = (v) => (down ? v : long - v), R = [5.1, 6.62, 8.14, 9.66, 11.18];
    for (const v of R) { const u = from(v); w.block(TRIM, u - 0.14, u + 0.14, LOW, top(u) - 0.85, 0.17); }
    for (let i = 0; i < 4; i++) { const c = from((R[i] + R[i + 1]) / 2), r = 0.62, z = top(from(R[i + 1])) - 1.75; for (let j = 0; j < 12; j++) { const f = (q, o) => { const t = PI - (q / 12) * PI; return w.p(c + (r + o) * cos(t), z + (r + o) * sin(t), 0.12); }; k.quad(TRIM, f(j, -0.02), f(j + 1, -0.02), f(j + 1, 0.14), f(j, 0.14)); k.quad(TRIM, f(j, 0.14), f(j + 1, 0.14), ...[j + 1, j].map((q) => { const t = PI - (q / 12) * PI; return w.p(c + (r + 0.14) * cos(t), z + (r + 0.14) * sin(t), 0); })); } }
  }
  band(TRIM, a, b, za, zb, CORNICE); band(EDGE, a, b, za, zb, LIP);
}
const long = (a, b, a1, b1) => { // a long side: the arcade, with a short piece of plain wall at each end
  under(a, a1); under(b1, b); const za = roof(...a1); arcade(a1, b1); band(WALL, a1, b1, za, za, [[0, 5.35 - (za - UP) - 0.02], [0, -0.3]], { ends: false }); band(TRIM, a1, b1, za, za, CORNICE); band(EDGE, a1, b1, za, za, LIP); };
for (let i = 0; i < HALL.length; i++) {
  const a = HALL[i], b = HALL[(i + 1) % HALL.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (abs(a[1] - MID) < 1.2 && abs(b[1] - MID) < 1.2) continue; // the prows are drawn below
  if (l > 15 && abs(a[1] - b[1]) < 0.1) { const s = b[0] > a[0] ? 1 : -1; long(a, b, [a[0] + s * 0.7, a[1]], [b[0] - s * 0.7, b[1]]); } else under(a, b, { ribs: l > 15 });
}
/** A prow: two cheeks around a tall dark slot, under a rounded hood. `s` is 1 for the east one. */
function prow(x, s) {
  const face = [[x + s, MID - s * 1.12], [x + s, MID + s * 1.12]], w = k.wall(WALL, ...face, LOW, Z(14.75)), outline = [[-1.12, 14.75], [-0.86, 15.45], [-0.42, 15.86], [0, 15.95], [0.42, 15.86], [0.86, 15.45], [1.12, 14.75]];
  w.window(1.12, Z(s > 0 ? 2.5 : 7), Z(14.05), 1.12, { arch: "round", deep: 0.95, steps: 2, glass: "lamp #3f4a50", frame: "metal #8b9093", bars: 3, bar: 0.07 }); w.done();
  for (let i = 0; i + 1 < outline.length; i++) { const [[u0, z0], [u1, z1]] = [outline[i], outline[i + 1]], q = (u, z, o) => w.p(1.12 + u, Z(z), o); k.quad(WALL, q(u0, 14.75, 0), q(u1, 14.75, 0), q(u1, z1, 0), q(u0, z0, 0)); k.quad(TRIM, q(u0, z0, 0.12), q(u1, z1, 0.12), q(u1, z1, -2.6), q(u0, z0, -2.6)); k.quad(TRIM, q(u0, z0 - 0.3, 0.12), q(u1, z1 - 0.3, 0.12), q(u1, z1, 0.12), q(u0, z0, 0.12)); }
  for (const v of [-1, 1]) { const a = [x + s, MID + v * 1.12], b = [x - s * 0.6, MID + v * 1.12]; k.wall(WALL, ...(s * v > 0 ? [a, b] : [b, a]), LOW, Z(14.75)).done(); }
}
prow(50.3, 1); prow(-20.9, -1);

// ---- The towers ----
/** A white spire of leaves folded around each other: at every collar the four corners stand out like the tips of a bud. */
function spire(x, y, r, low, high, collars, blunt = 0) {
  const ring = (q, m, z) => [Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * PI, e = i % 2 ? q * m : q; return [x + e * cos(a), y + e * sin(a)]; }), z], H = high - low, at = (t) => r * (1 - t) + blunt * t, rings = [ring(r, 0.76, low)];
  for (const t of collars) { const z = low + H * t, q = at(t), e = H * 0.022; rings.push(ring(at(t - 0.085) * 0.97, 0.76, z - H * 0.085), ring(q * 1.04, 0.72, z - e * 1.6), ring(q * 1.2, 0.68, z), ring(q * 1.02, 0.72, z + e * 0.5), ring(q * 0.93, 0.76, z + e * 2)); }
  rings.push(ring(max(0.03, blunt), 0.76, high)); k.skin(SPIRE, rings);
}
/** A square tower that stands on its corner. `steps` is a list of [how wide, where it ends]. */
function tower(x, y, from, steps, tip, collars, { blunt = 0, base = 0.66 } = {}) {
  let low = from; for (const [w, top] of steps) { const g = (q) => rect(x, y, q, q, 45); k.prism(WALL, g(w), Z(low), Z(top - 0.16)); k.skin(TRIM, [[g(w), Z(top - 0.3)], [g(w + 0.1), Z(top - 0.26)], [g(w + 0.1), Z(top - 0.1)]], { cap: false }); k.skin(EDGE, [[g(w + 0.14), Z(top - 0.1)], [g(w + 0.14), Z(top)]]); low = top - 0.2; }
  const w = steps.at(-1)[0]; spire(x, y, (w * base * sqrt(2)) / 2 * 1.06, Z(steps.at(-1)[1] - 0.02), Z(tip), collars, blunt);
}
const BUD = [0.23, 0.44, 0.63, 0.79];
for (const [x, y] of [[-9.4, 11.9], [39.45, 11.75], [39.35, -20.1], [-9.3, -19.95]]) tower(x, y, -3.5, [[2.4, 8.2], [1.98, 12.2]], 23.7, BUD);
k.prism(TRIM, rect(-25.25, -4.05, 3.2, 3.2, 45), Z(6.4), Z(8.45)); tower(-25.25, -4.05, 8.3, [[2.4, 14.2], [1.98, 18.3]], 29.8, BUD);
// The tallest one, before the east front. It ends in a plain cap.
tower(55.3, -4.2, -3.5, [[2.72, 15.2], [2.14, 21], [1.66, 25]], 33.3, [0.26, 0.54, 0.79], { blunt: 0.2, base: 0.78 });
k.lathe("metal #d9dcdc", 55.3, -4.2, [[0.2, Z(33.28)], [0.26, Z(33.36)], [0.2, Z(33.5)], [0.02, Z(33.62)]], 12);
for (const s of [1, -1]) { // the words on its two outer sides
  const h = 1.36 + 0.02, n = [sin(PI / 4), s * sin(PI / 4)], d = [-n[1], n[0]]; ["HOLINESS", "TO THE LORD", "THE HOUSE", "OF THE LORD"].forEach((t, i) => strokes(k, "metal #6d6a63", t, 0.24, (u, z) => [55.3 + n[0] * h + d[0] * u, -4.2 + n[1] * h + d[1] * u, Z(14.05 - i * 0.4 - (i > 1 ? 0.14 : 0)) + z], { deep: 0.03 }));
}

// ---- The annex: flat roofs behind a parapet ----
/** A flat-roofed block, with its walls drawn along `sides` and a parapet around it. */
function flat(ring, top, deck, draw) { ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (draw(a, b)) { const w = k.wall(WALL, a, b, LOW, Z(top)); draw(a, b)?.(w); w.done(); band(TRIM, a, b, Z(top), Z(top), [[0, -0.9], [0.1, -0.86], [0.1, -0.66], [0.2, -0.6], [0.2, -0.4], [0.34, -0.3], [0.34, 0.02], [-0.3, 0.02], [-0.3, deck - top]]); } }); sheet(FLAT, ring, () => Z(deck)); }
/** Slim ribs in pairs, and two narrow arched niches between them. */
const bays = (w) => {
  const long = w.long; if (long < 4) return; const n = max(1, Math.round(long / 4.6)), step = long / n;
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * step; for (const e of [-0.62, 0.62]) w.window(c + e, Z(1.7), Z(4.75), 0.72, { arch: "round", deep: 0.14, glass: BACK, frame: TRIM, bars: 1, bar: 0.07, hood: 0.06, hoodWide: 0.1 }); for (const e of [-1.32, 1.32]) w.block(TRIM, c + e - 0.12, c + e + 0.12, LOW, Z(6.2), 0.14); }
};
const inner = (x, y) => x > -11.4 && x < 40 && y > -16.2 && y < 8.2;
flat([[-33.8, -17.6], [-16.8, -17.4], [-16.8, -16], [-11.4, -16], [-10, -14.6], [-9, -4], [-10, 6.6], [-11.2, 7.9], [-15.9, 7.9], [-15.9, 9.2], [-16.9, 9.2], [-17, 19.6], [-33.8, 19.5]], 7.15, 6.6, (a, b) => (inner((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) && a[0] > -11.3 ? null : bays));
flat([[-39.4, -8.6], [-33.8, -8.6], [-33.8, 1], [-39.4, 1]], 6.45, 6.15, (a, b) => (a[0] < -39 && b[0] < -39 ? null : a[1] === b[1] ? () => {} : null));
flat([[-41.4, 3], [-33.7, 0.9], [-33.7, 12.3], [-38.3, 12.4], [-38.3, 11.4], [-41.8, 11.4]], 5.3, 4.9, (a, b) => (a[1] > 11 && b[1] > 11 ? () => {} : a[0] < -41 && a[1] > 11 ? () => {} : null));
flat([[-41.4, -16.9], [-33.8, -17], [-33.8, -8.6], [-36.5, -8.6], [-36.5, -11.2]], 4.35, 4.1, (a, b) => (a[1] < -16 && b[1] < -16 ? () => {} : null));

// ---- The entrance: a low front with a slate hip roof, three arched windows between two piers, and a wide canopy ----
const M = -3.95, EAVE = 4.15, arched = (w, list) => { for (const [u, wide] of list) w.window(u, Z(1.5), Z(3.05), wide, { arch: "round", deep: 0.3, glass: GLASS, frame: FRAME, bars: 2, rows: 1, bar: 0.05, hood: 0.05, hoodWide: 0.1 }); };
{
  const front = [[-41.8, M + 12.9], [-46.9, M + 7.5], [-46.9, M - 7.5], [-41.6, M - 12.9]];
  { const w = k.wall(WALL, front[0], front[1], LOW, Z(EAVE)); arched(w, [[1.5, 0.85], [3.7, 0.85], [5.9, 0.85]]); for (const u of [0.4, 2.6, 4.8, 7]) w.block(TRIM, u - 0.17, u + 0.17, LOW, Z(3.75), 0.16); w.done(); }
  { const w = k.wall(WALL, front[2], front[3], LOW, Z(EAVE)); arched(w, [[1.7, 0.85], [3.9, 0.85], [6.1, 0.85]]); for (const u of [0.6, 2.8, 5, 7.2]) w.block(TRIM, u - 0.17, u + 0.17, LOW, Z(3.75), 0.16); w.done(); }
  { // The west side. Doors stand in the corners beside the middle bay.
    const w = k.wall(WALL, front[1], front[2], LOW, Z(EAVE)); for (const u of [4.02, 10.98]) w.window(u, Z(0.95), Z(3.35), 1, { deep: 0.5, glass: DOOR, frame: BRONZE, bars: 2, rows: 0, bar: 0.05 }); for (const u of [3.25, 11.75]) w.block(TRIM, u - 0.24, u + 0.24, LOW, Z(3.9), 0.42); for (const u of [0.3, 14.7]) w.block(TRIM, u - 0.25, u + 0.25, LOW, Z(3.9), 0.2); w.done(); }
  { // the middle bay
    const X = -48.3, w = k.wall(WALL, [X, M + 2.95], [X, M - 2.95], LOW, Z(4.02)), tree = (u, wide, spring) => { const bar = (a, b) => k.bar(FRAME, w.p(...a, -0.2), w.p(...b, -0.2), 0.06, 0.06), W = wide / 2 - 0.03; bar([u, Z(1.6)], [u, spring + W]); for (const e of [-1, 1]) for (const [x0, x1, z0, z1] of [[0, W, spring - W * 1.1, spring + W * 0.1], ...(wide > 1.3 ? [[W * 0.05, W * 0.62, spring - W * 0.2, spring + W * 0.72]] : [])]) for (let i = 0; i < 7; i++) { const f = (q) => { const t = (q / 7) * (PI / 2); return [u + e * (x0 + (x1 - x0) * (1 - cos(t))), z0 + (z1 - z0) * sin(t)]; }; bar(f(i), f(i + 1)); } };
    for (const [u, wide, spring] of [[1.2, 0.95, 2.85], [2.95, 1.75, 2.85], [4.7, 0.95, 2.85]]) { w.window(u, Z(1.5), Z(spring), wide, { arch: "round", deep: 0.28, glass: GLASS, frame: FRAME, bars: 1, bar: 0.06, parts: 14 }); tree(u, wide, Z(spring)); }
    w.done(); for (const v of [1, -1]) { const a = [X, M + v * 2.95], b = [-46.8, M + v * 2.95]; k.wall(WALL, ...(v > 0 ? [b, a] : [a, b]), LOW, Z(4.02)).done(); k.prism(WALL, rect(X - 0.12, M + v * 2.85, 0.72, 0.72), LOW, Z(4.02)); for (const e of [-0.2, 0.2]) { k.box(BRONZE, X - 0.52, M + v * 2.85 + e, 0.09, 0.2, Z(2.66), Z(3.42)); k.box("lamp #ffe7bd", X - 0.56, M + v * 2.85 + e, 0.1, 0.16, Z(2.72), Z(3.36)); } }
    // the planter under the windows
    const P = [[X - 0.02, M + 2.3], [X - 0.75, M + 1.9], [X - 0.75, M - 1.9], [X - 0.02, M - 2.3]]; k.prism("slate #6e7472", P, LOW, Z(1.42)); for (let i = 0; i < 26; i++) { const y = M - 1.9 + (i % 13) * 0.317, x = X - 0.2 - 0.33 * (i > 12), c = ["paint #d8486a", "paint #f1c53a", "paint #f4efe8", "paint #8a5bb8"][(i * 7) % 4]; k.lathe("paint #4d7238", x, y, [[0.1, Z(1.4)], [0.16, Z(1.6)]], 6); k.lathe(c, x, y, [[0.15, Z(1.56)], [0.11, Z(1.7)], [0.02, Z(1.74)]], 6); }
  }
  // Its cornice and roof.
  const eave = [[-41.6, M + 13.3], [-47.4, M + 7.7], [-47.4, M - 7.7], [-41.4, M - 13.3]]; for (let i = 0; i < 3; i++) { band(EDGE, eave[i], eave[i + 1], Z(EAVE), Z(EAVE), [[0, -0.42], [0, 0.05]], { ends: false }); k.quad(TRIM, ...[[eave[i], -0.4], [front[i], -0.4], [front[i + 1], -0.4], [eave[i + 1], -0.4]].map(([p, h]) => [...p, Z(EAVE + h)])); }
  const e = (p, z) => [...p, Z(z)], R = [[-40.8, M + 7.1], [-40.8, M - 7.1]], T = 7.65, B = [[-37.2, M + 8.1], [-37.2, M - 8.1]];
  slates(e(eave[1], EAVE), e(eave[2], EAVE), e(R[1], T), e(R[0], T), { high: 0.42, long: 3 }); slates(e(eave[0], EAVE), e(eave[1], EAVE), e(R[0], T), e(R[0], T), { high: 0.42, long: 3 }); slates(e(eave[2], EAVE), e(eave[3], EAVE), e(R[1], T), e(R[1], T), { high: 0.42, long: 3 });
  k.tri(SLATE, e(B[0], 4.95), e(eave[0], EAVE), e(R[0], T)); k.tri(SLATE, e(eave[3], EAVE), e(B[1], 4.2), e(R[1], T)); k.quad(SLATE, e(R[1], T), e([-37.2, M - 7.1], 6), e([-37.2, M + 7.1], 6), e(R[0], T)); k.tri(SLATE, e([-37.2, M + 7.1], 6), e(B[0], 4.95), e(R[0], T)); k.tri(SLATE, e(B[1], 4.2), e([-37.2, M - 7.1], 6), e(R[1], T));
  for (const [a, b] of [[R[0], R[1]]]) k.bar(EDGE, e(a, T + 0.03), e(b, T + 0.03), 0.3, 0.08); for (const [a, b] of [[eave[1], R[0]], [eave[0], R[0]], [eave[2], R[1]], [eave[3], R[1]]]) k.bar("dull #6f6b66", e(a, EAVE + 0.03), e(b, T + 0.03), 0.22, 0.06);
  for (const v of [-5, 0, 5]) k.lathe(BRONZE, -43, M + v, [[0.07, Z(6)], [0.07, Z(6.85)], [0.1, Z(6.87)], [0.1, Z(6.97)]], 8);
  // The canopy: a white rim, beams under it, and seven small folded roofs on top.
  const [x0, x1, y0, y1] = [-52, -46.9, M - 5.3, M + 5.3]; for (const [a, b, c, d] of [[x0, x0 + 0.22, y0, y1], [x0, x1, y0, y0 + 0.22], [x0, x1, y1 - 0.22, y1]]) k.box(WHITE, (a + b) / 2, (c + d) / 2, b - a, d - c, Z(4.02), Z(4.42)); k.box("paint #e3e2dc", (x0 + x1) / 2, M, x1 - x0 - 0.3, y1 - y0 - 0.3, Z(4.22), Z(4.36));
  for (let i = 0; i < 8; i++) k.box("paint #dddbd2", (x0 + x1) / 2, y0 + 0.75 + i * 1.3, x1 - x0 - 0.3, 0.14, Z(4.0), Z(4.24)); k.box("paint #dddbd2", x0 + 2.2, M, 0.18, y1 - y0 - 0.3, Z(3.97), Z(4.24));
  for (let i = 0; i < 7; i++) { const w = (y1 - y0 - 0.5) / 7, a = y0 + 0.25 + i * w, p = (x, y, z) => [x, y, Z(z)], m = a + w / 2; k.quad(SLATE, p(x0 + 0.3, a, 4.4), p(x1 + 0.4, a, 4.4), p(x1 + 0.4, m, 4.86), p(x0 + 0.3, m, 4.86)); k.quad(SLATE, p(x0 + 0.3, m, 4.86), p(x1 + 0.4, m, 4.86), p(x1 + 0.4, a + w, 4.4), p(x0 + 0.3, a + w, 4.4)); k.tri(EDGE, p(x0 + 0.3, a, 4.4), p(x0 + 0.3, m, 4.86), p(x0 + 0.3, a + w, 4.4)); }
  for (let i = 0; i < 6; i++) k.box("lamp #fff0d0", -50, y0 + 1.4 + i * 1.56, 0.2, 0.2, Z(4.19), Z(4.23));
}

// ---- The low service wing along the south side, of gray block ----
{
  const ring = [[-21.6, -30.3], [30, -30.3], [30, -28.5], [35, -28.5], [35, -23.6], [31.5, -20.2], [12.4, -20], [12.4, -17.2], [1.2, -17.2], [1.2, -19.3], [-4.2, -19.3], [-8.2, -23.3], [-12.8, -23.3], [-12.8, -21.8], [-21.6, -21.8]], TOP = 3.15;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], w = k.wall(BLOCK, a, b, LOW, Z(TOP)); w.done(); band("concrete #bdbbb6", a, b, Z(TOP), Z(TOP), [[0, -0.22], [0.06, -0.22], [0.06, 0.05], [-0.3, 0.05], [-0.3, -0.5]]);
    if (w.long > 20 && a[1] < -30) for (let u = 0.8; u + 5.4 < w.long; u += 6.4) { for (let v = u + 0.5; v < u + 5; v += 0.3) w.block("concrete #8f8c86", v, v + 0.14, Z(0.9), Z(2.45), 0.05); w.block(BLOCK, u - 0.65, u - 0.05, LOW, Z(TOP - 0.22), 0.07); } });
  sheet(FLAT, ring, () => Z(2.62)); k.box("metal #b9bdbf", 28, -26, 8.4, 3.6, Z(2.6), Z(3.7)); for (let i = 0; i < 4; i++) k.lathe("metal #83888b", 24.9 + i * 2.1, -26, [[0.75, Z(3.7)], [0.75, Z(3.82)]], 16); for (const [x, y] of [[-16, -26.5], [-7.5, -26.5], [-1.5, -26], [-1, -21.6], [6.5, -23.5], [13, -23.5]]) k.lathe("paint #e6e7e6", x, y, [[0.45, Z(2.6)], [0.45, Z(2.95)], [0.6, Z(3)], [0.3, Z(3.2)]], 14);
  const w = k.wall(BLOCK, [-21.62, -21.8], [-21.62, -30.3], LOW, Z(2.8)); w.window(4.2, Z(-0.3), Z(2.3), 3.4, { deep: 0.12, glass: "metal #9fa3a4", frame: "metal #80858a", bars: 1, rows: 5 });
}
k.save(out);
