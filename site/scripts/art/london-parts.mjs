// More parts for the scripts named london-*.mjs: plain later buildings, railings, whole rows of matching floors, and church windows.
import { M, around, bays, box, grow, landmark, mix, moved, side } from "./london-kit.mjs";

/** The same plan with its corners counterclockwise, whichever way they were listed. */
export const ccw = (plan) => (plan.reduce((t, [x, y], i) => { const [a, b] = plan[(i + 1) % plan.length]; return t + x * b - a * y; }, 0) < 0 ? [...plan].reverse() : plan);

/** A plain block with rows of simple windows, for wings and extensions that nobody comes to see. `rows` lists the foot of each floor's windows, `tall` how high they are. */
export function plain(d, plan, y0, top, { rows = [], tall = 1.9, gap = 4, w = 0.5, m = M.stone, trim = M.trim, roof = M.lead, cols = 2, parts = 2, skip = [], ledge = 0.4, out = 0.15, frame = 0 } = {}) {
  const { k } = d; plan = ccw(plan);
  for (const [i, f] of around(plan).entries()) {
    const n = Math.max(1, Math.round(f.long / gap)), at = f.long < gap * 0.9 || skip.includes(i) ? [] : bays(0, f.long, n);
    d.front(f, 0, f.long, y0, top, rows.map((y) => ({ y: [y, y + tall], w: gap * w, at, cols, rows: parts, frame, sill: false, m: trim })), { m });
    if (ledge) d.band(f, 0, f.long, top - ledge, top, out, trim, [1, 1]);
  }
  k.lid(roof, plan, top);
}

/** An iron railing: thin bars between two rails. */
export function railing(d, f, a, b, y0, y1, { d0 = 0, every = 0.4, m = M.iron, thick = 0.05 } = {}) {
  const { k } = d;
  for (const y of [y0 + 0.08, y1 - 0.06]) d.curb(m, f, a, b, y, y + 0.06, d0 - 0.04, d0 + 0.04);
  const n = Math.max(1, Math.round((b - a) / every)); for (let i = 0; i <= n; i++) { const u = mix(a, b, i / n); k.block(m, f, u - thick / 2, u + thick / 2, y0, y1, d0 - thick / 2, d0 + thick / 2); }
}

/** A steep roof between two plans of the same length, with a flat top and bars along its corners. */
export function steep(d, m, top, plan, y0, y1, inset, { hip = null, wide = 0.3, eave = 0 } = {}) {
  plan = ccw(plan); const low = eave ? grow(plan, eave) : plan, high = grow(plan, -inset);
  d.slopes(m, low, y0, high, y1); d.k.lid(top, high, y1);
  if (hip) low.forEach((p, i) => { d.bar(hip, [...p, y0], [...high[i], y1], wide); d.bar(hip, [...high[i], y1], [...high[(i + 1) % high.length], y1], wide); });
}

/** A stack that is long and thin, with a curved cap, seen from its narrow end. */
export function stack(d, u, v, w, l, z0, z1, { m = M.stone, trim = M.trim, turn = 0 } = {}) {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180), at = (x, y) => [u + x * c - y * s, v + x * s + y * c], q = (a, b) => [at(-a, -b), at(a, -b), at(a, b), at(-a, b)];
  d.prism(m, null, q(w / 2, l / 2), z0, z1 - 0.6); d.prism(trim, trim, q(w / 2 + 0.15, l / 2 + 0.15), z1 - 0.9, z1 - 0.6);
  const f = side(at(-w / 2 - 0.15, -l / 2 - 0.15), at(w / 2 + 0.15, -l / 2 - 0.15)); d.k.slab(trim, f, Array.from({ length: 9 }, (_, i) => { const a = (Math.PI * i) / 8; return [f.long / 2 + (f.long / 2) * Math.cos(a), z1 - 0.6 + 0.6 * Math.sin(a)]; }), -l - 0.3, 0);
}
/** A person made of rounded limbs, who stands or sits on a wall at `u`, `e` meters out. `raise` lifts an arm, from 0 to 1, and `turn` turns them, in degrees. */
export function person(d, f, u, e, z, h, m = M.dark, { sit = false, raise = 0, turn = 0, robe = false, wings = false } = {}) {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180), p = (x, o, y) => [...f.plan(u + (x * c + o * s) * h, e + (o * c - x * s) * h), z + y * h], drop = sit ? 0.26 : 0, l = (a, b, r, q) => d.limb(m, a, b, r * h, q * h, 6);
  for (const g of [-1, 1]) {
    const hip = p(g * 0.06, 0, 0.5 - drop), foot = p(g * (sit ? 0.09 : 0.07), sit ? 0.27 : 0.02, 0.02), knee = sit ? p(g * 0.09, 0.24, 0.52 - drop) : p(g * 0.075, 0.04, 0.27); l(hip, knee, 0.07, 0.055); l(knee, foot, 0.055, 0.04);
    const up = g > 0 ? raise : 0, arm = p(g * 0.13, 0, 0.8 - drop), elbow = p(g * 0.2, 0.05, 0.65 - drop + up * 0.2), hand = p(g * (0.16 + up * 0.06), 0.14 - up * 0.1, 0.55 - drop + up * 0.55); l(arm, elbow, 0.042, 0.036); l(elbow, hand, 0.036, 0.028);
    if (wings) d.k.s.tri(m, ...[p(g * 0.05, -0.08, 0.6 - drop), p(g * 0.5, -0.2, 1.05 - drop), p(g * 0.05, -0.08, 0.85 - drop)].map(([x, y, w]) => [x, w, -y])), d.k.s.tri(m, ...[p(g * 0.05, -0.08, 0.85 - drop), p(g * 0.5, -0.2, 1.05 - drop), p(g * 0.05, -0.08, 0.6 - drop)].map(([x, y, w]) => [x, w, -y]));
  }
  if (robe) l(p(0, sit ? 0.14 : 0, 0), p(0, 0, 0.56 - drop), sit ? 0.17 : 0.14, 0.1);
  l(p(0, 0, 0.47 - drop), p(0, 0, 0.82 - drop), 0.095, 0.12); l(p(0, 0, 0.82 - drop), p(0, 0, 0.88 - drop), 0.05, 0.04); l(p(0, 0.01, 0.865 - drop), p(0, 0.015, 0.93 - drop), 0.042, 0.062); l(p(0, 0.015, 0.93 - drop), p(0, 0.01, 1 - drop), 0.062, 0.03);
}
/** A sculpture group: a tall figure in the middle, others seated and leaning around it on a mound. `wide` stretches it sideways. */
export function group(d, f, u, e, z, h, m = M.dark, wide = 1) {
  const r = h * 0.2; d.limb(m, [...f.plan(u - r * 1.6 * wide, e), z + r * 0.4], [...f.plan(u + r * 1.6 * wide, e), z + r * 0.5], r * 0.9, r); 
  person(d, f, u, e, z + h * 0.24, h * 0.72, m, { sit: true, raise: 1, robe: true });
  for (const [x, o, y, k, opt] of [[-0.27, 0.05, 0.1, 0.6, { sit: true, turn: -35, robe: true }], [0.28, 0.06, 0.08, 0.62, { sit: true, turn: 40, robe: true }], [-0.44, -0.02, 0, 0.55, { sit: true, turn: -70, robe: true }], [0.45, 0, 0, 0.52, { sit: true, turn: 65, robe: true }], [-0.14, -0.08, 0.1, 0.66, { turn: -15, robe: true }], [0.15, -0.08, 0.1, 0.64, { turn: 20, raise: 0.6, robe: true }], [0.04, 0.2, 0, 0.42, { sit: true, turn: 10 }]]) person(d, f, u + x * h * wide, e + o * h, z + y * h, h * k, m, opt);
}

/** Points spread evenly along a line of corners. */
export const spread = (line, n) => { const l = [0]; for (let i = 1; i < line.length; i++) l.push(l[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return Array.from({ length: n + 1 }, (_, i) => { const t = (l.at(-1) * i) / n; let j = 1; while (j < l.length - 1 && l[j] < t) j++; const q = (t - l[j - 1]) / (l[j] - l[j - 1]); return [mix(line[j - 1][0], line[j][0], q), mix(line[j - 1][1], line[j][1], q)]; }); };
const SEATS = { white: M.white, seat: "paint #e9ebea", grey: "stone #c9c8c2", glass: M.glass, fabric: "paint #f1f0ea" };
/** Two tiers of white seats between the grass (`near`) and the street (`far`). Each tier is [start, foot, end, top], with start and end between 0 and 1 across the stand. With `even` false, `near` and `far` already hold a point for each step. */
export const stand = (near, far, { n = 12, ground, lower, upper, roof, tents, posts = 0.88, boxes = true, wall = SEATS.grey, colors: B = SEATS, even = true, ends = true }) => (d) => {
  const { k } = d, a = even ? spread(near, n) : near, b = even ? spread(far, n) : far, P = (i, t, z) => { const u = mix(a[i][0], b[i][0], t), v = mix(a[i][1], b[i][1], t); return [u, z, -v]; };
  const deep = Math.hypot(a[n >> 1][0] - b[n >> 1][0], a[n >> 1][1] - b[n >> 1][1]), LOW = ground - 4;
  const normal = ([a0, a1, a2], [b0, b1, b2], [c0, c1, c2], [e0, e1, e2]) => { const x = [c0 - a0, c1 - a1, c2 - a2], y = [e0 - b0, e1 - b1, e2 - b2], q = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...q) || 1; return q.map((v) => v / l); };
  /** A thin sheet that is seen from both sides, or only from the grass and from above. */
  const both = (m, ...p) => { const q = normal(...p); k.s.quad(m, ...p); k.s.quad(m, ...p.map((v) => v.map((x, i) => x - q[i] * 0.04)).reverse()); }, up = (m, ...p) => { const q = normal(...p), [e, w] = [P(up.i, 0, 0), P(up.i, 1, 0)]; k.s.quad(m, ...(q[1] + (q[0] * (e[0] - w[0]) + q[2] * (e[2] - w[2])) / deep > 0 ? p : p.reverse())); }, rear = (m, a, b, c, f) => { const q = normal(a, b, c, f), [e, w] = [P(up.i, 0, 0), P(up.i, 1, 0)]; k.s.quad(m, ...(q[0] * (e[0] - w[0]) + q[2] * (e[2] - w[2]) < 0 ? [a, b, c, f] : [f, c, b, a])); };
  const sheet = (m, line, draw = both) => { for (let i = 0; i < n; i++) for (let j = 0; j + 1 < line.length; j++) { up.i = i; draw(m, P(i, ...line[j]), P(i + 1, ...line[j]), P(i + 1, ...line[j + 1]), P(i, ...line[j + 1])); } };
  const seats = ([t0, z0, t1, z1]) => { const rows = Math.round(((t1 - t0) * deep) / 0.95); for (let r = 0; r < rows; r++) { const [p, q] = [mix(t0, t1, r / rows), mix(t0, t1, (r + 1) / rows)], y = mix(z0, z1, r / Math.max(1, rows - 1)), next = mix(z0, z1, (r + 1) / Math.max(1, rows - 1)), m = mix(p, q, 0.45); sheet(B.seat, [[p, y], [m, y], [m, y + 0.42], [mix(p, q, 0.6), y + 0.42]], up); sheet(B.seat, [[mix(p, q, 0.6), y + 0.42], [mix(p, q, 0.6), y]], rear); sheet(B.grey, [[mix(p, q, 0.6), y], [q, y], [q, r < rows - 1 ? next : y]], up); } };
  sheet(B.white, [[0, LOW], [0, ground + 1], [0.006, ground + 1], [0.006, ground]]); seats(lower); seats(upper);
  const [u0, z0, u1, z1] = upper, [, , l1, y1] = lower; sheet(B.white, [[u0, z0 + 0.9], [u0 - 0.008, z0 + 0.9], [u0 - 0.008, z0 - 0.9], [u0 + 0.02, z0 - 0.9]]); sheet(B.grey, [[u0 + 0.02, z0 - 0.9], [l1 + 0.12, z0 - 0.4], [l1 + 0.12, y1]]); sheet(B.grey, [[l1, y1], [l1 + 0.12, y1]]); if (boxes) sheet(B.glass, [[l1 + 0.115, y1 + 1], [l1 + 0.115, z0 - 0.9]]);
  // The back, the ends, and stairs between the blocks of seats.
  sheet(wall, [[u1, z1], [u1, z1 + 1.1], [Math.min(1, u1 + 0.02), z1 + 1.1], [Math.min(1, u1 + 0.02), z0 - 1.5], [1, z0 - 1.5], [1, LOW]]); for (const i of ends ? [0, n] : []) { both(wall, P(i, 0, LOW), P(i, 1, LOW), P(i, 1, lower[1]), P(i, 0, lower[1])); both(wall, P(i, 0.05, lower[1]), P(i, 1, lower[1]), P(i, 1, y1), P(i, l1, y1)); both(wall, P(i, l1 + 0.12, y1), P(i, 1, y1), P(i, 1, z0 - 1.5), P(i, l1 + 0.12, z0 - 0.4)); const top = Math.min(1, u1 + 0.02); both(wall, P(i, u0, z0 - 0.9), P(i, top, z0 - 1.5), P(i, top, z1 + 1.1), P(i, u0, z0 + 0.9)); }
  for (let i = 1; i < n; i++) for (const [p, y, q, z] of [lower, upper]) { const g = (t, o, w) => { const [u, h, v] = P(i, t, o), [u2, , v2] = P(i + 1, t, o), l = Math.hypot(u2 - u, v2 - v); return [u + ((u2 - u) / l) * w, h, v + ((v2 - v) / l) * w]; }; up.i = i; up(B.grey, g(p, y + 0.45, -0.5), g(p, y + 0.45, 0.5), g(q, z + 0.45, 0.5), g(q, z + 0.45, -0.5)); }
  // The roof, on slim posts.
  const beam = (i, t, y0, y1) => { const [u, , v] = P(i, t, 0); k.turned(B.white, u, -v, [[0.16, y0], [0.12, y1]], 6); }, under = (t) => mix(z0, z1, Math.max(0, Math.min(1, (t - u0) / (u1 - u0))));
  if (roof) { sheet(B.fabric, roof); sheet(B.fabric, roof.map(([t, z]) => [t, z - 0.35])); for (const e of [0, roof.length - 1]) sheet(B.white, [[roof[e][0], roof[e][1]], [roof[e][0], roof[e][1] - 0.35]]); for (let i = 0; i <= n; i++) { beam(i, posts, under(posts), roof.at(-1)[1] - 0.2); for (let j = 0; j + 1 < roof.length; j++) { const [p, q] = [P(i, roof[j][0], roof[j][1] + 0.1), P(i, roof[j + 1][0], roof[j + 1][1] + 0.1)]; d.bar(B.white, [p[0], -p[2], p[1]], [q[0], -q[2], q[1]], 0.18); } } }
  if (tents) { const [t0, t1, eave, peak] = tents; for (let i = 0; i < n; i++) { const mid = P(i, (t0 + t1) / 2, 0), m2 = P(i + 1, (t0 + t1) / 2, 0), c = [(mid[0] + m2[0]) / 2, peak, (mid[2] + m2[2]) / 2], edge = [P(i, t0, eave), P(i + 1, t0, eave), P(i + 1, (t0 + t1) / 2, eave + 0.6), P(i + 1, t1, eave), P(i, t1, eave), P(i, (t0 + t1) / 2, eave + 0.6)]; edge.forEach((p, j) => { const q = edge[(j + 1) % 6], h = (x) => [mix(x[0], c[0], 0.55), mix(x[1], peak, 0.36), mix(x[2], c[2], 0.55)], [r, s] = [h(p), h(q)]; for (const [x, y, z] of [[p, q, s], [p, s, r], [r, s, c]]) { k.s.tri(B.fabric, x, y, z); k.s.tri(B.fabric, ...[y, x, z].map(([a0, a1, a2]) => [a0, a1 - 0.05, a2])); } }); k.turned(B.white, c[0], -c[2], [[0.2, under((t0 + t1) / 2)], [0.2, peak], [0.05, peak + 2.6]], 8); } }
};
export * from "./london-kit.mjs";

/** Shades a material as one curved surface, so that a round shape shows no flat pieces. Corners sharper than 40 degrees stay sharp. */
export function smooth(d, m) {
  const { save } = d, { s } = d.k;
  d.save = () => {
    const p = s.sets.get(m), key = (i) => p.slice(i, i + 3).map((v) => Math.round(v * 500)).join(), flat = [], at = new Map(), out = [];
    for (let i = 0; i < p.length; i += 9) { const a = [0, 1, 2].map((j) => p[i + 3 + j] - p[i + j]), b = [0, 1, 2].map((j) => p[i + 6 + j] - p[i + j]); flat.push([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]); for (const j of [0, 3, 6]) { const k = key(i + j); at.has(k) ? at.get(k).push(i / 9) : at.set(k, [i / 9]); } }
    const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((e) => e / l); }, units = flat.map(unit);
    for (let i = 0; i < p.length; i += 3) { const own = units[Math.floor(i / 9)], sum = [0, 0, 0]; for (const t of at.get(key(i))) if (units[t][0] * own[0] + units[t][1] * own[1] + units[t][2] * own[2] > 0.77) flat[t].forEach((v, j) => (sum[j] += v)); out.push(...(Math.hypot(...sum) ? unit(sum) : own)); }
    (s.normals ??= new Map()).set(m, out);
    return save();
  };
}
