// The Nordic Museum in Stockholm, drawn in code: curved gables, eight-sided corner towers, the entrance between two towers, and the tall spire in the middle.
// The plan and the full height are from OpenStreetMap. Everything else is estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// Run with: node site/scripts/art/stockholm-nordic-museum.mjs. Run it after npm run new.
import { figure, kit, more, plan, spread, turned } from "./stockholm-kit.mjs";

const { PI, cos, sin, hypot } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-nordic-museum.mjs";
const STONE = "stone #b3947b", GRANITE = "stone #8d847b", TRIM = "stone #cfbb9d", SLATE = "metal #5a6264", LIGHT = "metal #8fa3aa", GREEN = "copper #6a9a86", BROWN = "copper #594a40", HOLE = "paint #2b2623", IRON = "metal #2f3133", GOLD = "gold #c79b45", OAK = "wood #96673a", BRONZE = "copper #4f7d6c";
const k = kit({ o: [1264.5, 328], u: [-0.5122, 0.8589], trim: TRIM, pane: "glass #5f7079", bars: "paint #6e6152" }), { s, P, front } = k, x = more(k), g = plan(k);
const BASE = -2, EAVE = 20.5, RIDGE = 38.6, W = 16.9, U0 = -63.9, U1 = 65;
const ring = (u, v, r, turn = 0.5, n = 8) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * 2 * PI; return [u + r * cos(a), v + r * sin(a)]; });

// ---- Pieces that come back
/** An open lantern: a dark core with posts round it. */
const lantern = (m, u, v, z0, z1, r, n = 8, post = 0.28) => { x.turned(HOLE, u, v, [[z0, r * 0.62], [z1, r * 0.62]], n); for (const [a, b] of ring(u, v, r, 0.5, n)) x.turned(m, a, b, [[z0, post], [z1, post]], 6); };
const spire = (u, v, z0, z1) => { s.bar(IRON, P(u, v, z0), P(u, v, z1), 0.12); x.turned(GOLD, u, v, [[z0 + (z1 - z0) * 0.45, 0.02], [z0 + (z1 - z0) * 0.45 + 0.25, 0.25], [z0 + (z1 - z0) * 0.45 + 0.5, 0.02]], 8); };
/** A front that follows a curve, standing free above the eaves, with a pale edge. */
const curved = (f, mid, half, z, m, { deep = 0.8, edge = 0.3 } = {}) => {
  const right = half.map(([t, h]) => [mid + t, h]), left = [...half].reverse().map(([t, h]) => [mid - t, h]), line = [...right, ...left];
  f.fan(m, [[mid, z], ...line], 0); const back = front2(f); back.fan(m, [[f.long - mid, z], ...half.map(([t, h]) => [f.long - mid + t, h]), ...[...half].reverse().map(([t, h]) => [f.long - mid - t, h])], deep);
  f.band(TRIM, line, edge, -deep - 0.1, 0.22);
};
const ends = new Map(), side = (a, b) => { const f = front(a, b); ends.set(f, [a, b]); return f; }, front2 = (f) => { const [a, b] = ends.get(f); return front(b, a); };
const arc = (t0, z0, t1, z1, bulge, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (PI / 2); return bulge ? [t0 + (t1 - t0) * (1 - cos(a)), z0 + (z1 - z0) * sin(a)] : [t0 + (t1 - t0) * sin(a), z0 + (z1 - z0) * (1 - cos(a))]; });
/** The plain wall: rough granite below, sandstone with pale courses above. */
const wall = (f, t0, t1, top, { foot = 5.6, courses = [6.9, 13.2] } = {}) => {
  f.panel(STONE, t0, t1, foot, top); f.slab(GRANITE, t0, t1, BASE, foot, 0, 0.35); f.slab(TRIM, t0, t1, foot, foot + 0.4, 0, 0.45);
  for (const z of courses) if (z < top - 1) f.slab(TRIM, t0, t1, z, z + 0.28, 0, 0.16);
};
/** Two or three tall windows side by side with a shared sill. */
const group = (f, t, n, w, z0, z1, out = 0) => { const gap = w + 0.4, all = n * gap; f.slab(TRIM, t - all / 2 - 0.2, t + all / 2 + 0.2, z0 - 0.35, z1 + 0.4, out, out + 0.18); for (const q of spread(n, t - all / 2, t + all / 2)) { f.panel("glass #5f7079", q - w / 2, q + w / 2, z0, z1, out + 0.22); f.panel("paint #6e6152", q - w / 2, q + w / 2, z0 + (z1 - z0) * 0.64, z0 + (z1 - z0) * 0.64 + 0.14, out + 0.26); f.panel("paint #6e6152", q - 0.05, q + 0.05, z0, z1, out + 0.25); } f.slab(TRIM, t - all / 2 - 0.4, t + all / 2 + 0.4, z1 + 0.4, z1 + 0.75, out, out + 0.45); };

// ---- The two long halves on both sides
const halves = [[U0 + 3.4, -13], [13.7, U1 - 3.4]];
for (const v of [-W, W]) for (const [a, b] of halves) {
  const f = v < 0 ? side([a, v], [b, v]) : side([b, v], [a, v]), L = f.long, n = 8, bay = L / n; wall(f, 0, L, EAVE);
  for (let i = 0; i <= n; i++) { const t = Math.min(L - 0.75, Math.max(0.75, i * bay)); f.slab(GRANITE, t - 0.9, t + 0.9, BASE, 7, 0.35, 1.7); f.slab(STONE, t - 0.7, t + 0.7, 7, 15.6, 0, 1.2); f.slab(TRIM, t - 0.8, t + 0.8, 15.6, 16.1, 0, 1.35); f.slab(STONE, t - 0.5, t + 0.5, 16.1, EAVE - 0.9, 0, 0.55); }
  for (let i = 0; i < n; i++) { const t = (i + 0.5) * bay; group(f, t, 2, 1.15, 1.2, 3.6, 0.35); group(f, t, 2, 1.35, 7.9, 12.2); group(f, t, 2, 1.35, 14.3, 18.4); }
  f.slab(TRIM, 0, L, EAVE - 0.9, EAVE - 0.45, 0, 0.7); f.slab(TRIM, 0, L, EAVE - 0.45, EAVE, 0, 1.05);
  // Four small curved gables stand on the wall, each with its own roof running back into the big one.
  for (const t of spread(4, 0, L)) {
    const h = 2.5, z = EAVE, half = [[h, z], [h, z + 3.2], ...arc(h, z + 3.2, 1.35, z + 5.2, false, 5), ...arc(1.35, z + 5.4, 0, z + 6.7, true, 5)]; curved(f, t, half, z, STONE, { deep: 0.6, edge: 0.2 });
    group(f, t, 2, 0.95, z + 0.9, z + 3); x.disc(f, HOLE, t, z + 4.6, 0.45, 0.1); f.lathe(TRIM, t, 0, [[z + 6.7, 0.25], [z + 7.1, 0.35], [z + 7.5, 0.1]], 6);
    const top = z + 5, back = (q) => -((q - EAVE) / (RIDGE - EAVE)) * W; // How far in the big roof reaches the height q.
    for (const q of [-1, 1]) { const e = t + q * (h - 0.15), a1 = f.at(e, z, -0.6), b1 = f.at(e, z + 2.9, -0.6), c1 = f.at(e, z + 2.9, back(z + 2.9)), rid = f.at(t, top, -0.6), far = f.at(t, top, back(top)); if (q < 0) { s.tri(STONE, a1, b1, c1); s.quad(SLATE, b1, rid, far, c1); } else { s.tri(STONE, a1, c1, b1); s.quad(SLATE, b1, c1, far, rid); } }
  }
}
// The big roof with its long skylight.
for (const [a, b] of [[U0 + 0.5, U1 - 0.5]]) {
  const e = W + 0.9, z = EAVE - 0.02; s.quad(SLATE, P(a, -e, z), P(b, -e, z), P(b, 0, RIDGE), P(a, 0, RIDGE)); s.quad(SLATE, P(b, e, z), P(a, e, z), P(a, 0, RIDGE), P(b, 0, RIDGE));
  const at = (v, h = 0) => RIDGE - (Math.abs(v) / e) * (RIDGE - z) + h;
  for (const q of [-1, 1]) for (const [c, d] of [[a + 2, -11], [12, b - 2]]) { const n = 14, l = [[c, q * 1], [d, q * 1], [d, q * 5.6], [c, q * 5.6]].map(([u, v]) => P(u, v, at(v, 0.18))); s.quad(LIGHT, ...(q < 0 ? [l[3], l[2], l[1], l[0]] : l)); for (let i = 0; i <= n; i++) { const u = c + ((d - c) * i) / n; s.bar("metal #454c4e", P(u, q * 1, at(1, 0.2)), P(u, q * 5.6, at(5.6, 0.2)), 0.16, 0.12); } s.bar("metal #454c4e", P(c, q * 5.6, at(5.6, 0.2)), P(d, q * 5.6, at(5.6, 0.2)), 0.2, 0.2); }
  s.bar("copper #6f8f82", P(a, 0, RIDGE + 0.05), P(b, 0, RIDGE + 0.05), 0.5, 0.35);
}

// ---- The two ends: a tall curved gable, a corner tower on each side and a low half-round hall in front
for (const e of [-1, 1]) {
  const u = e < 0 ? U0 : U1, f = e < 0 ? side([u, W], [u, -W]) : side([u, -W], [u, W]), L = f.long, m = L / 2; wall(f, 0, L, EAVE + 0.02, { courses: [6.9, 13.2, 17.5] });
  const half = [[W, EAVE], ...arc(W, EAVE + 1.5, 10.6, 29.2, true, 8), [10.6, 30.2], [9.6, 30.4], ...arc(9.6, 30.4, 6.4, 35, false, 6), [6.4, 35.6], ...arc(6.2, 35.6, 3.9, 38.4, false, 5), [3.9, 39], ...arc(3.7, 39, 0, 42, true, 6)]; curved(f, m, half, EAVE, STONE, { deep: 0.9, edge: 0.32 });
  for (const [z, w] of [[EAVE, W - 0.2], [25.4, 14.6], [29.2, 10.6], [35.2, 6.4], [38.9, 3.9]]) f.slab(TRIM, m - w, m + w, z, z + 0.4, 0, 0.25); for (const q of [-10.2, 10.2]) f.slab(TRIM, m + q - 0.35, m + q + 0.35, EAVE + 0.4, 29.2, 0, 0.18);
  for (const q of [-3.2, 3.2]) { x.disc(f, TRIM, m + q, 32.4, 0.95, 0.12); x.disc(f, STONE, m + q, 32.4, 0.6, 0.16); } for (const q of [-10.4, 10.4, -6.3, 6.3]) f.lathe(TRIM, m + q, -0.4, [[Math.abs(q) > 9 ? 30.2 : 35.5, 0.4], [Math.abs(q) > 9 ? 31.6 : 36.6, 0.4], [Math.abs(q) > 9 ? 33.4 : 38, 0.04]], 4);
  f.arch(HOLE, m, 5.4, 39.4, 41.2, 0.1); for (let i = -2; i < 3; i++) f.slab(TRIM, m + i - 0.12, m + i + 0.12, 39.4, 41 - Math.abs(i) * 0.4, 0.1, 0.2); figure(f, m, -0.4, 42.2, 2.7, BRONZE);
  // The museum's name in gold on the stone.
  { const word = "NORDISKA MUSEET", h = 1.25, w = 0.8, step = 1.22, A = { N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], O: [[0, 0.2, 0, 0.8], [0, 0.8, 0.3, 1], [0.3, 1, 0.7, 1], [0.7, 1, 1, 0.8], [1, 0.8, 1, 0.2], [1, 0.2, 0.7, 0], [0.7, 0, 0.3, 0], [0.3, 0, 0, 0.2]], R: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0.9, 1, 0.9, 0.52], [0.9, 0.52, 0, 0.52], [0.4, 0.5, 1, 0]], D: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 1, 0.7], [1, 0.7, 1, 0.3], [1, 0.3, 0.6, 0], [0.6, 0, 0, 0]], I: [[0.5, 0, 0.5, 1]], S: [[1, 0.9, 0.2, 1], [0.2, 1, 0, 0.7], [0, 0.7, 1, 0.35], [1, 0.35, 0.8, 0], [0.8, 0, 0, 0.1]], K: [[0, 0, 0, 1], [1, 1, 0, 0.45], [0.2, 0.55, 1, 0]], A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.35, 0.8, 0.35]], M: [[0, 0, 0, 1], [0, 1, 0.5, 0.3], [0.5, 0.3, 1, 1], [1, 1, 1, 0]], U: [[0, 1, 0, 0.2], [0, 0.2, 0.3, 0], [0.3, 0, 0.7, 0], [0.7, 0, 1, 0.2], [1, 0.2, 1, 1]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5], [0, 0, 1, 0]], T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]] };
    [...word].forEach((c, i) => { const t = m + (i - (word.length - 1) / 2) * step - w / 2; for (const [a, b, d, z] of A[c] ?? []) s.bar(GOLD, f.at(t + a * w, 27 + b * h, 0.2), f.at(t + d * w, 27 + z * h, 0.2), 0.16, 0.12); }); }
  // The half-round hall.
  const c = u - e * 0.4, hall = turned([[c, -8.6], [c + e * 9.2, -8.6], [c + e * 13, -4.4], [c + e * 13, 4.4], [c + e * 9.2, 8.6], [c, 8.6]]);
  g.sides(hall, (q, i) => { const p = hall[i], r = hall[(i + 1) % hall.length]; if (Math.abs(p[0] - c) < 0.1 && Math.abs(r[0] - c) < 0.1) return; wall(q, 0, q.long, 14); for (const t of spread(q.long > 8 ? 2 : 1, 0.6, q.long - 0.6)) { q.arch(TRIM, t, 3.1, 7.3, 12.8, 0.1); q.arch("glass #5f7079", t, 2.5, 7.7, 12.4, 0.16); q.panel("paint #6e6152", t - 0.06, t + 0.06, 7.7, 12.3, 0.2); q.panel("paint #6e6152", t - 1.25, t + 1.25, 10.6, 10.75, 0.2); group(q, t, 1, 1.3, 1.6, 3.7, 0.35); } q.slab(TRIM, -0.2, q.long + 0.2, 13.5, 14, 0, 0.5); });
  s.skin(SLATE, [[14, -0.6], [18.4, 2.6], [24, 6.6]].map(([z, d]) => { const r = turned([[c, -8.6 + d], [c + e * (9.2 - d * 0.5), -8.6 + d], [c + e * (13 - d), -4.4 + d * 0.5], [c + e * (13 - d), 4.4 - d * 0.5], [c + e * (9.2 - d * 0.5), 8.6 - d], [c, 8.6 - d]]); return r.map((p) => P(...p, z)); }));
  { const q = e < 0 ? side([c - 12.2, 1.9], [c - 12.2, -1.9]) : side([c + 12.2, -1.9], [c + 12.2, 1.9]), t = q.long / 2; q.box(STONE, t, 3.8, 14, 17.6, -3.4, 0); curved(q, t, [[1.9, 17.6], ...arc(1.9, 17.8, 1.1, 19, false, 4), ...arc(1, 19.1, 0, 20.1, true, 4)], 17.6, STONE, { deep: 0.6, edge: 0.18 }); group(q, t, 2, 0.95, 14.9, 16.9); }
}
// The four corner towers. Two have green copper, two have brown.
for (const [u, v, m] of [[-62.2, 15.4, GREEN], [-62.5, -15, BROWN], [63, 14.5, BROWN], [63.4, -16, GREEN]]) {
  const r = 4.5, o = ring(u, v, r); g.sides(o, (f) => { const L = f.long, t = L / 2; wall(f, 0, L, 22.6, { courses: [6.9, 13.2, 17.4] }); f.small(t, 9, 11.4, 0.9); f.small(t, 1.8, 3.6, 0.9, 0.35); group(f, t, 2, 0.95, 18.6, 21); f.slab(TRIM, -0.2, L + 0.2, 22, 22.6, 0, 0.5); });
  x.turned(m, u, v, [[22.6, r + 0.55], [23.1, r + 0.4], [25, r - 0.35], [26.4, r - 1.5], [27, r - 2.1], [27.2, r - 2.1]]); lantern(m, u, v, 27.2, 29.2, 1.95);
  x.turned(m, u, v, [[29.2, 2.7], [29.6, 2.5], [30.1, 1.7], [30.6, 1.9], [31.4, 2.05], [32.3, 1.6], [32.9, 0.95], [33.2, 1.1], [33.4, 0.9], [37.6, 0.1]]); spire(u, v, 37.4, 40.6);
}

// ---- The entrance side, toward the road
const gate = side([-5.2, -23.3], [6.4, -23.3]);
{
  const f = gate, L = f.long, m = L / 2, top = 29.5; wall(f, 0, L, top, { courses: [] });
  curved(f, m, [[L / 2, top], [L / 2, top + 0.8], ...arc(L / 2, top + 0.8, 3.9, 33, false, 6), [3.9, 33.8], [3.2, 33.8], ...arc(3.1, 33.8, 0, 35.8, true, 6)], top, STONE, { deep: 0.9, edge: 0.3 }); f.slab(TRIM, 0, L, top - 0.3, top + 0.2, 0, 0.35); f.slab(TRIM, m - 3.8, m + 3.8, 33, 33.4, 0, 0.3); x.disc(f, TRIM, m, 31.4, 1, 0.12); x.disc(f, BRONZE, m, 31.4, 0.72, 0.2);
  // The great arched window in many panes.
  f.arch(TRIM, m, 9, 17.4, 27.9, 0.2, 16); f.arch("glass #63757e", m, 7.7, 18, 27.2, 0.28, 16); for (const q of [-2.55, -1.3, 0, 1.3, 2.55]) f.slab(TRIM, m + q - 0.14, m + q + 0.14, 18, Math.abs(q) > 2 ? 25.9 : Math.abs(q) > 1 ? 26.8 : 27.1, 0.28, 0.42); for (const z of [21, 23.4]) f.slab(TRIM, m - 3.85, m + 3.85, z, z + 0.22, 0.28, 0.4);
  f.railing(m - 4.6, m + 4.6, 16.4, 1, [], { out: 0.5 }); f.slab(TRIM, m - 4.7, m + 4.7, 16, 16.4, 0, 0.9); group(f, m, 4, 1.25, 12.9, 15.2);
  // The portal: an oak door under an arch, two pairs of columns, and a gable full of figures.
  f.slab(TRIM, m - 5.4, m - 2.4, BASE, 8.4, 0.35, 0.9); f.slab(TRIM, m + 2.4, m + 5.4, BASE, 8.4, 0.35, 0.9); f.slab(TRIM, m - 5.4, m + 5.4, 8.4, 10.1, 0, 1.6); f.arch(TRIM, m, 5.4, 1, 8.38, 0.92, 14); f.arch(OAK, m, 4.4, 1, 7.8, 0.98, 14); s.bar(HOLE, f.at(m, 1, 1), f.at(m, 7.7, 1), 0.1, 0.05); for (const z of [2.2, 3.8, 5.4]) for (const q of [-1.2, 1.2]) f.panel("wood #6f4a28", m + q - 0.7, m + q + 0.7, z, z + 0.9, 1.02);
  for (const q of [-4.9, -3.6, 3.6, 4.9]) f.lathe("stone #bdb4a6", m + q, 1.25, [[1, 0.42], [2.2, 0.42], [2.25, 0.32], [7.5, 0.28], [7.6, 0.4], [8.4, 0.46]], 10);
  x.gable(f, TRIM, m - 5.7, m + 5.7, 10.1, 13.6, 0.25, 1.9); f.fan(STONE, [[m - 4, 10.5], [m + 4, 10.5], [m, 12.95]], 1.94); for (const [q, h] of [[-2.2, 1], [-1.1, 1.4], [0, 2], [1.1, 1.4], [2.2, 1]]) figure(f, m + q, 2, 10.5, h, "stone #d8cdb9");
  for (const q of [-5.2, 5.2]) { f.box(TRIM, m + q, 1.1, 10.1, 11.6, 0.2, 1.7); figure(f, m + q, 1, 11.7, 1.8, "stone #d8cdb9"); f.box(TRIM, m + q, 1.2, 13.7, 14.2, 0.2, 1.7); f.lathe(TRIM, m + q, 0.95, [[14.2, 0.5], [15.6, 0.04]], 4); for (const o of [-0.45, 0.45]) f.lathe(TRIM, m + q + o, 1.5, [[11.6, 0.1], [13.7, 0.1]], 5); }
  for (let i = 0; i < 6; i++) f.slab(GRANITE, m - 5.6 - i * 0.35, m + 5.6 + i * 0.35, BASE, 1 - i * 0.2, 0.9, 2.2 + i * 0.4);
}
// Behind the entrance the roof runs back to the middle.
{ const a = -5.2, b = 6.4, z = 29.5, mid = 0.6, top = 33.6; s.quad(SLATE, P(a, -22.5, z), P(mid, -22.5, top), P(mid, 0, top), P(a, 0, z)); s.quad(SLATE, P(mid, -22.5, top), P(b, -22.5, z), P(b, 0, z), P(mid, 0, top)); }
for (const [u0, u1, m] of [[-13.3, -5.1, BROWN], [6.1, 14.1, GREEN]]) {
  const v0 = -25, v1 = -16.7; for (const f of Object.values(x.box4(u0, u1, v0, v1))) {
    const L = f.long, c = L / 2; wall(f, 0, L, 25.4, { foot: 6.4, courses: [9.2, 14, 19.4, 22] }); for (const t of [0.4, L - 0.4]) f.slab(TRIM, t - 0.4, t + 0.4, 6.8, 25.4, 0, 0.14);
    f.small(c, 10.4, 13, 1); f.window(c, 15.6, 18.6, { w: 1.4, top: "gable" }); group(f, c, 3, 0.8, 20.1, 21.4); f.small(c, 2.4, 4.6, 1.1, 0.35);
    // An open balcony storey with arches below the roof.
    f.slab(TRIM, -0.3, L + 0.3, 25, 25.4, 0, 0.6); f.arcade(STONE, 0, L, 25.4, 31, 0, spread(2, 1.1, L - 1.1).map((t) => ({ t, w: 2.3, h: 29.9 })), 0.6); f.railing(1, L - 1, 25.4, 1, [], { out: -0.35 }); f.lathe(TRIM, c, 0.05, [[25.4, 0.3], [28.8, 0.24], [29, 0.4]], 8); f.slab(TRIM, -0.3, L + 0.3, 30.6, 31, 0, 0.5); f.slab(TRIM, -0.5, L + 0.5, 31, 31.5, 0, 0.8);
  }
  g.top("stone #8f7c6a", turned([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), 25.42); { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; x.tiers(HOLE, [u0 + 2.6, u1 - 2.6, v0 + 2.6, v1 - 2.6], [[25.44, 0], [31.4, 0]], false); x.tiers(m, [u0, u1, v0, v1], [[31.5, -0.8], [32, -0.5], [33, 0.6], [33.4, 1.7], [33.5, 1.8]]); for (const p of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) x.turned(m, ...p, [[31.5, 0.45], [32.6, 0.35], [34, 0.03]], 6);
    x.turned(m, u, v, [[33.5, 2.8], [34, 2.7], [35, 3], [36, 2.5], [36.8, 1.6]]); lantern(m, u, v, 36.8, 38.8, 1.3); x.turned(m, u, v, [[38.8, 1.8], [39.1, 1.6], [39.5, 1.1], [40, 1.35], [40.7, 1.3], [41.3, 0.7], [41.6, 0.8], [41.8, 0.6], [45.2, 0.08]]); spire(u, v, 45, 48); }
}

// ---- The side toward the water: a many-sided bay between the two halves
{
  const o = turned([[13.7, 16.5], [13.7, 18.6], [9.6, 23], [3.6, 26], [-2.4, 26], [-8.4, 23], [-13, 18.6], [-13, 16.5]]), top = 27;
  g.sides(o, (f, i) => { const p = o[i], r = o[(i + 1) % o.length]; if (p[1] < 17 && r[1] < 17) return; const L = f.long; wall(f, 0, L, top, { courses: [6.9, 13.2, 19.6] }); f.slab(TRIM, -0.2, L + 0.2, top - 0.5, top, 0, 0.6); if (L < 4) return; for (const t of [0.5, L - 0.5]) f.slab(STONE, t - 0.5, t + 0.5, 5.6, 20, 0, 0.7); const c = L / 2; f.arch(TRIM, c, 3.7, 7.6, 18.2, 0.12); f.arch("glass #5f7079", c, 3, 8.1, 17.7, 0.18); for (const q of [-0.5, 0.5]) f.panel("paint #6e6152", c + q - 0.06, c + q + 0.06, 8.1, 17.4, 0.22); for (const z of [10.5, 13, 15.5]) f.panel("paint #6e6152", c - 1.5, c + 1.5, z, z + 0.12, 0.22); group(f, c, 3, 0.95, 20.8, 24.6); });
  s.skin(SLATE, [[27, 1.06], [32, 0.6], [36, 0.18]].map(([z, q]) => o.map(([a, b]) => P(0.35 + (a - 0.35) * q, 15 + (b - 15) * q, z))));
  // The walls of the crossing that rise above the big roof.
  for (const q of [-13, 13.7]) { const f = q < 0 ? front([q, 17.5], [q, -17]) : front([q, -17], [q, 17.5]); f.panel(STONE, 0, f.long, EAVE, 27); } 
}
// The roof over the crossing, from wall to wall.
s.skin(SLATE, [[27, -0.5], [35.6, 8.6], [36.4, 9]].map(([z, d]) => x.rect(-13 + d * 0.62, 13.7 - d * 0.62, -17.2 + d * 0.5, 17.4 - d * 0.5, z)));

// ---- The spire in the middle, in green and brown copper
{
  const u = 0.6, v = 0.1, t = (m, l, n = 8) => x.turned(m, u, v, l, n);
  t(SLATE, [[33, 7.4], [40.4, 6.4]]); t(GREEN, [[40.4, 7], [40.8, 7.2], [41, 6.6], [42, 6.6], [42, 7], [42.3, 7]]); for (const [a, b] of ring(u, v, 6.4)) x.turned(GREEN, a, b, [[42.3, 0.3], [43.4, 0.3], [44.4, 0.03]], 5);
  t(BROWN, [[42.3, 4.9], [43, 4.9]]); lantern(GREEN, u, v, 43, 47.6, 4.5, 8, 0.42); t(BROWN, [[47.6, 5.3], [48.1, 5.5], [48.4, 5]]); t(GREEN, [[48.4, 4.6], [49.2, 4.6], [49.2, 4.9], [49.4, 4.9]]);
  lantern(GREEN, u, v, 49.4, 52.4, 3.2, 8, 0.34); t(BROWN, [[52.4, 3.9], [52.7, 4], [53, 3.4], [53.6, 3.5], [54.8, 3.4], [55.8, 2.5], [56.4, 1.6]]); lantern(BROWN, u, v, 56.4, 58, 1.25, 8, 0.18);
  t(BROWN, [[58, 1.8], [58.3, 1.6], [58.7, 1], [59.2, 1.15], [59.7, 0.8], [60, 0.6], [63.4, 0.08]]); spire(u, v, 63.2, 66.2);
  for (const [a, b, m] of [[-8.6, 9.6, GREEN], [9.8, 9.6, GREEN], [-8.6, -9.4, BROWN], [9.8, -9.4, BROWN]]) { x.tiers(m, [a - 1.2, a + 1.2, b - 1.2, b + 1.2], [[30, 0], [40.6, 0]]); x.tiers(m, [a - 1.5, a + 1.5, b - 1.5, b + 1.5], [[40.6, 0], [41, 0], [42.2, 1]]); }
}
await k.save({ id: "nordic-museum", name: "Nordic Museum", building: "w348345482", source: SELF, credit: "Landmark drawings for OpenCities, by jgerell", notes: "Drawn in code. The plan and the full height are from OpenStreetMap. The rest is estimated from openly licensed photos, listed in SOURCES.md. Architect: Isak Gustaf Clason." });
