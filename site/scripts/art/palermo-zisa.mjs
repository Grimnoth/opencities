// Draws the Zisa (Castello della Zisa) in Palermo (OpenStreetMap w186187084): a plain Norman stone block with shallow blind arches on three floors,
// a tall entrance arch, a tower in the middle of both short sides, and merlons along the front.
//   node site/scripts/art/palermo-zisa.mjs .cache/palermo/zisa.glb
// Place it at 38.116774, 13.341055.
//
// Where the shapes come from:
// - Position and direction: OpenStreetMap (ODbL), checked against the regional map of the Regione Siciliana (CC BY 4.0), where the towers' roofs stand about 2 m above the main one.
// - Size: 36.36 m long and 19.60 m wide (progettostoriadellarte.it), 25.70 m high (Museum With No Frontiers, Discover Islamic Art). That height is taken here as the top of the merlons.
// - The front, the front sides of the towers and those of the roof pavilions are drawn from the three openly licensed photos listed in places/it/palermo/SOURCES.md, measured against that size.
//   Those photos show only the front. So the back, the short sides and every other side of the towers and pavilions are plain walls.
//   Estimated: the tops of the towers, and how high and deep the pavilions are.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, shape } from "./tools.mjs";
import { deepen } from "./palermo-ground.mjs";

const { PI, cos, sin, hypot, max, abs, round } = Math, s = shape(), TURN = (1.17 * PI) / 180;
const STONE = "ashlar #c0a47a", OLD = "ashlar #b0966e", TRIM = "stone #c7ad84", CAP = "stone #8f8168", SHADE = "ashlar #967d58", DARK = "stone #4a4035", BLACK = "paint #211d1a", GLASS = "glass #39434b", FRAME = "wood #5d4a38", MARBLE = "stone #d9d3c6", ORANGE = "paint #b9674a", ROSE = "paint #93423f", GREEN = "stone #7f9a7c", CREAM = "stone #cbbd93", ROOF = "stone #9d8f78";
const L = 36.36 / 2, W = 19.6 / 2, WALK = 23.9, EDGE = 24.75, TOP = 25.7, F1 = 7.9, F2 = 15.1;

// The building's own frame: x to the front (nearly east), y along the front to the north.
const at = (x, y, h) => [x * cos(TURN) - y * sin(TURN), h, -(x * sin(TURN) + y * cos(TURN))];
/** A wall seen from outside: from its left foot, how far to the right, up and out. */
const face = ([a, b], [c, d]) => { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l], plan = (x, z) => [a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z]; return { l, plan, p: (x, y, z = 0) => at(...plan(x, z), y) }; };
const box = (m, f, x0, x1, y0, y1, z0, z1) => { const r = [f.plan(x0, z1), f.plan(x1, z1), f.plan(x1, z0), f.plan(x0, z0)]; s.skin(m, [y0, y1].map((y) => r.map((p) => at(...p, y))), { base: true }); };
const turned = (m, [x, y], list, sides = 10) => s.skin(m, list.map(([h, r]) => Array.from({ length: sides }, (_, i) => { const a = ((i + 0.5) / sides) * 2 * PI; return at(x + max(r, 0.02) * cos(a), y + max(r, 0.02) * sin(a), h); })), { base: true });
/** The outline of a slightly pointed arch, counterclockwise. */
const arch = (x, w, y0, y1, n = 7) => { const h = w / 2, rise = w * 0.56, spring = y1 - rise, side = Array.from({ length: n }, (_, i) => { const t = i / n; return [h * cos((t * PI) / 2) ** 0.92, spring + rise * sin((t * PI) / 2)]; }); return [[x - h, y0], [x + h, y0], ...side.map(([a, b]) => [x + a, b]), [x, y1], ...[...side].reverse().map(([a, b]) => [x - a, b])]; };
const oblong = (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]];
/** A flat piece of wall with holes. Each hole steps back by `deep` to its own piece of wall, which can have holes too. */
const panel = (m, f, out, holes, z = 0) => {
  const v = (p) => p.map(([a, b]) => new Vector2(a, b)), inner = holes.map((h) => [...h.path].reverse()), all = [...out, ...inner.flat()];
  for (const t of ShapeUtils.triangulateShape(v(out), inner.map(v))) { let p = t.map((i) => all[i]); if ((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) < (p[2][0] - p[0][0]) * (p[1][1] - p[0][1])) p = p.reverse(); s.tri(m, ...p.map(([a, b]) => f.p(a, b, z))); }
  for (const h of holes) { const d = z - h.deep; h.path.forEach((a, i) => { const b = h.path[(i + 1) % h.path.length]; s.quad(h.edge ?? m, f.p(...a, z), f.p(...b, z), f.p(...b, d), f.p(...a, d)); }); panel(h.m ?? m, f, h.path, h.holes ?? [], d); h.more?.(d); }
};
/** A blind arch in two steps, with what stands in it. */
const blind = (x, w, y0, y1, holes = [], step = 0.38) => ({ path: arch(x, w, y0, y1), deep: 0.2, edge: SHADE, holes: [{ path: arch(x, w - 2 * step, y0 + 0.02, y1 - step), deep: 0.22, edge: SHADE, holes }] });
const pane = (f, x, w, y0, y1) => ({ path: oblong(x, w, y0, y1), deep: 0.35, m: GLASS, more: (d) => { for (const k of [-0.46, 0, 0.46]) s.bar(FRAME, f.p(x + k * w, y0, d + 0.06), f.p(x + k * w, y1, d + 0.06), 0.12, 0.1); s.bar(FRAME, f.p(x - w / 2, y1 - 0.75, d + 0.06), f.p(x + w / 2, y1 - 0.75, d + 0.06), 0.12, 0.1); } });
const slit = (x, w, y0, y1) => ({ path: arch(x, w, y0, y1, 4), deep: 0.4, m: BLACK });
const merlons = (f, n, w = 1.15) => { for (let i = 0; i < n; i++) { const x = w / 2 + ((f.l - w) * i) / (n - 1); box(OLD, f, x - w / 2, x + w / 2, EDGE, TOP - 0.18, -0.6, 0); box(CAP, f, x - w / 2 - 0.05, x + w / 2 + 0.05, TOP - 0.18, TOP, -0.65, 0.05); } };
/** The ledges between the floors, and the walk behind the parapet. */
const ledges = (f, gaps = []) => { for (const y of [F1, F2]) { let x = 0; for (const [a, b] of [...(y === F1 ? gaps : []), [f.l, f.l]]) { if (a > x) box(TRIM, f, x, a, y - 0.12, y + 0.1, -0.05, 0.1); x = b; } } };

const corners = [[W, -L], [W, L], [-W, L], [-W, -L]], [east, north, west, south] = corners.map((p, i) => face(p, corners[(i + 1) % 4]));
for (const f of [east, north, west, south]) { const a = [f.p(0, EDGE), f.p(f.l, EDGE), f.p(f.l, EDGE, -0.6), f.p(0, EDGE, -0.6)]; s.quad(CAP, ...a); s.quad(OLD, f.p(f.l, WALK, -0.6), f.p(0, WALK, -0.6), f.p(0, EDGE, -0.6), f.p(f.l, EDGE, -0.6)); }
s.quad(ROOF, at(-W, -L, WALK), at(W, -L, WALK), at(W, L, WALK), at(-W, L, WALK));

// The front. Three open arches below, four windows above, then seven blind arches.
{
  const f = east, m = f.l / 2;
  const gate = { path: arch(m, 7, 0.02, 11.5), deep: 0.35, edge: SHADE, holes: [{ path: arch(m, 5.6, 0.04, 10.7), deep: 0.5, edge: SHADE, holes: [{ path: arch(m, 4.2, 0.06, 9.9), deep: 2.2, m: DARK, holes: [{ path: arch(m, 3.4, 0.08, 5.3), deep: 1.5, m: BLACK }], more: (d) => box(TRIM, f, m - 2.1, m + 2.1, 5.6, 5.95, d, d + 0.3) }] }] };
  const door = (x) => ({ path: arch(x, 5, 0.02, 7), deep: 0.2, edge: SHADE, holes: [{ path: arch(x, 3.9, 0.04, 6.4), deep: 0.25, edge: SHADE, holes: [{ path: arch(x, 2.6, 0.06, 5.7), deep: 1.8, m: BLACK }] }] });
  const low = [-14.3, -9.8, 9.8, 14.3].map((x) => blind(m + x, 3.1, F1 + 0.2, 14.8, [pane(f, m + x, 1.65, 8.7, 11.4)])), wide = [-14.4, -9.9, 0, 9.9, 14.4].map((x) => blind(m + x, 3.7, F2 + 0.45, 23.9, [pane(f, m + x, 1.6, 16.2, 19.2)])), slim = [-5, 5].map((x) => blind(m + x, 2.9, F2 + 0.45, 23.9, [slit(m + x, 0.95, 16, 18.2)]));
  const frames = [-1, 1].map((k) => ({ path: oblong(m + k * 5.95, 3.6, F1 + 0.3, 14.7), deep: 0.08 }));
  panel(STONE, f, oblong(m, f.l, 0, EDGE), [gate, door(m - 9.6), door(m + 9.6), ...low, ...frames, ...wide, ...slim]);
  ledges(f, [[m - 3.6, m + 3.6]]); merlons(f, 19);
  // Two small columns on both sides of the entrance.
  for (const k of [-1, 1]) for (const [x, z] of [[2.45, -0.62], [3.1, -0.17]]) { const c = f.plan(m + k * x, z); turned(MARBLE, c, [[0, 0.3], [0.25, 0.3], [0.3, 0.2], [3.4, 0.18], [3.5, 0.24], [4, 0.36], [4.15, 0.36]]); }
  // The coat of arms over it: a shield between two lions, in plain masses.
  const shield = [[0, 12.5], [0.5, 12.95], [0.55, 14.1], [-0.55, 14.1], [-0.5, 12.95]].map(([a, b]) => [m + a, b]); panel(MARBLE, f, shield, [], 0.3); shield.forEach((a, i) => { const b = shield[(i + 1) % 5]; s.quad(MARBLE, f.p(...a, 0), f.p(...b, 0), f.p(...b, 0.3), f.p(...a, 0.3)); });
  for (const k of [-1, 1]) { s.bar(TRIM, f.p(m + k * 1.4, 12.7, 0.15), f.p(m + k * 0.85, 13.8, 0.15), 0.5, 0.3); s.bar(TRIM, f.p(m + k * 0.95, 13.6, 0.15), f.p(m + k * 0.75, 14.15, 0.15), 0.45, 0.35); s.bar(TRIM, f.p(m + k * 1.4, 12.8, 0.12), f.p(m + k * 1.65, 13.7, 0.12), 0.16, 0.2); }
}
// No photo that we list shows the back, so it is a plain wall.
panel(OLD, west, oblong(west.l / 2, west.l, 0, EDGE), []);
// The short sides, each with a tower that rises a little over the roof.
for (const f of [north, south]) {
  const m = f.l / 2, T = 2.3, OUT = 2.6, BELL = 27.6;
  panel(STONE, f, oblong(m, f.l, 0, EDGE), []);
  const g = face(f.plan(m - T, OUT), f.plan(m + T, OUT)), a = face(f.plan(m + T, OUT), f.plan(m + T, -1.6)), b = face(f.plan(m - T, -1.6), f.plan(m - T, OUT)), d = face(f.plan(m + T, -1.6), f.plan(m - T, -1.6)), front = f === north ? b : a;
  // The photos show only the side of a tower that looks the same way as the front, with a small opening near the top. The others are plain.
  for (const w of [g, a, b]) panel(STONE, w, oblong(w.l / 2, w.l, 0, BELL), w === front ? [{ path: arch(w.l / 2, 1.1, 25.7, 27.2, 5), deep: 0.5, m: BLACK }] : []); panel(STONE, d, oblong(d.l / 2, d.l, WALK, BELL), []);
  for (const y of [F1, F2, 25.35]) box(TRIM, front, 0, front.l, y - 0.1, y + 0.1, -0.05, 0.1); for (const w of [g, a, b, d]) box(CAP, w, -0.15, w.l + 0.15, BELL - 0.2, BELL, -0.2, 0.15);
  // The little pyramid with a stone ball on top. Its glazed tiles, green and cream in turn, are only on the side that the photos show.
  const mid = [(OUT - 1.6) / 2, OUT + 1.6], base = [[-T, mid[0] + mid[1] / 2], [T, mid[0] + mid[1] / 2], [T, mid[0] - mid[1] / 2], [-T, mid[0] - mid[1] / 2]], c = f.plan(m, mid[0]), P = (i, t) => { const [x, z] = base[i % 4]; return f.p(m + x * 0.76 * t, BELL + 2.05 * (1 - t), mid[0] + (z - mid[0]) * 0.8 * t); }, mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), N = 7;
  s.quad(CAP, ...base.map(([x, z]) => f.p(m + x, BELL, z)));
  const seen = f === north ? 3 : 1; for (let i = 0; i < 4; i++) if (i !== seen) s.tri(CREAM, P(i, 1), P(i + 1, 1), P(i, 0)); else for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) { const t0 = 1 - (j * 0.93) / N, t1 = 1 - ((j + 1) * 0.93) / N; s.quad((j + k) % 2 ? GREEN : CREAM, mix(P(i, t0), P(i + 1, t0), k / N), mix(P(i, t0), P(i + 1, t0), (k + 1) / N), mix(P(i, t1), P(i + 1, t1), (k + 1) / N), mix(P(i, t1), P(i + 1, t1), k / N)); }
  turned(CAP, c, [[BELL + 1.8, 0.32], [BELL + 2.1, 0.32], [BELL + 2.15, 0.16], [BELL + 2.35, 0.34], [BELL + 2.55, 0.38], [BELL + 2.75, 0.3], [BELL + 2.9, 0.06]]);
}
// The painted pavilions on the roof: one long one in the middle and a small one on each side. Only their front is in the photos, so the other sides are plain.
for (const [y0, y1, top] of [[-11.9, -7.2, 28], [-4.9, 4.9, 27.6], [7.2, 11.9, 28]]) {
  const small = y1 - y0 < 6, x0 = -3.4, x1 = small ? 1.6 : 2.6, r = [[x1, y0], [x1, y1], [x0, y1], [x0, y0]];
  for (let i = 0; i < 4; i++) { const f = face(r[i], r[(i + 1) % 4]), h = f.l / 2; if (i) { panel(ORANGE, f, oblong(h, f.l, WALK, top), []); continue; } panel(ORANGE, f, oblong(h, f.l, WALK, top), [{ path: arch(h, 1.7, WALK + 0.1, WALK + 3, 5), deep: 0.4, m: BLACK, edge: ORANGE }, ...(small ? [] : [-1, 1].map((k) => ({ path: oblong(h + k * f.l * 0.3, f.l * 0.26, WALK + 0.6, top - 0.8), deep: 0.06, m: ROSE })))]); box(ORANGE, f, -0.2, f.l + 0.2, top - 0.25, top, -0.2, 0.2);
    if (small) for (const x of [0.3, f.l - 0.3]) { box(ORANGE, f, x - 0.3, x + 0.3, top, top + 1.1, -0.6, 0); const k = x < h ? 1 : -1; for (const [a, b] of [[[0.3, 0.9], [0.8, 0.45]], [[0.8, 0.45], [1.3, 0.2]]]) s.bar(ORANGE, f.p(x + k * a[0], top + a[1], -0.25), f.p(x + k * b[0], top + b[1], -0.25), 0.3, 0.3); } }
  s.quad(ROOF, at(x0, y0, top), at(x1, y0, top), at(x1, y1, top), at(x0, y1, top));
}
const out = process.argv[2]; if (!out) throw new Error("Say where to write the .glb"); mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, glb(deepen(s, 1)));
