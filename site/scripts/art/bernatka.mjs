// Father Bernatek Footbridge (Kładka Ojca Bernatka) over the Vistula in Kraków: one steel arch between two bowed decks, one for walkers and one for bicycles, that hang from it on crossed cables.
// The arch, the decks and their heights were measured in GUGiK's open surface model (0.5 m), and the beams between the decks in GUGiK's open aerial photo. The middle lines of the decks come from OpenStreetMap. Cables, railings, abutments and colors were read by eye from openly licensed photos.
// In meters, in a frame turned 54.3 degrees clockwise: x from Kazimierz to Podgórze, y downstream, and heights above the sea less ZERO.
//   node site/scripts/art/bernatka.mjs bernatka.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { parts } from "./krakow-parts.mjs";
import { along } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, round, ceil } = Math, [file = "bernatka.glb"] = process.argv.slice(2), SPOT = [567818, 242574], TURN = -54.3;
if (file === "--at") { const [lon, lat] = fromGrid(...SPOT); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const g = parts(), { s } = g, ground = groundAt("pl/krakow"), a0 = (TURN * PI) / 180, land = (x, y) => ground(SPOT[0] + x * cos(a0) - y * sin(a0), SPOT[1] + x * sin(a0) + y * cos(a0));
// The model stands 9.8 m over the water at its spot, as `road` in krakow-models.mjs says, so its zero lies at the decks.
const ZERO = land(0, 0) + 9.8, P = (x, y, z) => [x, z - ZERO, -y];
const STEEL = "paint #d3d6d2", UNDER = "paint #a9b0b0", BLUE = "paint #7fb4d2", RAIL = "metal #9fa6a8", MESH = "metal #b4b9b9", CABLE = "metal #5f6668", WOOD = "paint #8d7a68", GAP = "paint #6d5d4f", STONE = "ashlar #bda987", CAP = "stone #cbbb9b", PAVE = "stone #97897c", LOCKS = ["metal #b08d3c", "paint #a63b34", "metal #8c8f93", "paint #3d6e9e", "gold #c9a04a"];

const deck = (x) => 208.92 - 2.4 * (x / 74) ** 2;
const ARCH = [[-73.5, 206], [-68, 208], [-64, 209.4], [-60, 210.8], [-56, 212.1], [-52, 213.35], [-48, 214.5], [-44, 215.6], [-40, 216.6], [-36, 217.5], [-32, 218.2], [-28, 218.8], [-24, 219.3], [-20, 219.75], [-16, 220.1], [-12, 220.4], [-8, 220.6], [-4, 220.7], [0, 220.75], [4, 220.7], [8, 220.55], [12, 220.35], [16, 220], [20, 219.6], [24, 219.1], [28, 218.55], [32, 217.95], [36, 217.2], [40, 216.35], [44, 215.4], [48, 214.35], [52, 213.25], [56, 212.05], [60, 210.75], [64, 209.4], [68, 208], [73.5, 206]], R = 0.82, AY = -0.2;
// How far the outer and inner edges of the two decks lie from the middle.
const OUT = { [-1]: [[-73.3, 4.8], [-62.2, 6], [-54.1, 6.8], [-41.2, 8], [-22.5, 8.9], [-4.9, 9.3], [5.5, 9.3], [27.6, 8.7], [38, 8.1], [54.5, 6.7], [73.3, 4.8]], 1: [[-73.3, 4.5], [-59.7, 6.1], [-42.3, 7.6], [-28.7, 8.4], [-10.9, 9], [6.4, 9.1], [24.4, 8.6], [41.2, 7.6], [57.4, 6.4], [73.3, 4.5]] };
const END = 57, outer = (e, x) => along(OUT[e], max(-73.3, min(73.3, x))), inner = (e, x) => abs(x) >= END ? 0 : max(0, outer(e, x) - 4.05);
/** A flat piece that looks up and one that looks down. */
const slab = (m, k, e, x0, x1, y, h, t = 0.3) => { const q = [[x0, y(x0)[0]], [x1, y(x1)[0]], [x1, y(x1)[1]], [x0, y(x0)[1]]].map(([x, v]) => [x, v]), left = e > 0 ? q : [...q].reverse(); s.quad(m, ...left.map(([x, v]) => P(x, v, h(x)))); s.quad(k, ...[...left].reverse().map(([x, v]) => P(x, v, h(x) - t))); };
/** A round pipe along a list of points. */
const pipe = (m, points, r, n = 8) => { for (let i = 0; i + 1 < points.length; i++) g.limb(m, points[i], points[i + 1], r, r, n); };

// The arch, as one smooth pipe.
{
  const line = []; for (let x = -73.5; x <= 73.51; x += 2.1) line.push([x, along(ARCH, min(73.5, x))]);
  const rings = line.map(([x, h], i) => { const [p, q] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return Array.from({ length: 28 }, (_, k) => { const a = (k / 28) * 2 * PI, u = R * cos(a), v = R * sin(a); return P(x - t[1] * v, AY + u, h - R + t[0] * v); }); });
  s.skin(STEEL, rings.map((r) => [...r].reverse()), { cap: false });
  // Bands where its pieces are welded.
  for (let x = -66; x <= 66; x += 12) { const h = along(ARCH, x) - R, d = (along(ARCH, x + 1) - along(ARCH, x - 1)) / 2, l = Math.hypot(1, d); g.limb(UNDER, P(x - 0.06 / l, AY, h - (0.06 * d) / l), P(x + 0.06 / l, AY, h + (0.06 * d) / l), R + 0.02, R + 0.02, 28); }
}

// The two decks: boards across, joints between them, a steel edge and a pipe under each side.
const STEP = 2.5, xs = Array.from({ length: Math.round(147.5 / STEP) + 1 }, (_, i) => -73.75 + i * STEP);
for (const e of [-1, 1]) {
  for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b] = [xs[i], xs[i + 1]]; slab(WOOD, UNDER, e, a, b, (x) => [e * inner(e, x), e * outer(e, x)], deck);
    for (let k = 0; k < 4; k++) { const x = a + ((k + 0.5) / 4) * STEP; slab(GAP, GAP, e, x - 0.03, x + 0.03, (v) => [e * (inner(e, v) + 0.1), e * (outer(e, v) - 0.1)], (v) => deck(v) + 0.012, 0.01); }
    s.bar(UNDER, P(a, e * outer(e, a), deck(a) - 0.14), P(b, e * outer(e, b), deck(b) - 0.14), 0.12, 0.34);
    if (inner(e, a) && inner(e, b)) s.bar(UNDER, P(a, e * inner(e, a), deck(a) - 0.14), P(b, e * inner(e, b), deck(b) - 0.14), 0.12, 0.34);
  }
  pipe(STEEL, xs.map((x) => P(x, e * (max(0.9, inner(e, x)) + 0.25), deck(x) - 0.62)), 0.28);
  pipe(UNDER, xs.map((x) => P(x, e * (outer(e, x) - 0.5), deck(x) - 0.5)), 0.13, 6);
}
// Beams from deck to deck every 5 m, and slanted ones from every second beam.
const HANG = Array.from({ length: 23 }, (_, i) => -55 + i * 5);
HANG.forEach((x, i) => {
  g.limb(STEEL, P(x, -outer(-1, x) + 0.5, deck(x) - 0.62), P(x, outer(1, x) - 0.5, deck(x) - 0.62), 0.2, 0.2, 8);
  if (i % 2) for (const e of [-1, 1]) for (const d of [-5, 5]) if (abs(x + d) <= 55) g.limb(STEEL, P(x, AY + e * 0.5, deck(x) - 0.62), P(x + d, e * (inner(e, x + d) + 0.1), deck(x + d) - 0.62), 0.1, 0.1, 6);
});
// The cables. Each knot under the arch holds two on either side, which cross those of its neighbors.
for (let x = -52.5; x <= 52.51; x += 5) {
  const h = along(ARCH, x) - 2 * R, top = P(x, AY, h - 0.32); s.bar(UNDER, P(x - 0.22, AY, h + 0.12), P(x + 0.22, AY, h + 0.12), 0.1, 0.8);
  for (const e of [-1, 1]) for (const d of [-7.5, 7.5]) { const q = x + d; if (abs(q) > 55.1) continue; g.limb(CABLE, top, P(q, e * (inner(e, q) + 0.02), deck(q) + 0.05), 0.045, 0.045, 5); s.bar(STEEL, P(q, e * (inner(e, q) + 0.02), deck(q) - 0.3), P(q, e * (inner(e, q) + 0.02), deck(q) + 0.3), 0.12, 0.2); }
}

// Railings: light blue pipes on steel posts, wires below, and the padlocks people leave.
let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const e of [-1, 1]) for (const [y, from, to, locks] of [[(x) => e * (outer(e, x) - 0.12), -73.3, 73.3, 1], [(x) => e * (inner(e, x) + 0.14), -56, 56, 3]]) {
  const n = ceil((to - from) / 2.5), at = (i) => from + ((to - from) * i) / n;
  for (let i = 0; i <= n; i++) { const x = at(i); s.bar(RAIL, P(x, y(x), deck(x)), P(x, y(x), deck(x) + 1.12), 0.07); }
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)], q = (x, h) => P(x, y(x), deck(x) + h); g.limb(BLUE, q(a, 1.2), q(b, 1.2), 0.095, 0.095, 8);
    for (const h of [0.15, 0.4, 0.65, 0.95]) s.bar(MESH, q(a, h), q(b, h), h > 0.9 || h < 0.2 ? 0.045 : 0.02);
    // Only on the walkers' side are the wires full of padlocks.
    for (let k = 0; k < (e > 0 ? locks * 4 : locks); k++) { const x = a + (b - a) * chance(), h = 0.25 + 0.65 * chance(), w = 0.05 + 0.05 * chance(); s.bar(LOCKS[Math.floor(chance() * 5)], q(x, h), q(x, h + 0.13), w * 1.4, w); }
  }
}

// The abutments of the old boulevard walls, with heavy posts beside the way in, and a way down to the map's streets.
const wallBox = (m, x0, x1, y0, y1, z0, z1) => s.box(m, (x0 + x1) / 2, -(y0 + y1) / 2, x1 - x0, y1 - y0, z0 - ZERO, z1 - ZERO);
for (const k of [-1, 1]) {
  const box = (m, a, b, ...r) => wallBox(m, min(k * a, k * b), max(k * a, k * b), ...r), low = 198.6;
  // A tall base in the bank, a step wider at the foot, that the arch pushes against.
  box(STONE, 67.5, 77, -9, 9, low, 205.9); box(STONE, 66.9, 77, -9.5, 9.5, low, 201.6); box(CAP, 66.8, 77, -9.6, 9.6, 201.6, 201.85); box(CAP, 67.3, 77, -9.2, 9.2, 205.9, 206.2); box(PAVE, 72.8, 77, -8.9, 8.9, 206.2, 206.48);
  for (const e of [-1, 1]) {
    const y = e * 6.9, side = (w) => [y - w, y + w]; box(STONE, 72.6, 76.2, ...side(1.45), 206, 207.75); box(CAP, 72.4, 76.4, ...side(1.65), 206, 206.65); box(CAP, 72.35, 76.45, ...side(1.7), 207.75, 208.1);
    for (const x of [72.6, 76.2]) { s.skin(STONE, [206, 207.75].map((z) => Array.from({ length: 16 }, (_, i) => P(k * x + 0.35 * cos((i * PI) / 8), y + 1.45 * sin((i * PI) / 8), z)))); }
    s.bar(BLUE, P(k * 72.6, e * (outer(e, k * 72.6) - 0.12), deck(72.6) + 1.2), P(k * 74.4, e * 5.5, 207.4), 0.17);
  }
  // The foot of the arch comes out of a low stone collar.
  box(STONE, 69.6, 74.6, AY - 1.15, AY + 1.15, 206.2, 206.95); box(CAP, 69.5, 74.7, AY - 1.25, AY + 1.25, 206.95, 207.1);
  // Steps to the street in Kazimierz, where the road runs close by, and a ramp in Podgórze.
  if (k < 0) { const n = 13, to = land(-81, 0) - 0.1; for (let i = 0; i < n; i++) box(i % 2 ? PAVE : CAP, 77, 77 + (n - i) * 0.32, -5.2, 5.2, to - 1, to + ((206.48 - to) * (i + 0.5)) / n); }
  else { const x1 = 86, z = min(land(x1, -5), land(x1, 0), land(x1, 5)) - 0.1, q = [[77, -5.2, 206.48], [x1, -5.2, z], [x1, 5.2, z], [77, 5.2, 206.48]]; s.quad(PAVE, ...q.map((c) => P(...c))); for (const e of [-1, 1]) { const c = [P(77, e * 5.2, 206.48), P(x1, e * 5.2, z), P(x1, e * 5.2, z - 2), P(77, e * 5.2, 200)]; s.quad(STONE, ...(e < 0 ? [...c].reverse() : c)); } }
}
// Poland's grid lies 0.64 degrees off true north here.
g.place(0, 0, TURN - 0.64);
writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers, zero at ${ZERO.toFixed(1)}`);
