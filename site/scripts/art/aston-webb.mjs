// The Joseph Chamberlain Memorial Clock Tower ("Old Joe") and the half circle of domed buildings around it, at the University of Birmingham. Both are by Aston Webb and Ingress Bell, and opened in 1909.
// Outlines come from OpenStreetMap, and the heights of roofs, domes and turrets from the Environment Agency's laser scan (LIDAR Composite 2022, first return, 1 m). The tower's parts are measured in an openly licensed photo from the air, scaled to its height.
// Windows, friezes and colors are read from openly licensed photos, so parts smaller than about a meter are estimated.
// Run with: node site/scripts/art/aston-webb.mjs places/gb/birmingham
// Or save one as a file: node site/scripts/art/aston-webb.mjs --save out.glb [joe]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { steps, UP } from "./football-ground.mjs";
import { glb, mix } from "./tools.mjs";
import { kit } from "./walls-and-domes.mjs";

const { PI, cos, sin, hypot } = Math, rad = (d) => (d * PI) / 180;
/** The middle of the tower, and the direction from it through the Great Hall, in degrees north of east. "Along" runs that way, almost south, and "across" is to the east. Heights are above the court, which is 137.8 m above the sea. */
const MID = [52.449837, -1.930645], TURN = 263.2;

const BRICK = "brick #a44a30", DEEP = "brick #8f3f2b", STONE = "ashlar #cabd9d", LEAD = "lead #9aa1a6", ROOF = "slate #6d6f70", GLASS = "glass #46525b", DARK = "paint #2b2a2a", WHITE = "paint #f2f0e8", TIN = "metal #b9bdbf", BLACK = "paint #1b1b1c", GREY = "metal #8d9294";

export function astonWebb() {
  const { g, face, flat, walls, solid, tube, pane, panes, ring, dome, turret } = kit({ turn: TURN }), LOW = -9.5;
  /** Each wall of a plan, with its outward side. */
  const sides = (plan) => { const next = (i) => plan[(i + 1) % plan.length], way = Math.sign(plan.reduce((t, a, i) => t + a[0] * next(i)[1] - next(i)[0] * a[1], 0)); return plan.map((a, i) => { const b = next(i); return [a, b, [(b[1] - a[1]) * way, (a[0] - b[0]) * way]]; }); };
  const turned = (c, deg) => (s, t) => { const a = rad(deg); return [c[0] + s * cos(a) - t * sin(a), c[1] + s * sin(a) + t * cos(a)]; };

  // ---------- The five domed pavilions ----------
  const pavilion = (c, deg, half, { eaves, drum, r, spring, crown, tip, tower, thick, door }) => {
    const at = turned(c, deg), plan = [at(-half, -half), at(half, -half), at(half, half), at(-half, half)];
    walls([[STONE, LOW, 0.9], [BRICK, 0.9, eaves - 5], [STONE, eaves - 5, eaves - 4.6], [BRICK, eaves - 4.6, eaves - 1.6], [STONE, eaves - 1.6, eaves]], plan, { closed: true }); flat(ROOF, plan, eaves - 0.9);
    // The side to the court has a tall row of windows below a frieze in pale stone.
    const [a, b] = [plan[3], plan[0]], n = [a[0] - c[0] + b[0] - c[0], a[1] - c[1] + b[1] - c[1]], z = eaves - 6.4;
    pane(a, b, n, half, half * 1.15, eaves - 4.1, eaves - 2.2, { m: STONE, frame: null });
    if (!door) for (const i of [-1, 0, 1]) pane(a, b, n, half + i * half * 0.42, half * 0.34, 1.4, z, { bars: 1 });
    // The drum, with a round-topped window on every second side.
    const D = ring(c, r + 0.7, 8, deg);
    walls([[BRICK, eaves - 1, drum - 0.6], [STONE, drum - 0.6, drum]], D, { closed: true }); flat(STONE, D, drum);
    for (const [p, q, m] of sides(D)) pane(p, q, m, hypot(q[0] - p[0], q[1] - p[1]) / 2, 2.6, eaves, drum - 0.75, { arch: true, bars: 2 });
    dome(LEAD, c, r, spring, crown, 24, 7, 0.9);
    // Ribs in the lead.
    for (let i = 0; i < 24; i++) for (let j = 0; j < 5; j++) { const f = (v) => { const w = (v / 6) * (PI / 2), q = mix(0.9, r, cos(w)) + 0.05, t = (i / 24) * 2 * PI + rad(0); return [c[0] + q * cos(t), c[1] + q * sin(t), mix(spring, crown, sin(w)) + 0.05]; }; tube(LEAD, f(j), f(j + 1), 0.09, 0.09, 3); }
    // The lantern.
    for (const [x, y] of ring(c, 0.85, 8)) tube(GREY, [x, y, crown - 0.2], [x, y, tip - 2.4], 0.14, 0.14, 4);
    dome(LEAD, c, 1.15, tip - 2.5, tip - 1.2, 10, 3); tube(GREY, [...c, tip - 1.3], [...c, tip], 0.16, 0.05, 5);
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) turret(at(s * (half - 0.4), t * (half - 0.4)), thick, LOW, tower, BRICK);
  };
  const SIDE = { eaves: 14.6, drum: 17.4, r: 8, spring: 17.3, crown: 21.9, tip: 26, tower: 16.4, thick: 1.6 };
  for (const [c, deg] of [[[45.3, 63], 44], [[63.4, 35], 22.5], [[61.3, -37.6], -22.5], [[41.6, -64.5], -44]]) pavilion(c, deg, 9.2, SIDE);
  pavilion([65.8, -1.2], 0, 10.6, { eaves: 23.3, drum: 26, r: 9, spring: 25.9, crown: 31.8, tip: 37, tower: 25.6, thick: 2, door: true });
  // The main door: a deep arch in stone under a band of figures.
  { const a = [55.2, 9.4], b = [55.2, -11.8], n = [-1, 0]; pane(a, b, n, 10.6, 8.4, 0, 16.2, { arch: true, bars: 4, out: 0.12 }); pane(a, b, n, 10.6, 5.4, 0, 5, { m: STONE, frame: null, out: 0.25 }); for (const s of [-1.8, 0, 1.8]) pane(a, b, n, 10.6 + s, 1.2, 0, 3.4, { m: DARK, arch: true, frame: null, out: 0.32 }); }

  // ---------- The curved rooms between them ----------
  /** Whether a wall faces the court, where the ground is higher than behind the buildings. */
  const inner = (a, b) => hypot(a[0] + 35, a[1] + 1) < 105 && hypot(b[0] + 35, b[1] + 1) < 105;
  const link = (plan, h) => {
    walls([[STONE, LOW, 0.7], [BRICK, 0.7, h - 3.2], [STONE, h - 3.2, h - 2.8], [BRICK, h - 2.8, h - 1], [STONE, h - 1, h + 0.5]], plan, { closed: true }); flat(ROOF, plan, h);
    for (const [a, b, n] of sides(plan)) { const l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 4) continue; panes(a, b, n, 3.6, 2, h - 8, h - 3.8, { bars: 1, edge: 0.6 }); panes(a, b, n, 3.6, 2, inner(a, b) ? 0.9 : -3.6, inner(a, b) ? h - 9.2 : -0.8, { arch: true, bars: 1, edge: 0.6 }); }
  };
  link([[55, 41], [67, 47], [60, 58], [50, 53]], 12.3);
  link([[62, 26], [62, 9], [76, 9], [76, 15], [80, 17.6], [81, 21], [79.4, 24], [75, 26]], 12.8);
  link([[62, -11.6], [60.6, -24], [59, -30], [74, -30], [74.6, -27.6], [78.4, -25], [80, -20.6], [78.6, -17.4], [76, -16], [76, -11.6]], 12.8);
  link([[53.6, -41], [44, -53], [54, -65], [66, -49.6]], 12.8);
  link([[32.6, -66.6], [22, -73], [8, -76], [2, -73.4], [-3.6, -73.4], [-3, -92], [2, -92], [16, -86], [30, -80], [40, -75]], 8.6);

  // ---------- The long blocks behind them, each with a crossing wing at its end ----------
  const block = (a, b, w, eaves, ridge, { gable = [false, true], ends = LOW } = {}) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = [-t[1], t[0]], at = (d, o) => [a[0] + t[0] * d + s[0] * o, a[1] + t[1] * d + s[1] * o], h = w / 2, plan = [at(0, -h), at(l, -h), at(l, h), at(0, h)];
    const bands = [[STONE, ends, -3.8], [BRICK, -3.8, eaves - 1], [STONE, eaves - 1, eaves]];
    for (const [i, j, n] of [[0, 1, [-s[0], -s[1]]], [2, 3, s]]) { walls(bands, [plan[i], plan[j]]); panes(plan[i], plan[j], n, 5, 2.7, 1, eaves - 1.6, { bars: 2, edge: 1 }); panes(plan[i], plan[j], n, 5, 2.7, -3.6, -0.6, { arch: true, bars: 1, edge: 1 }); }
    for (const o of [-1, 1]) face(ROOF, [[...at(0, o * (h + 0.3)), eaves], [...at(l, o * (h + 0.3)), eaves], [...at(l, 0), ridge], [...at(0, 0), ridge]], UP);
    for (const [d, e, on] of [[0, -1, gable[0]], [l, 1, gable[1]]]) { const p = at(d, -h), q = at(d, h), n = [t[0] * e, t[1] * e]; walls(bands, e > 0 ? [p, q] : [q, p]); face(BRICK, [[...p, eaves], [...q, eaves], [...at(d, 0), ridge + 0.6]], [...n, 0]); if (on) { pane(p, q, n, h, w * 0.56, 1, eaves + 0.9, { arch: true, bars: 4 }); for (const x of [-0.28, 0, 0.28]) pane(p, q, n, h + x * w, 2.2, -3.6, -0.6, { arch: true, bars: 1 }); for (const o of [-1, 1]) tube(STONE, [...at(d, o * h), eaves + 0.1], [...at(d, 0), ridge + 0.7], 0.28, 0.28, 4); } }
  };
  block([72, 39.4], [106, 52.6], 14, 7.4, 11, { gable: [false, false] }); block([104.6, 70.4], [117, 37.4], 13.6, 7.4, 11, { gable: [true, true] });
  block([70, -39.2], [104, -52.4], 14, 7, 10.4, { gable: [false, false] }); block([115.4, -39.4], [102, -71.4], 13.8, 7, 10.4, { gable: [true, true] });
  block([46.6, -69.4], [74, -100], 14, 7.4, 10.8, { gable: [false, false] }); block([62.2, -113.6], [88.8, -91.4], 13.6, 7.4, 10.8, { gable: [true, true] });

  // ---------- The Great Hall ----------
  { const [v0, v1] = [-13.6, 10.2], c = (v0 + v1) / 2, [u0, u1] = [76, 127.4], E = 16.6, R = 23.6;
    for (const [v, s] of [[v0, -1], [v1, 1]]) {
      walls([[STONE, LOW, -6], [BRICK, -6, 0], [STONE, 0, 0.5], [BRICK, 0.5, 14.4], [STONE, 14.4, E]], s < 0 ? [[u0, v], [u1, v]] : [[u1, v], [u0, v]]);
      const a = [u0, v], b = [u1, v], n = [0, s];
      panes(a, b, n, 7, 3.6, 2.4, 13.6, { bars: 2, edge: 2.4 }); panes(a, b, n, 7, 2.6, -5.4, -1.2, { arch: true, bars: 1, edge: 2.4 });
      for (const u of steps(u0 + 2.4, u1 - 2.4, 6.7)) { solid(BRICK, [[u - 0.6, v], [u + 0.6, v], [u + 0.6, v + s * 1], [u - 0.6, v + s * 1]], LOW, 14.4, STONE); }
      face(ROOF, [[u0, v + s * 0.4, E + 0.4], [u1, v + s * 0.4, E + 0.4], [u1, c, R], [u0, c, R]], UP);
    }
    walls([[STONE, LOW, -6], [BRICK, -6, E]], [[u1, v0], [u1, v1]]); face(BRICK, [[u1, v0, E], [u1, v1, E], [u1, c, R + 0.8]], [1, 0, 0]);
    const a = [u1, v0], b = [u1, v1], h = (v1 - v0) / 2; pane(a, b, [1, 0], h, 9.6, -0.5, 16.6, { arch: true, bars: 5, out: 0.1 }); for (const z of [4.4, 9]) face(STONE, [[u1 + 0.22, c - 4.7, z], [u1 + 0.22, c + 4.7, z], [u1 + 0.22, c + 4.7, z + 0.35], [u1 + 0.22, c - 4.7, z + 0.35]], [1, 0, 0]);
    for (const o of [-1, 1]) tube(STONE, [u1, c + o * h, E + 0.4], [u1, c, R + 0.9], 0.35, 0.35, 4);
    for (const v of [v0 + 2.2, v1 - 2.2]) { const q = (r) => [[u1 - 2.4 - r, v - r], [u1 - 2.4 + r, v - r], [u1 - 2.4 + r, v + r], [u1 - 2.4 - r, v + r]]; solid(BRICK, q(2.7), LOW, 22, STONE); solid(STONE, q(2.9), 22, 22.7); solid(BRICK, ring([u1 - 2.4, v], 2.5, 8), 22.7, 25.4, STONE); dome(LEAD, [u1 - 2.4, v], 2.4, 25.4, 27.4, 12, 4); tube(GREY, [u1 - 2.4, v, 27.2], [u1 - 2.4, v, 29], 0.16, 0.05, 5); }
  }

  // ---------- The concert hall that closed the half circle in 2012, as a plain shape ----------
  { const plan = [[44, 75.4], [53, 91], [65, 110], [68, 113.4], [72.4, 114], [77, 112.4], [91, 100], [92.8, 96], [92.8, 90], [90.4, 84], [57, 62.6]]; walls([[STONE, LOW, 0.6], [BRICK, 0.6, 12.2], [STONE, 12.2, 13]], plan, { closed: true }); flat(ROOF, plan, 12.6); const top = [[54, 82], [66, 100], [74, 103.4], [84.6, 91.6], [80, 84], [63, 71]]; walls([[GREY, 12.6, 18.4]], top, { closed: true }); flat(TIN, top, 18.4); }
  return g;
}

export function oldJoe() {
  const { g, face, flat, walls, solid, tube, pane } = kit({ turn: TURN }), sq = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]], SIDES = [0, 1, 2, 3];
  /** The four sides at a half width: two corners and where the side faces. */
  const side = (i, h) => { const q = sq(h), a = q[i], b = q[(i + 1) % 4]; return [a, b, [a[0] + b[0], a[1] + b[1]]]; };
  const taper = (m, h0, z0, h1, z1) => { for (const i of SIDES) { const [a, b, n] = side(i, h0), [c, d] = side(i, h1); face(m, [[...a, z0], [...b, z0], [...d, z1], [...c, z1]], [...n, 0]); } };
  const lean = (z) => mix(4.35, 3.5, (z - 11.6) / 53);
  /** A flat patch on the leaning shaft: from `s0` to `s1` across a side and from z0 to z1. */
  const patch = (m, i, s0, s1, z0, z1, out = 0.05) => { const p = (s, z) => { const [a, b, n] = side(i, lean(z)), l = hypot(...n), t = 0.5 + s / (2 * lean(z)); return [mix(a[0], b[0], t) + (n[0] / l) * out, mix(a[1], b[1], t) + (n[1] / l) * out, z]; }; const [, , n] = side(i, 1), q = [p(s0, z0), p(s1, z0), p(s1, z1), p(s0, z1)]; face(m, q, [...n, 0]); return q; };

  // The stone foot with an arch on each side, and the banded brick above it.
  walls([[STONE, -1.5, 6.6]], sq(4.75), { closed: true }); flat(STONE, sq(4.75), 6.6);
  for (const i of SIDES) { const [a, b, n] = side(i, 4.75); pane(a, b, n, 4.75, 3.2, 0, 4.6, { arch: true, m: DARK, out: 0.05 }); }
  walls([[BRICK, 6.6, 8], [STONE, 8, 8.4], [BRICK, 8.4, 9.4], [STONE, 9.4, 9.8], [BRICK, 9.8, 10.8], [STONE, 10.8, 11.6]], sq(4.5), { closed: true }); flat(STONE, sq(4.5), 11.6);
  // The shaft leans in as it rises. Flat piers stand out from it, joined by small arches below the clock.
  taper(BRICK, lean(11.6), 11.6, lean(64.6), 64.6);
  for (const i of SIDES) {
    for (const [s0, s1] of [[-1, -0.78], [-0.5, -0.36], [-0.17, -0.09], [0.09, 0.17], [0.36, 0.5], [0.78, 1]]) for (let j = 0; j < 4; j++) { const [z0, z1] = [mix(12, 56, j / 4), mix(12, 56, (j + 1) / 4)], f = (s, z) => s * lean(z), [, , n] = side(i, 1), l = hypot(...n), out = 0.22, p = (s, z, o) => { const [a, b] = side(i, lean(z)), t = 0.5 + f(s, z) / (2 * lean(z)); return [mix(a[0], b[0], t) + (n[0] / l) * o, mix(a[1], b[1], t) + (n[1] / l) * o, z]; }; face(BRICK, [p(s0, z0, out), p(s1, z0, out), p(s1, z1, out), p(s0, z1, out)], [...n, 0]); const [a, b] = side(i, 1), along = [b[0] - a[0], b[1] - a[1], 0]; face(DEEP, [p(s0, z0, 0), p(s0, z0, out), p(s0, z1, out), p(s0, z1, 0)], along.map((v) => -v)); face(DEEP, [p(s1, z0, 0), p(s1, z0, out), p(s1, z1, out), p(s1, z1, 0)], along); if (j === 3) face(BRICK, [p(s0, z1, 0), p(s1, z1, 0), p(s1, z1, out), p(s0, z1, out)], UP); }
    patch(BRICK, i, -lean(56), lean(56), 55.2, 57.4, 0.23); patch(STONE, i, -lean(57.6), lean(57.6), 57.4, 57.9, 0.12);
    for (const z of [18, 27, 36, 45, 52.4]) { patch(STONE, i, -0.62, 0.62, z - 0.25, z + 2.2, 0.26); patch(DARK, i, -0.3, 0.3, z, z + 1.9, 0.3); }
    // The clock: 5.25 m across, white with black hands.
    const [a, b, n] = side(i, lean(61.3) + 0.02), l = hypot(...n), e = n.map((v) => v / l), t = [(b[0] - a[0]) / (2 * lean(61.3) + 0.04), (b[1] - a[1]) / (2 * lean(61.3) + 0.04)], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], at = (x, y, o) => [m[0] + t[0] * x + e[0] * o, m[1] + t[1] * x + e[1] * o, 61.3 + y], disc = (mat, r, o) => { for (let j = 0; j < 32; j++) face(mat, [at(0, 0, o), ...[j, j + 1].map((q) => at(r * cos((q / 16) * PI), r * sin((q / 16) * PI), o))], [...e, 0]); };
    disc(BLACK, 2.75, 0.14); disc(WHITE, 2.55, 0.19);
    const hand = (deg, r0, r1, w, o = 0.25) => { const c = sin(rad(deg)), s = cos(rad(deg)); face(BLACK, [at(c * r0 - s * w, s * r0 + c * w, o), at(c * r0 + s * w, s * r0 - c * w, o), at(c * r1 + s * w * 0.5, s * r1 - c * w * 0.5, o), at(c * r1 - s * w * 0.5, s * r1 + c * w * 0.5, o)], [...e, 0]); };
    for (let q = 0; q < 12; q++) hand(q * 30, 1.95, 2.42, 0.1, 0.22);
    hand(60, -0.5, 2.1, 0.11); hand(305, -0.4, 1.45, 0.16);
  }
  // The gallery: ribs of stone that lean out, with small arches at the top, and a parapet over them.
  taper(BRICK, 3.5, 64.6, 3.62, 71);
  for (const i of SIDES) { const [, , n] = side(i, 1), l = hypot(...n), e = n.map((v) => v / l), t = [-e[1], e[0]]; for (const s of [-1, -0.6, -0.2, 0.2, 0.6, 1]) { const w = Math.abs(s) === 1 ? 0.42 : 0.27, p = (o, d, z) => [t[0] * d + e[0] * o, t[1] * d + e[1] * o, z], c0 = s * 3.1, c1 = s * 3.75; for (const k of [-1, 1]) face(STONE, [p(3.45, c0 + k * w, 64.6 + (Math.abs(s) === 1 ? 0 : 0.6)), p(4.25, c1 + k * w, 71), p(3.5, c1 + k * w, 71)], [t[0] * k, t[1] * k, 0]); face(STONE, [p(3.5, c0 - w, 64.6), p(3.5, c0 + w, 64.6), p(4.25, c1 + w, 71), p(4.25, c1 - w, 71)], [...e, 0]); } for (const s of [-0.8, -0.4, 0, 0.4, 0.8]) { const [a, b] = side(i, 4.28); pane(a, b, n, 4.28 + s * 3.75, 0.95, 70.2, 72, { arch: true, m: DARK, frame: null, out: 0.03 }); } }
  solid(STONE, sq(4.28), 70.9, 73.2); solid(STONE, sq(4.6), 73.2, 73.8);
  walls([[STONE, 73.8, 75.2]], sq(4.4), { closed: true }); flat(STONE, sq(4.4), 74.6);
  for (const [x, y] of sq(4.4)) { solid(STONE, [[x - 0.45, y - 0.45], [x + 0.45, y - 0.45], [x + 0.45, y + 0.45], [x - 0.45, y + 0.45]], 73.2, 75.8); }
  // The bell stage.
  walls([[BRICK, 74.4, 78.2], [STONE, 78.2, 78.6], [BRICK, 78.6, 81.4], [STONE, 81.4, 81.8], [BRICK, 81.8, 82.6]], sq(2.95), { closed: true });
  for (const i of SIDES) { const [a, b, n] = side(i, 2.95); pane(a, b, n, 2.95, 1.7, 76, 80.6, { arch: true, m: DARK }); const [c, d] = side(i, 3.3); for (const s of [-2.2, -1.1, 0, 1.1, 2.2]) pane(c, d, n, 3.3 + s, 0.6, 83, 84.3, { arch: true, m: DARK, frame: null, out: 0.03 }); }
  taper(STONE, 2.95, 82.4, 3.3, 83); walls([[STONE, 83, 85.4]], sq(3.3), { closed: true }); flat(STONE, sq(3.5), 85.4); walls([[STONE, 85.1, 85.4]], sq(3.5), { closed: true });
  // The roof, with its standing seams, and the finial.
  for (const i of SIDES) { const [a, b, n] = side(i, 3.3); face(TIN, [[...a, 85.4], [...b, 85.4], [0, 0, 95.4]], [...n, 3]); for (let j = 1; j < 9; j++) { const p = [mix(a[0], b[0], j / 9), mix(a[1], b[1], j / 9)], t = 1 - Math.abs(j / 4.5 - 1); tube(GREY, [...p, 85.45], [mix(p[0], 0, 0) + (n[0] === 0 ? 0 : -p[0] * t), n[1] === 0 ? p[1] : p[1] - p[1] * t, 85.45 + 10 * t], 0.05, 0.05, 3); } }
  tube(GREY, [0, 0, 95], [0, 0, 99.8], 0.2, 0.06, 6);
  return g;
}

const spot = MID, save = process.argv.indexOf("--save");
if (save > 0) writeFileSync(process.argv[save + 1], glb(process.argv[save + 2] === "joe" ? oldJoe() : astonWebb()));
else if (process.argv[1]?.endsWith("aston-webb.mjs")) {
  const dir = mkdtempSync(join(tmpdir(), "aston-webb-")), file = join(dir, "model.glb"), common = { by: "jasoncartwright", at: spot, source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite" };
  writeFileSync(file, glb(oldJoe()));
  await addLandmark(process.argv[2], file, { ...common, building: "w31004483", id: "old-joe", name: "Joseph Chamberlain Memorial Clock Tower", notes: "Drawn in site/scripts/art/aston-webb.mjs. Outline from OpenStreetMap, heights from the Environment Agency's 1 m laser scan and an open photo from the air. Details under about 1 m are estimated." }, console.log);
  writeFileSync(file, glb(astonWebb()));
  await addLandmark(process.argv[2], file, { ...common, building: "w1462424835", id: "aston-webb", name: "Aston Webb Building", hollow: true, replaces: ["w89573854", "w27890547", "w1434399914", "w600383810", "w674362062", "w1434399915", "w146079892"], notes: "Drawn in site/scripts/art/aston-webb.mjs. Outlines from OpenStreetMap, and roofs, domes and turrets from the Environment Agency's 1 m laser scan. Windows and friezes read from open photos and simplified. The Bramall Music Building of 2012 is a plain shape." }, console.log);
  rmSync(dir, { recursive: true });
}
