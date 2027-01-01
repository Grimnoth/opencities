// The George Washington Masonic National Memorial in Alexandria, Virginia, by Harvey Wiley Corbett (built 1922 to 1932): a temple front, a round back and a tower in three stages with a stepped top.
// Plan and tiers are from OpenStreetMap's outlines. The National Historic Landmark file gives the sizes, and how many openings each stage has. Shapes and colors are from the open photos in SOURCES.md.
// `x` runs out of the front door and `y` to its left, in meters around 38.80746, -77.06600. Height 0 is the terrace around it, and every height is checked with the laser scan.
//   node site/scripts/art/alexandria-masonic-memorial.mjs OUT.glb
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(); if (!out) throw new Error("Say where to save it.");
const GRANITE = "stone #d8ccb5", BASE = "stone #c9bda7", TRIM = "stone #e2d8c4", SHADE = "stone #b9ad97", COPPER = "metal #8fa898", FLAT = "stone #a7a399", GLASS = "glass #39444c", FRAME = "metal #4b4f4c";
const A = (-9.5 * Math.PI) / 180, P = ([x, y]) => [x * Math.cos(A) - y * Math.sin(A), x * Math.sin(A) + y * Math.cos(A)], V = (x, y, z) => [...P([x, y]), z];
const square = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], box = (m, x0, x1, y0, y1, z0, z1) => k.prism(m, square(x0, x1, y0, y1).map(P), z0, z1, { base: z0 > 0.05 });
const LOW = -3, TOP = 14, MID = 6.45;

// The podium: a tall base, rough stone above it, and a cornice. The back is a wide curve.
const back = []; for (let i = 0; i <= 22; i++) { const t = ((90 + (180 * i) / 22) * Math.PI) / 180; back.push([-24.9 + 13.9 * Math.cos(t), MID + 17 * Math.sin(t)]); }
const body = [[-24.9, -21.3], [34.8, -21.3], [34.8, 32.7], [-24.9, 32.7], ...back], turned = body.map(P);
const windowed = (a, b, list, { z0 = 5.2, high = 9, wide = 1.7 } = {}) => { const w = k.wall(GRANITE, P(a), P(b), LOW, TOP); for (const u of list) { w.window(u, z0, high, wide, { deep: 0.5, glass: GLASS, frame: TRIM, bars: 2, rows: 3 }); w.block(TRIM, u - wide / 2 - 0.5, u + wide / 2 + 0.5, high + 0.35, high + 0.75, 0.35); w.block(TRIM, u - wide / 2 - 0.35, u + wide / 2 + 0.35, z0 - 0.45, z0 - 0.1, 0.25); } w.done(); };
windowed([-24.9, -21.3], [34.8, -21.3], [6, 16, 26, 36, 46, 54]); windowed([34.8, 32.7], [-24.9, 32.7], [5.7, 13.7, 23.7, 33.7, 43.7, 53.7]);
windowed([34.8, -21.3], [34.8, -3.7], [5.2, 12]); windowed([34.8, 16.6], [34.8, 32.7], [5, 11.5]); windowed([-24.9, 32.7], [-24.9, 23.45], [4.8]); windowed([-24.9, -10.55], [-24.9, -21.3], [5.6]);
for (let i = 0; i < 22; i++) { const a = back[i], b = back[i + 1], long = Math.hypot(a[0] - b[0], a[1] - b[1]); windowed(a, b, i % 4 === 1 ? [long / 2] : [], { wide: 1.3 }); }
const line = (z, big = 1) => [[0, z], [0.25 * big, z + 0.2], [0.25 * big, z + 0.55], [0.75 * big, z + 0.85], [0.8 * big, z + 1.25], [0, z + 1.3]];
k.molding(TRIM, turned, line(TOP - 0.4)); k.molding(BASE, turned, [[0, LOW], [0.4, LOW], [0.4, 3.3], [0.15, 3.7], [0, 3.75]]); k.molding(TRIM, turned, [[0, 11.2], [0.16, 11.25], [0.16, 11.55], [0, 11.6]]);
k.flat(FLAT, turned, TOP + 0.9);
for (let i = 0; i < turned.length; i++) { const a = turned[i], b = turned[(i + 1) % turned.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 0.95); if (long > 4) { const d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; for (let j = 0; j < n; j++) { const u = ((j + 0.5) * long) / n, p = (q, o) => [a[0] + d[0] * q + d[1] * o, a[1] + d[1] * q - d[0] * o]; k.prism(SHADE, [p(u - 0.2, 0.2), p(u - 0.2, 0.55), p(u + 0.2, 0.55), p(u + 0.2, 0.2)].reverse(), TOP + 0.12, TOP + 0.42, { base: true }); } } }
// The low green roof over the curve.
for (let i = 0; i < 22; i++) k.tri(COPPER, V(-18, MID, TOP + 3), V(...back[i].map((v, n) => (n ? MID + (v - MID) * 0.94 : -24 + (v + 24.9) * 0.94)), TOP + 0.92), V(...back[i + 1].map((v, n) => (n ? MID + (v - MID) * 0.94 : -24 + (v + 24.9) * 0.94)), TOP + 0.92));

// The temple front: six fluted Doric columns in front and one behind each corner, under a gable.
const Y0 = -3.9, Y1 = 16.8, FLOOR = 4.3, CAP = 12.9;
box(BASE, 34.6, 37.2, Y0 - 0.4, Y1 + 0.4, LOW, FLOOR); box(SHADE, 28.4, 28.9, Y0 + 1, Y1 - 1, FLOOR, CAP);
const fluted = (x, y) => { const [cx, cy] = P([x, y]), ring = (r) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * 2 * Math.PI, q = i % 2 ? r * 0.94 : r; return [cx + q * Math.cos(t), cy + q * Math.sin(t)]; }); k.skin(TRIM, [[ring(0.95), FLOOR], [ring(0.91), FLOOR + 3.2], [ring(0.78), CAP - 1.1]]); k.lathe(TRIM, cx, cy, [[0.78, CAP - 1.1], [0.84, CAP - 0.95], [1.12, CAP - 0.5], [1.14, CAP - 0.45]], 24); box(TRIM, x - 1.16, x + 1.16, y - 1.16, y + 1.16, CAP - 0.45, CAP); };
for (let i = 0; i < 6; i++) fluted(35.3, Y0 + 1.2 + (i * (Y1 - Y0 - 2.4)) / 5); for (const y of [Y0 + 1.2, Y1 - 1.2]) fluted(31.6, y);
// The opening behind the columns is set into the podium, so its walls and floor are dark and deep.
box("glass #2b3136", 34.82, 34.9, MID - 2, MID + 2, FLOOR, FLOOR + 6); for (const y of [MID - 6.4, MID + 6.4]) box(GLASS, 34.82, 34.9, y - 0.8, y + 0.8, FLOOR + 0.8, FLOOR + 3.8); box(SHADE, 34.78, 34.84, Y0 + 0.4, Y1 - 0.4, FLOOR, CAP);
box(TRIM, 20, 36.4, Y0 + 0.1, Y1 - 0.1, CAP, CAP + 1.5); box(GRANITE, 20, 36.3, Y0 + 0.2, Y1 - 0.2, CAP + 1.5, CAP + 3.1); box(TRIM, 19.6, 37, Y0 - 0.5, Y1 + 0.5, CAP + 3.1, CAP + 3.6);
for (let i = 0; i < 11; i++) { const y = Y0 + 1 + (i * (Y1 - Y0 - 2)) / 10, n = 14, c = Array.from({ length: n }, (_, j) => V(36.42, y + 0.55 * Math.cos((j / n) * 2 * Math.PI), CAP + 2.3 + 0.55 * Math.sin((j / n) * 2 * Math.PI))); for (let j = 0; j < n; j++) k.tri(TRIM, V(36.46, y, CAP + 2.3), c[j], c[(j + 1) % n]); }
{ const z = CAP + 3.6, peak = z + 4, l = Y0 - 0.6, r = Y1 + 0.6; k.tri(GRANITE, V(36.3, l + 0.5, z), V(36.3, r - 0.5, z), V(36.3, MID, peak - 0.35)); k.quad(COPPER, V(37, l, z), V(37, MID, peak), V(20, MID, peak), V(20, l, z)); k.quad(COPPER, V(37, MID, peak), V(37, r, z), V(20, r, z), V(20, MID, peak)); for (const y of [l, r]) k.bar(TRIM, V(36.7, y, z + 0.15), V(36.7, MID, peak + 0.15), 0.75, 0.6);
  const n = 20; for (let j = 0; j < n; j++) { const p = (i) => V(36.45, MID + 0.95 * Math.cos((i / n) * 2 * Math.PI), z + 1.45 + 0.95 * Math.sin((i / n) * 2 * Math.PI)); k.tri(SHADE, V(36.5, MID, z + 1.45), p(j), p(j + 1)); k.bar(TRIM, p(j), p(j + 1), 0.2, 0.2); }
  for (const [y, h] of [[l + 0.4, 1.5], [MID, 1.7], [r - 0.4, 1.5]]) { const b = y === MID ? peak : z + 0.3; k.skin(TRIM, [[square(36.2, 36.9, y - 0.45, y + 0.45).map(P), b], [square(36.35, 36.8, y - 0.75, y + 0.75).map(P), b + h * 0.55], [square(36.5, 36.65, y - 0.1, y + 0.1).map(P), b + h]]); } }
// Wide steps down to the terrace, between two low walls.
for (let i = 0; i < 20; i++) box(i % 2 ? BASE : TRIM, 37.2 + i * 0.68, 37.2 + (i + 1) * 0.68, Y0 - 0.2, Y1 + 0.2, LOW, FLOOR - (i + 1) * 0.21); for (const y of [Y0 - 1.5, Y1 + 0.2]) { box(BASE, 34.9, 41, y, y + 1.3, LOW, FLOOR + 0.1); box(BASE, 41, 46, y, y + 1.3, LOW, 2.9); box(BASE, 46, 51.2, y, y + 1.3, LOW, 1.4); }

// The solid foot of the tower.
const ringOf = (x0, x1, y0, y1) => square(x0, x1, y0, y1).map(P), foot = ringOf(-13.9, 20.4, -5.5, 18.4);
k.prism(GRANITE, foot, TOP, 24.1); k.molding(TRIM, foot, line(23.3)); k.flat(FLAT, foot, 24.6); k.molding(TRIM, foot, [[0, 21.4], [0.15, 21.45], [0.15, 21.75], [0, 21.8]]);
for (const [x0, x1, y0, y1] of [[-13.2, 19.6, -4.9, 17.8]]) box(GRANITE, x0 + 5, x1 - 1, y0 - 0, y1, 24.5, 25.6);
// Three stages, each a little smaller: three openings in front and behind, and five, four and three on the sides.
const stages = [[-5, 17.4, -4.7, 17.6, 25.5, 43, 5], [-3.8, 16.2, -3, 16, 43, 59, 4], [-2.6, 14.9, -1.8, 14.8, 59, 75, 3]];
for (const [x0, x1, y0, y1, z0, z1, many] of stages) {
  const c = square(x0, x1, y0, y1), high = z1 - z0, w0 = z0 + high * 0.3, w1 = z1 - 2.4;
  for (let s = 0; s < 4; s++) { const n = s % 2 ? 3 : many, w = k.wall(GRANITE, P(c[s]), P(c[(s + 1) % 4]), z0, z1), gap = Math.min(3.25, (w.long * 0.66) / n);
    for (let i = 0; i < n; i++) w.window(w.long / 2 + (i - (n - 1) / 2) * gap, w0, w1, gap * 0.56, { deep: 0.75, glass: GLASS, frame: FRAME, bars: 2, rows: 6, bar: 0.1 });
    for (let i = 0; i <= n; i++) { const u = w.long / 2 + (i - n / 2) * gap; w.block(TRIM, u - gap * 0.19, u + gap * 0.19, w0, w1 - 0.5, 0.22); w.block(TRIM, u - gap * 0.24, u + gap * 0.24, w1 - 0.5, w1, 0.34); }
    w.block(TRIM, w.long / 2 - (n / 2) * gap - 0.7, w.long / 2 + (n / 2) * gap + 0.7, w0 - 0.5, w0, 0.4); w.block(TRIM, w.long / 2 - (n / 2) * gap - 0.7, w.long / 2 + (n / 2) * gap + 0.7, w1, w1 + 0.7, 0.3); w.done(); }
  const r = c.map(P); k.molding(TRIM, r, line(z1 - 1.2, 0.9)); k.molding(BASE, r, [[0, z0], [0.35, z0], [0.35, z0 + 1.1], [0, z0 + 1.3]]); k.flat(FLAT, r, z1);
}
// The stepped top, with bands of dark openings between its steps, and the beacon.
{ const cx = 6.2, cy = MID, at = (h, z0, z1, m = GRANITE) => box(m, cx - h, cx + h, cy - h * 0.94, cy + h * 0.94, z0, z1); at(7.4, 75, 80.4); k.molding(TRIM, ringOf(cx - 7.4, cx + 7.4, cy - 6.96, cy + 6.96), line(79.4, 0.6)); at(6.6, 80.6, 81.4);
  const n = 10; for (let i = 0; i < n; i++) { const h = 6.1 - i * 0.53, z = 81.4 + i * 1.08; at(h - 0.3, z, z + 0.42, "stone #6d6659"); at(h, z + 0.42, z + 1.08, i % 2 ? GRANITE : TRIM); }
  at(0.9, 92.2, 93.4); for (const [dx, dy] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) k.bar(TRIM, V(cx + dx, cy + dy, 93), V(cx + dx * 1.15, cy + dy * 1.15, 96.2), 0.42, 0.42); at(0.55, 93.4, 97, "glass #d9c48a"); }
k.save(out);
