// Draws St George's Bloomsbury: a temple porch, and beside it a tower with a stepped pyramid, a lion, a unicorn and a king on top.
//   node site/scripts/art/london-st-george.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, mix, person, side } from "./london-parts.mjs";

const ZERO = 25.5, G = 25.4, FLOOR = 28, C = [-11.1, 4.7], EAVES = 38.4; // The ground, the porch floor, the middle of the tower, and the top of the walls.
const B = { ...M, stone: "stone #cfc9bb", trim: "stone #dcd7ca", foot: "ashlar #bdb6a6" };
const { cos, sin, PI } = Math;

await landmark((d) => {
  const { k } = d, [cu, cv] = C, four = (h) => around(box(cu - h, cu + h, cv - h, cv + h)), sq = (h) => box(cu - h, cu + h, cv - h, cv + h), frame = (f, h, o = {}) => d.dress(f, h, 0, { m: B.trim, frame: 0.22, ...o });

  // ---------- The porch: six Corinthian columns in front, two more on each side, and a pediment ----------
  const P = [-9.1, 7.1, -16.1, -7.6];
  d.box(B.foot, P[0], P[1], P[2] - 0.2, P[3], 22, FLOOR); d.steps(side([P[0] + 1.6, P[2] - 0.2], [P[1] - 1.6, P[2] - 0.2]), 0, P[1] - P[0] - 3.2, G, FLOOR, 0, 0.24, B.foot); for (const u of [P[0] + 0.8, P[1] - 0.8]) d.box(B.foot, u - 0.8, u + 0.8, P[2] - 3.8, P[2], 22, FLOOR);
  {
    const f = side([P[0], P[2]], [P[1], P[2]]), L = f.long, xs = Array.from({ length: 6 }, (_, i) => mix(1, L - 1, i / 5)); d.columns(f, xs, -1, FLOOR, 36.6, 0.62, { cap: "leaf", m: B.stone, trim: B.trim, n: 18 }); for (const e of [-4, -7]) for (const u of [xs[0], xs[5]]) d.column(f, u, e, FLOOR, 36.6, 0.62, { cap: "leaf", m: B.stone, trim: B.trim, n: 18 });
    for (const [w, ends] of [[f, [1, 1]], [side([P[1], P[2]], [P[1], P[3]]), [1, 0]], [side([P[0], P[3]], [P[0], P[2]]), [0, 1]]]) { d.curb(B.stone, w, w === f ? 0 : 0.01, w.long, 36.6, 37.9, -1.6, -0.4); k.s.quad(B.stone, w.at(0, 36.6, -1.6), w.at(w.long, 36.6, -1.6), w.at(w.long, 36.6, -0.4), w.at(0, 36.6, -0.4)); d.cornice(w, 0, w.long, EAVES + 0.2, { from: -0.4, out: 0.8, h: 0.9, m: B.trim, teeth: 0.5, ends }); }
    d.face(B.dark, [0, -1, 0], ...box(P[0] + 1.6, P[1] - 1.6, P[2] + 1.6, P[3]).map(([u, v]) => [u, 37.2, -v])); d.pediment(f, L / 2, L / 2, EAVES + 0.3, 2.9, -0.9, -0.4, { m: B.stone, trim: B.trim, thick: 0.45, out: 0.75, teeth: 0.5 }); d.ridged(B.lead, P[0], P[1], P[2] + 0.4, P[3], EAVES + 0.2, 41.4, { along: "v", over: 0.4, wall: B.stone });
  }

  // ---------- The church ----------
  const W = -11.2, E = 10.3, S = -7.7, N = 17.2;
  {
    const f = side([W, S], [E, S]), h = [d.hole(f, 10.2, 2.1, FLOOR - 0.05, 32.4, { deep: 0.5, fill: d.plain(B.door) }), ...[5.6, 14.8].flatMap((u) => [d.hole(f, u, 1.4, FLOOR - 0.05, 31.2, { deep: 0.4, arch: true, fill: d.plain(B.door) }), d.hole(f, u, 1.4, 32.8, 35.6, { arch: true, cols: 3, rows: 4 })])]; k.wall(B.stone, f, 0, f.long, 22, 37.6, 0, h); h.forEach((x) => frame(f, x, { key: 0.3, sill: x.y0 > 30 })); d.cornice(f, 0, f.long, EAVES, { out: 0.55, h: 0.8, m: B.trim, ends: [1, 1] });
    for (const [w, n] of [[side([E, S], [E, -1]), 2], [side([E, 9], [E, N]), 2], [side([W, N], [W, 9]), 2], [side([W, 0.4], [W, S]), 2]]) { const at = bays(0.6, w.long - 0.6, n), r = [...at.map((u) => d.hole(w, u, 1.6, 31.4, 36, { arch: true, cols: 3, rows: 6 })), ...at.map((u) => d.hole(w, u, 1.5, 27, 29.6, { arch: true, cols: 3, rows: 3 }))]; k.wall(B.stone, w, 0, w.long, 22, 37.6, 0, r); r.forEach((x) => frame(w, x, { key: 0.25 })); d.cornice(w, 0, w.long, EAVES, { out: 0.55, h: 0.8, m: B.trim }); d.band(w, 0, w.long, 30.3, 30.7, 0.15, B.trim); k.block(B.foot, w, 0, w.long, 22, 26.6, 0, 0.15); }
    { const w = side([E, N], [W, N]); k.pane(B.stone, w, 0, w.long, 22, 37.6, 0); d.cornice(w, 0, w.long, EAVES, { out: 0.55, h: 0.8, m: B.trim, ends: [1, 1] }); }
    const apse = [[E, -1], [12.6, -0.2], [14.3, 2], [14.4, 5], [13.2, 7.6], [E, 9]]; for (let i = 0; i < 5; i++) { const w = side(apse[i], apse[i + 1]); k.pane(B.stone, w, 0, w.long, 22, 37.6, 0); d.cornice(w, 0, w.long, EAVES, { out: 0.45, h: 0.8, m: B.trim, ends: [0.3, 0.3] }); d.band(w, 0, w.long, 30.3, 30.7, 0.15, B.trim, [0.3, 0.3]); } k.lid(B.lead, [[W, S], [E, S], ...apse, [E, N], [W, N]], EAVES);
  }
  // The high middle, with half-round windows under its roof.
  { const r = [-7.9, 7.6, -3.4, 13]; for (const [i, f] of around(box(...r)).entries()) { k.pane(B.stone, f, 0, f.long, EAVES - 0.1, 42.6, 0); for (const u of bays(1, f.long - 1, 3)) { k.hoop(B.trim, f, [u, 39.6], [[1.75, 0], [1.75, 0.15], [1.45, 0.15], [1.45, 0.02]], 18, 0, 0.5); k.slab(B.glass, f, Array.from({ length: 15 }, (_, j) => [u + 1.45 * cos((PI * j) / 14), 39.6 + 1.45 * sin((PI * j) / 14)]), 0, 0.02); for (const g of [-0.5, 0.5]) k.block(B.white, f, u + g - 0.05, u + g + 0.05, 39.6, 40.9, 0.02, 0.07); } d.cornice(f, 0, f.long, 43.2, { out: 0.55, h: 0.7, m: B.trim, ends: [1, 1] }); if (i % 2 === 0) d.pediment(f, f.long / 2, f.long / 2, 43.2, 1.9, -0.3, 0, { m: B.stone, trim: B.trim, thick: 0.35, out: 0.5 }); } d.ridged(B.lead, r[0], r[1], r[2] + 0.1, r[3] - 0.1, 43.2, 45.1, { along: "v", over: 0.3 }); }
  // The north front: two rows of arches between flat piers and half columns, with a pediment.
  {
    const a = -7.7, b = 8, f = side([b, 21.4], [a, 21.4]), L = f.long, at = bays(0.4, L - 0.4, 5), h = [...at.map((u) => d.hole(f, u, 1.55, 27, 31, { arch: true, cols: 3, rows: 5 })), ...at.map((u) => d.hole(f, u, 1.55, 32.8, 36.4, { arch: true, cols: 3, rows: 5 }))]; k.wall(B.stone, f, 0, L, 22, 37.2, 0, h); h.forEach((x) => frame(f, x, { key: 0.2 }));
    for (let i = 0; i <= 5; i++) { const u = mix(0.45, L - 0.45, i / 5); d.pilaster(f, u, 0.62, 26.4, 31.6, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.3 }); d.pilaster(f, u, 0.55, 32.4, 37, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.25 }); } d.cornice(f, 0, L, 32.4, { out: 0.5, h: 0.7, m: B.trim, teeth: 0.5, ends: [1, 1] }); d.cornice(f, 0, L, 37.9, { out: 0.6, h: 0.8, m: B.trim, teeth: 0.5, ends: [1, 1] }); k.block(B.foot, f, 0, L, 22, 26.4, 0, 0.35);
    d.pediment(f, L / 2, L / 2, 37.9, 2.6, -0.4, 0, { m: B.stone, trim: B.trim, thick: 0.4, out: 0.55, teeth: 0.5 }); k.slab(B.glass, f, Array.from({ length: 13 }, (_, j) => [L / 2 + 1.1 * cos((PI * j) / 12), 38.4 + 1.1 * sin((PI * j) / 12)]), 0, 0.03); for (const w of [side([b, N], [b, 21.4]), side([a, 21.4], [a, N])]) { k.pane(B.stone, w, 0, w.long, 22, 37.9, 0); d.cornice(w, 0, w.long, 37.9, { out: 0.6, h: 0.8, m: B.trim }); d.cornice(w, 0, w.long, 32.4, { out: 0.5, h: 0.7, m: B.trim }); } d.ridged(B.lead, a, b, 17, 21.2, 37.9, 40.4, { along: "v", over: 0.4, wall: B.stone });
  }

  // ---------- The tower ----------
  for (const f of four(3.95)) {
    const c = f.long / 2, h = [d.hole(f, c, 1.9, 27.2, 31, { arch: true, cols: 3, rows: 4 }), d.hole(f, c, 2.1, 38.6, 42, { arch: true, deep: 0.4, fill: d.plain(B.door) })]; k.wall(B.stone, f, 0, f.long, 22, 43, 0, h); h.forEach((x) => frame(f, x, { frame: 0.4, key: 0.4 })); k.hoop(B.trim, f, [c, 40.95], [[2, 0], [2, 0.12], [1.75, 0.12]], 18, 0, 0.5); d.band(f, 0, f.long, 32.8, 33.4, 0.2, B.trim, [1, 1]); d.band(f, 0, f.long, 37.4, 37.9, 0.2, B.trim, [1, 1]); k.block(B.foot, f, 0, f.long, 22, 26.6, 0, 0.2); d.cornice(f, 0, f.long, 43.8, { out: 0.55, h: 0.8, m: B.trim, ends: [1, 1] });
  }
  k.lid(B.lead, sq(4), 43.8);
  // The clock stage, and above it a small temple with a porch on each side.
  for (const f of four(3)) { const c = f.long / 2; k.pane(B.stone, f, 0, f.long, 43.7, 47, 0); d.cornice(f, 0, f.long, 47.2, { out: 0.35, h: 0.4, m: B.trim, ends: [1, 1] }); k.hoop(B.gold, f, [c, 45.4], [[1.12, 0], [1.12, 0.14], [1, 0.14]], 24); k.hoop(B.door, f, [c, 45.4], [[1, 0.1], [0.01, 0.1]], 24); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; k.s.bar(B.gold, f.at(c + 0.72 * cos(a), 45.4 + 0.72 * sin(a), 0.12), f.at(c + 0.94 * cos(a), 45.4 + 0.94 * sin(a), 0.12), -0.04, 0.04); } for (const [a, l] of [[1.2, 0.45], [-0.9, 0.7]]) k.s.bar(B.gold, f.at(c, 45.4, 0.14), f.at(c + l * cos(a), 45.4 + l * sin(a), 0.14), -0.04, 0.04); }
  for (const [a, b] of sq(3.35)) { d.box(B.stone, a - 0.5, a + 0.5, b - 0.5, b + 0.5, 43.8, 46.8); d.box(B.trim, a - 0.65, a + 0.65, b - 0.65, b + 0.65, 46.8, 47.15); } k.lid(B.lead, sq(3.3), 47.2);
  for (const f of four(2.6)) {
    const c = f.long / 2; k.wall(B.stone, f, 0, f.long, 47.1, 52, 0, [d.hole(f, c, 1.05, 47.6, 51.4, { deep: 0.5, fill: () => (h, e) => { k.pane(B.door, f, h.u0, h.u1, h.y0, h.y1, e); for (let y = h.y0 + 0.3; y < h.y1; y += 0.4) k.block("metal #55585a", f, h.u0, h.u1, y, y + 0.13, e, e + 0.2); } })]);
    for (const u of [-1.95, -0.68, 0.68, 1.95]) d.column(f, c + u, 0.45, 47.2, 51.5, 0.24, { cap: "leaf", m: B.stone, trim: B.trim, n: 10 }); k.block(B.stone, f, c - 2.25, c + 2.25, 51.5, 52.2, 0, 0.72); d.cornice(f, c - 2.25, c + 2.25, 52.6, { from: 0.72, out: 0.3, h: 0.45, m: B.trim, ends: [0, 0] }); d.pediment(f, c, 2.25, 52.6, 0.95, 0, 0.72, { m: B.stone, trim: B.trim, thick: 0.22, out: 0.3 }); d.cornice(f, 0, f.long, 52.6, { out: 0.3, h: 0.5, m: B.trim, ends: [1, 1] });
  }
  d.box(B.stone, cu - 2.65, cu + 2.65, cv - 2.65, cv + 2.65, 52.5, 54.2); for (const f of four(2.65)) d.band(f, 0, f.long, 53.9, 54.25, 0.18, B.trim, [1, 1]);
  // Fifteen steps up to a round altar, and the king in Roman dress.
  { const n = 15; for (let i = 0; i < n; i++) { const h = mix(2.35, 0.72, i / (n - 1)), z = 54.2 + i * 0.62; d.box(B.stone, cu - h, cu + h, cv - h, cv + h, z, z + 0.62); d.box(B.trim, cu - h - 0.05, cu + h + 0.05, cv - h - 0.05, cv + h + 0.05, z + 0.5, z + 0.62); } k.turned(B.trim, cu, cv, [[0.85, 63.5], [0.85, 63.75], [0.62, 63.9], [0.6, 64.8], [0.78, 65], [0.78, 65.2], [0.1, 65.22]], 20); const f = side([cu - 1, cv], [cu + 1, cv]); person(d, f, 1, 0, 65.2, 3.5, B.stone, { robe: true, raise: 0.35 }); }
  // Two lions and two unicorns that climb around the foot of the pyramid.
  for (const [i, f] of four(2.45).entries()) {
    const c = f.long / 2, horn = i % 2, g = horn ? 1 : -1, p = (u, z, o = 0.35) => [...f.plan(c + g * u, o), z], l = (a, b, r, q) => d.limb(B.stone, a, b, r, q, 8);
    l(p(1.9, 54.7), p(0.6, 55.3), 0.78, 0.62); l(p(1.9, 54.8), p(2.3, 55.4), 0.75, 0.5); l(p(0.7, 55.2), p(-0.1, 56), 0.68, 0.48); l(p(-0.15, 55.95), p(-0.5, 56.5), 0.48, 0.34); l(p(-0.4, 56.5), p(-1.1, 56.2), 0.34, 0.16); // Body, haunch, neck and head.
    for (const [a, b] of [[p(0.4, 55.2, 0.6), p(-0.8, 54.9, 0.75)], [p(0.4, 55.4, 0.15), p(-0.7, 55.5, 0.3)], [p(2, 54.8, 0.6), p(1, 54.35, 0.8)], [p(2.2, 55.4, 0.4), p(2.85, 55.2, 0.5)]]) l(a, b, 0.2, 0.12); l(p(2.85, 55.2, 0.5), p(2.6, 56.1, 0.4), 0.1, 0.13); if (horn) d.limb(B.gold, p(-0.75, 56.55), p(-1.35, 57.9), 0.07, 0.01, 6); else k.turned(B.stone, ...f.plan(c + g * -0.35, 0.35), [[0.3, 55.6], [0.62, 56], [0.62, 56.6], [0.25, 57]], 9);
    k.turned(B.trim, ...f.plan(c, 0.5), [[0.4, 54.25], [0.45, 54.7], [0.3, 54.9], [0.35, 55.1], [0.05, 55.4]], 9);
  }
}, {
  zero: ZERO, turn: 36.25, building: "w51755264", id: "st-georges-bloomsbury", name: "St George's Bloomsbury", at: [51.517712, -0.124726], notes: "Plan and heights are from the Environment Agency's laser scans. The tower, the porch and the north front are estimated from photos. The lions, the unicorns and the statue are simple shapes. The east and west sides are partly estimated.",
});
