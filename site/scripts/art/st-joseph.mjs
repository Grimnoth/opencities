// St. Joseph's Church on Rynek Podgórski, Kraków: a brick cross with a tall middle tower under a copper crown, two stone spires in front, and chapels with copper hats all around.
// Architect: Jan Sas-Zubrzycki. The plan, eaves, ridges and the heights of the towers follow GUGiK's open LoD2 model and OpenStreetMap. Windows, the front's stonework, the crown and colors are read by eye from photos on Wikimedia Commons.
// In meters, in a frame turned 25.5 degrees counterclockwise around the middle tower: y towards the square, and heights from the ground at the front.
//   node site/scripts/art/st-joseph.mjs st-joseph.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { ngon, sides, square } from "./gothic.mjs";
import { parts } from "./krakow-parts.mjs";

const { PI, cos, sin, abs, min, max, round, hypot } = Math, [file = "st-joseph.glb"] = process.argv.slice(2), SPOT = [567994.2, 242209.8], TURN = 25.5;
if (file === "--at") { const [lon, lat] = fromGrid(...SPOT); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const g = parts(), { s, xyz } = g, LOW = -1.2;
const BRICK = "brick #a2523b", DARK = "brick #86402e", STONE = "stone #cfcabd", OLD = "stone #b5b0a3", WHITE = "plaster #ddd5c2", TILE = "tile #ad4a2e", BLACK = "tile #5b2d22", RIDGE = "tile #9c3f28", GREEN = "copper #74ab96", SEAM = "copper #5b937f", DEEP = "copper #4c7f6e", ROOF = "copper #5a615f", RSEAM = "copper #4a504e", GLASS = "glass #3b464e", BAR = "stone #d4cfc3", DOOR = "wood #4b2f26", GOLD = "gold #cf9f3f", IRON = "metal #2b2e30";
const EAVE = 20, TOP = 29, W = 5.4;

// ————— Pieces.
const win = (f, u, w, y0, y1, { lights = 2, rise = w * 0.85, wide = 0.22, deep = 0.35, frame = STONE, teeth = 0.18, cross = 1.4 } = {}) => { const h = { u, w, y0, y1, rise }; if (frame) g.frame(frame, f, h, wide, 0.06, { teeth, sill: 0.08 }); return { ...g.hole(f, h, deep, (q, d) => g.glazing(f, q, d, { glass: GLASS, bar: BAR, lights, cross, thick: 0.09, ring: w > 1.6 })), side: frame ?? BRICK }; };
const blind = (f, u, w, y0, y1, m = WHITE, deep = 0.14) => ({ ...g.hole(f, { u, w, y0, y1, rise: w * 0.85 }, deep, (q, d) => g.pane(m, f, u - w / 2, u + w / 2, y0, y1, d)), side: BRICK });
const slit = (f, u, w, y0, y1) => blind(f, u, w, y0, y1, GLASS, 0.25);
const band = (m, f, a, b, y0, y1, d = 0.08) => g.block(m, f, a, b, y0, y1, 0, d);
/** Little arches under an eave. */
const corbels = (f, a, b, y, step = 0.62, m = BRICK) => { const n = max(1, round((b - a) / step)), k = (b - a) / n; for (let i = 0; i < n; i++) g.block(m, f, a + k * (i + 0.28), a + k * (i + 0.72), y - 0.55, y - 0.25, 0, 0.14); g.block(m, f, a, b, y - 0.26, y, 0, 0.2); };
const ends = (f) => [-f.long / 2, f.long / 2];
/** Walls around a plan, with a stone foot. `make` gives the openings of each side, and `skip` lists sides that stand inside the church. */
const room = (plan, y1, make = () => [], { skip = [], y0 = LOW, foot = true, cor = true, m = BRICK } = {}) => { const list = sides(plan); list.forEach((f, i) => { if (skip.includes(i)) return; const [a, b] = ends(f); g.wall(m, f, a, b, y0, y1, 0, make(f, i) ?? []); if (foot) { g.block(OLD, f, a - 0.1, b + 0.1, y0, 1, 0, 0.22); g.block(STONE, f, a - 0.1, b + 0.1, 1, 1.18, 0, 0.26); } if (cor) corbels(f, a, b, y1); }); return list; };
/** A copper hat in facets, swept out at its foot. */
const hat = (c, r, n, y0, y1, turn = 0, m = GREEN, seam = SEAM, r1 = 0.1) => { const st = [[r + 0.32, y0 - 0.1], [r + 0.3, y0], [r * 0.78, y0 + (y1 - y0) * 0.24], [r1, y1]]; g.lathe(m, c, n, st, turn); const at = ([q, h], i) => xyz(ngon(c, q, n, turn)[i], h + 0.03); for (let i = 0; i < n; i++) for (let j = 1; j < 3; j++) s.bar(seam, at(st[j], i), at(st[j + 1], i), 0.09); };
const tip = (c, y, m = DEEP, h = 1) => g.lathe(m, c, 6, [[0.09, y - 0.2], [0.05, y + h * 0.45], [0.16, y + h * 0.55], [0.03, y + h * 0.7], [0.02, y + h]]);
/** A stone finial at each knot along the edges of a spire. */
const knots = (m, c, n, turn, list, r) => { for (const [q, h] of list) for (const p of ngon(c, q, n, turn)) g.turned(m, ...p, [[0, h - r], [r, h], [0, h + r * 1.3]], 4); };
/** A slope of tiles with a dark zigzag under its ridge. The corners run along the eave, then back along the ridge. */
const slope = (a, b, c, d) => { g.deck(TILE, [a, b, c, d], { seam: RIDGE, pitch: 1.3, thick: 0.05 }); const P = (u, v) => { const l = a.map((q, k) => q + (d[k] - q) * v), r = b.map((q, k) => q + (c[k] - q) * v), t = l.map((q, k) => q + (r[k] - q) * u); return xyz(t, t[2] + 0.05); }, n = max(2, round(hypot(c[0] - d[0], c[1] - d[1]) / 1.7)); for (const v of [0.66, 0.93]) s.bar(BLACK, P(0.01, v), P(0.99, v), 0.13, 0.05); for (let i = 0; i < n; i++) { const e = 0.01 + (0.98 * i) / n, k = 0.98 / n; s.bar(BLACK, P(e, 0.9), P(e + k / 2, 0.72), 0.13, 0.05); s.bar(BLACK, P(e + k / 2, 0.72), P(e + k, 0.9), 0.13, 0.05); } };
/** A statue under a canopy on a stone shaft against a wall. */
const saint = (f, u, y0, tall, seed, { d = 0.32, w = 0.42, hold = "book" } = {}) => { g.block(STONE, f, u - w, u + w, y0 - 0.5, y0, 0, d + 0.34); const p = f.at(u, 0, d), c = [p[0], -p[2]]; g.figure(WHITE.replace("plaster", "stone"), c, y0, tall, (Math.atan2(-f.out[2] || f.out[1], f.out[0]) * 180) / PI, { hold, seed }); g.block(STONE, f, u - w, u + w, y0 + tall + 0.2, y0 + tall + 0.5, 0, d + 0.4); g.pinnacle(STONE, c, 0.24, y0 + tall + 0.45, 2.1); };

// ————— The cross of the nave, the arms and the choir.
const E = 19.9, V = -17.2, A = 5.1, F = 28.6, B = -14.2;
for (const e of [-1, 1]) {
  const x = e * W, f = e > 0 ? g.side([x, A], [x, F]) : g.side([x, F], [x, A]), at = [8.2, 13, 17.8, 22.6];
  g.wall(BRICK, f, f.a, f.b, LOW, EAVE, 0, at.map((y) => win(f, f.u(y), 1.9, 15.2, 19.6, { lights: 3, rise: 1.7 }))); corbels(f, f.a, f.b, EAVE);
  // Each window of the nave rises into the roof under its own gable.
  for (const y of at) { const u = f.u(y); g.slab(BRICK, f, [[u - 1.75, EAVE - 0.3], [u + 1.75, EAVE - 0.3], [u, 23]], -0.4, 0.22); for (const k of [-1, 1]) s.bar(STONE, f.at(u + k * 1.85, EAVE - 0.35, 0), f.at(u, 23.05, 0), 0.5, 0.2); const p = f.at(u, 0, 0); tip([p[0], -p[2]], 23, STONE, 1.3); g.face(STONE, f, Array.from({ length: 8 }, (_, i) => [u + 0.3 * cos((i * PI) / 4), 21.4 + 0.3 * sin((i * PI) / 4)]), 0.24); g.deck(TILE, [[x - e * 0.2, y - 1.75, EAVE + 0.1], [x - e * 0.2, y, 22.9], [x - e * 2.3, y, 22.9]], {}); g.deck(TILE, [[x - e * 0.2, y, 22.9], [x - e * 0.2, y + 1.75, EAVE + 0.1], [x - e * 2.3, y, 22.9]], {}); for (const z of [1, -1]) s.tri(TILE, ...[[x - e * 0.2, y + z * 1.75, EAVE + 0.1], [x - e * 0.2, y, 22.9], [x - e * 2.3, y, 22.9]].map((q) => xyz(q, q[2])).sort(() => 0)); }
  for (const y of [5.9, 10.6, 15.4, 20.2, 25]) g.buttress(BRICK, STONE, f, f.u(y), 0.7, 11, [[18.8, 0.6]]);
  // The arms.
  for (const [x0, x1] of [[e * W, e > 0 ? E : V]]) for (const y of [-1, 1]) { const p = [x0, y * A], q = [x1, y * A], h = e * y > 0 ? g.side(q, p) : g.side(p, q), m = (x0 + x1) / 2, us = [m - 3.4, m + 3.4].map((v) => h.u(v)); g.wall(BRICK, h, h.a, h.b, LOW, EAVE, 0, us.flatMap((u) => [-0.95, 0, 0.95].map((k) => blind(h, u + k, 0.62, 16.3, 18.3)))); corbels(h, h.a, h.b, EAVE); for (const u of us) band(BRICK, h, u - 1.5, u + 1.5, 15.9, 16.1, 0.12); for (const u of [h.a, h.b]) g.block(STONE, h, u - 0.2, u + 0.2, 17.5, 18.1, 0, 0.1); }
  // The choir.
  { const h = e > 0 ? g.side([W, B], [W, -A]) : g.side([-W, -A], [-W, B]); g.wall(BRICK, h, h.a, h.b, LOW, EAVE, 0, [-7.6, -11.6].map((y) => win(h, h.u(y), 1.3, 15.6, 18.8, { rise: 1.2 }))); corbels(h, h.a, h.b, EAVE); for (const y of [-5.8, -9.6, -13.7]) g.buttress(BRICK, STONE, h, h.u(y), 0.7, 11, [[18.6, 0.6]]); }
}
const APSE = [[-W, B], [-2.3, -17.4], [2.3, -17.4], [W, B]];
for (let i = 0; i < 3; i++) { const h = g.side(APSE[i], APSE[i + 1]); g.wall(BRICK, h, h.a, h.b, LOW, EAVE, 0, [win(h, 0, 1.3, 15.6, 18.8, { rise: 1.2 })]); corbels(h, h.a, h.b, EAVE); }
// Its roofs.
{ const o = 0.45, z = EAVE - 0.25, a = W + o, t = A + o, P = (x, y, h) => [x, y, h], x0 = V + 0.4, x1 = E - 0.4;
  slope(P(a, B, z), P(a, F, z), P(0, F, TOP), P(0, B, TOP)); slope(P(-a, F, z), P(-a, B, z), P(0, B, TOP), P(0, F, TOP)); slope(P(x0, -t, z), P(x1, -t, z), P(x1, 0, TOP), P(x0, 0, TOP)); slope(P(x1, t, z), P(x0, t, z), P(x0, 0, TOP), P(x1, 0, TOP));
  const q = [[-a, B, z], [-2.5, -17.9, z], [2.5, -17.9, z], [a, B, z]]; for (let i = 0; i < 3; i++) g.deck(TILE, [q[i], q[i + 1], [0, B, TOP]], { seam: RIDGE, pitch: 1.1, thick: 0.05 }); for (const p of q) s.bar(RIDGE, xyz(p, z + 0.06), xyz([0, B], TOP + 0.06), 0.24, 0.14); s.bar(RIDGE, xyz([0, B], TOP + 0.06), xyz([0, F], TOP + 0.06), 0.3, 0.2); s.bar(RIDGE, xyz([x0, 0], TOP + 0.06), xyz([x1, 0], TOP + 0.06), 0.3, 0.2); g.crossOn([0, B], TOP, TOP + 0.5, TOP + 2.2, { r: 0.13, along: 0, arm: 0.3, thick: 0.07, iron: IRON, gold: GOLD }); }
/** The end of an arm: tall blind lancets in a gable with a copper coping. */
for (const e of [-1, 1]) {
  const x = e > 0 ? E : V, f = e > 0 ? g.side([x, -A], [x, A]) : g.side([x, A], [x, -A]), hw = f.long / 2, rise = 10, top = EAVE + rise, roof = (u) => EAVE + rise * (1 - abs(u) / hw);
  g.wall(BRICK, f, f.a, f.b, LOW, EAVE, 0, e > 0 ? [-2, 2].map((u) => win(f, u, 1.7, 10.5, 17.8, { lights: 2 })) : []); g.slab(BRICK, f, [[-hw, EAVE], [hw, EAVE], [0, top]], -0.8, 0);
  for (const u of [-3, -1.5, 0, 1.5, 3]) { const y1 = roof(u) - 1.6, w = 0.72; g.face(WHITE, f, g.arched(u, w, EAVE + 0.2, y1, 0.6, 6), 0.03); g.frame(BRICK, f, { u, w, y0: EAVE + 0.2, y1, rise: 0.6 }, 0.14, 0.13, { teeth: 0, sill: 0.02 }); } band(STONE, f, -hw, hw, EAVE - 0.35, EAVE - 0.1, 0.14);
  for (const k of [-1, 1]) s.bar(e > 0 ? TILE : GREEN, f.at(k * (hw + 0.15), EAVE - 0.05, -0.4), f.at(0, top + 0.12, -0.4), 1.05, 0.22); for (const u of [-hw, hw]) g.buttress(BRICK, STONE, f, u * 0.96, 0.9, LOW, [[9, 1.5], [15, 1.2], [20.4, 0.9]]); const p = f.at(0, 0, -0.4); g.block(BRICK, f, -0.35, 0.35, top - 0.4, top + 0.9, -0.75, -0.05); g.pinnacle(STONE, [p[0], -p[2]], 0.22, top + 0.8, 1.9);
}
// A stair turret at the front corner of the east arm, and the chapel at the end of the west one.
{ const c = [E - 0.1, A + 0.5]; room(ngon(c, 1.35, 8), 14.6, (f, i) => (i % 2 ? [] : [slit(f, 0, 0.35, 5, 6.4), slit(f, 0, 0.35, 10.5, 11.9)])); hat(c, 1.35, 8, 14.6, 21); tip(c, 21, DEEP, 1.2); }
{ const p = [[V, -4.6], [V, 4.6], [V - 2.3, 4.4], [V - 4.8, 2.2], [V - 4.8, -2.2], [V - 2.3, -4.4]]; room(p, 14, (f, i) => (i === 1 || i === 5 ? [] : [win(f, 0, 1.5, 5, 11.6, { rise: 1.3 })]), { skip: [0] }); const o = p.map(([x, y]) => [V + (x - V) * 1.07, y * 1.07, 13.9]), t = [V, 0, 21.5], tl = [V, 2, 21], tr = [V, -2, 21]; g.deck(GREEN, [o[1], o[2], tl], { seam: SEAM }); g.deck(GREEN, [o[2], o[3], t, tl], { seam: SEAM }); g.deck(GREEN, [o[3], o[4], t], { seam: SEAM }); g.deck(GREEN, [o[4], o[5], tr, t], { seam: SEAM }); g.deck(GREEN, [o[5], o[0], tr], { seam: SEAM }); for (const [a, b] of [[o[2], tl], [o[3], t], [o[4], t], [o[5], tr]]) s.bar(DEEP, xyz(a, a[2] + 0.05), xyz(b, b[2] + 0.05), 0.14); }

// ————— The aisles: three chapels on each side under copper hats, before a flat dark roof.
for (const e of [-1, 1]) {
  const m = (q) => (e > 0 ? q : q.map(([x, y]) => [-x, y]).reverse()), plan = [[W, A], [17, A], [17.4, 7.2], [17.4, 10.6], [15.4, 12.4], [15.1, 13.2], [15.3, 16.4], [13.2, 18.6], [12.9, 19.4], [13.1, 23], [11.2, 25.2], [10.8, 26.8], [W, 26.8]], n = plan.length, q = m(plan), idx = (i) => (e > 0 ? i : n - 2 - i);
  room(q, 10.4, (f, j) => { const i = idx(j); return f.long > 2.2 ? [win(f, 0, 1.15, 3.6, 7.6, { rise: 1 })] : []; }, { skip: [idx(0), idx(11), n - 1] }); for (const f of sides(q)) if (f.long > 1.5 && abs(f.out[0]) > 0.3) band(STONE, f, -f.long / 2, -f.long / 2 + 0.5, 6, 6.5, 0.05);
  // The roof climbs from the chapels to the nave.
  const z = (x) => 10.4 + (max(0, 14 - abs(x)) / 8.6) * 3.8, P = ([x, y]) => [e * x, y, z(x)], D = (...c) => g.deck(ROOF, (e > 0 ? c : c.reverse()).map(P), { seam: RSEAM, pitch: 0.9 }); D([17.4, 5.1], [17.4, 10.8], [W, 10.8], [W, 5.1]); D([15.3, 10.8], [15.3, 17], [W, 17], [W, 10.8]); D([13.1, 17], [13.1, 23.6], [W, 23.6], [W, 17]); D([10.8, 23.6], [10.8, 26.8], [W, 26.8], [W, 23.6]);
  for (const c of [[9.9, 21.6], [12, 15.4], [14.3, 9]]) { const k = [e * c[0], c[1]]; hat(k, 2.75, 8, 10.6, 15.3); tip(k, 15.3, DEEP, 1.3); }
  for (const [p, d] of [[[17.4, 10.6], [0.8, 0.6]], [[15.35, 16.4], [0.8, 0.6]], [[13.1, 23], [0.8, 0.6]], [[17.4, 6.2], [1, 0]]]) { const [x, y] = [e * p[0], p[1]], t = [-d[1] * 0.4, e * d[0] * 0.4], f = e > 0 ? g.side([x - t[1] * 0 + d[1] * 0.4, y - 0.4 * d[0]], [x - d[1] * 0.4, y + 0.4 * d[0]]) : g.side([x + d[1] * 0.4, y + 0.4 * d[0]], [x - d[1] * 0.4, y - 0.4 * d[0]]); g.buttress(BRICK, STONE, f, 0, 0.75, LOW, [[4.6, 1.2], [9.2, 0.8]]); }
}

// ————— Rooms and chapels around the choir.
for (const e of [-1, 1]) {
  const m = (q) => (e > 0 ? q : q.map(([x, y]) => [-x, y]).reverse()), plan = [[W, -A], [W, -16.8], [11.6, -18.6], [15.2, -18.6], [18.4, -16.4], [18.4, -A]], n = plan.length, idx = (j) => (e > 0 ? j : n - 2 - j);
  room(m(plan), 10.8, (f, j) => { const i = idx(j); return i === 4 ? [-3.8, 0, 3.8].flatMap((u) => [win(f, u, 1.2, 6.6, 9.4, { rise: 1 })]) : i > 1 && f.long > 2 ? [win(f, 0, 1.2, 6.6, 9.4, { rise: 1 })] : []; }, { skip: [idx(0), idx(5), n - 1] });
  const D = (...c) => g.deck(ROOF, e > 0 ? c.map(([x, y, h]) => [x, y, h]) : c.map(([x, y, h]) => [-x, y, h]).reverse(), { seam: RSEAM, pitch: 0.9 }); D([18.7, -16.3, 10.7], [18.7, -A, 10.7], [W, -A, 14], [W, -B * -1, 14]); D([11.6, -18.8, 10.7], [15.3, -18.8, 10.7], [18.7, -16.3, 10.7], [W, B, 14]); D([5.2, -17.2, 10.7], [11.6, -18.8, 10.7], [W, B, 14]); for (const y of [-6.4, -11.4, -16.2]) { const f = e > 0 ? g.side([18.4, y - 1], [18.4, y + 1]) : g.side([-18.4, y + 1], [-18.4, y - 1]); g.buttress(BRICK, STONE, f, 0, 0.8, LOW, [[6, 1.3], [9.8, 0.9]]); }
  const c = [e * 8.2, -21.2]; room(ngon(c, 3.1, 8), 8.6, (f) => [win(f, 0, 0.95, 5.2, 7.6, { rise: 0.8 })]); hat(c, 3.1, 8, 8.8, 12); tip(c, 12, DEEP, 1);
}
{ const c = [0, -24.2]; room(ngon(c, 4.7, 8), 10.4, (f) => [win(f, 0, 1.3, 5.6, 9, { rise: 1.1 })]); hat(c, 4.7, 8, 10.6, 16.4); tip(c, 16.4, DEEP, 1.6); for (const x of [-1, 1]) g.deck(ROOF, x > 0 ? [[2.4, -20, 10.8], [5.4, -17, 10.8], [0, -17.4, 14]] : [[-5.4, -17, 10.8], [-2.4, -20, 10.8], [0, -17.4, 14]], {}); }

// ————— The front.
const Y = 29.3, FACE = g.side([W + 1.4, Y], [-W - 1.4, Y]), BIG = { u: 0, w: 6, y0: 10.8, y1: 19.2, rise: 4 };
{ const f = FACE; g.wall(BRICK, f, f.a, f.b, LOW, 20.6, 0, [{ ...g.hole(f, BIG, 0.8, (h, d) => g.glazing(f, h, d, { glass: GLASS, bar: BAR, lights: 6, cross: 1.25, thick: 0.15, ring: true })), side: STONE }]); g.frame(STONE, f, BIG, 0.62, 0.22, { teeth: 0, sill: 0.2 }); for (let i = 0; i < 6; i++) { const u = -2.5 + i; g.ribbon(BAR, f, [[u - 0.5, 10.9], [u, 11.7], [u + 0.5, 10.9]], 0.1, -0.68, -0.6); g.ribbon(BAR, f, [[u - 0.5, 11.7], [u, 10.9], [u + 0.5, 11.7]], 0.1, -0.68, -0.6); }
  // The curved hood over the great window, with a leafy tip.
  for (const e of [-1, 1]) { const line = [[3.75, 15.4], [3.65, 16.8], [3.1, 18.4], [2.2, 19.8], [1.3, 20.9], [0.62, 22.1], [0.2, 23.4], [0, 24.6]].map(([u, y]) => [e * u, y]); g.ribbon(STONE, f, line, 0.36, 0, 0.5); for (const [u, y] of line.slice(1, 7)) { const p = f.at(u + e * 0.3, y + 0.15, 0.3); g.turned(STONE, p[0], -p[2], [[0, y - 0.1], [0.2, y + 0.15], [0, y + 0.45]], 5); } g.face(WHITE, f, [[e * 0.8, 19.8], [e * 2.1, 19.8], [e * 0.45, 22]].sort((a, b) => (e > 0 ? 0 : 1)), 0.03); }
  { const p = f.at(0, 0, 0.3), c = [p[0], -p[2]]; g.turned(STONE, ...c, [[0.12, 24.2], [0.45, 24.6], [0.16, 24.9], [0.5, 25.3], [0.1, 25.7], [0.03, 26.3]], 8); }
  // The stepped gable of brick piers and white niches.
  const st = [[0, 1.25, 31.4], [1.25, 2.35, 29.6], [2.35, 3.5, 27.2], [3.5, 4.7, 24.6], [4.7, 5.9, 22.6]]; for (const [a, b, top] of st) for (const e of a ? [-1, 1] : [1]) { const p = a ? (e > 0 ? a : -b) : -b, q = a ? (e > 0 ? b : -a) : b; g.block(BRICK, f, p, q, 20.5, top, -0.9, -0.02); g.block(TILE, f, p - 0.05, q + 0.05, top, top + 0.16, -0.98, 0.1); }
  for (const [u, h] of [[0.62, 31.6], [1.8, 29.8], [2.95, 27.4], [4.1, 24.8], [5.3, 22.8]]) for (const e of [-1, 1]) { g.block(BRICK, f, e * u - 0.2, e * u + 0.2, 20.5, h + 0.4, -0.1, 0.16); g.block(STONE, f, e * u - 0.26, e * u + 0.26, h + 0.4, h + 0.55, -0.3, 0.22); const p = f.at(e * u, 0, -0.05); tip([p[0], -p[2]], h + 0.6, STONE, 1.1); }
  for (const [u, y0, y1, w] of [[0, 28.4, 30.3, 0.62], [1.2, 25.7, 28, 0.62], [2.38, 23.4, 26, 0.55]]) for (const e of u ? [-1, 1] : [1]) { g.face(WHITE, f, g.arched(e * u, w, y0, y1, w * 0.85, 6), 0.03); g.frame(STONE, f, { u: e * u, w, y0, y1, rise: w * 0.85 }, 0.12, 0.12, { teeth: 0, sill: 0.04 }); }
  for (const e of [-1, 1]) saint(f, e * 4.15, 12.4, 2.3, 3 + e, { hold: e > 0 ? "staff" : "book" });
}
// The porch: three deep arches between stone piers with saints, and a parapet.
{ const P = Y + 1.7, X = 6.7, f = g.side([X, P], [-X, P]), H = 10, doors = [-4.25, 0, 4.25];
  g.wall(BRICK, f, f.a, f.b, LOW, H, 0, doors.map((u) => { const w = u ? 2.6 : 2.9, h = { u, w, y0: 0.9, y1: 5.7, rise: 2 }; g.frame(STONE, f, h, 0.3, 0.14, { teeth: 0, sill: 0 }); return { ...g.hole(f, h, 1.6, (q, d) => { g.face(BRICK, f, g.arched(u, w, 0.9, 5.7, 2), d); g.pane(DOOR, f, u - 0.95, u + 0.95, 0.9, 4.1, d + 0.06); g.block(STONE, f, u - 1.1, u + 1.1, 4.1, 4.4, d, d + 0.12); g.block(IRON, f, u - 0.03, u + 0.03, 0.9, 4.1, d, d + 0.09); }), side: WHITE }; }));
  for (const u of doors) { for (const e of [-1, 1]) g.ribbon(STONE, f, [[1.62, 4], [1.45, 5], [0.95, 5.9], [0.42, 6.6], [0.12, 7.4], [0, 8.1]].map(([a, b]) => [u + e * a, b]), 0.2, 0.05, 0.34); const p = f.at(u, 0, 0.25); tip([p[0], -p[2]], 8, STONE, 0.9); }
  for (let i = 0; i < 22; i++) { const u = -6.05 + (i * 12.1) / 21; if (doors.some((d) => abs(u - d) < 0.35)) continue; const near = min(...doors.map((d) => abs(u - d))); g.block(STONE, f, u - 0.07, u + 0.07, near < 0.9 ? 7.5 : 6.9, 9.2, 0, 0.09); g.face(STONE, f, g.arched(u + 0.288, 0.44, 8.95, 9.3, 0.3, 4), 0.05); }
  [-6.35, -2.12, 2.12, 6.35].forEach((u, i) => { g.block(STONE, f, u - 0.5, u + 0.5, LOW, 5.1, 0, 0.55); g.block(OLD, f, u - 0.6, u + 0.6, LOW, 1.3, 0, 0.7); saint(f, u, 5.55, 1.75, i, { d: 0.35, hold: ["book", "cross", "sword", "staff"][i] }); });
  g.mould(STONE, f, f.a, f.b, [[0.05, 9.3], [0.2, 9.5], [0.42, 9.8], [0.42, H]]); g.block(STONE, f, f.a, f.b, H + 0.62, H + 0.8, -0.15, 0.25); g.block(STONE, f, f.a, f.b, H, H + 0.12, -0.15, 0.25); for (let i = 0; i < 24; i++) { const u = f.a + 0.28 + (i * (f.long - 0.56)) / 23; g.block(STONE, f, u - 0.09, u + 0.09, H + 0.1, H + 0.65, 0, 0.12); } g.deck(OLD, [[X, P, H + 0.02], [-X, P, H + 0.02], [-X, Y - 0.1, H + 0.02], [X, Y - 0.1, H + 0.02]], {});
  for (const e of [-1, 1]) { const q = e > 0 ? g.side([X, Y - 1], [X, P]) : g.side([-X, P], [-X, Y - 1]); g.wall(BRICK, q, q.a, q.b, LOW, H, 0, []); g.mould(STONE, q, q.a, q.b, [[0.05, 9.3], [0.2, 9.5], [0.42, 9.8], [0.42, H]]); }
  // Steps down to the square.
  for (let i = 0; i < 8; i++) s.box(OLD, 0, -(P - 0.5 + (2.4 + i * 0.42) / 2), 2 * (X + 1.2 + i * 0.12), 2.4 + i * 0.42 + 1, LOW, 0.9 - i * 0.17); }
// The two towers, each with a brick shaft, saints at its corners, stone gables and a stone spire.
for (const e of [-1, 1]) {
  const c = [e * 7.1, 28.9], R = 2.35, up = ngon(c, R, 8); room(ngon([e * 7.9, 28.5], 3.3, 8), 9.6, (f, i) => (f.out[1] > 0.3 || abs(f.out[0]) > 0.6 ? [slit(f, 0, 0.55, 3.2, 4.8), slit(f, 0, 0.55, 6.4, 8)] : [])); for (const f of sides(ngon([e * 7.9, 28.5], 3.3, 8))) g.mould(STONE, f, -f.long / 2, f.long / 2, [[0.05, 9.3], [0.2, 9.5], [0.34, 9.75], [0.02, 10.3]]);
  g.lathe(OLD, [e * 7.9, 28.5], 8, [[3.4, 9.7], [2.4, 10.4]], 0, false);
  sides(up).forEach((f, i) => { const [a, b] = ends(f); g.wall(BRICK, f, a, b, 9.5, 18, 0, i % 2 ? [slit(f, 0, 0.42, 11.6, 13), slit(f, 0, 0.42, 14.6, 16)] : []); g.mould(STONE, f, a, b, [[0.03, 17.4], [0.22, 17.8], [0.26, 18]]); if (i % 2 === 0) { g.block(STONE, f, -0.55, 0.55, 9.6, 11.6, 0, 0.55); saint(f, 0, 12, 2.1, i + (e > 0 ? 1 : 0), { d: 0.34, hold: ["book", "staff", "cross", "keys"][i / 2] }); for (const k of [-0.62, 0.62]) g.block(STONE, f, k - 0.09, k + 0.09, 11.6, 16.6, 0, 0.3); }
    // The brick stage with a pointed niche on each side, under a steep stone gable.
    g.wall(BRICK, f, a, b, 18, 20.6, -0.12, [blind(f, 0, 0.8, 18.4, 20.4, DARK)]); g.slab(BRICK, f, [[a, 20.5], [b, 20.5], [0, 23.2]], -0.5, -0.1); for (const k of [-1, 1]) s.bar(STONE, f.at(k * b * 1.02, 18.6, 0), f.at(0, 23.5, 0.06), 0.3, 0.24); const p = f.at(0, 0, 0); tip([p[0], -p[2]], 23.4, STONE, 1.1); });
  for (const p of ngon(c, R + 0.1, 8)) { g.lathe(STONE, p, 4, [[0.2, 17.9], [0.18, 20.2], [0.24, 20.3], [0.03, 21.8]]); tip(p, 21.7, STONE, 0.7); }
  const sp = [[R - 0.25, 20.4], [1.62, 23.4], [1.5, 24.2], [0.95, 28.6], [0.42, 32.4], [0.16, 34]]; g.lathe(OLD, c, 8, sp); knots(OLD, c, 8, 0, [[1.35, 25.4], [1.17, 26.9], [0.98, 28.4], [0.77, 29.9], [0.56, 31.4], [0.36, 32.8]], 0.17); for (const f of sides(ngon(c, 1.3, 8)).filter((_, i) => i % 2 === 0)) { g.slab(OLD, f, [[-0.3, 25.6], [0.3, 25.6], [0.3, 26.5], [0, 27.2], [-0.3, 26.5]], -0.3, 0.16); g.face(IRON, f, g.arched(0, 0.3, 25.8, 26.6, 0.25, 5), 0.18); }
  g.turned(OLD, ...c, [[0.16, 33.8], [0.42, 34.1], [0.14, 34.4], [0.3, 34.7], [0.06, 35]], 8); g.crossOn(c, 34.9, 35.1, 36.4, { r: 0.1, along: 0, arm: 0.32, thick: 0.12, iron: OLD, gold: OLD });
}

// ————— The middle tower: a pale skirt that grows out of the roofs, a brick drum with clocks, and the copper crown.
{ const c = [0, 0], PALE = "copper #c3cfc4", R = 3.9; g.lathe(PALE, c, 8, [[4.6, 22], [3.5, 27.5], [3.45, 31.8], [4.2, 33.2]], 0, false); for (const p of [0, 1, 2, 3, 4, 5, 6, 7]) for (const [a, b] of [[[4.6, 22], [3.5, 27.5]], [[3.5, 27.5], [3.45, 31.8]]]) s.bar("copper #a9b8ab", xyz(ngon(c, a[0], 8)[p], a[1]), xyz(ngon(c, b[0], 8)[p], b[1]), 0.12);
  for (const f of sides(ngon(c, 4.3, 8))) { const [a, b] = ends(f); g.block(STONE, f, a, b, 33.1, 33.4, -0.7, 0.15); g.block(STONE, f, a, b, 34.3, 34.5, -0.12, 0.08); const n = 5, k = f.long / n; for (let i = 0; i < n; i++) { g.ribbon(STONE, f, [[a + i * k, 33.45], [a + (i + 1) * k, 34.25]], 0.1, -0.1, 0); g.ribbon(STONE, f, [[a + i * k, 34.25], [a + (i + 1) * k, 33.45]], 0.1, -0.1, 0); } g.block(STONE, f, a - 0.12, a + 0.12, 33.3, 34.6, -0.15, 0.1); for (let i = 0; i < 6; i++) g.block(STONE, f, a + (i + 0.3) * (f.long / 6), a + (i + 0.7) * (f.long / 6), 32.6, 33.1, -0.6, 0); }
  sides(ngon(c, R - 0.15, 8)).forEach((f, i) => { const [a, b] = ends(f), clock = i % 2 === 0; g.wall(BRICK, f, a, b, 33.3, 42.4, 0, [slit(f, 0, 0.75, 35, 36.9), ...(clock ? [] : [slit(f, 0, 0.95, 38, 40.4)])]); g.block(STONE, f, a, b, 37.2, 37.4, 0, 0.08); corbels(f, a, b, 42, 0.5); g.mould(STONE, f, a, b, [[0.2, 41.9], [0.4, 42.2], [0.5, 42.5]]); if (clock) { const r = 0.95, y = 39.3, ring = (q) => Array.from({ length: 20 }, (_, j) => [q * cos((j * PI) / 10), y + q * sin((j * PI) / 10)]); g.face(STONE, f, ring(r + 0.14), 0.08); g.face("paint #24303c", f, ring(r), 0.1); g.face("paint #d9d4c4", f, ring(r * 0.62), 0.12); for (let j = 0; j < 12; j++) { const t = (j * PI) / 6; g.ribbon("paint #d9d4c4", f, [[r * 0.72 * cos(t), y + r * 0.72 * sin(t)], [r * 0.92 * cos(t), y + r * 0.92 * sin(t)]], 0.07, 0.1, 0.12); } g.ribbon(IRON, f, [[0, y], [-0.32, y + 0.25]], 0.09, 0.12, 0.14); g.ribbon(IRON, f, [[0, y], [0.4, y + 0.55]], 0.06, 0.12, 0.14); for (const k of [-1, 1]) g.ribbon(STONE, f, [[k * 1.05, 40.1], [k * 0.5, 40.9], [0, 41.9]], 0.12, 0, 0.12); } });
  g.lathe(GREEN, c, 8, [[R + 0.45, 42.45], [R - 0.5, 43.1], [R - 0.75, 43.6]], 0, false); g.lathe(DEEP, c, 8, [[R - 0.75, 43.5], [R - 0.1, 44.6], [R + 0.05, 44.7]], 0, false);
  sides(ngon(c, R, 8)).forEach((f) => { const [a, b] = ends(f); g.wall(GREEN, f, a, b, 44.6, 47.4, 0, [-0.72, 0.72].map((u) => slit(f, u, 0.6, 45.3, 46.9))); g.block(SEAM, f, a, b, 44.6, 44.85, 0, 0.14); for (let i = 0; i < 7; i++) g.slab(DEEP, f, [[a + (i * f.long) / 7, 44.6], [a + ((i + 1) * f.long) / 7, 44.6], [a + ((i + 0.5) * f.long) / 7, 44.2]].reverse(), -0.05, 0.1);
    g.slab(GREEN, f, [[a, 47.3], [b, 47.3], [0, 50.2]], -0.6, 0.06); g.face(GLASS, f, g.arched(0, 0.55, 47.5, 48.8, 0.45, 5), 0.08); for (const k of [-1, 1]) s.bar(SEAM, f.at(k * (b + 0.1), 47.25, 0.05), f.at(0, 50.35, 0.05), 0.2, 0.2); const p = f.at(0, 0, 0); tip([p[0], -p[2]], 50.2, DEEP, 1.2); });
  for (const p of ngon(c, R + 0.02, 8)) { g.lathe(GREEN, p, 6, [[0.32, 44.7], [0.32, 48.4], [0.44, 48.5], [0.05, 51.6]]); g.ball(p, 51.4, 52, 0.13, 52.9, { gold: GOLD, foot: 0.05, flag: 0.4 }); }
  const sp = [[R - 0.6, 47.4], [2.45, 49.6], [1.95, 52.4], [1.35, 57], [0.92, 60.2], [0.62, 62.6], [0.3, 64.8], [0.1, 66]]; g.lathe(GREEN, c, 8, sp); for (let i = 0; i < 8; i++) for (let j = 1; j < 6; j++) s.bar(SEAM, xyz(ngon(c, sp[j][0], 8)[i], sp[j][1]), xyz(ngon(c, sp[j + 1][0], 8)[i], sp[j + 1][1]), 0.12);
  // Four small lanterns halfway up, and a ring of leaves near the top.
  for (const f of sides(ngon(c, 1.55, 8)).filter((_, i) => i % 2 === 0)) { const p = f.at(0, 0, 0.1), q = [p[0], -p[2]]; g.lathe(GREEN, q, 6, [[0.12, 55.2], [0.36, 55.8], [0.36, 57.2], [0.46, 57.3], [0.05, 58.9]]); tip(q, 58.8, DEEP, 0.9); } g.lathe(DEEP, c, 8, [[0.7, 61.9], [1.05, 62.4], [1.05, 62.6], [0.6, 62.8]]); knots(DEEP, c, 8, 0, [[1.1, 62.8]], 0.2); g.crossOn(c, 65.8, 66.6, 68.5, { r: 0.28, along: 0, arm: 0.3, thick: 0.1, iron: IRON, gold: GOLD }); }

g.place(0, 0, TURN);
writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers`);
