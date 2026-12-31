// Draws the Teatro Massimo Vittorio Emanuele in Palermo (OpenStreetMap w24937131): the great stairs, the portico of six Corinthian columns,
// the walls with two floors of arches between half columns, the two side rotundas, the round auditorium under its ribbed metal dome, and the stage house.
//   node site/scripts/art/palermo-teatro-massimo.mjs .cache/palermo/teatro-massimo.glb
// Place it at 38.120156, 13.357136.
//
// Where the shapes come from:
// - The outline is the gutter line of the Regione Siciliana's regional map (Carta Tecnica Regionale 1:10000, CC BY 4.0), checked against OpenStreetMap. It puts the main cornice about 20 m above the ground.
// - The dome's shell is 28.73 m across and 8.22 m high, and the bronze flower on it is 7 m tall: "Meccanica dei Materiali e delle Strutture" vol. 2 (2012), no. 2, pp. 77-93, University of Palermo (https://www.unipa.it/dipartimenti/ingegneria/riviste/meccanicadeimateriali/.content/documenti_teatromassimo/pirrotta_4.pdf).
// - Everything else is drawn from the openly licensed photos listed in places/it/palermo/SOURCES.md. None of them shows the lower walls behind the wings, so those are plain. The heights of the drum, dome, stage house and pediment are estimated by lining the outline up with those photos, to about 1.5 m.
//   Estimated too: the plan of the stage house, the number of windows along its sides, which trees partly hide, the stairs and the roofs behind the parapets.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, shape } from "./tools.mjs";
import { deepen } from "./palermo-ground.mjs";

const { PI, cos, sin, hypot, max, sqrt, round, abs } = Math, s = shape(), TURN = (27.6 * PI) / 180;
const STONE = "ashlar #c9a873", TRIM = "stone #d3b683", DARK = "stone #b79763", TILE = "brick #b9684c", GLASS = "glass #3d4650", WOOD = "wood #6b3a2c", COPPER = "copper #a3b29c", RIB = "copper #8a9c88", BAND = "paint #a9634a", BRONZE = "metal #3f4a45", RED = "paint #7c2f29", OCHRE = "paint #c08d4e", WHITE = "stone #ddd5c2", STEP = "stone #a39b8c", FLOOR = "stone #b8ad98", LEAD = "lead #8f9490";

// The theatre's own frame: u runs from the stage out to the square, v to the left of someone walking out.
const at = (u, v, y) => [u * cos(TURN) - v * sin(TURN), y, -(u * sin(TURN) + v * cos(TURN))];
const pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
const lid = (m, ring, y, down = false) => { for (const f of ShapeUtils.triangulateShape(ring.map(([a, b]) => new Vector2(a, b)), [])) { let p = f.map((i) => ring[i]); const area = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]); if (area < 0 !== down) p = p.reverse(); s.tri(m, ...p.map(([a, b]) => at(a, b, y))); } };
/** Moves every side of a counterclockwise ring outward by d. */
const grow = (ring, d) => ring.map((b, i) => {
  const a = ring.at(i - 1), c = ring[(i + 1) % ring.length], n = ([x, y], [z, w]) => { const l = hypot(z - x, w - y); return [(w - y) / l, (x - z) / l]; }, p = n(a, b), q = n(b, c), k = 1 + p[0] * q[0] + p[1] * q[1];
  return [b[0] + (d * (p[0] + q[0])) / k, b[1] + (d * (p[1] + q[1])) / k];
});
/** Runs a profile of [out, height] points around a ring: walls, plinths and cornices in one go. */
const sweep = (m, ring, profile) => { for (let i = 0; i + 1 < profile.length; i++) { const [a, y0] = profile[i], [b, y1] = profile[i + 1], lo = pairs(grow(ring, a)), hi = pairs(grow(ring, b)); lo.forEach(([p, q], k) => s.quad(m, at(...p, y0), at(...q, y0), at(...hi[k][1], y1), at(...hi[k][0], y1))); } };
/** A wall seen from outside: from its left foot, how far to the right, up and out. */
const face = ([a, b], [c, d]) => { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l]; return { l, p: (x, y, z = 0) => at(a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z, y), plan: (x, z) => [a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z] }; };
/** Stacked rings around one spot, from [height, radius] pairs. `flute` pulls every other corner in. */
const turned = (m, u, v, list, sides = 12, { flute = 0, cap = true, turn = 0 } = {}) => s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI + turn, q = max(0.02, r * (i % 2 ? 1 - flute : 1)); return at(u + q * cos(a), v + q * sin(a), y); })), { cap });
const box = (m, f, x0, x1, y0, y1, z0, z1) => { const c = (x, z) => f.plan(x, z), r = [c(x0, z1), c(x1, z1), c(x1, z0), c(x0, z0)]; s.skin(m, [y0, y1].map((y) => r.map(([a, b]) => at(a, b, y))), { base: true }); };
const quad = (m, f, x0, x1, y0, y1, z) => s.quad(m, f.p(x0, y0, z), f.p(x1, y0, z), f.p(x1, y1, z), f.p(x0, y1, z));
/** A round-headed opening on a wall, with glazing bars and a stone frame. `spring` equal to y0 makes a half circle. */
const arch = (f, x, w, y0, spring, m, { frame = 0.3, bars = 0, bar = WOOD, z = 0.08, n = 10 } = {}) => {
  const h = w / 2, P = (r, i) => [x - r * cos((i / n) * PI), spring + r * sin((i / n) * PI)];
  if (spring > y0) quad(m, f, x - h, x + h, y0, spring, z);
  for (let i = 0; i < n; i++) s.tri(m, f.p(x, spring, z), f.p(...P(h, i + 1), z), f.p(...P(h, i), z));
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [P(h, i), P(h, i + 1), P(h + frame, i + 1), P(h + frame, i)]; s.quad(TRIM, f.p(...a, 0.25), f.p(...b, 0.25), f.p(...c, 0.25), f.p(...d, 0.25)); s.quad(TRIM, f.p(...a, z), f.p(...b, z), f.p(...b, 0.25), f.p(...a, 0.25)); s.quad(TRIM, f.p(...d, 0.25), f.p(...c, 0.25), f.p(...c, 0), f.p(...d, 0)); }
  if (!bars) return;
  for (let i = 1; i < 4; i++) { const a = (i / 4) * PI; s.bar(bar, f.p(x - h * 0.4 * cos(a), spring + h * 0.4 * sin(a), z), f.p(x - h * cos(a), spring + h * sin(a), z), 0.1, 0.12); }
  s.bar(bar, f.p(x - h, spring, z), f.p(x + h, spring, z), 0.2, 0.16);
  if (spring > y0) for (let i = 0; i <= bars; i++) s.bar(bar, f.p(x - h + 0.07 + ((w - 0.14) * i) / bars, y0, z), f.p(x - h + 0.07 + ((w - 0.14) * i) / bars, spring, z), i === bars / 2 ? 0.22 : 0.12, 0.12);
};

// Heights above the ground beside the building.
const FOOT = 4.8, CAP = 15.5, BEAM = 16.9, EAVE = 20, PARAPET = 21.6, PORCH = 5.2;
/** A Corinthian column: base, fluted shaft and a capital of two rows of leaves under a square slab. */
const column = (u, v, y0, y1, r, turn = 0, sides = 24) => {
  const c = 1.45; turned(TRIM, u, v, [[y0, r * 1.38], [y0 + 0.22, r * 1.38], [y0 + 0.3, r * 1.2], [y0 + 0.5, r * 1.24], [y0 + 0.6, r]], 12);
  turned(TRIM, u, v, [[y0 + 0.6, r], [y0 + (y1 - y0) * 0.4, r * 0.97], [y1 - c, r * 0.85]], sides, { flute: 0.09, cap: false });
  turned(WHITE, u, v, [[y1 - c, r * 0.95], [y1 - c * 0.72, r * 0.98], [y1 - c * 0.6, r * 1.28], [y1 - c * 0.55, r * 0.95], [y1 - c * 0.3, r * 1.1], [y1 - c * 0.18, r * 1.5], [y1 - c * 0.13, r * 1.2]], 16, { flute: 0.16 });
  turned(WHITE, u, v, [[y1 - c * 0.13, r * 1.72], [y1, r * 1.8]], 4, { turn: PI / 4 + turn });
};
/** Half column on a tall pedestal, standing against a wall. */
const pier = (f, x) => {
  const a = face(f.plan(0, 0), f.plan(1, 0)), [u, v] = f.plan(x, 0.45), [c, d] = f.plan(1, 0), [e, g] = f.plan(0, 0);
  box(STONE, a, x - 0.95, x + 0.95, 0, FOOT - 0.35, -0.1, 1.4); box(TRIM, a, x - 1.12, x + 1.12, FOOT - 0.35, FOOT, -0.1, 1.57);
  column(u, v, FOOT, BEAM, 0.68, Math.atan2(d - g, c - e), 20);
};
/** One bay: a round-headed window over a lattice parapet, and a round-headed door or window below. */
const bay = (f, x, w) => {
  arch(f, x, w, 9.8, 13.3, GLASS, { bars: 4 }); quad(WHITE, f, x - w / 2, x + w / 2, 8.6, 9.6, 0.12); box(TRIM, f, x - w / 2 - 0.35, x + w / 2 + 0.35, 8.25, 8.55, 0, 0.3);
  for (let i = 0; i < 3; i++) for (const k of [0, 1]) { const a = x - w / 2 + (w * i) / 3; s.bar(TRIM, f.p(a, k ? 8.6 : 9.6, 0.16), f.p(a + w / 3, k ? 9.6 : 8.6, 0.16), 0.15, 0.1); }
  s.bar(TRIM, f.p(x - w / 2, 9.65, 0.16), f.p(x + w / 2, 9.65, 0.16), 0.22, 0.16);
  arch(f, x, w, 0.2, 4.6, WOOD, {}); arch(f, x, w * 0.92, 4.6, 4.6, GLASS, { bars: 1, frame: 0.05, z: 0.13 });
};
const wall = (a, b, n, { first = true, last = true, w = 2.6 } = {}) => { const f = face(a, b), m = f.l / n; for (let i = 0; i < n; i++) bay(f, (i + 0.5) * m, w); for (let i = first ? 0 : 1; i < (last ? n + 1 : n); i++) pier(f, i === 0 ? 0.75 : i === n ? f.l - 0.75 : i * m); };

// The outline, one half of it, from the entrance around to the back. The rotunda is an arc of nine bays.
const R = 14.6, RC = [3.3, 27.2], wing = 27.5, arcFrom = Math.asin((wing - RC[1]) / R), BAYS = 9;
const arc = Array.from({ length: BAYS + 1 }, (_, i) => { const a = arcFrom + ((PI - 2 * arcFrom) * i) / BAYS; return [RC[0] + R * cos(a), RC[1] + R * sin(a)]; });
const half = [[48.2, 15.8], [48.2, 34.3], [35.9, 34.3], [35.9, wing], ...arc, [-28.4, wing], [-28.4, 34.3], [-41.3, 34.3], [-41.3, 15.4], [-59.4, 15.4]], mirror = (p) => p.map(([u, v]) => [u, -v]).reverse();
const flank = [[51.8, 11], [51.8, 15.8]], WALL = [...mirror(half), ...mirror(flank), [47, -11], [47, 11], ...flank, ...half], TOP = [...mirror(half), [51.8, -15.8], [51.8, -10.4], [59.7, -10.4], [59.7, 10.4], [51.8, 10.4], [51.8, 15.8], ...half];
sweep(STONE, WALL, [[0.35, 0], [0.35, 1], [0, 1.1], [0, 7]]); sweep(TRIM, WALL, [[0, 7], [0.22, 7.05], [0.22, 7.4], [0, 7.5]]); sweep(STONE, WALL, [[0, 7.5], [0, BEAM]]);
sweep(TRIM, TOP, [[-1.4, BEAM], [0.62, BEAM], [0.62, 17.35], [0.72, 17.4], [0.72, 17.85], [0.62, 17.9], [0.62, 18.85], [0.95, 19.1], [1.35, 19.35]]); sweep(DARK, TOP, [[1.35, 19.35], [1.45, 19.5]]); sweep(TRIM, TOP, [[1.45, 19.5], [1.75, EAVE], [0.4, 20.05]]);
lid(LEAD, grow(TOP, 0.4), 20.04); lid(TRIM, grow(TOP, 0.6), BEAM + 0.02, true);
for (const [a, b] of pairs(grow(TOP, 0.62))) { const f = face(a, b), n = round(f.l / 0.85); for (let i = 0; i < n; i++) { const x = ((i + 0.5) * f.l) / n; box(TRIM, f, x - 0.19, x + 0.19, 18.8, 19.25, 0, 0.55); } }
// The parapet runs all the way round, and stops at the pediment.
for (const side of [1, -1]) { const line = [[59.7, 10.4], [51.8, 10.4], [51.8, 15.8], ...half, [-59.4, 0]].slice(1), p = (d) => { const g = grow([...line, [-20, 0], [40, 0]], d); return g.slice(0, line.length); }, o = p(0.25), i = p(-0.35); for (let k = 0; k + 1 < line.length; k++) { const Q = (m, a, b, c, d) => { const t = [a, b, c, d].map(([q, y]) => at(q[0], q[1] * side, y)); s.quad(m, ...(side > 0 ? t : t.reverse())); }; Q(STONE, [o[k], EAVE], [o[k + 1], EAVE], [o[k + 1], PARAPET], [o[k], PARAPET]); Q(TRIM, [o[k], PARAPET], [o[k + 1], PARAPET], [i[k + 1], PARAPET], [i[k], PARAPET]); Q(STONE, [i[k + 1], EAVE], [i[k], EAVE], [i[k], PARAPET], [i[k + 1], PARAPET]); } }

// The bays, on both sides.
const seg = (a, b, n, o = {}) => { wall(a, b, n, o); wall([b[0], -b[1]], [a[0], -a[1]], n, { ...o, first: o.last, last: o.first }); };
seg([48.2, 15.8], [48.2, 34.3], 3); seg([48.2, 34.3], [35.9, 34.3], 2, { first: false }); seg([35.9, wing], arc[0], 3, { w: 2.5 });
arc.slice(1).forEach((b, i) => seg(arc[i], b, 1, { w: 2.6, first: false, last: false })); arc.slice(1, -1).forEach(([u, v], i) => { const a = arcFrom + ((PI - 2 * arcFrom) * (i + 1)) / BAYS, t = [-sin(a), cos(a)]; for (const k of [1, -1]) { const f = k > 0 ? face([u - t[0], v - t[1]], [u + t[0], v + t[1]]) : face([u + t[0], -v - t[1]], [u - t[0], -v + t[1]]); pier(f, 1); } });
seg(arc.at(-1), [-28.4, wing], 3, { w: 2.5 }); seg([-28.4, 34.3], [-41.3, 34.3], 2); // Behind the wings, no photo that we list shows the walls, so they stay plain.

// The bays beside the portico: a tall window under a half circle of carving, and a round medallion.
for (const k of [1, -1]) {
  const f = k > 0 ? face([51.8, 11], [51.8, 15.8]) : face([51.8, -15.8], [51.8, -11]), x = k > 0 ? 1.7 : 3.1;
  box(TRIM, f, x - 1.05, x + 1.05, 7.7, 12.9, 0, 0.12); quad(WOOD, f, x - 0.8, x + 0.8, 8, 12.6, 0.15); quad(GLASS, f, x - 0.65, x - 0.08, 8.15, 12.45, 0.18); quad(GLASS, f, x + 0.08, x + 0.65, 8.15, 12.45, 0.18); box(TRIM, f, x - 1.2, x + 1.2, 12.9, 13.2, 0, 0.35); arch(f, x, 2.1, 13.4, 13.4, WHITE, { frame: 0.2 });
  for (let i = 0; i < 16; i++) s.tri(WHITE, f.p(x, 6.1, 0.14), f.p(x + 0.8 * cos((i / 16) * 2 * PI), 6.1 + 0.8 * sin((i / 16) * 2 * PI), 0.14), f.p(x + 0.8 * cos(((i + 1) / 16) * 2 * PI), 6.1 + 0.8 * sin(((i + 1) / 16) * 2 * PI), 0.14));
  pier(f, k > 0 ? 4.1 : 0.7);
}

// The portico: a floor, six columns in front and one more behind each corner, a red wall with two niches and a tall door.
{
  const f = face([47, -10.4], [47, 10.4]), base = [[47, -11], [51.8, -11], [60.6, -11], [60.6, 11], [51.8, 11], [47, 11]]; sweep(STONE, base, [[0, 0], [0, PORCH - 0.4], [0.15, PORCH - 0.35], [0.15, PORCH]]); lid(FLOOR, grow(base, 0.15), PORCH);
  for (const k of [1, -1]) { for (const v of [1.83, 5.48, 9.13]) column(59, k * v, PORCH, BEAM, 0.76); column(55.2, k * 9.13, PORCH, BEAM, 0.72); const g = k > 0 ? face([51.8, 10.2], [51.8, 11]) : face([51.8, -11], [51.8, -10.2]); box(TRIM, g, k > 0 ? -1.6 : 0.2, k > 0 ? 0.6 : 2.4, PORCH, BEAM, -4, 0.2); }
  quad(RED, f, 0, f.l, PORCH, BEAM, 0.05); for (const x of [4.4, f.l - 4.4]) arch(f, x, 3.5, PORCH + 0.6, 12.2, OCHRE, { frame: 0.35, z: 0.1 });
  const m = f.l / 2; box(TRIM, f, m - 2.6, m + 2.6, PORCH, 14, 0, 0.3); quad("paint #34423f", f, m - 1.9, m + 1.9, PORCH, 13.3, 0.34); box(TRIM, f, m - 3, m + 3, 14, 14.7, 0, 0.6); for (const x of [-1.9, 0, 1.9]) s.bar("paint #27312f", f.p(m + x, PORCH, 0.38), f.p(m + x, 13.3, 0.38), 0.16, 0.1); s.bar("paint #27312f", f.p(m - 1.9, 10.6, 0.38), f.p(m + 1.9, 10.6, 0.38), 0.3, 0.1);
  // The pediment, with a row of small leaves along its slopes and a scroll at both ends.
  const H = 12.1, y0 = EAVE + 0.05, y1 = 25, g = face([60.3, -H], [60.3, H]); s.tri(TRIM, g.p(0, y0, 0), g.p(2 * H, y0, 0), g.p(H, y1 + 0.4, 0)); s.tri(TRIM, g.p(2 * H, y0, -0.3), g.p(0, y0, -0.3), g.p(H, y1 + 0.4, -0.3));
  for (const k of [-1, 1]) {
    const P = (t, y, z) => g.p(H + k * H * (1 - t), y0 + (y1 - y0) * t + y, z), q = (m2, a, b, c, d) => s.quad(m2, ...(k < 0 ? [a, b, c, d] : [d, c, b, a]));
    q(TRIM, P(0, -0.1, 0.6), P(1, -0.1, 0.6), P(1, 0.35, 0.6), P(0, 0.35, 0.6)); q(TRIM, P(0, 0.35, 1.15), P(1, 0.35, 1.15), P(1, 0.75, 1.15), P(0, 0.75, 1.15)); q(TRIM, P(0, 0.35, 0.6), P(1, 0.35, 0.6), P(1, 0.35, 1.15), P(0, 0.35, 1.15)); q(TRIM, P(0, -0.1, 0), P(1, -0.1, 0), P(1, -0.1, 0.6), P(0, -0.1, 0.6)); q(TRIM, P(0, 0.75, 1.15), P(1, 0.75, 1.15), P(1, 0.75, -0.4), P(0, 0.75, -0.4));
    for (let i = 0; i < 20; i++) { const t = (i + 0.5) / 20, w = 0.4; for (const r of [0, 1]) { const c = [g.p(H + k * H * (1 - t) - w, y0 + (y1 - y0) * t + 0.72, 1), g.p(H + k * H * (1 - t) + w, y0 + (y1 - y0) * t + 0.72, 1), g.p(H + k * H * (1 - t), y0 + (y1 - y0) * t + 1.4, 1)]; s.tri(WHITE, ...(r ? c.reverse() : c)); } if (i % 2) { const x = H + k * H * (1 - t); box(TRIM, g, x - 0.16, x + 0.16, y0 + (y1 - y0) * t - 0.2, y0 + (y1 - y0) * t + 0.3, 0, 0.55); } }
    box(WHITE, g, H + k * (H - 0.45) - 0.45, H + k * (H - 0.45) + 0.45, y0, y0 + 1.5, 0.1, 1); turned(WHITE, 60.85, k * (H - 0.45), [[y0 + 1.5, 0.35], [y0 + 1.75, 0.65], [y0 + 2, 0.55], [y0 + 2.2, 0.1]], 8);
    const E = (u, v, y) => at(u, k * v, y), r = [E(61.3, H, y0 + 0.6), E(61.3, 0, y1 + 0.7), E(42, 0, y1 + 0.7), E(42, H, y0 + 0.6)]; s.quad(TILE, ...(k > 0 ? r.reverse() : r));
    const w = [E(60, H - 0.2, EAVE), E(52, H - 0.2, EAVE), E(52, H - 0.2, y0 + 0.62), E(60, H - 0.2, y0 + 0.62)]; s.quad(TRIM, ...(k > 0 ? w : w.reverse()));
  }
}
// The great stairs between two walls that carry the bronze lions.
{
  const N = 30, end = 71.4, from = 60.7; for (let i = 0; i < N; i++) { const u = from + ((end - from) * i) / N, y = PORCH - (PORCH * i) / N; s.quad(STEP, at(u, -7.9, y), at(u + 0.38, -7.9, y), at(u + 0.38, 7.9, y), at(u, 7.9, y)); s.quad(STEP, at(u + 0.357, -7.9, y - PORCH / N), at(u + 0.357, 7.9, y - PORCH / N), at(u + 0.357, 7.9, y), at(u + 0.357, -7.9, y)); }
  for (const k of [1, -1]) {
    const r = [[60.6, k * 9.5 - 1.6], [71.6, k * 9.5 - 1.6], [71.6, k * 9.5 + 1.6], [60.6, k * 9.5 + 1.6]]; sweep(STONE, r, [[0.2, 0], [0.2, 0.8], [0, 0.9], [0, 4.7]]); sweep(TRIM, r, [[0, 4.7], [0.25, 4.85], [0.25, 5.2]]); lid(TRIM, grow(r, 0.25), 5.2);
    // A lion with a figure on its back, in plain masses.
    const L = (m, u, v, y, a, b, c) => s.skin(m, [-0.9, -0.5, 0, 0.5, 0.9].map((t) => Array.from({ length: 10 }, (_, i) => at(u + a * sqrt(1 - t * t) * cos((i / 10) * 2 * PI), k * 9.5 + v + b * sqrt(1 - t * t) * sin((i / 10) * 2 * PI), y + c * t))), { base: true });
    s.skin(BRONZE, [5.2, 5.5].map((y) => [[66.6, -0.9], [71.1, -0.9], [71.1, 0.9], [66.6, 0.9]].map(([u, v]) => at(u, k * 9.5 + v, y)))); L(BRONZE, 68.7, 0, 7, 1.7, 0.62, 0.7); L(BRONZE, 70.1, 0, 7.6, 0.85, 0.75, 1); L(BRONZE, 70.7, 0, 7.8, 0.6, 0.42, 0.5); for (const [u, v] of [[67.5, 0.35], [67.3, -0.35], [70.1, 0.35], [70.4, -0.35]]) s.bar(BRONZE, at(u, k * 9.5 + v, 5.5), at(u + 0.1, k * 9.5 + v, 7), 0.32); s.bar(BRONZE, at(67.1, k * 9.5, 7.1), at(66.4, k * 9.5, 6), 0.14); L(BRONZE, 68.8, 0, 8.3, 0.4, 0.36, 0.75); L(BRONZE, 68.85, 0, 9.3, 0.22, 0.22, 0.28);
  }
}

// Tiled roofs behind the parapet. The rotundas have a low metal cone.
const hip = (m, u0, u1, v0, v1, y0, y1) => { const a = u1 - u0, b = v1 - v0, d = Math.min(a, b) / 2, P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => at(...p, y0)), A = a > b ? at(u0 + d, (v0 + v1) / 2, y1) : at((u0 + u1) / 2, v0 + d, y1), B = a > b ? at(u1 - d, (v0 + v1) / 2, y1) : at((u0 + u1) / 2, v1 - d, y1); if (a > b) { s.quad(m, P[0], P[1], B, A); s.quad(m, P[2], P[3], A, B); s.tri(m, P[1], P[2], B); s.tri(m, P[3], P[0], A); } else { s.quad(m, P[1], P[2], B, A); s.quad(m, P[3], P[0], A, B); s.tri(m, P[0], P[1], A); s.tri(m, P[2], P[3], B); } };
hip(TILE, 36.3, 47.9, -33.8, 33.8, 20.9, 25.7); hip(TILE, -59, -42.6, -15, 15, 20.9, 24.6);
for (const k of [1, -1]) { const v = (a, b) => (k > 0 ? [a, b] : [-b, -a]); hip(TILE, -40.9, -28.8, ...v(20, 33.8), 20.9, 24.2); hip(TILE, 17, 36.6, ...v(12, 27), 20.9, 23.8); hip(TILE, -41, -10.8, ...v(19, 27), 20.9, 23.4); turned(LEAD, RC[0], k * RC[1], [[20.6, R - 0.5], [22.3, 6], [22.6, 1.2], [22.9, 0.4]], 36); }

// The round auditorium, with twelve half-round windows, and the dome.
const D = 5, ringAt = (r, n = 72) => Array.from({ length: n }, (_, i) => [D + r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI)]), W = 16.2, drum = ringAt(W);
sweep(STONE, drum, [[0, 20], [0, 33]]); sweep(TRIM, drum, [[0, 33], [0.18, 33.1], [0.18, 33.5], [0, 33.6], [0, 35], [0.5, 35.4], [1, 35.7]]); sweep(DARK, drum, [[1, 35.7], [1.1, 35.8]]); sweep(TRIM, drum, [[1.1, 35.8], [1.45, 36.4], [1.45, 36.7], [0.8, 36.8]]);
for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, r = W + 0.02, c = [D + r * cos(a), r * sin(a)], t = [-sin(a) * 2.4, cos(a) * 2.4]; if (cos(a) < -0.55) continue; arch(face([c[0] - t[0], c[1] - t[1]], [c[0] + t[0], c[1] + t[1]]), 2.4, 3.4, 28.9, 28.9, GLASS, { bars: 1, frame: 0.45 }); }
pairs(ringAt(W + 0.3, 110)).forEach(([a, b]) => { const f = face(a, b); box(TRIM, f, f.l * 0.3, f.l * 0.75, 35.2, 35.75, 0, 0.55); });
// Leaf-shaped tiles stand along the edge of a tiled ring, then comes a painted step, then the ribbed shell.
sweep(COPPER, drum, [[0.85, 36.8], [-0.95, 38.5]]); pairs(ringAt(W + 0.75, 72)).forEach(([a, b]) => { const f = face(a, b); box(WHITE, f, f.l * 0.2, f.l * 0.8, 36.75, 37.5, -0.25, 0.05); s.bar(BAND, f.p(0, 37, 0), f.p(0, 38.6, -1.7), 0.24, 0.16); });
sweep(BAND, drum, [[-0.95, 38.5], [-0.95, 39.1]]); sweep(TRIM, drum, [[-0.95, 39.1], [-0.6, 39.2], [-0.6, 39.45], [-1.9, 39.5]]);
const SPAN = 28.73 / 2, RISE = 8.22, SPRING = 39.2, BALL = (SPAN ** 2 + RISE ** 2) / (2 * RISE), up = (r) => SPRING + RISE - BALL + sqrt(BALL ** 2 - r ** 2), rs = [SPAN, 13, 11, 8.5, 6, 3.5, 1.2];
s.skin(COPPER, rs.map((r) => ringAt(r, 64).map((p) => at(...p, up(r))))); for (let i = 0; i < 32; i++) { const a = (i / 32) * 2 * PI, p = (r) => at(D + r * cos(a), r * sin(a), up(r) + 0.05); for (let j = 0; j + 2 < rs.length; j++) if (i % 2 === 0 || j < 4) s.bar(RIB, p(rs[j]), p(rs[j + 1]), 0.28, 0.3); }
// The bronze flower on top: scrolls at its foot, a stem, and a wide cup of leaves.
{
  const y = SPRING + RISE; turned(BRONZE, D, 0, [[y - 0.5, 2.1], [y + 0.3, 1.9], [y + 0.6, 1], [y + 1.4, 0.75], [y + 2.6, 0.7], [y + 3.6, 0.85], [y + 4.6, 1.05], [y + 5.2, 1.5], [y + 5.6, 1.75]], 16, { flute: 0.12 }); turned(COPPER, D, 0, [[y + 5.5, 1.7], [y + 5.8, 1.5]], 16);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, p = (r, h) => at(D + r * cos(a), r * sin(a), y + h); for (const [l, w] of [[[[0.7, 1.6], [1.6, 1.4], [2.3, 0.6], [2.8, 0.15], [2.9, 0.7]], 0.4], [[[0.8, 3], [1.5, 3.4], [2.2, 4.1], [2.5, 4.8], [2.1, 5]], 0.38]]) for (let j = 0; j + 1 < l.length; j++) s.bar(BRONZE, p(...l[j]), p(...l[j + 1]), w, 0.2); }
}

// The stage house: a tall block with a deep cornice and an attic, and a roof between two gables with a half-round window each.
{
  const S = [[-42.4, -20.6], [-11.5, -20.6], [-11.5, 20.6], [-42.4, 20.6]], sides = pairs(S).map(([a, b]) => face(a, b));
  sweep(STONE, S, [[0, 20], [0, 33]]); sweep(TRIM, S, [[0, 33], [0.18, 33.1], [0.18, 33.5], [0, 33.6], [0, 35], [0.5, 35.4], [1, 35.7]]); sweep(DARK, S, [[1, 35.7], [1.1, 35.8]]); sweep(TRIM, S, [[1.1, 35.8], [1.45, 36.4], [1.45, 36.7], [0.2, 36.8]]); sweep(STONE, S, [[0.2, 36.8], [0.2, 38.8], [0, 39], [0, 41.6]]); sweep(TRIM, S, [[0, 41.6], [0.25, 41.7], [0.25, 42.1]]); lid(LEAD, grow(S, 0.25), 42.1);
  for (const f of sides) { const n = round(f.l / 0.95); for (let i = 0; i < n; i++) box(TRIM, f, ((i + 0.3) * f.l) / n, ((i + 0.75) * f.l) / n, 35.2, 35.75, 0.2, 0.95); }
  for (const [f, n] of [[sides[0], 4], [sides[2], 4]]) for (let i = 0; i < n; i++) arch(f, (f.l * (i + 0.7)) / (n + 0.4), 3.6, 28.9, 28.9, GLASS, { bars: 1, frame: 0.45 });
  const G = 17.6, F = 4.4, E = 45.2, T = 51.2, gable = [[-G, 42], [G, 42], [G, E], [F, T], [-F, T], [-G, E]], uA = -42.2, uB = -11.7;
  const cap = (u, dir) => { for (let i = 1; i + 1 < gable.length; i++) { const t = [gable[0], gable[i], gable[i + 1]].map(([v, y]) => at(u, v, y)); s.tri(STONE, ...(dir > 0 ? t : t.reverse())); } }; cap(uB, 1); cap(uA, -1);
  for (const k of [1, -1]) { const q = (m, l) => s.quad(m, ...(k > 0 ? l : l.reverse()).map((p) => at(...p))); q("metal #5d5a50", [[uB, k * G, 42], [uA, k * G, 42], [uA, k * G, E], [uB, k * G, E]]); q("metal #857c6d", [[uB + 0.9, k * (G + 0.9), E - 0.1], [uA - 0.9, k * (G + 0.9), E - 0.1], [uA - 0.9, k * F, T + 0.45], [uB + 0.9, k * F, T + 0.45]]);
    for (let i = 0; i <= 20; i++) { const u = uA + ((uB - uA) * i) / 20; s.bar(RIB, at(u, k * (G + 0.8), E), at(u, k * F, T + 0.5), 0.14, 0.16); } for (const t of [0.33, 0.66]) s.bar(RIB, at(uA - 0.8, k * (G + 0.9 - (G + 0.9 - F) * t), E - 0.1 + (T + 0.55 - E) * t), at(uB + 0.8, k * (G + 0.9 - (G + 0.9 - F) * t), E - 0.1 + (T + 0.55 - E) * t), 0.12, 0.14);
    for (const u of [uA - 0.55, uB + 0.55]) { s.bar(TRIM, at(u, k * (G + 0.8), E - 0.35), at(u, k * F, T + 0.1), 0.8, 1); s.bar(TRIM, at(u, k * F, T + 0.1), at(u, 0, T + 0.1), 0.8, 0.8); } }
  s.quad("metal #857c6d", at(uA - 0.9, -F, T + 0.45), at(uB + 0.9, -F, T + 0.45), at(uB + 0.9, F, T + 0.45), at(uA - 0.9, F, T + 0.45));
  for (const v of [-F, F]) for (let i = 0; i < 30; i++) { const u = uA + ((uB - uA) * (i + 0.5)) / 30; s.bar(RIB, at(u, v, T + 0.4), at(u, v, T + 1), 0.5, 0.15); }
  for (const f of [face([uB, -G], [uB, G]), face([uA, G], [uA, -G])]) arch(f, G, 10.4, 43.4, 43.4, GLASS, { bars: 1, frame: 0.9, n: 16 });
}
const out = process.argv[2]; if (!out) throw new Error("Say where to write the .glb"); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, glb(deepen(s, 1.1)));
