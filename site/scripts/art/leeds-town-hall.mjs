// Draws Leeds Town Hall: ten giant columns between two pavilions, the great hall's long roof with its four air towers, and the clock tower with its lead dome.
//   node site/scripts/art/leeds-town-hall.mjs places/gb/leeds
// Plan and heights: the Environment Agency's laser scans of 2005 and 2019. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, grow, landmark, mix, moved, side } from "./london-kit.mjs";

const ZERO = 41.27, LOW = 39.6, FLOOR = 44, CAP = 55.6, LEDGE = 58.6, RAIL = 60; // The map's ground, below the street, the columns' foot, their top, the main cornice, and the top of its railing.
const S = { ...M, stone: "stone #a8946f", trim: "stone #b7a47e", block: "ashlar #94815f", dark: "stone #7d6d52", slate: "slate #565c63", lead: "lead #858d94", lion: "stone #cdc6b4" };
const TOWER = [0, -16.2];

/** The two sides of the building are the same, so most things are drawn twice. */
const both = (fn) => { for (const g of [-1, 1]) fn(g); };
const PLAN = [[-30.2, -34.4], [-16.6, -34.4], [-16.6, -24.6], [16.6, -24.6], [16.6, -34.4], [30.2, -34.4], [30.2, -14.6], [28.4, -14.6], [28.4, 24], [30.2, 24], [30.2, 39.4], [16.6, 39.4], [16.6, 44.4], [-16.6, 44.4], [-16.6, 39.4], [-30.2, 39.4], [-30.2, 24], [-28.4, 24], [-28.4, -14.6], [-30.2, -14.6]];
/** How the ledges meet at each end of a wall: outward corners 1, inward ones -1. */
const turnsOf = (plan) => plan.map((p, i) => { const a = plan.at(i - 1), b = plan[(i + 1) % plan.length]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) > 0 ? 1 : -1; });

await landmark((d) => {
  const { k } = d;
  const entablature = (f, e) => { d.band(f, 0, f.long, CAP, CAP + 0.75, 0.14, S.trim, e); d.band(f, 0, f.long, CAP + 0.75, CAP + 0.95, 0.24, S.trim, e); k.pane(S.stone, f, 0, f.long, CAP + 0.95, LEDGE - 0.9, 0.05); d.cornice(f, 0, f.long, LEDGE, { out: 1.05, h: 1, m: S.trim, teeth: 0.6, ends: e }); };
  const rail = (f, urns = true) => { d.balustrade(f, 0.2, f.long - 0.2, LEDGE, RAIL, { m: S.trim, every: 3.9, gap: 0.42, d0: -0.5, d1: -0.1 }); if (!urns) return; const n = Math.max(1, Math.round(f.long / 3.9)); for (let i = 0; i <= n; i++) { const [x, y] = f.plan(mix(0.6, f.long - 0.6, i / n), -0.3); d.urn(x, y, RAIL, 1.55, S.trim); } };

  // ---------- The walls: a rough stone base, giant columns with two rows of round-topped windows between them, and a ledge with urns ----------
  const turns = turnsOf(PLAN);
  around(PLAN).forEach((f, i) => {
    const e = [turns[i], turns[(i + 1) % PLAN.length]], low = moved(f, 0.9), step = f.long < 4, porch = i === 2, long = f.long;
    k.pane(S.dark, low, -0.9 * e[0], long + 0.9 * e[1], LOW, FLOOR - 0.35, 0); d.courses(S.block, low, -0.9 * e[0], long + 0.9 * e[1], LOW + 0.9, FLOOR - 0.35, { pitch: 0.7, joint: 0.08, out: 0.08 }); d.band(low, 0, long, FLOOR - 0.35, FLOOR, 0.2, S.trim, [e[0] * 1, e[1] * 1]);
    k.pane(S.trim, f, 0, long, FLOOR, FLOOR + 0.01, 0.9);
    if (porch) return;
    if (step) { k.pane(S.stone, f, 0, long, FLOOR, CAP, 0); entablature(f, e); rail(f, false); return; }
    const inner = i === 1 || i === 3, n = inner ? 2 : Math.round(long / 4.15), end = 1.9, at = bays(end - 0.6, long - end + 0.6, n), north = i === 12;
    d.front(f, 0, long, FLOOR, CAP, inner ? [] : [{ y: [45.6, 49.1], w: 1.7, at, arch: true, cols: 2, rows: 3, hood: null, key: 0.25, m: S.trim, frame: 0.28, deep: 0.45 }, { y: [51, 54.4], w: 1.7, at, arch: true, cols: 2, rows: 3, key: 0.25, m: S.trim, frame: 0.28, deep: 0.45 }], { m: S.stone });
    d.band(f, 0, long, 49.75, 50.1, 0.2, S.trim);
    // Square piers at the ends, and round columns between the windows on the longer walls.
    for (const u of [0.85, long - 0.85]) d.pilaster(f, u, 1.35, FLOOR, CAP, { cap: "leaf", m: S.stone, trim: S.trim, out: 0.4 });
    if (!inner) for (let j = 1; j < n; j++) { const u = (at[j - 1] + at[j]) / 2; north ? d.pilaster(f, u, 1.2, FLOOR, CAP, { cap: "leaf", m: S.stone, trim: S.trim, out: 0.4 }) : d.column(f, u, 0.5, FLOOR, CAP, 0.66, { cap: "leaf", m: S.stone, trim: S.trim, n: 16 }); }
    entablature(f, e); rail(f);
  });
  k.lid(S.trim, grow(PLAN, 0.92), FLOOR + 0.005);

  // ---------- The front: ten columns, a deep porch and a wide flight of steps ----------
  { const f = side([-16.6, -32.6], [16.6, -32.6]), back = side([-16.6, -24.6], [16.6, -24.6]), L = f.long, at = bays(1.2, L - 1.2, 9);
    k.lid(S.trim, box(-16.6, 16.6, -33.5, -24.6), FLOOR + 0.01); for (let i = 0; i < 10; i++) d.column(f, mix(0.95, L - 0.95, i / 9), -0.9, FLOOR, CAP, 0.72, { cap: "leaf", m: S.stone, trim: S.trim, n: 20 });
    k.block(S.stone, f, 0, L, CAP, LEDGE - 0.6, -1.7, 0); entablature(f, [-1, -1]); rail(f); k.lid(S.trim, box(-16.6, 16.6, -32.6, -24.6), CAP + 0.4, true);
    d.front(back, 0, L, FLOOR, CAP + 0.4, [{ y: [45.6, 49.1], w: 1.7, at, skip: [3, 4, 5], arch: true, cols: 2, rows: 3, m: S.trim, frame: 0.28 }, { y: [51, 54.2], w: 1.7, at, skip: [3, 4, 5], arch: true, cols: 2, rows: 3, m: S.trim, frame: 0.28 }], { m: S.stone, extra: [{ u0: L / 2 - 2.9, u1: L / 2 + 2.9, y0: FLOOR, y1: 53.4, deep: 1.1, arch: true, open: true, fill: (h, e) => { k.pane(S.dark, back, h.u0, h.u1, h.y0, h.y1, e); for (const q of [-1.5, 1.5]) k.pane(S.door, back, L / 2 + q - 1.1, L / 2 + q + 1.1, FLOOR, 48.6, e + 0.08); k.block(S.trim, back, h.u0, h.u1, 48.8, 49.3, e, e + 0.3); d.sash(back, 6, 3, { m: S.trim })({ u0: h.u0 + 0.3, u1: h.u1 - 0.3, y0: 49.5, y1: 53, arch: true }, e + 0.05); } }] });
    k.hoop(S.trim, back, [L / 2, 50.5], [[3.4, 0], [3.4, 0.25], [2.9, 0.25], [2.9, 0]], 20, 0, 0.5); for (let j = 1; j < 9; j++) if (j !== 4 && j !== 5) d.pilaster(back, (at[j - 1] + at[j]) / 2, 1.1, FLOOR, CAP, { cap: "leaf", m: S.stone, trim: S.trim, out: 0.3 });
    d.steps(side([-16.6, -33.5], [16.6, -33.5]), 0, L, 41, FLOOR, 0, 0.42, S.trim);
    // Four lions on blocks beside the steps.
    both((g) => { for (const u of [18.3, 28.6]) { const x = g * u; d.box(S.block, x - 1.5, x + 1.5, -39.4, -35.2, LOW, 43.7); d.box(S.trim, x - 1.65, x + 1.65, -39.55, -35.2, 43.7, 44); lion(d, x, -37.3, 44); } }); }

  // ---------- Roofs ----------
  k.lid(S.lead, PLAN, LEDGE - 0.25); both((g) => {
    const u = (a, b) => (g < 0 ? [-b, -a] : [a, b]);
    d.ridged(S.slate, ...u(16.5, 27.2), -13, 23, LEDGE - 0.25, 60.6, { along: "v", hip: 5 }); d.ridged(S.slate, ...u(17.6, 28.6), 25.4, 38, LEDGE - 0.25, 61.2, { along: "v", hip: 5.4 }); d.ridged(S.slate, ...u(11.5, 28.6), -31.8, -16.6, LEDGE - 0.25, 61.4, { along: "u", hip: 7.6 });
  });
  // The great hall stands above the rest, and its northern end has a rounded roof with a half-round window.
  for (const [u0, u1, v0, v1, top] of [[-12, 12.6, -8, 30, 63], [-11.6, 12.2, 30, 43.4, 64.6]]) for (const f of around(box(u0, u1, v0, v1))) { const n = Math.max(1, Math.round(f.long / 4.3)); k.pane(S.stone, f, 0, f.long, LEDGE - 0.3, top, 0); for (const u of bays(0, f.long, n)) { k.pane(S.glass, f, u - 0.9, u + 0.9, 60.2, top - 1.3, 0.04); d.dress(f, { u0: u - 0.9, u1: u + 0.9, y0: 60.2, y1: top - 1.3 }, 0, { m: S.trim }); } d.cornice(f, 0, f.long, top, { out: 0.55, h: 0.6, m: S.trim, ends: [1, 1] }); }
  d.ridged(S.slate, -12, 12.6, -8, 30.4, 63, 70.3, { along: "v", wall: S.stone, cap: S.lead });
  { const n = 14, c = 0.3, rise = 6.2, half = 11.9, R = (half * half + rise * rise) / (2 * rise), a0 = Math.asin(half / R), arc = Array.from({ length: n + 1 }, (_, i) => { const a = mix(-a0, a0, i / n); return [c + R * Math.sin(a), 64.6 + rise - R + R * Math.cos(a)]; });
    for (let i = 0; i < n; i++) d.roof(S.lead, [arc[i][0], 29.8, arc[i][1]], [arc[i + 1][0], 29.8, arc[i + 1][1]], [arc[i + 1][0], 43.8, arc[i + 1][1]], [arc[i][0], 43.8, arc[i][1]]);
    for (const [g, v] of [[1, 43.4], [-1, 29.8]]) { const h = side([c, v], [c - g, v]); k.slab(S.stone, h, arc.map(([u, z]) => [-g * (u - c), z]), -0.2, 0); if (g > 0) { k.slab(S.glass, h, arc.map(([u, z]) => [-g * (u - c) * 0.78, 64.9 + (z - 64.6) * 0.78]), 0, 0.06); for (let j = -4; j <= 4; j++) { const u = j * 2; k.block(S.white, h, u - 0.07, u + 0.07, 64.9, 64.9 + Math.max(0.4, 0.78 * (rise - R + Math.sqrt(R * R - (u / 0.78) ** 2))), 0.06, 0.12); } } }
  }
  // Four air towers, with urns on their corners.
  for (const [u, v] of [[-11.6, -8.6], [12.2, -8.6], [-10.6, 29.4], [11.2, 29.4]]) {
    const q = box(u - 2.3, u + 2.3, v - 2.3, v + 2.3); d.box(S.stone, u - 2.6, u + 2.6, v - 2.6, v + 2.6, LEDGE - 0.4, 64.2); for (const f of around(grow(q, 0.3))) d.cornice(f, 0, f.long, 64.6, { out: 0.3, h: 0.5, m: S.trim, ends: [1, 1] });
    for (const f of around(q)) { k.pane(S.stone, f, 0, f.long, 64.2, 73, 0); for (const p of [0.5, f.long - 0.5]) d.pilaster(f, p, 0.8, 64.7, 72, { m: S.stone, trim: S.trim, out: 0.2 }); k.pane(S.dark, f, 1.3, f.long - 1.3, 66, 71, 0.03); for (let j = 0; j < 8; j++) k.block(S.trim, f, 1.3, f.long - 1.3, 66.2 + j * 0.6, 66.45 + j * 0.6, 0.03, 0.12); d.cornice(f, 0, f.long, 73, { out: 0.6, h: 0.9, m: S.trim, teeth: 0.4, ends: [1, 1] }); d.pediment(f, f.long / 2, 1.9, 73, 0.95, -0.3, 0.1, { m: S.stone, trim: S.trim, thick: 0.25, out: 0.4, curved: true }); }
    d.slopes(S.lead, grow(q, 0.1), 73, box(u - 0.4, u + 0.4, v - 0.4, v + 0.4), 74.2); k.lid(S.lead, box(u - 0.4, u + 0.4, v - 0.4, v + 0.4), 74.2); for (const [a, b] of grow(q, 0.1)) d.urn(a, b, 73, 2.1, S.trim);
  }
  tower(d, S);
}, {
  zero: ZERO, turn: -1, building: "w27779500", id: "leeds-town-hall", name: "Leeds Town Hall", at: [53.800241, -1.549727],
  // A substation under the terrace, whose plain block would show between the lions.
  replaces: ["w1396455643"],
  notes: "Plan and heights are from the Environment Agency's laser scans of 2005 and 2019. The fronts are estimated from photos, and the back is simpler than the real one. The carvings and the lions are simplified.",
});

/** The clock tower: two square blocks, a ring of columns, the clocks, a dome with square corners, and a lantern. */
function tower(d, S) {
  const { k } = d, [cu, cv] = TOWER, sq = (r) => box(cu - r, cu + r, cv - r, cv + r), cut = (r, c) => [[-r + c, -r], [r - c, -r], [r, -r + c], [r, r - c], [r - c, r], [-r + c, r], [-r, r - c], [-r, -r + c]].map(([x, y]) => [cu + x, cv + y]);
  const ledge = (r, y, out, h, teeth = 0) => { for (const f of around(sq(r))) d.cornice(f, 0, f.long, y, { out, h, m: S.trim, teeth, ends: [1, 1] }); };
  // The two blocks under the columns, with carved panels.
  for (const [r, z0, z1] of [[8.7, LEDGE - 0.4, 64.4], [8, 64.4, 70.2]]) { for (const f of around(sq(r))) { k.pane(S.stone, f, 0, f.long, z0, z1, 0); for (const u of bays(1.4, f.long - 1.4, 3)) { d.dress(f, { u0: u - 1.7, u1: u + 1.7, y0: z1 - 3.6, y1: z1 - 1.5 }, 0, { m: S.trim, sill: false, out: 0.2 }); k.pane(S.dark, f, u - 1.7, u + 1.7, z1 - 3.6, z1 - 1.5, 0.02); } for (const u of [0.7, f.long - 0.7]) k.block(S.trim, f, u - 0.7, u + 0.7, z0, z1 - 0.7, 0, 0.22); } ledge(r, z1, 0.6, 0.8, 0.5); k.lid(S.lead, sq(r), z1); }
  for (const [a, b] of sq(8.1)) d.urn(a, b, 64.4, 2.2, S.trim);
  // Six columns on each side, around a smaller core.
  d.box(S.trim, cu - 7.2, cu + 7.2, cv - 7.2, cv + 7.2, 70.2, 71.2);
  for (const f of around(sq(5))) { k.wall(S.stone, f, 0, f.long, 71.2, 81.8, 0, bays(1, f.long - 1, 3).map((u) => ({ u0: u - 0.75, u1: u + 0.75, y0: 73, y1: 79.6, deep: 0.4, arch: true, fill: (h, e) => { k.pane(S.dark, f, h.u0, h.u1, h.y0, h.y1, e); for (let j = 0; j < 11; j++) k.block(S.trim, f, h.u0, h.u1, 73.2 + j * 0.55, 73.4 + j * 0.55, e, e + 0.12); } }))); for (const u of [0.5, f.long / 3 + 0.33, (f.long * 2) / 3 - 0.33, f.long - 0.5]) d.pilaster(f, u, 0.8, 71.2, 81.6, { cap: "leaf", m: S.stone, trim: S.trim, out: 0.2 }); }
  for (const f of around(sq(6.3))) for (let i = 0; i < 5; i++) d.column(f, mix(0, f.long, i / 5), 0, 71.2, 81.6, 0.62, { cap: "leaf", m: S.stone, trim: S.trim, n: 16 });
  { const r = 6.95; k.lid(S.trim, sq(r), 81.6, true); for (const f of around(sq(r))) { d.band(f, 0, f.long, 81.6, 82.3, 0.05, S.trim, [1, 1]); k.pane(S.stone, f, 0, f.long, 82.3, 83.6, 0); d.cornice(f, 0, f.long, 84.4, { out: 0.95, h: 1, m: S.trim, teeth: 0.5, ends: [1, 1] }); d.balustrade(f, 0.2, f.long - 0.2, 84.4, 85.7, { m: S.trim, every: 2.8, gap: 0.4, d0: -0.45, d1: -0.1 }); for (let i = 0; i < 5; i++) { const [x, y] = f.plan(mix(0.3, f.long - 0.3, i / 5), -0.3); d.urn(x, y, 85.7, i ? 1.3 : 2, S.trim); } } k.lid(S.lead, sq(r), 84.4); }
  // The clocks, between scrolls and tall pinnacles at the corners.
  const R = 5, C = 1.5, body = cut(R, C); for (const f of around(body)) k.pane(S.stone, f, 0, f.long, 84.4, 94.6, 0); k.lid(S.lead, body, 94.6);
  around(body).forEach((f, i) => {
    const m = f.long / 2;
    if (i % 2) { k.block(S.trim, f, m - 0.5, m + 0.5, 86.4, 93.6, 0, 0.5); const p = f.plan(m, 1.3); d.k.square(S.trim, ...p, [[0.55, 84.4], [0.55, 87.4], [0.75, 87.5], [0.75, 87.8], [0.4, 87.9], [0.4, 89.8], [0.6, 89.9], [0.6, 90.2], [0.1, 90.3]], -45); d.urn(...p, 90.2, 2.2, S.trim); for (const w of [0.2, 1]) d.bar(S.trim, [...f.plan(m, 0.2), 92.2 - w], [...f.plan(m, 1.4), 88.6 - w], 0.3, 0.3); return; }
    k.block(S.trim, f, 0.2, f.long - 0.2, 86.6, 87.1, 0, 0.35); for (const u of [0.55, f.long - 0.55]) d.pilaster(f, u, 0.8, 87.1, 93.6, { m: S.stone, trim: S.trim, out: 0.3 });
    // The clock's face, with its hours and hands at ten past ten.
    const c = [m, 90.4], r = 1.95; k.hoop(S.trim, f, c, [[r + 0.65, 0], [r + 0.65, 0.35], [r + 0.3, 0.42], [r, 0.3], [r, 0.12]], 32); k.hoop("lamp #f3ecd8", f, c, [[r, 0.14], [0.01, 0.14]], 32); k.hoop(S.door, f, c, [[r * 0.98, 0.17], [r * 0.93, 0.17]], 32);
    for (let h = 0; h < 12; h++) { const a = (h * Math.PI) / 6, n = [Math.sin(a), Math.cos(a)], q = (e, w) => [c[0] + n[0] * e + n[1] * w, c[1] + n[1] * e - n[0] * w]; k.slab(S.door, f, [q(r * 0.7, 0.07), q(r * 0.88, 0.07), q(r * 0.88, -0.07), q(r * 0.7, -0.07)], 0.15, 0.18); }
    for (const [a, l, w] of [[-55, 0.55, 0.09], [60, 0.82, 0.06]]) { const t = (a * Math.PI) / 180, n = [Math.sin(t), Math.cos(t)], q = (e, g) => [c[0] + n[0] * e + n[1] * g, c[1] + n[1] * e - n[0] * g]; k.slab(S.door, f, [q(-0.3, w), q(r * l, w * 0.5), q(r * l, -w * 0.5), q(-0.3, -w)], 0.19, 0.23); }
  });
  // Its ledge rises in an arch over each clock.
  around(body).forEach((f, i) => { const e = [0.41, 0.41]; if (i % 2) d.cornice(f, 0, f.long, 95.4, { out: 0.8, h: 0.9, m: S.trim, teeth: 0.4, ends: e }); else { d.cornice(f, 0, f.long, 95.4, { out: 0.8, h: 0.9, m: S.trim, teeth: 0.45, ends: e }); k.hoop(S.trim, f, [f.long / 2, 92.6], [[4, -0.6], [4, 0.75], [3.3, 0.75], [3.2, 0.2]], 12, 0.12, 0.38); } }); k.lid(S.lead, grow(body, 0.6), 95.42);
  // The dome keeps the tower's square plan, with cut corners, and lead ribs.
  const n = 14, foot = 95.4, rise = 9, at = (t) => { const a = t * 0.93 * (Math.PI / 2); return [5.15 * Math.cos(a) ** 0.92, foot + rise * Math.sin(a) ** 0.96]; }, ring = Array.from({ length: n + 1 }, (_, i) => { const [r, y] = at(i / n); return [cut(r, r * 0.42), y]; });
  for (let i = 0; i < n; i++) d.slopes(S.lead, ring[i][0], ring[i][1], ring[i + 1][0], ring[i + 1][1]);
  for (let s = 0; s < 8; s++) { const m = s % 2 ? 3 : 7; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const p = ([q, y]) => { const a = q[s], b = q[(s + 1) % 8], t = j / m; return [mix(a[0], b[0], t), mix(a[1], b[1], t), y + 0.03]; }; d.bar(S.lead, p(ring[i]), p(ring[i + 1]), j % m ? 0.1 : 0.22, j % m ? 0.12 : 0.2); } }
  const z = ring.at(-1)[1]; k.lid(S.lead, ring.at(-1)[0], z);
  // The lantern and its gold finial.
  d.box(S.trim, cu - 1.35, cu + 1.35, cv - 1.35, cv + 1.35, z - 0.6, z + 0.5); for (const f of around(sq(1.1))) { k.wall(S.stone, f, 0, f.long, z + 0.5, z + 3, 0, [{ u0: 0.6, u1: f.long - 0.6, y0: z + 0.7, y1: z + 2.7, deep: 0.3, arch: true, fill: (h, e) => k.pane(S.dark, f, h.u0, h.u1, h.y0, h.y1, e) }]); d.cornice(f, 0, f.long, z + 3.3, { out: 0.35, h: 0.45, m: S.trim, ends: [1, 1] }); } for (const [a, b] of sq(1.25)) { k.block(S.trim, side([a - 0.2, b], [a + 0.2, b]), 0, 0.4, z + 0.5, z + 2, -0.2, 0.2); d.urn(a, b, z + 3.3, 0.8, S.trim); }
  k.turned(S.trim, cu, cv, [[1.15, z + 3.3], [1.1, z + 3.7], [0.85, z + 4.3], [0.45, z + 4.8], [0.3, z + 5], [0.35, z + 5.2]], 12); k.turned(S.gold, cu, cv, [[0.3, z + 5.2], [0.12, z + 5.4], [0.3, z + 5.75], [0.12, z + 6.1], [0.05, z + 6.3], [0.03, z + 7.4]], 10);
}

/** A lion lying down with its head up, facing the street. */
function lion(d, u, v, z) {
  const m = S.lion, l = (a, b, r0, r1) => d.limb(m, [u + a[0], v + a[1], z + a[2]], [u + b[0], v + b[1], z + b[2]], r0, r1, 9);
  l([0, 1.6, 0.6], [0, 0.4, 0.75], 0.62, 0.62); l([0, 0.4, 0.75], [0, -0.7, 1], 0.62, 0.72); l([0, -0.6, 1], [0, -0.85, 1.7], 0.74, 0.66); l([0, -0.8, 1.75], [0, -1.05, 2.1], 0.66, 0.42); l([0, -1, 1.85], [0, -1.6, 1.75], 0.36, 0.24);
  for (const g of [-1, 1]) { l([g * 0.5, -0.5, 0.25], [g * 0.5, -2, 0.18], 0.26, 0.2); l([g * 0.6, 1.5, 0.45], [g * 0.7, 0.4, 0.3], 0.5, 0.3); l([g * 0.75, 1.1, 0.18], [g * 0.75, 0, 0.16], 0.2, 0.18); }
}
