// Exeter Cathedral: two Norman towers in place of transepts, one long roof between them, and a front with rows of statues.
//   node site/scripts/art/exeter-cathedral.mjs places/gb/exeter
// The plan is from OpenStreetMap, and every roof, wall and tower height from the Environment Agency's laser scan. u runs from the west front to the Lady Chapel, v to the north.
// Drawn after openly licensed photos on Wikimedia Commons, at likely sizes: the tracery, arcades, statues and pinnacles. The library and the bishop's palace beside it are the map's own buildings.
import { M, lathe, ngon, pinnacle, tracery } from "./college-kit.mjs";
import { church, great, hood, rose } from "./church-kit.mjs";
import { around, bays, box, mix, moved, side } from "./london-kit.mjs";
import { BEER, run } from "./exeter.mjs";

const { PI, abs } = Math, S = BEER, SHADE = "stone #75694f", LOUVRE = "slate #4f4a41";
// Middles of the bays between the buttresses, west and east of the towers.
const WEST = [-44, -38, -32, -26, -20, -14, -8.6], EAST = [9.4, 15.6, 21.6, 27.4, 32, 37.2, 42.4], PIERS = { w: [-41.2, -35.2, -29.1, -23.1, -17, -11], e: [12.7, 18.4, 24.4, 29.9, 34.3, 39.7, 45] };
const AISLE = 11.2, NAVE = 6.6, WALL = 21, RIDGE = 27.6;

/** One long wall from u0 to u1 on the north (g = 1) or south side, `v` meters from the middle. */
const long = (g, u0, u1, v) => (g > 0 ? side([u1, v], [u0, v]) : side([u0, -v], [u1, -v]));
const on = (f, g, u0, u1) => (u) => (g > 0 ? u1 - u : u - u0);

function windows(d, f, list, { w, y, h, lights, rise = w * 0.72, deep = 0.55, transom = 0 }) {
  return list.map((u) => ({ u0: u - w / 2, u1: u + w / 2, y0: y, y1: y + h, deep, arch: true, rise, fill: tracery(d, f, { lights, m: S.trim, transom, wheel: true, bar: 0.15 }) }));
}
function trimmed(d, f, holes) { for (const h of holes) { hood(d, f, (h.u0 + h.u1) / 2, h.y1, (h.u1 - h.u0) / 2, h.rise, S.trim, 0.2, 0.18); d.k.s.quad(S.trim, f.at(h.u0 - 0.15, h.y0 - 0.45, 0.25), f.at(h.u1 + 0.15, h.y0 - 0.45, 0.25), f.at(h.u1 + 0.15, h.y0, 0), f.at(h.u0 - 0.15, h.y0, 0)); } }
const crest = (d, f, a, b, y, h = 0.65) => { d.band(f, a, b, y - 0.15, y + 0.1, 0.18, S.trim); d.battlements(f, a, b, y, { h, low: 0.6, w: 1.1, gap: 0.75, m: S.wall, cap: S.trim }); };

/** A tall pier outside the aisle, with a pinnacle on it and a half arch that carries the weight of the high roof. */
function pier(d, g, u, { out, foot = 0, high = 15.5, spike = 5 }) {
  const { k } = d, w = 0.62, v0 = AISLE - 0.4, f = g > 0 ? side([u + w, v0], [u - w, v0]) : side([u - w, -v0], [u + w, -v0]);
  let y = foot - 1.5;
  for (const [z, o, next] of [[4.6, out + 0.4, out], [9.6, out, out * 0.72], [high, out * 0.72, out * 0.72]]) { k.block(S.wall, f, 0, w * 2, y, z, -0.2, o); if (next < o) k.s.quad(S.trim, f.at(-0.04, z, o + 0.04), f.at(w * 2 + 0.04, z, o + 0.04), f.at(w * 2 + 0.04, z + 0.9, next), f.at(-0.04, z + 0.9, next)); y = z; }
  d.band(f, 0, w * 2, high - 0.25, high, 0.1, S.trim, [1, 1], out * 0.72); const c = f.plan(w, out * 0.36); pinnacle(d, c, 0.58, high, spike, S.trim, 0);
  // The flying arch, in five straight pieces that bend, and a sloping top.
  const at = (v, z) => [u, g * v, z], low = 11.6, end = AISLE - 0.2 + out * 0.3, pts = Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [mix(end, NAVE - 0.1, t), low + 5.2 * Math.sin((t * PI) / 2)]; });
  for (let i = 0; i < 5; i++) { const [p, q] = [pts[i], pts[i + 1]], top = (v) => mix(high - 0.4, WALL - 1.6, (end - v) / (end - NAVE)); for (const e of [-0.32, 0.32]) { const a = [u + e, g * p[0], p[1]], b = [u + e, g * q[0], q[1]], c1 = [u + e, g * q[0], top(q[0])], d1 = [u + e, g * p[0], top(p[0])]; d.face(S.wall, [Math.sign(e), 0, 0], ...[a, b, c1, d1].map(([x, v, z]) => [x, z, -v])); } d.face(S.dark, [0, -1, 0], ...[[u - 0.32, p], [u + 0.32, p], [u + 0.32, q], [u - 0.32, q]].map(([x, r]) => [x, r[1], -g * r[0]])); }
  d.bar(S.trim, at(end, high - 0.4), at(NAVE - 0.1, WALL - 1.6), 0.42, 0.16);
}

/** A row of shallow round arches on thin shafts, as the Normans covered their towers with. */
function arcade(d, f, a, b, y0, y1, n, { glass = [], cross = false } = {}) {
  const { k } = d, step = (b - a) / n, r = step / 2 - 0.16, top = y1 - r - 0.25;
  for (let i = 0; i <= n; i++) { const u = a + step * i; k.block(S.trim, f, u - 0.13, u + 0.13, y0 + 0.2, top, 0, 0.2); k.block(S.trim, f, u - 0.2, u + 0.2, top - 0.05, top + 0.2, 0, 0.26); }
  for (let i = 0; i < n; i++) {
    const c = a + step * (i + 0.5); k.hoop(S.trim, f, [c, top + 0.1], [[r + 0.24, 0], [r + 0.24, 0.2], [r, 0.2], [r, 0.02]], 10, 0, 0.5);
    if (cross && i + 1 < n) k.hoop(S.trim, f, [c + step / 2, top + 0.1], [[r + 0.24, 0], [r + 0.24, 0.17], [r, 0.17], [r, 0.02]], 10, 0, 0.5);
    k.pane(glass.includes(i) ? LOUVRE : SHADE, f, c - r, c + r, y0 + 0.25, top + 0.1, 0.03); k.slab(glass.includes(i) ? LOUVRE : SHADE, f, Array.from({ length: 9 }, (_, j) => [c + r * Math.cos((j / 8) * PI), top + 0.1 + r * Math.sin((j / 8) * PI)]), 0, 0.03);
  }
}

function norman(d, g) {
  const { k } = d, v = g > 0 ? [11.6, 23.5] : [-23.4, -11.6], plan = box(-5.9, 5.9, ...v), top = 36, walls = around(plan);
  walls.forEach((f, i) => {
    const inner = (g > 0 && i === 0) || (g < 0 && i === 2), out = (g > 0 && i === 2) || (g < 0 && i === 0), L = f.long, holes = [];
    // The great windows that were cut into both towers later on.
    if (out) { const h = { u0: L / 2 - 2.5, u1: L / 2 + 2.5, y0: 10.2, y1: 18.6, deep: 0.8, arch: true, rise: 4, fill: tracery(d, f, { lights: 5, m: S.trim, wheel: true }) }; holes.push(h); }
    const bell = bays(1.9, L - 1.9, 3).map((u) => ({ u0: u - 0.72, u1: u + 0.72, y0: 31.6, y1: 34.3, deep: 0.6, arch: true, fill: (h, e) => k.pane(LOUVRE, f, h.u0, h.u1, h.y0, h.y1, e) }));
    k.wall(S.wall, f, 0, L, inner ? 18 : -1.5, top, 0, [...holes, ...bell]); trimmed(d, f, holes);
    for (const h of bell) k.hoop(S.trim, f, [(h.u0 + h.u1) / 2, h.y1 - 0.72], [[0.95, 0], [0.95, 0.12], [0.72, 0.12]], 10, 0, 0.5);
    const a = 1.1, b = L - 1.1;
    if (!inner) {
      for (const y of [16, 21.4, 27, 30.6]) if (!(out && y === 16)) d.band(f, 0, L, y - 0.14, y + 0.16, 0.16, S.trim, [1, 1]);
      if (!out) arcade(d, f, a, b, 16.4, 21, 7); else { arcade(d, f, a, L / 2 - 2.9, 16.4, 21, 2); arcade(d, f, L / 2 + 2.9, b, 16.4, 21, 2); d.band(f, 0, L / 2 - 2.8, 15.86, 16.16, 0.16, S.trim, [1, 0]); d.band(f, L / 2 + 2.8, L, 15.86, 16.16, 0.16, S.trim, [0, 1]); }
    }
    arcade(d, f, a, b, 21.8, 26.6, 5, { glass: [2] }); arcade(d, f, a, b, 27.3, 30.3, 10, { cross: true });
    if (!inner) for (const u of [0.55, L - 0.55]) k.block(S.wall, f, u - 0.55, u + 0.55, -1.5, 16, 0, 0.3);
    d.band(f, 0, L, 0.6, 0.85, 0.35, S.trim, [1, 1]); crest(d, f, 1.6, L - 1.6, top, 0.9);
  });
  k.lid(S.roof, plan, top - 0.1); { const m = (v[0] + v[1]) / 2, q = plan.map(([x, y]) => [x * 0.93, m + (y - m) * 0.93]); q.forEach((p, i) => { const n = q[(i + 1) % 4]; d.roof(S.roof, [...p, top], [...n, top], [0, m, top + 1.6]); }); }
  // Square turrets on the corners, each with small arches, a stone cap and a vane.
  for (const [x, y] of plan) {
    const c = [x - Math.sign(x) * 0.75, y + (y === v[0] ? 0.75 : -0.75)], r = 1.05, q = box(c[0] - r, c[0] + r, c[1] - r, c[1] + r);
    for (const f of around(q)) { k.pane(S.wall, f, 0, f.long, top - 1, 41.2, 0); for (const z of [36.8, 39, 41.1]) d.band(f, 0, f.long, z - 0.1, z + 0.12, 0.12, S.trim, [1, 1]); for (const u of [0.72, 1.4]) { k.block(SHADE, f, u - 0.2, u + 0.2, 39.4, 40.7, 0, 0.02); k.block(SHADE, f, u - 0.2, u + 0.2, 37.2, 38.6, 0, 0.02); } }
    k.square(S.trim, ...c, [[r + 0.12, 41.2], [r + 0.12, 41.45], [r * 0.75, 41.6], [r * 0.3, 43.2], [0.06, 44.4]]); d.pole(...c, 44.2, 46, "metal #6c6a5f"); d.box(M.gold, c[0], c[0] + 0.7, c[1] - 0.03, c[1] + 0.03, 45.3, 45.65);
  }
  if (g > 0) d.pole(0, 17.5, top + 1, 48.5);
}

function statues(d, f, a, b, y0, rows, tall) { const n = Math.max(1, Math.round((b - a) / 1.02)); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const u = mix(a, b, (i + 0.5) / n), z = y0 + j * tall; d.k.pane(SHADE, f, u - 0.36, u + 0.36, z + 0.1, z + tall - 0.35, 0.02); d.k.block(S.trim, f, u - 0.42, u + 0.42, z - 0.12, z + 0.1, 0, 0.45); d.figure(...f.plan(u, 0.24), z + 0.1, tall - 0.75, S.trim); d.k.block(S.trim, f, u - 0.46, u + 0.46, z + tall - 0.42, z + tall - 0.22, 0, 0.5); } for (let i = 0; i <= n; i++) { const u = mix(a, b, i / n); d.k.block(S.trim, f, u - 0.07, u + 0.07, y0, y0 + rows * tall, 0, 0.32); } }

function front(d) {
  const { k } = d, base = -48.2, f = side([base, NAVE + 0.6], [base, -NAVE - 0.6]), L = f.long, m = L / 2;
  // The wall over the screen with the great west window, and behind it the gable with a smaller window.
  const h = { u0: m - 4.2, u1: m + 4.2, y0: 7.6, y1: 19, deep: 0.9, arch: true, rise: 7, fill: tracery(d, f, { lights: 9, m: S.trim, wheel: true, bar: 0.17 }) };
  k.wall(S.wall, f, 0, L, -1.5, 21, 0, [h]); trimmed(d, f, [h]); crest(d, f, 0, L, 21, 0.6); d.box(S.wall, base + 0.01, base + 1.6, -NAVE - 0.6, NAVE + 0.6, 20, 21);
  const back = side([base + 1.7, NAVE + 0.2], [base + 1.7, -NAVE - 0.2]), c = back.long / 2;
  k.slab(S.wall, back, [[0, 20.8], [back.long, 20.8], [back.long, 22], [c, RIDGE + 1.3], [0, 22]], -0.6, 0); great(d, back, c, { w: 4.6, y: 21.4, h: 4.6, rise: 3.2, lights: 5 }, 0, S);
  for (const g of [-1, 1]) { const q = (u, z) => { const [x, y, n] = back.at(u, z, -0.3); return [x, -n, y]; }; d.bar(S.trim, q(c + (g * back.long) / 2, 22.1), q(c, RIDGE + 1.4), 0.7, 0.25); pinnacle(d, [base + 1.2, g * (NAVE + 0.9)], 0.95, 21, 6.6, S.trim); k.block(S.wall, f, m + g * (NAVE + 0.9) - 0.95, m + g * (NAVE + 0.9) + 0.95, -1.5, 21.4, -2, 0.35); }
  pinnacle(d, [base + 1.5, 0], 0.45, RIDGE + 0.8, 3.6, S.trim);
  // Walls that slope down over the ends of the aisles.
  for (const g of [-1, 1]) {
    const [a, b] = g > 0 ? [side([base, AISLE], [base, NAVE + 0.6]), 1] : [side([base, -NAVE - 0.6], [base, -AISLE]), -1], tall = a.long, hi = b > 0 ? [13.2, 18.6] : [18.6, 13.2];
    k.slab(S.wall, a, [[0, -1.5], [tall, -1.5], [tall, hi[1]], [0, hi[0]]], -1.2, 0); for (let i = 0; i < 4; i++) { const u = tall * ((i + 0.5) / 4), y = mix(...hi, (i + 0.5) / 4); d.curb(S.trim, a, u - 0.42, u + 0.42, y - 0.4, y + 0.75, -0.6, 0); if (i) k.pane(SHADE, a, u - 0.3, u + 0.3, 9.4, y - 2.6, 0.03); }
    const e = [base + 0.2, g * (AISLE + 0.4)]; lathe(d, S.wall, e, 8, [[1.15, -1.5], [1.15, 14.4]], PI / 8); lathe(d, S.trim, e, 8, [[1.15, 14.2], [1.35, 14.4], [1.35, 14.7], [1.1, 14.8]], PI / 8); for (const s of around(ngon(e, 1.15, 8, PI / 8))) d.curb(S.wall, s, 0.12, s.long - 0.12, 14.7, 15.7, -0.2, 0); pinnacle(d, e, 0.6, 14.8, 5.4, S.trim);
  }
  // The image screen: a lower wall in front, with three doors and rows of kings, saints and angels under a battlemented top.
  const [V, x0, H] = [AISLE + 0.2, -50.6, 9.2], s = side([x0, V], [x0, -V]), mid = s.long / 2, doors = [[mid, 1.5, 4.4], [mid - 7.1, 0.85, 3.4], [mid + 7.1, 0.85, 3.4]].map(([u, r, t]) => ({ u0: u - r, u1: u + r, y0: -0.05, y1: t, deep: 1, arch: true, rise: r * 1.5, fill: (q, e) => k.pane(M.door, s, q.u0, q.u1, q.y0, q.y1, e) }));
  k.wall(S.wall, s, 0, s.long, -1.5, H, 0, doors); for (const o of doors) hood(d, s, (o.u0 + o.u1) / 2, o.y1, (o.u1 - o.u0) / 2, o.rise, S.trim, 0.35, 0.4);
  for (const e of [side([base, V], [x0, V]), side([x0, -V], [base, -V])]) k.pane(S.wall, e, 0, e.long, -1.5, H, 0); d.roof(S.dark, [x0, -V, H - 0.05], [base, -V, H - 0.05], [base, V, H - 0.05], [x0, V, H - 0.05]);
  const p = [0.75, mid - 8.6, mid - 5.5, mid - 2.7, mid + 2.7, mid + 5.5, mid + 8.6, s.long - 0.75];
  for (const u of p) { k.block(S.wall, s, u - 0.5, u + 0.5, -1.5, H, 0, 0.75); d.figure(...s.plan(u, 0.95), 6.3, 1.7, S.trim); d.figure(...s.plan(u, 0.95), 3.6, 1.7, S.trim); k.block(S.trim, s, u - 0.55, u + 0.55, H - 0.2, H + 0.1, 0, 0.9); }
  for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i] + 0.6, p[i + 1] - 0.6]; if (b - a < 0.9) continue; statues(d, s, a, b, 5.1, 2, 1.95); d.band(s, a, b, 1.2, 1.45, 0.3, S.trim); if (!doors.some((o) => o.u0 < b && o.u1 > a)) statues(d, s, a, b, 1.7, 1, 3); }
  d.band(s, 0, s.long, 4.85, 5.05, 0.4, S.trim, [1, 1]); d.curb(S.trim, s, 0, s.long, H, H + 0.3, -0.35, 0.1); d.battlements(s, 0, s.long, H + 0.3, { h: 0.55, low: 0.75, w: 0.8, gap: 0.5, d0: -0.3, m: S.trim, cap: S.trim });
  // A gabled niche with Saint Peter stands over the middle door.
  k.slab(S.trim, moved(s, 0.1), [[mid - 1.1, H + 0.4], [mid + 1.1, H + 0.4], [mid, H + 3.2]], -0.4, 0); pinnacle(d, s.plan(mid, 0), 0.2, H + 2.8, 1.5, S.trim);
}

function draw(d) {
  const { k } = d;
  for (const g of [1, -1]) for (const [u0, u1, list, piers] of [[-48.2, -5.9, WEST, PIERS.w], [5.9, 46.2, EAST, PIERS.e]]) {
    const east = u0 > 0, porch = g > 0 && !east;
    // High walls of the nave and the choir.
    const f = long(g, u0, u1, NAVE), at = on(f, g, u0, u1), high = windows(d, f, list.filter((u) => !(porch && abs(u + 20) < 1)).map(at), { w: east ? 3.7 : 4.1, y: 13.2, h: 6, lights: 4 });
    k.wall(S.wall, f, 0, f.long, 9, WALL, 0, high); trimmed(d, f, high); crest(d, f, 0, f.long, WALL);
    // The aisle, its big windows and a lead roof that leans on the high wall.
    const end = east ? 58.5 : u1, a = long(g, u0, end, AISLE), on2 = on(a, g, u0, end), low = windows(d, a, [...list, ...(east ? [48, 54.6] : [])].filter((u) => !(porch && (abs(u + 20) < 1 || abs(u + 44) < 1)) && !(east && abs(u - 26.6) < 1.5)).map(on2), { w: east ? 3.4 : 4.3, y: 3.1, h: 6.6, lights: east ? 4 : 5 });
    k.wall(S.wall, a, 0, a.long, -1.5, 11.6, 0, low); trimmed(d, a, low); crest(d, a, 0, a.long, 11.6, 0.5); d.band(a, 0, a.long, 1.1, 1.4, 0.3, S.trim); d.band(a, 0, a.long, -1.5, 0.5, 0.22, S.dark);
    d.roof(S.roof, [u0 + (east ? 0 : 0.8), g * AISLE, 11.7], [east ? 46.4 : u1, g * AISLE, 11.7], [east ? 46.4 : u1, g * NAVE, 12.8], [u0 + (east ? 0 : 0.8), g * NAVE, 12.8]);
    for (const u of piers) { if (porch && u > -24 && u < -16) continue; if (east && u > 23 && u < 31) continue; pier(d, g, u, { out: east || g < 0 ? 4 : 3.2, high: east ? 14.8 : 15.6 }); }
    // Standing pinnacles on the high wall, where the arches meet it.
    for (const u of piers) pinnacle(d, [u, g * (NAVE - 0.05)], 0.34, WALL + 0.4, 2.8, S.trim);
  }
  // One roof from the west front to the great east window.
  for (const g of [-1, 1]) d.roof(S.roof, [-46.4, g * (NAVE - 0.4), 21.3], [46, g * (NAVE - 0.4), 21.3], [46, 0, RIDGE], [-46.4, 0, RIDGE]);
  for (let u = -45; u < 46; u += 1.5) for (const g of [-1, 1]) d.bar(S.roof, [u, g * (NAVE - 0.4), 21.33], [u, 0, RIDGE + 0.03], 0.1, 0.07); d.bar(S.roof, [-46.4, 0, RIDGE], [46, 0, RIDGE], 0.35, 0.22);
  // The roof that crosses it between the towers.
  for (const g of [-1, 1]) d.roof(S.roof, [g * 5.6, -11.6, 21.6], [g * 5.6, 11.6, 21.6], [0, 11.6, RIDGE], [0, -11.6, RIDGE]);
  for (const g of [-1, 1]) for (const e of [-1, 1]) { const f = side([e * 5.9, e > 0 ? 6.4 * (g > 0 ? 1 : 0) - (g > 0 ? 0 : 11.6) : g > 0 ? 11.6 : -6.4], [e * 5.9, e > 0 ? (g > 0 ? 11.6 : -6.4) : g > 0 ? 6.4 : -11.6]); k.pane(S.wall, f, 0, f.long, 9, 21.7, 0); d.curb(S.wall, f, 0, f.long, 21.6, 22.6, -0.3, 0); }
  // The east gable stands high over the lower chapels, with a wide window.
  const e = side([46.2, -NAVE], [46.2, NAVE]), m = e.long / 2, big = { u0: m - 3.9, u1: m + 3.9, y0: 13.6, y1: 22, deep: 0.8, arch: true, rise: 5.2, fill: tracery(d, e, { lights: 9, m: S.trim, wheel: true, bar: 0.16 }) };
  k.wall(S.wall, e, 0, e.long, 9, 22, 0, [big]); trimmed(d, e, [big]); k.slab(S.wall, e, [[0, 22], [e.long, 22], [m, RIDGE + 1]], -0.8, 0); for (const g of [-1, 1]) { d.bar(S.trim, [46, g * NAVE, 22.1], [46, 0, RIDGE + 1.1], 0.8, 0.25); pinnacle(d, [45.8, g * (NAVE + 0.2)], 0.9, 21.6, 6, S.trim); k.block(S.wall, e, m + g * NAVE - 0.9, m + g * NAVE + 0.9, 9, 21.8, -1.6, 0.4); } pinnacle(d, [46, 0], 0.4, RIDGE + 0.6, 3, S.trim); rose(d, moved(e, 0.02), m, 24.4, 0.9, S, 6);
  // Retrochoir and Lady Chapel.
  d.roof(S.roof, [46.2, -AISLE, 11.7], [58.4, -AISLE, 11.7], [58.4, 0, 13.2], [46.2, 0, 13.2]); d.roof(S.roof, [46.2, AISLE, 11.7], [58.4, AISLE, 11.7], [58.4, 0, 13.2], [46.2, 0, 13.2]);
  for (const g of [-1, 1]) { const f = g > 0 ? side([58.5, 6], [58.5, AISLE]) : side([58.5, -AISLE], [58.5, -6]), h = windows(d, f, [f.long / 2], { w: 3.2, y: 3.1, h: 6.6, lights: 4 }); k.wall(S.wall, f, 0, f.long, -1.5, 11.6, 0, h); trimmed(d, f, h); crest(d, f, 0, f.long, 11.6, 0.5); for (const [x, y] of [[50.6, AISLE + 1.6], [58.6, AISLE + 0.8]]) { d.box(S.wall, x - 0.62, x + 0.62, ...(g > 0 ? [AISLE - 0.2, y + 0.6] : [-y - 0.6, -AISLE + 0.2]), -1.5, 11.2); pinnacle(d, [x, g * (AISLE + 0.9)], 0.6, 11.2, 4.6, S.trim); } }
  const lady = { w: 3.4, y: 3, h: 7, lights: 4 };
  church(d, { at: [0, 0], turn: 0, z: 0 }, S, [
    { u: [58.4, 70.6], v: [-5.8, 6.2], h: [0, 12.2], ridge: 13.6, bays: 2, win: { n: lady, s: lady }, ends: { e: { w: 6.2, y: 3.2, h: 8.6, lights: 7 } }, top: "battlements", buttress: 1.4, pin: 3.6, skip: "w" },
    // Two chapels in line with the high altar, and the two at the west end and beside the south tower.
    { u: [23.1, 29.9], v: [AISLE, 19.8], h: [0, 11], ridge: 11.6, roof: "flat", bays: 1, win: { n: { w: 3.6, y: 3.2, h: 5.6, lights: 4 }, e: { w: 2.4, y: 3.2, h: 5, lights: 3 }, w: { w: 2.4, y: 3.2, h: 5, lights: 3 } }, top: "battlements", buttress: 1, pin: 3.4, skip: "s" },
    { u: [22.9, 29.9], v: [-19.9, -AISLE], h: [0, 11.6], ridge: 12, roof: "flat", bays: 1, win: { s: { w: 3.6, y: 3.2, h: 5.6, lights: 4 }, e: { w: 2.4, y: 3.2, h: 5, lights: 3 }, w: { w: 2.4, y: 3.2, h: 5, lights: 3 } }, top: "battlements", buttress: 1, pin: 3.4, skip: "n" },
    { u: [-48.2, -40.9], v: [AISLE, 16.9], h: [0, 11.6], ridge: 12, roof: "flat", bays: 1, win: { n: { w: 4.6, y: 3, h: 6.2, lights: 6 }, w: { w: 2.4, y: 3, h: 5.6, lights: 3 }, e: { w: 2, y: 3, h: 5, lights: 2 } }, top: "battlements", buttress: 0.7, plain: "we", skip: "s" },
    // The north porch, with a room over the door, and the raised bay above it.
    { u: [-23.6, -16.6], v: [AISLE, 17.4], h: [0, 11], ridge: 11.4, roof: "flat", bays: 1, top: "battlements", buttress: 0.9, skip: "s", win: { e: { w: 1.2, y: 6, h: 2, lights: 2 }, w: { w: 1.2, y: 6, h: 2, lights: 2 } } },
    { u: [-23.4, -16.8], v: [NAVE, AISLE], h: [9, 20.6], ridge: 21, roof: "flat", bays: 1, top: "battlements", skip: "s", win: { n: { w: 2.2, y: 14, h: 4.6, lights: 2 } } },
  ]);
  const p = side([-16.6, 17.4], [-23.6, 17.4]), pm = p.long / 2, door = { u0: pm - 1.3, u1: pm + 1.3, y0: 0, y1: 4.8 };
  great(d, p, pm, { w: 2.6, y: 0, h: 5, rise: 2, lights: 1, wheel: false }, 0, S); k.block(M.door, p, door.u0 + 0.25, door.u1 - 0.25, -0.2, 3.4, 0, 0.08);
  for (const g of [-1, 0, 1]) { const u = pm + g * 2.15; k.slab(S.trim, p, [[u - 0.85, 5.4], [u + 0.85, 5.4], [u, 8.4]], 0, 0.22); for (const q of [-0.35, 0.35]) k.block(M.glass, p, u + q - 0.25, u + q + 0.25, 8.6, 9.9, 0, 0.06); pinnacle(d, p.plan(u + 1.05, 0.1), 0.16, 5.2, 4, S.trim); }
  norman(d, 1); norman(d, -1); front(d);
}

run({ cathedral: { building: "w28230540", name: "Exeter Cathedral", at: [-1191.75, 613.5], turn: -7, draw, notes: "The plan is from OpenStreetMap, and the heights of the roofs, walls and towers are from the Environment Agency's laser scan. The tracery, the arcades on the towers, the statues and the pinnacles are drawn after photos, at likely sizes. The chapter house beside the south tower keeps the map's own shape." } });
