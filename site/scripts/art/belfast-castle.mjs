// Draws Belfast Castle on the slope of Cave Hill: a Scottish baronial house of warm sandstone, with a square tower, stepped gables, round corner turrets and a curling stair.
//   node site/scripts/art/belfast-castle.mjs places/gb/belfast
// Plan and heights: Belfast's laser scan of 2006. South and east fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { CITY } from "../../../packages/opencities/src/builder/belfast.mjs";
import { groundAt } from "./belfast-ground.mjs";
import { arc, around, bays, box, landmark, mix, side } from "./london-kit.mjs";

// Heights are meters above the garden, which is 120.2 m above the sea. The yard on the other side is 5 m higher.
const C = { stone: "ashlar #b59d82", trim: "stone #c6b094", dark: "ashlar #998871", slate: "slate #58555c", red: "paint #a8363a", glass: "glass #3a4148", door: "paint #9c2f33", lead: "lead #7f8588", iron: "metal #3a3c3e", pot: "brick #a8674a" }, GARDEN = 120.2, AT = [54.64272, -5.94225];
const LOW = -3, FLOOR = 4.8, EAVES = 13.3, { max, PI, cos, sin } = Math;

await landmark((d) => {
  const { k } = d;
  const red = (cols = 2, rows = 2) => (f) => d.sash(f, cols, rows, { m: C.red, bar: 0.09, edge: 0.14, glass: C.glass });
  const row = (y, w, at, o = {}) => ({ y, w, at, frame: 0.24, m: C.trim, fill: red(o.cols, o.rows), ...o });
  /** A steep gable whose edges climb in steps, with a stone ball on its tip. */
  const gable = (f, c, half, y, rise, { d0 = -0.5, d1 = 0.06, steps = 7, holes = [], m = C.stone, ball = true } = {}) => {
    const pts = []; for (let i = 0; i < steps; i++) { const u = half * (1 - i / steps), z = y + (rise * (i + 1)) / (steps + 0.3); pts.push([u, i ? y + (rise * i) / (steps + 0.3) : y], [u, z]); }
    const tip = 0.3, top = y + rise + 0.25, line = [...pts, [tip, pts.at(-1)[1]], [tip, top]];
    k.slab(m, f, [...line.map(([u, z]) => [c + u, z]), ...[...line].reverse().map(([u, z]) => [c - u, z])], d0, d1);
    for (let i = 0; i < steps; i++) for (const e of [-1, 1]) { const u = half * (1 - i / steps), w = half / steps, z = y + (rise * (i + 1)) / (steps + 0.3); d.curb(C.trim, f, c + (e > 0 ? u - w - 0.02 : -u - 0.06), c + (e > 0 ? u + 0.06 : -u + w + 0.02), z, z + 0.12, d0 - 0.06, d1 + 0.08); }
    for (const [u, w, y0, y1] of holes) { const h = { u0: u - w / 2, u1: u + w / 2, y0, y1 }; d.dress(f, h, d1, { frame: 0.2, m: C.trim }); red()(f)(h, d1 + 0.02); }
    if (ball) { const [x, , z] = f.at(c, 0, (d0 + d1) / 2); k.turned(C.trim, x, -z, [[0.3, top], [0.34, top + 0.12], [0.12, top + 0.3], [0.1, top + 0.6], [0.26, top + 0.75], [0.27, top + 0.95], [0.02, top + 1.25]], 8); }
  };
  /** A small window under its own stepped gable, on the edge of the roof. */
  const dormer = (f, c, y = EAVES, half = 1.05, back = -2.4) => { d.curb(C.stone, f, c - half, c + half, y - 0.4, y + 1.9, back, 0.05); gable(f, c, half, y + 1.9, 1.9, { steps: 4, d0: -0.45, d1: 0.07 }); const h = { u0: c - 0.5, u1: c + 0.5, y0: y + 0.1, y1: y + 1.75 }; d.dress(f, h, 0.05, { frame: 0.18, m: C.trim }); red()(f)(h, 0.08); for (const e of [-1, 1]) d.face(C.slate, [f.t[0] * e, 1, -f.t[1] * e], f.at(c + e * (half + 0.12), y + 1.85, -0.4), f.at(c + e * (half + 0.12), y + 1.85, back - 1), f.at(c, y + 3.4, back - 1), f.at(c, y + 3.4, -0.4)); };
  /** A round turret with a pointed slate roof. With `hang`, it grows out of the wall there. */
  const turret = (u, v, r, foot, eaves, tip, { hang = 0, holes = [], n = 20 } = {}) => {
    if (hang) k.turned(C.trim, u, v, [[0.05, foot - hang], ...Array.from({ length: 6 }, (_, i) => [[r * (0.25 + 0.15 * i), foot - hang + (hang * (i + 0.5)) / 6], [r * (0.35 + 0.15 * i), foot - hang + (hang * (i + 0.7)) / 6]]).flat(), [r + 0.08, foot]], n);
    k.turned(C.stone, u, v, [[r, foot], [r, eaves]], n); k.turned(C.trim, u, v, [[r, eaves - 0.75], [r + 0.08, eaves - 0.7], [r + 0.08, eaves - 0.45], [r, eaves - 0.4]], n); k.turned(C.trim, u, v, [[r, eaves - 0.2], [r + 0.2, eaves], [r + 0.2, eaves + 0.06]], n); k.turned(C.red, u, v, [[r + 0.2, eaves + 0.05], [r + 0.3, eaves + 0.08], [r + 0.3, eaves + 0.2], [r + 0.1, eaves + 0.25]], n);
    k.turned(C.slate, u, v, [[r + 0.24, eaves + 0.18], [r * 0.93, eaves + 0.6], [0.1, tip]], n); k.turned(C.iron, u, v, [[0.09, tip - 0.1], [0.05, tip + 1.3]], 6); for (const a of [0, 1]) d.bar(C.iron, [u - 0.35 * a, v - 0.35 * (1 - a), tip + 0.8], [u + 0.35 * a, v + 0.35 * (1 - a), tip + 0.8], 0.03);
    for (const [deg, y0, y1, w] of holes) { const a = (deg * PI) / 180, p = [u + cos(a) * r, v + sin(a) * r], f = side([p[0] + sin(a), p[1] - cos(a)], [p[0] - sin(a), p[1] + cos(a)]), h = { u0: 1 - w / 2, u1: 1 + w / 2, y0, y1 }; for (const [a0, a1, z0, z1] of [[-0.16, 0, y0 - 0.15, y1 + 0.2], [w, w + 0.16, y0 - 0.15, y1 + 0.2], [0, w, y0 - 0.15, y0], [0, w, y1, y1 + 0.2]]) k.block(C.trim, f, h.u0 + a0, h.u0 + a1, z0, z1, -0.3, 0.05); red()(f)(h, 0.02); }
  };
  const chimney = (u, v, w, l, z1, pots = 3) => { d.chimney(u, v, w, l, EAVES, z1, { m: C.dark, cap: C.trim, pot: C.pot, pots }); d.box(C.trim, u - w / 2 - 0.1, u + w / 2 + 0.1, v - l / 2 - 0.1, v + l / 2 + 0.1, z1 - 1.1, z1 - 0.9); };
  /** Pipes in the same red as the windows. */
  const pipe = (f, u, y1 = EAVES) => d.curb(C.red, f, u - 0.07, u + 0.07, 0, y1, 0.03, 0.18);
  const belts = (f, ends = [0, 0]) => { d.band(f, 0, f.long, FLOOR - 0.2, FLOOR, 0.12, C.trim, ends); d.band(f, 0, f.long, 9, 9.18, 0.1, C.trim, ends); };
  const eave = (f, a, b) => { d.band(f, a, b, EAVES - 0.25, EAVES, 0.16, C.trim); d.band(f, a - 0.05, b + 0.05, EAVES, EAVES + 0.16, 0.32, C.red); };

  // ---------- The house ----------
  const S = -8.8, E = 15.6, N = 19.2, T = -5.4;
  // South, toward the garden: a bay beside the tower, a wide gable, then a bay window under a carved crown.
  {
    const f = side([T, S], [E, S]), U = (u) => u - T; d.front(f, 0, f.long, LOW, EAVES, [row([0.9, 2.6], 0.95, [1.6, 5, 7.4].map(U)), row([5, 8], 1.15, [-3.2, -1.6, 1.2, 3, 4.8].map(U)), row([10.1, 12.6], 1.15, [-2.4, 2.1, 3.9, 11].map(U)), row([0.2, 2.7], 1.05, [-0.6].map(U), { fill: d.plain(C.door), sill: false })], { m: C.stone });
    belts(f, [0, 1]); eave(f, 0, U(-0.5)); eave(f, U(6.5), U(13.9)); gable(f, U(3), 3.5, EAVES, 6.2, { steps: 9, holes: [[U(2.35), 0.85, 14.2, 15.9], [U(3.65), 0.85, 14.2, 15.9]] }); dormer(f, U(-2.4)); dormer(f, U(11)); for (const u of [-4.5, -0.6, 6.6]) pipe(f, U(u));
    // The bay window hangs on a stone foot.
    const c = [11, S + 0.25], r = 1.75, ring = arc(c, r, 180, 360, 12); k.turned(C.trim, ...c, [[0.1, 2], ...[0.35, 0.6, 0.85, 1.1, 1.35, 1.6].flatMap((q, i) => [[q, 2.1 + i * 0.42], [q + 0.14, 2.35 + i * 0.42]]), [r + 0.1, 4.85]], 20); k.turned(C.trim, ...c, [[r, 4.8], [r, 5.2], [r - 0.05, 5.25]], 24);
    for (let i = 0; i < 12; i++) { const w = side(ring[i], ring[i + 1]); if (i % 3 === 0) k.pane(C.trim, w, 0, w.long, 5, 8.4, 0); else { k.pane(C.glass, w, 0, w.long, 5.2, 8.1, -0.1); d.curb(C.red, w, 0, w.long, 6.6, 6.72, -0.1, -0.02); if (i % 3 === 1) d.curb(C.red, w, 0, 0.1, 5.2, 8.1, -0.12, -0.02); else d.curb(C.red, w, w.long - 0.1, w.long, 5.2, 8.1, -0.12, -0.02); } }
    k.turned(C.trim, ...c, [[r - 0.1, 8.05], [r + 0.08, 8.1], [r + 0.08, 8.9], [r + 0.25, 9.1], [r + 0.25, 9.4], [0.1, 9.5]], 24); for (const [i, p] of arc(c, r + 0.05, 182, 358, 14).entries()) { const h = i % 2 ? 0.75 : 1.1; k.turned(C.dark, ...p, [[0.2, 9.35], [0.26, 9.35 + h * 0.5], [0.1, 9.35 + h * 0.8], [0.14, 9.35 + h]], 6); }
  }
  // East, toward the city: a gable end, a round tower and the stair, then two smaller gables.
  {
    const f = side([E, S], [E, N]), V = (v) => v - S; d.front(f, 0, f.long, LOW, EAVES, [row([0.9, 2.6], 0.8, [-5.6, -4, -0.4, 10.6, 13.6].map(V)), row([5, 8], 1.05, [-5.7, -3.9, 9.4, 12.4, 15.4].map(V)), row([5, 8.2], 1.2, [0.9].map(V), { sill: false }), row([10.1, 12.6], 1.05, [-4.8, 0.4, 9.4, 12.1, 13.5, 16.3].map(V))], { m: C.stone });
    belts(f, [1, 0]); gable(f, V(-4.7), 4, EAVES, 6.6, { steps: 10, holes: [[V(-5.3), 0.75, 14.4, 16.1], [V(-4.1), 0.75, 14.4, 16.1]] }); eave(f, V(-0.6), V(10.6)); eave(f, V(14.8), V(N) - 0.3); dormer(f, V(0.6)); gable(f, V(12.8), 2.3, EAVES, 4.4, { steps: 6, holes: [[V(12.8), 0.85, 13.8, 15.4]] }); dormer(f, V(16.4)); for (const v of [-0.9, 2.6, 10.6]) pipe(f, V(v));
    turret(E - 0.3, S + 0.3, 1.45, 10, 15.2, 19.6, { hang: 1.9, holes: [[-45, 12.4, 13.7, 0.5]] });
    turret(E - 0.2, N - 0.4, 1.7, LOW, 14.3, 18.6, { holes: [[20, 5.4, 7.6, 0.7], [20, 10.3, 12, 0.6], [-40, 10.3, 12, 0.6]] });
    turret(E - 0.3, 5.5, 2.35, LOW, 14.5, 20.4, { n: 28, holes: [-52, 0, 52].flatMap((a) => [[a, 5, 8.1, 1.15], [a, 10, 12.7, 1.05]]) }); k.turned(C.trim, E - 0.3, 5.5, [[2.35, FLOOR - 0.2], [2.5, FLOOR - 0.2], [2.5, FLOOR], [2.35, FLOOR + 0.02]], 28); k.turned(C.trim, E - 0.3, 5.5, [[2.35, 9], [2.45, 9], [2.45, 9.18], [2.35, 9.2]], 28);
    // The stair starts at a landing before the garden door, and curls down around the round tower.
    const p = Array.from({ length: 27 }, (_, i) => { const a = ((-62 + i * 5.4) * PI) / 180; return [E - 0.3 + 2.6 * cos(a) + (i > 15 ? (i - 15) * 0.1 : 0), 5.5 + 2.75 * sin(a) + (i > 15 ? (i - 15) * 0.14 : 0)]; }), q = Array.from({ length: 27 }, (_, i) => { const a = ((-62 + i * 5.4) * PI) / 180, r = 4.6 + max(0, i - 15) * 0.07; return [E - 0.3 + r * cos(a), 5.5 + (r + 0.1) * sin(a) + max(0, i - 15) * 0.1]; });
    for (let i = 0; i < 26; i++) { const z = FLOOR - 0.15 - i * 0.18, plan = [p[i], q[i], q[i + 1], p[i + 1]]; d.prism(C.trim, C.trim, plan, i < 9 ? z - 0.7 : -1, z); if (i < 9) k.lid(C.dark, plan, z - 0.7, true); const w = side(q[i], q[i + 1]); d.curb(C.trim, w, -0.02, w.long + 0.02, z + 0.8, z + 1, -0.22, 0.04); d.curb(C.trim, w, w.long / 2 - 0.07, w.long / 2 + 0.07, z, z + 0.85, -0.16, -0.02); }
    for (const j of [0, 9, 26]) { const [x, y] = q[j], z = FLOOR - 0.15 - j * 0.18; d.box(C.trim, x - 0.25, x + 0.25, y - 0.25, y + 0.25, z - 0.4, z + 1.2); d.ball(x, y, z + 1.2, 0.24, C.trim, 8); }
    d.prism(C.trim, C.trim, [[E, 0], [17.7, 0], [17.7, 2.2], [E, 3.2]], 3.9, FLOOR - 0.13); k.lid(C.dark, [[E, 0], [17.7, 0], [17.7, 2.2], [E, 3.2]], 3.9, true); for (const w of [side([E, 0], [17.7, 0]), side([17.7, 0], [17.7, 2])]) d.balustrade(w, 0, w.long, FLOOR - 0.13, FLOOR + 0.85, { every: 9, d0: -0.25, d1: 0, m: C.trim, gap: 0.3 }); for (const v of [0.3, 1.9]) d.limb(C.trim, [E, v, 2.4], [17.4, v, 3.95], 0.26);
  }
  // North and west, toward the yard and the hill.
  {
    const n = side([E, N], [-9.6, N]); d.front(n, 0, n.long, LOW, EAVES, [row([5.3, 7.8], 1.05, [3, 5.6, 9.4]), row([10.1, 12.4], 1.05, [3, 5.6, 9.4, 13, 17, 21])], { m: C.stone }); d.band(n, 0, n.long, 9, 9.18, 0.1, C.trim); gable(n, 5.1, 4.5, EAVES, 5.6, { steps: 8, holes: [[5.1, 0.85, 14, 15.6]] }); gable(n, 13.9, 3.6, EAVES, 5.4, { steps: 8, holes: [[13.9, 0.85, 14, 15.6]] }); eave(n, 17.5, n.long);
    const w = side([-9.6, N], [-9.6, 7.4]); d.front(w, 0, w.long, LOW, EAVES, [row([6.3, 8.4], 1, bays(0, w.long, 4)), row([10.1, 12.4], 1, bays(0, w.long, 4))], { m: C.stone }); d.band(w, 0, w.long, 9.2, 9.4, 0.1, C.trim); gable(w, w.long / 2, 4.6, EAVES, 5.4, { steps: 8, holes: [[w.long / 2, 0.85, 14, 15.6]] }); eave(w, 0, 1.2); eave(w, w.long - 1.2, w.long);
    const s = side([-9.6, 7.4], [-2.2, 7.4]); d.front(s, 0, s.long, LOW, EAVES, [row([10.9, 12.6], 1, [2.2, 4.8])], { m: C.stone }); eave(s, 0, s.long); const x = side([-2.2, 7.4], [-2.2, -1]); d.front(x, 0, x.long, LOW, EAVES, [row([10.9, 12.6], 1, [2.4, 5.8])], { m: C.stone }); eave(x, 0, x.long); k.pane(C.stone, side([-2.2, -1], [T, -1]), 0, 3.2, LOW, EAVES, 0);
    // The entrance hall and its porch.
    const h = box(-11.6, -2.2, 0, 7.4); d.prism(C.stone, C.lead, h, LOW, 9.7); for (const f of around(h)) d.battlements(f, 0, f.long, 9.7, { h: 0.45, low: 0.45, w: 0.9, gap: 0.6, m: C.stone, cap: C.trim }); { const f = side([-11.6, 7.4], [-11.6, 0]); for (const u of [1.8, 4.2]) { const o = { u0: u - 0.5, u1: u + 0.5, y0: 6.4, y1: 8.6 }; d.dress(f, o, 0, { frame: 0.2, m: C.trim }); red()(f)(o, 0.03); } }
    const q = box(-17.2, -11.6, 0.6, 5); for (const [u, v] of [[-16.8, 1], [-16.8, 4.6]]) d.box(C.trim, u - 0.45, u + 0.45, v - 0.45, v + 0.45, 3, 7.6); for (const f of [side([-17.2, 5], [-17.2, 0.6]), side([-17.2, 0.6], [-11.6, 0.6]), side([-11.6, 5], [-17.2, 5])]) { d.curb(C.trim, f, 0, f.long, 7.6, 9, -0.7, 0); d.battlements(f, 0, f.long, 9, { h: 0.4, low: 0.4, w: 0.8, gap: 0.55, m: C.trim, cap: C.trim }); } k.lid(C.lead, q, 9); k.lid(C.dark, q, 7.6, true); { const f = side([-11.6, 5], [-11.6, 0.6]); k.pane(C.door, f, 1.2, 3.2, 5, 7.4, 0.04); }
  }
  // Roofs, one ridge behind each long front.
  d.ridged(C.slate, T, E - 0.45, S - 0.25, -0.6, EAVES + 0.05, 18.3, { wall: C.stone, cap: C.lead }); d.ridged(C.slate, 5.9, E + 0.25, -4.7, N - 0.45, EAVES + 0.05, 18.2, { along: "v", wall: C.stone, cap: C.lead }); d.ridged(C.slate, -2.4, 5.9, -4.7, N - 0.45, EAVES + 0.05, 18.2, { along: "v", wall: C.stone, cap: C.lead }); d.ridged(C.slate, -9.2, 2, 7.2, N + 0.2, EAVES + 0.05, 18.1, { wall: C.stone, cap: C.lead });
  for (const [a, v] of [[S, 1], [E, 0]]) { const c = v ? 3 : 12.8, half = v ? 3.4 : 2.2, z = v ? 19.2 : 17.4; if (v) d.ridged(C.slate, c - half, c + half, a + 0.4, -4.7, EAVES, z, { along: "v" }); else d.ridged(C.slate, 10.6, a - 0.4, c - half, c + half, EAVES, z); }
  for (const [u, v, w, l, z, n] of [[7.2, -4.7, 1.1, 2.6, 21.4, 4], [10.6, -1.4, 2.8, 1.1, 20.6, 5], [-0.4, -4.7, 1, 2, 20.6, 3], [6.8, 14.4, 1.1, 2.4, 21, 4], [10.6, 8.4, 2.4, 1.1, 20.2, 4], [-5.4, 8, 2, 1, 20.4, 3], [-2.6, 17.4, 2.4, 1.1, 21.2, 4]]) chimney(u, v, w, l, z, n);

  // ---------- The tower ----------
  {
    const q = box(-15.4, T, -12.6, 0.2), [s, e, n, w] = around(q), top = 21.6, m = s.long / 2;
    d.front(s, 0, s.long, LOW, top, [row([1, 2.5], 0.8, [m + 0.4]), row([5, 8], 1.15, [m + 0.4]), row([10.2, 12.6], 1.05, [m + 0.4]), row([14.4, 16.6], 1, [m + 0.4]), row([18.6, 20], 0.7, [m - 0.8, m + 1.5])], { m: C.stone });
    d.front(e, 0, e.long, LOW, top, [row([0.2, 2.5], 1.1, [2.6], { arch: true, fill: d.plain(C.door), sill: false }), row([5, 7.8], 1.1, [2.6]), row([10.6, 11.9], 0.6, [1.9]), row([14.8, 16], 0.6, [2.3]), row([18.6, 20], 0.7, [2.3, 8]), row([14.8, 16], 0.6, [8])], { m: C.stone });
    d.front(n, 0, n.long, LOW, top, [row([11.4, 13.4], 0.9, [3, 6.8]), row([16.4, 18.4], 0.9, [3, 6.8])], { m: C.stone }); d.front(w, 0, w.long, LOW, top, [row([6.6, 8.8], 0.95, [4, 9]), row([11.4, 13.4], 0.9, [4, 9]), row([16.4, 18.4], 0.9, [4, 9])], { m: C.stone });
    // The top storey stands out on small stone brackets.
    for (const f of [s, e, n, w]) { belts(f, [1, 1]); k.row(C.trim, f, 0.2, f.long - 0.2, 0.72, 0.36, top - 1, top - 0.45, -0.05, 0.28); k.row(C.trim, f, 0.2, f.long - 0.2, 0.72, 0.36, top - 0.45, top + 0.05, -0.05, 0.6); d.band(f, 0, f.long, top, top + 0.3, 0.75, C.trim, [1, 1]); d.curb(C.stone, f, -0.6, f.long + 0.6, top + 0.3, 23.1, 0.1, 0.65); d.battlements(f, -0.6, f.long + 0.6, 23.1, { h: 0.55, low: 0.25, w: 1.1, gap: 0.6, d0: 0.1, d1: 0.65, m: C.stone, cap: C.trim }); }
    k.lid(C.lead, box(-16.1, T + 0.7, -13.3, 0.9), top + 0.28); k.lid(C.trim, box(-16.1, T + 0.7, -13.3, 0.9), top, true);
    // The house on top, with a gable toward the garden and one toward the hill.
    const h = box(-13.6, -8.2, -10.9, -0.8); d.prism(C.stone, null, h, top, 24.4); for (const f of [side([-13.6, -10.9], [-8.2, -10.9]), side([-8.2, -0.8], [-13.6, -0.8])]) gable(f, 2.7, 2.7, 24.4, 3.5, { steps: 6, holes: [[2.7, 0.8, 23.6, 25.1]] }); d.ridged(C.slate, -13.75, -8.05, -10.6, -1.1, 24.35, 27.1, { along: "v", wall: C.stone, cap: C.lead });
    // A square turret on the corner by the garden, and a red-framed lookout beside it.
    const t = box(-7.7, T + 0.75, -13.35, -10.5); d.prism(C.stone, C.lead, t, top + 0.3, 25.5); for (const f of around(t)) d.battlements(f, 0, f.long, 25.4, { h: 0.45, low: 0.2, w: 0.8, gap: 0.5, m: C.stone, cap: C.trim }); { const f = side([T + 0.62, -10.5], [T + 0.62, -7.6]); k.pane(C.glass, f, 0, f.long, 23.3, 25, 0); for (const u of [0, 0.93, 1.86, 2.8]) d.curb(C.red, f, u, u + 0.12, 23.2, 25.1, -0.05, 0.06); for (const y of [23.2, 25]) d.curb(C.red, f, 0, f.long, y, y + 0.14, -0.05, 0.08); d.box(C.lead, -8.2, T + 0.65, -10.5, -7.6, 25.1, 25.25); }
    chimney(-6.6, -6.4, 1.4, 2.4, 28.2, 4); chimney(-9.2, -2.8, 2.2, 1, 28.4, 3);
    turret(-15.3, -12.5, 1.9, LOW, 24.6, 30, { n: 24, holes: [[6.6, 7.8], [11.2, 12.4], [15.2, 16.4], [18.9, 20.1], [22.2, 23.5]].flatMap(([a, b], i) => [[i % 2 ? 250 : 285, a, b, 0.55]]) }); k.turned(C.trim, -15.3, -12.5, [[1.9, 21.2], [2.02, 21.3], [2.02, 21.6], [1.9, 21.7]], 24); k.turned(C.trim, -15.3, -12.5, [[1.9, FLOOR + 4.2], [2.02, FLOOR + 4.25], [2.02, FLOOR + 4.45], [1.9, FLOOR + 4.5]], 24);
  }

  // ---------- The lower wing toward the hill, and the wall between the yard and the garden ----------
  { const q = box(-8.4, 3.2, N, 31.6), [, e, n, w] = around(q); for (const f of [e, n, w]) { d.front(f, 0, f.long, -5, 6.9, [row([5.2, 6.6], 0.9, bays(0, f.long, 4), { sill: false })], { m: C.stone }); } d.ridged(C.slate, -8.6, 3.4, N, 31.4, 6.85, 9.9, { along: "v", wall: C.stone, cap: C.lead }); gable(n, n.long / 2, n.long / 2, 6.9, 3.6, { steps: 8 }); d.chimney(-2.6, 25, 1, 2, 8, 11.6, { m: C.dark, cap: C.trim, pot: C.pot, pots: 3 }); }
  { const f = side([-12.2, -13], [-12.2, -34]), g = side([-12.2, -34], [-12.2, -13]); for (const w of [f, g]) k.pane(C.dark, w, 0, w.long, -2, 6, 0.3); d.curb(C.trim, f, 0, f.long, 6, 6.2, -0.4, 0.4); for (let u = 1; u < f.long; u += 1.9) { const [x, , z] = f.at(u, 0, 0); d.box(C.dark, x - 0.3, x + 0.3, -z - 0.45, -z + 0.45, 6.2, 6.7); } }
}, {
  zero: groundAt(AT, GARDEN) - GARDEN, turn: -28.6, building: "w14926876", id: "belfast-castle", name: "Belfast Castle", at: AT, source: CITY.url, credit: CITY.name,
  notes: "Plan and heights are from Belfast's laser scan of 2006. The south and east fronts are drawn from photos. The entrance side, the wing toward the hill and all details under a meter are estimated.",
});
