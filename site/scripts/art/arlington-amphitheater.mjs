// The Memorial Amphitheater of 1920 in Arlington National Cemetery: an oval arcade of white marble around curved benches, with the reception building and its stage to the east.
// Its plan follows OpenStreetMap (ways 1573456575 and 1573775154), its parts the Historic American Buildings Survey (VA-1348-G, public domain), and its heights the laser scan of the US Geological Survey.
// The carved figures, the inscriptions and the Tomb of the Unknown Soldier are left out. East is the reception building. The model is turned 3 degrees clockwise when it is put on the map.
//   node site/scripts/art/arlington-amphitheater.mjs OUT.glb
import { kit, rect, archOf } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(), { PI, cos, sin, hypot, abs, atan2, round } = Math;
if (!out) throw new Error("Say where to save it.");
const WALL = "stone #ece9e2", TRIM = "stone #f3f1eb", SHADE = "stone #dedad1", ROOF = "stone #a39f97", METAL = "slate #465260", GREEN = "copper #7ba595", FLOOR = "stone #cfcac0", DARK = "glass #39434a";
// Meters over the street at the west door.
const LOW = -5, H = { floor: 3, spring: 7.2, ring: 11.2, attic: 12.3, west: 12.8, eaves: 13.7, ridge: 16.2, parapet: 14.7 };
const A = 28.4, B = 35.9, WIDE = 4.7, a = A - WIDE, b = B - WIDE;

/** Spots at even steps along an oval, and the way out at each. */
const oval = (p, q, n, from = 0, to = 2 * PI) => { const list = [[0, from]], m = 4000; let sum = 0, old = [p * cos(from), q * sin(from)]; for (let i = 1; i <= m; i++) { const t = from + ((to - from) * i) / m, s = [p * cos(t), q * sin(t)]; sum += hypot(s[0] - old[0], s[1] - old[1]); old = s; list.push([sum, t]); } let j = 0; return Array.from({ length: n + 1 }, (_, i) => { const want = (sum * i) / n; while (j < m && list[j][0] < want) j++; const t = list[j][1], d = hypot(cos(t) / p, sin(t) / q); return { t, x: p * cos(t), y: q * sin(t), nx: cos(t) / p / d, ny: sin(t) / q / d }; }); };
const turnOf = (s) => (atan2(s.ny, s.nx) * 180) / PI, off = (s, by) => [s.x + s.nx * by, s.y + s.ny * by];
/** A band that follows the oval, from `i` to `o` meters out, with its four sides. */
const band = (m, spots, i, o, low, high) => { for (let n = 0; n + 1 < spots.length; n++) { const p = spots[n], q = spots[n + 1], [pi, po, qi, qo] = [off(p, i), off(p, o), off(q, i), off(q, o)]; k.quad(m, [...po, low], [...qo, low], [...qo, high], [...po, high]); k.quad(m, [...qi, low], [...pi, low], [...pi, high], [...qi, high]); k.quad(m, [...pi, high], [...po, high], [...qo, high], [...qi, high]); if (low > 0) k.quad(m, [...pi, low], [...qi, low], [...qo, low], [...po, low]); } };
const column = (x, y, r, low, high, m = TRIM) => { const t = high - low; k.box(m, x, y, r * 2.5, r * 2.5, low, low + 0.18); k.lathe(m, x, y, [[r * 1.18, low + 0.18], [r * 1.12, low + 0.36], [r, low + 0.42], [r, low + t * 0.35], [r * 0.86, high - 0.5], [r * 0.95, high - 0.42], [r * 1.16, high - 0.2]], 14); k.box(m, x, y, r * 2.5, r * 2.5, high - 0.2, high); };
/** A wall with one round arch between two spots, open all the way through. */
const arch = (m, p, q, n, thick, wide, low, spring, high) => {
  const long = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], at = (u, z, o) => [p[0] + d[0] * u + n[0] * o, p[1] + d[1] * u + n[1] * o, z], c = long / 2, l = c - wide / 2, r = c + wide / 2, curve = archOf("round", 12).map(([x, y]) => [c + x * wide, spring + y * wide]);
  for (const [o, f] of [[thick / 2, 1], [-thick / 2, 0]]) { const quad = (...s) => k.quad(m, ...(f ? s : s.reverse())); quad(at(0, low, o), at(l, low, o), at(l, high, o), at(0, high, o)); quad(at(r, low, o), at(long, low, o), at(long, high, o), at(r, high, o)); for (let i = 0; i + 1 < curve.length; i++) quad(at(...curve[i], o), at(...curve[i + 1], o), at(curve[i + 1][0], high, o), at(curve[i][0], high, o)); }
  const line = [[l, low], ...curve, [r, low]]; for (let i = 0; i + 1 < line.length; i++) k.quad(SHADE, at(...line[i], thick / 2), at(...line[i], -thick / 2), at(...line[i + 1], -thick / 2), at(...line[i + 1], thick / 2));
};
/** A balustrade from one spot to another. */
const rail = (p, q, z, high = 0.95, every = 0.42) => { const long = hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, round(long / every)); k.bar(TRIM, [...p, z + 0.1], [...q, z + 0.1], 0.3, 0.2); k.bar(TRIM, [...p, z + high - 0.09], [...q, z + high - 0.09], 0.34, 0.18); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.lathe(TRIM, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, [[0.07, z + 0.2], [0.12, z + 0.42], [0.06, z + high - 0.18]], 5, { cap: false }); } };

// The oval starts and ends at the reception building, whose back wing is 15 m wide.
const CUT = Math.asin(7.4 / B), END = 2 * PI - CUT, BAYS = 46, outer = oval(A, B, BAYS, CUT, END), fine = oval(A, B, BAYS * 3, CUT, END);
band(WALL, fine, -WIDE, 0.25, LOW, H.floor - 0.35); band(TRIM, fine, -WIDE - 0.05, 0.42, H.floor - 0.35, H.floor - 0.12); band(FLOOR, fine, -WIDE, 0.25, H.floor - 0.12, H.floor);
band(TRIM, fine, -WIDE - 0.1, 0.16, H.ring - 1.5, H.ring - 0.45); band(SHADE, fine, -WIDE - 0.3, 0.4, H.ring - 0.45, H.ring - 0.25); band(TRIM, fine, -WIDE - 0.6, 0.72, H.ring - 0.25, H.ring);
band(WALL, fine, -0.75, 0.12, H.ring, H.attic - 0.15); band(TRIM, fine, -0.85, 0.24, H.attic - 0.15, H.attic); band(WALL, fine, -WIDE - 0.1, -WIDE + 0.6, H.ring, H.ring + 0.5); band(ROOF, fine, -WIDE + 0.6, -0.75, H.ring, H.ring + 0.12);
const door = (s) => (abs(s.y) < 7.3 && s.x < 0 ? "west" : abs(s.x) < 2.6 ? "side" : null);
outer.forEach((s, i) => {
  // Outside: piers with half columns, and an arch over a balustrade in every bay. Inside: free columns.
  const way = turnOf(s); k.prism(WALL, rect(...off(s, -0.45), 0.8, 1.25, way), H.floor, H.ring - 1.5);
  column(...off(s, 0.0), 0.42, H.floor, H.ring - 1.5); column(...off(s, -WIDE + 0.5), 0.44, H.floor, H.ring - 1.5);
  const next = outer[i + 1]; if (!next) return;
  const mid = { x: (s.x + next.x) / 2, y: (s.y + next.y) / 2 }, p = off(s, -0.45), q = off(next, -0.45), long = hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / long, -(q[0] - p[0]) / long];
  arch(WALL, p, q, n, 0.6, 2.35, H.floor, H.spring, H.ring - 1.5);
  if (!door(mid)) rail(off(s, -0.3), off(next, -0.3), H.floor);
  // The boxes along the inner edge.
  if (!door(mid)) { rail(off(s, -WIDE - 1.5), off(next, -WIDE - 1.5), H.floor - 0.55, 0.8, 0.5); k.bar(TRIM, [...off(s, -WIDE), H.floor - 0.1], [...off(s, -WIDE - 1.5), H.floor - 0.1], 0.2, 0.9); }
});
const inner = oval(a - 1.65, b - 1.65, 120, 0, 2 * PI), bowl = ([x]) => 0.5 + ((20 - x) / 42) * 1.6;
band(FLOOR, fine, -WIDE - 1.65, -WIDE, -1, H.floor - 0.55);
inner.slice(0, -1).forEach((s, i) => { const q = inner[i + 1], c = [4, 0]; k.tri(FLOOR, [...c, bowl(c)], [s.x, s.y, bowl([s.x])], [q.x, q.y, bowl([q.x])]); });
// Curved benches face the stage, with aisles between them.
const SEE = [24, 0], holds = (x, y) => (x / (a - 2.3)) ** 2 + (y / (b - 2.3)) ** 2 < 1;
for (let r = 11; r < 50; r += 1.28) {
  if (abs(r - 29) < 1) continue;
  const step = 1.1 / r; for (let t = PI / 2 - 0.35; t < 1.5 * PI + 0.35; t += step) { const m = t + step / 2, aisles = r < 29 ? [PI - 0.55, PI, PI + 0.55] : [PI - 0.84, PI - 0.42, PI, PI + 0.42, PI + 0.84]; if (aisles.some((v) => abs(v - m) * r < 0.95)) continue; const p = [SEE[0] + r * cos(t), SEE[1] + r * sin(t)], q = [SEE[0] + r * cos(t + step), SEE[1] + r * sin(t + step)]; if (!holds(...p) || !holds(...q)) continue; const z = bowl([(p[0] + q[0]) / 2]); k.bar(TRIM, [...p, z + 0.25], [...q, z + 0.25], 0.5, 0.5); }
}

// The west portico: pairs of columns, a tall attic, and the steps.
const W = -A - 2.3; k.box(WALL, W + 1.4, 0, 3.2, 14.7, LOW, H.floor);
for (const y of [-6.5, -5.2, -2.1, -0.9, 0.9, 2.1, 5.2, 6.5]) if (abs(y) > 5 && abs(y) > 6) k.box(WALL, W + 0.55, y, 1.1, 1.1, H.floor, H.ring - 1.5); else if (abs(y) !== 0.9) column(W + 0.55, y, 0.46, H.floor, H.ring - 1.5);
k.box(TRIM, W + 1.5, 0, 3.4, 15, H.ring - 1.5, H.ring - 0.25); k.box(TRIM, W + 1.5, 0, 4.2, 15.8, H.ring - 0.25, H.ring); k.box(WALL, W + 1.5, 0, 3.1, 14.6, H.ring, H.west - 0.25); k.box(TRIM, W + 1.5, 0, 3.4, 14.9, H.west - 0.25, H.west);
for (let i = 0; i < 18; i++) k.box(SHADE, W - 0.2 - (17 - i) * 0.18 - 0.17, 0, 0.36 + (17 - i) * 0.36, i < 8 ? 12.4 : 11.4, i ? (H.floor * i) / 18 : LOW, (H.floor * (i + 1)) / 18);
for (const s of [-1, 1]) k.box(WALL, W - 2, s * 6.5, 4, 1.3, LOW, H.floor + 0.1);
// The north and south porticos, each with a small gable.
for (const s of [-1, 1]) {
  const y = s * (B + 0.7); k.box(WALL, 0, y - s * 0.4, 7.4, 2.4, LOW, H.floor); for (const x of [-3, 3]) column(x, y, 0.5, H.floor, H.ring - 1.5); k.box(TRIM, 0, y - s * 0.4, 7.5, 2, H.ring - 1.5, H.ring);
  const g = [[-4, 0], [4, 0], [0, 1.9]].map(([x, z]) => [x, H.ring + z]); for (const [v, f] of [[y + s * 0.75, s > 0], [y - s * 1.6, s < 0]]) { const t = g.map(([x, z]) => [x, v, z]); k.tri(TRIM, ...(f ? [t[1], t[0], t[2]] : t)); }
  for (const e of [-1, 1]) { const p = [[4 * e, y + s * 0.75, H.ring], [0, y + s * 0.75, H.ring + 1.9], [0, y - s * 1.6, H.ring + 1.9], [4 * e, y - s * 1.6, H.ring]]; k.quad(SHADE, ...(e * s > 0 ? [...p].reverse() : p)); }
  for (let i = 0; i < 12; i++) k.box(SHADE, 0, y + s * (0.9 + (11 - i) * 0.17), 5.2, 0.34 + (11 - i) * 0.34, i ? (H.floor * i) / 12 : LOW, (H.floor * (i + 1)) / 12);
}

// The reception building: a wing with the stage, and the front that looks over the tomb.
const X0 = 23, X1 = 35.6, X2 = 45.1, Y = 13.5, y0 = 7.5;
/** A gabled roof from west to east. */
const gable = (xa, xb, half, low, high) => { for (const s of [-1, 1]) { const p = [[xa, s * half, low], [xb, s * half, low], [xb, 0, high], [xa, 0, high]]; k.quad(METAL, ...(s < 0 ? p : p.reverse())); } for (const [x, f] of [[xa, 1], [xb, 0]]) { const p = [[x, half, low], [x, -half, low], [x, 0, high]]; k.tri(WALL, ...(f ? p : p.reverse())); } };
const sides = (ring, windows) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], w = k.wall(WALL, p, q, LOW, H.eaves - 1.3); windows(w, i); w.done(); });
// The wing, open to the west under a deep half dome.
for (const s of [-1, 1]) { const w = s < 0 ? k.wall(WALL, [X0, -y0], [X1, -y0], LOW, H.eaves - 1.3) : k.wall(WALL, [X1, y0], [X0, y0], LOW, H.eaves - 1.3); for (const u of [6.9, 10.2]) w.window(u, H.floor + 1, H.floor + 3.6, 1.3, { frame: TRIM, glass: DARK }); w.done(); k.box(WALL, X0 + 0.5, s * 6.25, 1, 2.5, LOW, H.eaves - 1.3); }
{ const R = 4.5, spring = 7.4, n = 14, m = 7, dome = (i, j) => { const t = (i / n) * PI, f = (j / m) * (PI / 2); return [X0 + 0.5 + 5 * sin(f) * (sin(t) * 0.25 + 0.75), R * cos(t) * cos(f), spring + R * sin(t) * cos(f)]; };
  for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) k.quad(SHADE, dome(i, j), dome(i, j + 1), dome(i + 1, j + 1), dome(i + 1, j)); const p = dome(i, 0), q = dome(i + 1, 0), high = H.eaves - 1.3; k.quad(WALL, [X0, p[1], p[2]], [X0, q[1], q[2]], [X0, q[1], high], [X0, p[1], high]); k.quad(SHADE, [X0, p[1], p[2]], p, q, [X0, q[1], q[2]]); }
  for (let i = 0; i < 12; i++) { const t = -PI / 2 + (i / 12) * PI, u = t + PI / 12, f = (v) => [X0 + 0.5 + 5 * cos(v), R * sin(v)]; k.quad(SHADE, [...f(t), 1], [...f(t), spring], [...f(u), spring], [...f(u), 1]); }
  for (let i = 0; i < 10; i++) column(X0 + 0.8 + 4 * cos(-1.4 + (i / 9) * 2.8), 4.4 * sin(-1.4 + (i / 9) * 2.8), 0.24, 2.4, spring - 0.6);
  k.box(FLOOR, X0 + 3, 0, 6, 10, -1, 2.4); k.prism(FLOOR, Array.from({ length: 17 }, (_, i) => { const t = PI / 2 + (i / 16) * PI; return [X0 + 5 * cos(t), 7.4 * sin(t)]; }), -1, 1.6); }
k.box(TRIM, (X0 + X1) / 2, 0, X1 - X0 + 0.3, 2 * y0 + 0.3, H.eaves - 1.3, H.eaves - 0.3); k.box(TRIM, (X0 + X1) / 2, 0, X1 - X0 + 1.2, 2 * y0 + 1.2, H.eaves - 0.3, H.eaves); gable(X0 - 0.5, X2 + 0.6, y0 + 0.5, H.eaves, H.ridge);
// The front: niches and panels beside the portico, and tall windows on its ends.
sides([[X1, -Y], [X2, -Y], [X2, Y], [X1, Y]], (w, i) => {
  if (i === 0 || i === 2) { w.window(w.long / 2, H.floor + 1.2, H.floor + 5, 1.9, { frame: TRIM, glass: DARK, hood: 0.2, rows: 5 }); for (const u of [0.7, w.long - 0.7]) w.block(TRIM, u - 0.55, u + 0.55, H.floor, H.eaves - 1.3, 0.14); }
  if (i === 1) { for (const u of [3, w.long - 3]) { w.window(u, H.floor + 1, H.floor + 4.2, 1.6, { frame: TRIM, glass: DARK, hood: 0.2, rows: 4 }); w.block(TRIM, u - 1.2, u + 1.2, H.floor + 6.4, H.floor + 8.2, 0.1); } w.window(w.long / 2, H.floor, H.floor + 5.2, 2.6, { frame: TRIM, glass: DARK, rows: 5, deep: 0.7 }); }
});
k.box(TRIM, (X1 + X2) / 2, 0, X2 - X1 + 0.3, 2 * Y + 0.3, H.eaves - 1.3, H.eaves - 0.3); k.box(TRIM, (X1 + X2) / 2, 0, X2 - X1 + 1.2, 2 * Y + 1.2, H.eaves - 0.3, H.eaves);
for (const s of [-1, 1]) { const y = s * (Y + y0) / 2, half = (Y - y0) / 2; k.box(ROOF, (X1 + X2) / 2, y, X2 - X1, 2 * half, H.eaves, H.eaves + 0.15); k.skin(GREEN, [[rect((X1 + X2) / 2, y, 4.6, 3.6), H.eaves + 0.15], [rect((X1 + X2) / 2, y, 4.6, 3.6), H.eaves + 0.5], [rect((X1 + X2) / 2, y, 1.6, 0.2), H.eaves + 1.5]]);
  for (const [p, q] of [[[X1 + 0.3, s * (Y - 0.3)], [X2 - 0.3, s * (Y - 0.3)]], [[X2 - 0.3, s * (Y - 0.3)], [X2 - 0.3, s * (y0 + 0.9)]], [[X1 + 0.3, s * (Y - 0.3)], [X1 + 0.3, s * (y0 + 0.9)]], [[X0 + 0.3, s * (y0 - 0.1)], [X1, s * (y0 - 0.1)]]]) rail(p, q, H.eaves, H.parapet - H.eaves, 0.5);
  for (const x of [X1 + 0.4, X2 - 0.4]) k.box(TRIM, x, s * (Y - 0.4), 0.8, 0.8, H.eaves, H.parapet + 0.15); }
// Six tall columns under a plain gable, and the terrace and steps to the plaza.
k.box(WALL, X2 + 0.9, 0, 1.8, 15.6, LOW, H.floor); for (let i = 0; i < 6; i++) column(X2 + 1, -6.5 + i * 2.6, 0.55, H.floor, H.eaves - 1.3); k.box(TRIM, X2 + 0.8, 0, 2, 15.2, H.eaves - 1.3, H.eaves - 0.3); k.box(TRIM, X2 + 0.9, 0, 2.6, 16.2, H.eaves - 0.3, H.eaves);
{ const x = X2 + 2, t = [[x, -8.1, H.eaves], [x, 8.1, H.eaves], [x, 0, H.ridge]]; k.tri(TRIM, ...t); for (const s of [-1, 1]) { k.bar(TRIM, [x + 0.1, s * 8.2, H.eaves + 0.1], [x + 0.1, 0, H.ridge + 0.15], 0.5, 0.45); const p = [[X2, s * 8.1, H.eaves], [x, s * 8.1, H.eaves], [x, 0, H.ridge], [X2, 0, H.ridge]]; k.quad(METAL, ...(s < 0 ? p : p.reverse())); } }
k.save(out);
