// Malibu Hindu Temple, Calabasas: the upper temple with its gate tower, main shrine and four corner shrines, and the lower temple.
// Original geometry. Plan and heights follow the OpenStreetMap outline and the USGS laser scan CA_LosAngeles_1_B23 (2023).
// The tiers, small roofs and colors are estimated from photos on Wikimedia Commons. Figures of gods are only plain posts.
//   node site/scripts/art/calabasas-malibu-hindu-temple.mjs places/us/calabasas
//   GLB=/folder node site/scripts/art/calabasas-malibu-hindu-temple.mjs      saves only the .glb, and changes no place
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, round } = Math;
const WHITE = "plaster #ebe5d2", TRIM = "plaster #f0ebda", SHADE = "plaster #d6cfbc", DARK = "paint #3d3a38", FLOOR = "concrete #b9b2a6", ROOF = "concrete #cbc6bb", BRONZE = "metal #6e5a35", GOLD = "metal #b98b3e", RED = "paint #a8413a", CREAM = "plaster #dccfa9";
const k = masonry(), { s } = k;
// The plan is in meters along the temple's own walls, from the northwest corner of OpenStreetMap's outline for the upper terrace's road side.
// Heights below are above the courtyard, which is level with the ground in front of the gate tower.
const O = [34.0951767, -118.7103416], TURN = -2.9, FOOT = -6;
const MID = [78.6, -12.2];
/** A block with its top closed. */
const block = (m, p, y0, y1, top = m) => { s.skin(m, [lift(p, y0), lift(p, y1)], { cap: false }); k.lid(top, p, y1); };
const at = (x, n, w, d = w) => box(x - w / 2, x + w / 2, n - d / 2, n + d / 2);
/** A rounded ledge around a plan. */
const ledge = (p, y, out, tall = 0.22) => k.ledge(TRIM, p, [[0, y - tall], [out * 0.55, y - tall * 0.7], [out, y - tall * 0.25], [out, y], [0, y + tall * 0.35]]);
const pot = (x, n, y, r, tall, m = BRONZE) => k.turned(m, x, n, [[r * 0.45, y], [r * 0.4, y + tall * 0.12], [r, y + tall * 0.36], [r * 0.85, y + tall * 0.52], [r * 0.3, y + tall * 0.64], [r * 0.38, y + tall * 0.72], [0.01, y + tall]], 8);

/** A small square roof with a round cap, as on the corners of each tier. */
function kuta(x, n, y, w, tall) {
  block(WHITE, at(x, n, w * 0.72), y, y + tall * 0.42);
  k.square(TRIM, x, n, [[w * 0.5, y + tall * 0.42], [w * 0.52, y + tall * 0.5], [w * 0.47, y + tall * 0.64], [w * 0.32, y + tall * 0.8], [w * 0.1, y + tall * 0.88], [0.01, y + tall]]);
}
/** A small vaulted roof with round ends, along a side. `f` is that side and `u` how far along it. */
function shala(f, u, y, w, tall, deep, d0) {
  const half = w / 2, base = y + tall * 0.4, r = tall * 0.5;
  k.block(WHITE, f, u - half * 0.86, u + half * 0.86, y, base, d0, d0 + deep * 0.85);
  const rib = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * PI; return [d0 + deep / 2 + (deep / 2) * cos(a), base + r * sin(a)]; });
  for (let i = 0; i < 6; i++) { const [a, b] = [rib[i], rib[i + 1]]; s.quad(TRIM, f.at(u - half, a[1], a[0]), f.at(u + half, a[1], a[0]), f.at(u + half, b[1], b[0]), f.at(u - half, b[1], b[0])); }
  for (const e of [-1, 1]) for (let i = 1; i < 6; i++) { const [p, q, t] = [rib[0], rib[i], rib[i + 1]].map(([d, h]) => f.at(u + e * half, h, d)); e > 0 ? s.tri(TRIM, p, q, t) : s.tri(TRIM, p, t, q); }
  // The horseshoe window that faces out.
  k.hoop(TRIM, f, [u, base + r * 0.42], [[r * 0.62, d0 + deep * 0.6], [r * 0.62, d0 + deep + 0.05], [r * 0.36, d0 + deep + 0.05], [r * 0.3, d0 + deep * 0.86]], 12);
}
/** One tier: a wall with pilasters, a ledge, and a row of small roofs that stand on the ledge below. */
function tier(p, y0, y1, o = {}) {
  const tall = y1 - y0;
  block(WHITE, p, y0, y1);
  ledge(p, y1, o.out ?? 0.2);
  ledge(p, y0 + 0.24, 0.1, 0.16);
  sides(p).forEach((f, i) => {
    const h = f.long / 2, n = max(2, round(f.long / 0.62)), open = o.door?.includes(i), w = open ? Math.min(0.42, h * 0.24) : 0;
    for (let j = 0; j <= n; j++) { const u = -h + 0.08 + ((f.long - 0.16) * j) / n; if (Math.abs(u) > w + 0.22) k.block(TRIM, f, u - 0.06, u + 0.06, y0 + 0.24, y1 - 0.2, 0, 0.06); }
    if (!open) return;
    k.pane(DARK, f, -w, w, y0 + 0.1, y1 - 0.42, 0.075);
    k.block(TRIM, f, -w - 0.13, -w, y0 + 0.05, y1 - 0.3, 0, 0.13); k.block(TRIM, f, w, w + 0.13, y0 + 0.05, y1 - 0.3, 0, 0.13); k.block(TRIM, f, -w - 0.13, w + 0.13, y1 - 0.42, y1 - 0.27, 0, 0.15);
    // Plain posts stand where the figures are.
    if (o.posts) for (const e of [-1, 1]) { const q = f.at(e * (w + 0.36), y0, 0.24); k.turned(TRIM, q[0], -q[2], [[0.13, y0 + 0.04], [0.15, y0 + 0.1], [0.09, y0 + 0.2], [0.13, y0 + tall * 0.42], [0.06, y0 + tall * 0.5], [0.07, y0 + tall * 0.58], [0.01, y0 + tall * 0.68]], 7); }
  });
}
/** The row of small roofs around a tier, standing on `out` meters of ledge. */
function row(p, y, out, tall, door = []) {
  const e = grow(p, out / 2);
  for (const [x, n] of e) kuta(x, n, y, out * 1.25, tall);
  sides(p).forEach((f, i) => {
    const h = f.long / 2, list = door.includes(i) ? (h > 2.4 ? [-0.76, -0.42, 0.42, 0.76] : [-0.64, 0.64]) : h > 1.6 ? [-0.56, 0, 0.56] : [0];
    for (const t of list) shala(f, t * h, y, Math.min(0.95, h * 0.36), tall * 0.95, out * 0.95, 0);
  });
}

/** The gate tower, 8 m wide and facing east and west. `half` lists half sizes and heights from the scan. */
{
  const [x, n] = MID, E = 1, W = 3, d = [E, W], shape = (a, b) => box(x - a, x + a, n - b, n + b);
  const y0 = 5, steps = [[2.7, 3.68, 2.25], [2.28, 3.28, 2.05], [1.88, 2.92, 1.8], [1.5, 2.6, 1.55]], gate = shape(3, 4);
  // The gate: two solid sides, with a passage through the middle.
  const wide = 1.15, high = 3.75;
  for (const e of [-1, 1]) {
    const p = e < 0 ? box(x - 3, x + 3, n - 4, n - wide) : box(x - 3, x + 3, n + wide, n + 4);
    block(WHITE, p, FOOT, y0);
    for (const y of [0.35, 1.0]) k.ledge(TRIM, p, [[0, y - 0.3], [0.14, y - 0.2], [0.14, y], [0, y + 0.1]]);
    for (const f of sides(p)) { const h = f.long / 2, c = max(2, round(f.long / 0.95)); for (let j = 0; j <= c; j++) { const u = -h + 0.16 + ((f.long - 0.32) * j) / c; k.block(TRIM, f, u - 0.12, u + 0.12, 1, y0 - 0.55, 0, 0.09); k.block(TRIM, f, u - 0.2, u + 0.2, y0 - 0.62, y0 - 0.45, 0, 0.17); } }
  }
  block(WHITE, box(x - 2.96, x + 2.96, n - wide, n + wide), high, y0);
  k.lid(DARK, box(x - 2.96, x + 2.96, n - wide, n + wide), high, true);
  // Folding doors halfway in keep the passage dark.
  block(DARK, box(x - 0.1, x + 0.1, n - wide, n + wide), 0, high);
  // On the east front, an arched niche with a dark figure stands on each side of the passage. The figures are only plain posts.
  {
    const f = sides(gate)[1], r = 0.5, foot = 0.25, spring = 1.95;
    for (const e of [-1, 1]) {
      const u = e * 1.98;
      k.pane(CREAM, f, u - 0.76, u + 0.76, 0, spring + 0.1, 0.3); k.block(CREAM, f, u - 0.76, u - r, 0, spring, 0.05, 0.55); k.block(CREAM, f, u + r, u + 0.76, 0, spring, 0.05, 0.55); k.block(CREAM, f, u - 0.76, u + 0.76, 0, foot, 0.05, 0.6);
      k.slab(CREAM, f, Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * PI; return [u + 0.76 * cos(t), spring + 0.86 * sin(t)]; }), 0.05, 0.3);
      k.hoop(CREAM, f, [u, spring], [[0.76, 0.05], [0.76, 0.55], [r, 0.55], [r, 0.3]], 24, 0, 0.5);
      const q = f.at(u, 0, 0.42);
      k.turned(DARK, q[0], -q[2], [[0.3, foot], [0.3, foot + 0.18], [0.17, foot + 0.24], [0.2, foot + 0.75], [0.15, foot + 0.95], [0.24, foot + 1.25], [0.09, foot + 1.42], [0.13, foot + 1.6], [0.01, foot + 1.85]], 9);
      pot(...((p) => [p[0], -p[2]])(f.at(u, 0, 0.3)), spring + 0.8, 0.14, 0.4, TRIM);
    }
  }
  ledge(gate, y0, 0.36, 0.4);
  k.lid(ROOF, gate, y0 + 0.02);
  let y = y0, before = [3, 4];
  steps.forEach(([a, b, tall], i) => {
    const p = shape(a, b), out = before[0] - a + 0.08;
    tier(p, y, y + tall, { door: d, posts: true, out: 0.2 });
    row(p, y + 0.04, max(0.42, out), tall * 0.72, d);
    y += tall; before = [a, b];
  });
  // The vault on top runs north to south, with a horseshoe gable at each end.
  const a = 1.3, b = 2.3, neck = shape(a - 0.12, b - 0.1), rise = 1.75, r0 = y + 0.42;
  tier(neck, y, r0, { out: 0.16 });
  const curve = Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * PI, bulge = 1 + 0.1 * sin(2 * Math.min(t, PI - t)); return [a * bulge * cos(t), r0 + rise * sin(t) ** 0.9]; });
  for (let i = 0; i < 12; i++) { const [p, q] = [curve[i], curve[i + 1]]; s.quad(WHITE, [x + p[0], p[1], -(n - b)], [x + p[0], p[1], -(n + b)], [x + q[0], q[1], -(n + b)], [x + q[0], q[1], -(n - b)]); }
  for (let j = 0; j <= 6; j++) { const v = n - b + 0.25 + ((2 * b - 0.5) * j) / 6; for (let i = 0; i < 12; i++) s.bar(TRIM, [x + curve[i][0], curve[i][1], -v], [x + curve[i + 1][0], curve[i + 1][1], -v], 0.09, 0.09); }
  for (const f of sides(shape(a, b)).filter((_, i) => i % 2 === 0)) {
    const c = [0, r0 + rise * 0.42], R = rise * 0.86;
    k.slab(WHITE, f, curve.map(([u, h]) => [u, h]).reverse().reverse(), -0.1, 0.02);
    k.hoop(TRIM, f, c, [[R, -0.12], [R, 0.16], [R * 0.72, 0.2], [R * 0.66, 0.05]], 28);
    k.hoop(TRIM, f, c, [[R * 0.5, 0.02], [R * 0.5, 0.14], [R * 0.3, 0.16], [R * 0.26, 0.03]], 20);
    // A knot of foliage stands on top of each horseshoe.
    k.square(TRIM, ...((q) => [q[0], -q[2]])(f.at(0, 0, 0)), [[0.3, r0 + rise - 0.25], [0.36, r0 + rise + 0.05], [0.22, r0 + rise + 0.32], [0.26, r0 + rise + 0.45], [0.04, r0 + rise + 0.62]], 45);
    // Small leaves around the horseshoe.
    for (let i = 0; i <= 12; i++) { const t = -0.35 + (i / 12) * (PI + 0.7), u = c[0] + R * 1.04 * cos(t), v = c[1] + R * 1.04 * sin(t); k.block(TRIM, f, u - 0.09, u + 0.09, v - 0.09, v + 0.09, -0.04, 0.12); }
  }
  for (const f of sides(shape(a, b)).filter((_, i) => i % 2)) { k.block(TRIM, f, -0.55, 0.55, r0 - 0.05, r0 + 0.8, -0.3, 0.16); k.pane(DARK, f, -0.26, 0.26, r0, r0 + 0.6, 0.17); k.hoop(TRIM, f, [0, r0 + 0.85], [[0.52, -0.3], [0.52, 0.18], [0.3, 0.2], [0.24, 0]], 16); }
  for (let i = 0; i < 7; i++) pot(x, n - 1.62 + i * 0.54, r0 + rise - 0.03, 0.13, 15.75 - r0 - rise);
}

/** A shrine: a wall with a ledge, a tower of small tiers over the back, and a lower porch. */
function shrine(p, wall, [x, n], [w, d], tiers, top, o = {}) {
  block(WHITE, p, FOOT, wall, ROOF);
  ledge(p, wall, 0.28, 0.34);
  for (const y of [0.3, 0.85]) k.ledge(TRIM, p, [[0, y - 0.25], [0.12, y - 0.16], [0.12, y], [0, y + 0.08]]);
  for (const f of sides(p)) { const h = f.long / 2, c = max(2, round(f.long / 1.25)); for (let j = 0; j <= c; j++) { const u = -h + 0.14 + ((f.long - 0.28) * j) / c; k.block(TRIM, f, u - 0.1, u + 0.1, 0.85, wall - 0.4, 0, 0.08); } }
  if (o.door !== undefined) { const f = sides(p)[o.door]; k.pane(DARK, f, -0.6, 0.6, 0.35, 2.5, 0.09); k.block(TRIM, f, -0.8, -0.6, 0.3, 2.7, 0, 0.16); k.block(TRIM, f, 0.6, 0.8, 0.3, 2.7, 0, 0.16); k.block(TRIM, f, -0.8, 0.8, 2.5, 2.72, 0, 0.2); }
  const dome = o.dome ?? 0.4, tall = (top - wall) * (1 - dome), step = tall / tiers;
  let y = wall, a = w / 2, b = d / 2;
  for (let i = 0; i < tiers; i++) { const c = 1 - 0.2 * i, q = at(x, n, 2 * a * c * 0.84, 2 * b * c * 0.84); tier(q, y, y + step, { out: 0.13 }); row(q, y + 0.02, max(0.24, a * c * 0.17), step * 0.8); y += step; }
  // A neck and a swelling cap with a horseshoe window on each side and a pot on top.
  const r = o.cap ?? Math.min(a, b) * (1 - 0.2 * tiers + 0.06), h = top - y, m = o.pot ?? 0.2, eight = (list) => s.skin(TRIM, list.map(([q, v]) => [[1, 0.5], [0.5, 1], [-0.5, 1], [-1, 0.5], [-1, -0.5], [-0.5, -1], [0.5, -1], [1, -0.5]].map(([i, j]) => [x + i * q, y + h * v, -(n + j * q)])));
  k.square(WHITE, x, n, [[r * 0.82, y], [r * 0.82, y + h * 0.16]]);
  eight([[0.84, 0.13], [1.04, 0.18], [1.08, 0.3], [1.0, 0.44], [0.82, 0.58], [0.54, 0.7], [0.26, 1 - m], [0.2, 1 - m]].map(([q, v]) => [q * r, v]));
  for (const f of sides(at(x, n, 2 * r))) k.hoop(TRIM, f, [0, y + h * 0.36], [[r * 0.44, -0.3], [r * 0.44, 0.17], [r * 0.26, 0.17], [r * 0.2, -0.05]], 14);
  pot(x, n, y + h * (1 - m) - 0.02, Math.max(0.1, r * 0.2), h * m + 0.02);
}

// The terrace of the upper temple, with a low wall around it.
{
  const t = [[30, -25], [79.6, -25], [79.6, -16.3], [81, -8.2], [79.6, 1.8], [30, 1.8]], floor = box(29.9, 79.6, -25.2, 1.9);
  block(SHADE, floor, FOOT, 0.12, FLOOR);
  const wall = (a, b, c, d) => { const p = box(a, b, c, d); block(WHITE, p, FOOT, 1.15); ledge(p, 1.32, 0.14, 0.24); k.lid(TRIM, p, 1.34);
    // Leaf shapes stand along the wall, over narrow red panels.
    for (const f of sides(p)) if (f.long > 3) { const c = round(f.long / 1.1); for (let j = 0; j < c; j++) { const u = -f.long / 2 + (f.long * (j + 0.5)) / c; k.pane(RED, f, u - 0.1, u + 0.1, 0.25, 0.95, 0.02); k.block(TRIM, f, u - 0.2, u + 0.2, 1.3, 1.52, -0.2, 0.06); k.block(TRIM, f, u - 0.1, u + 0.1, 1.52, 1.66, -0.16, 0.03); } }
  };
  wall(29.9, 30.6, -20, -2); wall(36.5, 73.4, 1.1, 1.9); wall(36, 71.6, -25.2, -24.4); wall(78.6, 79.6, -8.2, -3); wall(78.6, 79.6, -21, -16.2);
}
// The main shrine, with its tower over the west end.
{
  const hall = box(49.4, 62.2, -16.4, -6.6);
  block(WHITE, hall, FOOT, 4.9, ROOF);
  // A rim around the flat roof.
  for (const p of [box(49.4, 62.2, -7.4, -6.6), box(49.4, 62.2, -16.4, -15.6), box(61.4, 62.2, -15.6, -7.4), box(49.4, 50.2, -15.6, -7.4)]) block(WHITE, p, 4.9, 5.5);
  ledge(hall, 4.5, 0.55, 0.36); ledge(hall, 5.6, 0.14, 0.2);
  for (const y of [0.3, 0.85]) k.ledge(TRIM, hall, [[0, y - 0.25], [0.14, y - 0.16], [0.14, y], [0, y + 0.08]]);
  // Its sides are open between pairs of columns, so dark panes stand for the shade inside.
  sides(hall).forEach((f, i) => {
    if (i === 3) return;
    const h = f.long / 2, c = round(f.long / 2.5);
    for (let j = 0; j < c; j++) k.pane(DARK, f, -h + (f.long * j) / c + 0.42, -h + (f.long * (j + 1)) / c - 0.42, i === 1 && Math.abs(j + 0.5 - c / 2) < 0.6 ? 0.05 : 0.95, 3.7, 0.02);
    for (let j = 0; j <= c; j++) for (const e of [-0.24, 0.24]) { const u = -h + 0.45 + ((f.long - 0.9) * j) / c + e; k.block(TRIM, f, u - 0.12, u + 0.12, 0.85, 3.6, 0, 0.24); k.block(TRIM, f, u - 0.2, u + 0.2, 3.5, 3.85, 0, 0.34); }
  });
  block(WHITE, box(45.6, 49.4, -14.1, -9), FOOT, 5.2, ROOF);
  shrine(box(40.6, 45.9, -14.1, -8.4), 5.5, [43.3, -11.2], [5, 5], 3, 11.05, { dome: 0.4, cap: 1.05 });
}
// The four corner shrines.
shrine(box(30.6, 34.1, -1.9, 1.8), 3.7, [32.4, 0], [3.4, 3.4], 1, 6.35, { dome: 0.78, cap: 1.3 });
shrine(box(30.6, 34, -24.8, -20.4), 3.7, [32.1, -22.6], [3.4, 3.4], 1, 6.35, { dome: 0.78, cap: 1.3 });
shrine(box(76, 79.7, -2.6, 1.2), 3.7, [77.7, -0.7], [3.4, 3.4], 1, 6.25, { dome: 0.78, cap: 1.3 });
shrine(box(75.4, 78.9, -25.1, -21.6), 3.7, [77.2, -23.4], [3.4, 3.4], 1, 6.25, { dome: 0.78, cap: 1.3 });
for (const [p, side] of [[box(34.1, 36.2, -1.7, 1.6), 1], [box(34, 36, -24.6, -20.6), 1], [box(73.6, 76, -2.4, 1), 3], [box(73.2, 75.4, -24.9, -21.4), 3]]) {
  block(WHITE, p, FOOT, 3.8, ROOF); ledge(p, 3.85, 0.26, 0.3);
  const f = sides(p)[side]; k.pane(DARK, f, -0.75, 0.75, 0.1, 2.5, 0.05); k.block(TRIM, f, -0.95, -0.75, 0, 2.7, 0, 0.14); k.block(TRIM, f, 0.75, 0.95, 0, 2.7, 0, 0.14); k.block(TRIM, f, -0.95, 0.95, 2.5, 2.7, 0, 0.16);
}
// The flagstaff between the gate and the main shrine.
{
  const [x, n] = [64.7, -11.6];
  k.square(WHITE, x, n, [[1.5, 0], [1.5, 0.5], [1.15, 0.5], [1.15, 1.2], [0.7, 1.2], [0.7, 2.1], [0.4, 2.1]]);
  k.turned(GOLD, x, n, [[0.24, 2.1], [0.22, 7.4], [0.01, 7.9]], 10);
  for (let y = 2.8; y < 7; y += 0.7) k.turned(GOLD, x, n, [[0.22, y - 0.06], [0.28, y], [0.22, y + 0.06]], 10);
  for (const [y, w] of [[6.5, 0.95], [6.9, 0.8], [7.3, 0.62]]) s.box(BRONZE, x - w / 2, -n, w, 0.26, y, y + 0.1);
}
// The lower temple, as plain blocks on purpose: its hall was built after November 1989, so its design may still be protected. SOURCES.md says more.
{
  const Y = 1.65, r = 2.1 - Y;
  block(WHITE, box(0.1, 34.4, -0.2, 23.6), FOOT, r, ROOF);
  block(WHITE, box(14.7, 31.7, 5.8, 16.8), r, 4.4 - Y, ROOF);
  for (const [x, n, w, top] of [[8.4, 11.5, 3, 4.6], [3.6, 20.3, 2.6, 3.45], [3.6, 14.6, 2.4, 3.2], [3.6, 8.4, 2.4, 3.2], [3.6, 2.9, 2.6, 3.2], [24.4, 20.3, 2.6, 3.4], [27.3, 19.8, 2, 3.3], [27.4, 3.4, 2.6, 3.4], [11.6, 17.2, 2.4, 3.2], [11.6, 5, 2.2, 2.75]]) block(WHITE, box(x - w * 0.4, x + w * 0.4, n - w * 0.4, n + w * 0.4), r, top - Y, ROOF);
  block(WHITE, box(33.9, 36.5, 9.2, 14.2), FOOT, 5.9 - Y, ROOF);
  block(WHITE, box(34.3, 36.1, 10.8, 12.6), 5.9 - Y, 6.8 - Y, ROOF);
}

// The model stands on the ground in front of the gate tower.
const c = cos((TURN * PI) / 180), d = sin((TURN * PI) / 180), STAND = [82.6, -12.2], east = STAND[0] * c - STAND[1] * d, north = STAND[0] * d + STAND[1] * c;
k.move(-STAND[0], 0, STAND[1]);
k.turn(TURN);
const AT = [O[0] + north / 111320, O[1] + east / (111320 * cos((O[0] * PI) / 180))];

const folder = process.argv[2];
if (process.env.GLB) writeFileSync(join(process.env.GLB, "malibu-hindu-temple.glb"), k.save());
else {
  if (!folder) throw new Error("Give a place folder, such as places/us/calabasas, or set GLB to a folder for the .glb alone.");
  const tmp = mkdtempSync(join(tmpdir(), "malibu-hindu-temple-")), file = join(tmp, "malibu-hindu-temple.glb");
  try {
    writeFileSync(file, k.save());
    await addLandmark(folder, file, {
      id: "malibu-hindu-temple", name: "Malibu Hindu Temple", building: "w229130819", at: AT, by: "gdilla", terrainFit: true,
      source: "https://www.openstreetmap.org/way/229130819", license: "ODbL-1.0", credit: "OpenStreetMap contributors",
      notes: "Plan from OpenStreetMap. The heights of the gate tower, shrines, flagstaff and roofs follow the 2023 USGS laser scan CA_LosAngeles_1_B23. Tiers, small roofs, doors and colors are estimated from photos on Wikimedia Commons, and the figures of gods are only plain posts. The lower temple is plain blocks on purpose.",
    }, console.log);
  } finally { rmSync(tmp, { recursive: true }); }
}
