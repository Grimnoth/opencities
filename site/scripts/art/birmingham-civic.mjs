// Birmingham Town Hall, a Roman temple on a rough stone base that opened in 1834, and the Council House of 1879 beside it, with its dome and the museum's clock tower, "Big Brum".
// Outlines come from OpenStreetMap, and the heights of roofs, dome and tower from the Environment Agency's laser scan (LIDAR Composite 2022, 1 m). The parts of the fronts are measured in openly licensed photos, scaled to those heights.
// So parts smaller than about a meter are estimated, and carvings are left out.
// Run with: node site/scripts/art/birmingham-civic.mjs places/gb/birmingham
// Or save one as a file: node site/scripts/art/birmingham-civic.mjs --save out.glb [hall]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { steps, UP } from "./football-ground.mjs";
import { glb, mix } from "./tools.mjs";
import { kit } from "./walls-and-domes.mjs";

const { PI, cos, sin, hypot } = Math, rad = (d) => (d * PI) / 180;
/** The middle of each building, and the direction that "along" points to, in degrees north of east. The Town Hall is measured from 137.2 m above the sea, and the Council House from 138.0 m. */
const HALL = { at: [52.4795615, -1.9036854], turn: 121.05 }, HOUSE = { at: [52.4802251, -1.9030327], turn: 42.4 };
const LOW = -4;

export function townHall() {
  const PALE = "ashlar #d3cfc4", ROUGH = "ashlar #b9b5aa", SMOOTH = "stone #d6d2c7", SLATE = "slate #74777a", GLASS = "glass #4b555c", k = kit({ turn: HALL.turn, STONE: "stone #dedacf", GLASS }), { g, face, flat, walls, solid, tube, pane, panes } = k;
  const [U0, U1, V0, V1] = [-29, 28.5, -15.4, 14.9], rect = (o) => [[U0 + o, V0 + o], [U1 - o, V0 + o], [U1 - o, V1 - o], [U0 + o, V1 - o]], sides = (o) => { const r = rect(o), n = [[0, -1], [1, 0], [0, 1], [-1, 0]]; return r.map((a, i) => [a, r[(i + 1) % 4], n[i]]); };
  // The base of rough stone, with round-topped windows and steps on top.
  walls([[ROUGH, LOW, 4.9], [SMOOTH, 4.9, 5.4]], rect(0), { closed: true }); flat(PALE, rect(0), 5.4);
  solid(PALE, rect(0.5), 5.4, 5.8); solid(PALE, rect(0.9), 5.8, 6.2); solid(PALE, rect(1.2), 6.2, 6.6);
  for (const [a, b, n] of sides(0)) panes(a, b, n, 3.95, 1.5, 0.7, 3.5, { arch: true, bars: 1, edge: 1.2 });
  // The hall inside the columns, with tall windows.
  walls([[PALE, 6.6, 17.2]], rect(4.4), { closed: true });
  for (const [a, b, n] of sides(4.4)) panes(a, b, n, 3.75, 1.5, 8.4, 14.8, { bars: 1, edge: 1.6 });
  // Forty-two Corinthian columns.
  const column = (x, y) => { const base = 0.72; solid(SMOOTH, k.ring([x, y], 0.95, 4), 6.6, 6.95); tube(SMOOTH, [x, y, 6.95], [x, y, 7.25], base + 0.16, base + 0.02, 12); tube(PALE, [x, y, 7.25], [x, y, 15.9], base, 0.6, 12); tube(SMOOTH, [x, y, 15.9], [x, y, 16.9], 0.6, 1, 8); solid(SMOOTH, k.ring([x, y], 1.28, 4), 16.9, 17.2); };
  const [a0, a1, b0, b1] = [U0 + 2.05, U1 - 2.05, V0 + 2.05, V1 - 2.05];
  for (let i = 0; i < 15; i++) for (const y of [b0, b1]) column(mix(a0, a1, i / 14), y);
  for (let i = 1; i < 7; i++) for (const x of [a0, a1]) column(x, mix(b0, b1, i / 7));
  // The beam and cornice, then the roof with a gable at each end.
  flat(PALE, rect(1.2), 17.2, [0, 0, -1]); walls([[SMOOTH, 17.2, 18], [PALE, 18, 19]], rect(1.25), { closed: true }); flat(SMOOTH, rect(0.4), 19, [0, 0, -1]); walls([[SMOOTH, 19, 19.9]], rect(0.4), { closed: true });
  for (const [a, b, n] of sides(0.95)) { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (const d of steps(0.3, l - 0.3, 1.1)) { const c = [a[0] + t[0] * d, a[1] + t[1] * d]; face(ROUGH, [[c[0] - t[0] * 0.22, c[1] - t[1] * 0.22, 18.7], [c[0] + t[0] * 0.22, c[1] + t[1] * 0.22, 18.7], [c[0] + t[0] * 0.22, c[1] + t[1] * 0.22, 19], [c[0] - t[0] * 0.22, c[1] - t[1] * 0.22, 19]], [...n, 0]); } }
  const mid = (V0 + V1) / 2, E = 19.9, R = 23.9, [u0, u1, v0, v1] = [U0 + 0.4, U1 - 0.4, V0 + 0.4, V1 - 0.4];
  for (const v of [v0, v1]) face(SLATE, [[u0 + 0.6, v, E], [u1 - 0.6, v, E], [u1 - 0.6, mid, R - 0.1], [u0 + 0.6, mid, R - 0.1]], UP);
  for (const [u, s] of [[u0, -1], [u1, 1]]) { face(PALE, [[u - s * 1, v0, E], [u - s * 1, v1, E], [u - s * 1, mid, R - 0.3]], [s, 0, 0]); face(SMOOTH, [[u, v0, E], [u, v1, E], [u - s, v1, E], [u - s, v0, E]], UP); for (const v of [v0, v1]) { const e = (o, z) => [[u + o * s, v, E + z], [u + o * s, mid, R + z]], [p, q] = e(0, 0.1), [p2, q2] = e(0, -0.75), [p3, q3] = e(-1.4, 0.1); face(SMOOTH, [p, q, q2, [p2[0], p2[1] + (v < mid ? 2.6 : -2.6), E]], [s, 0, 0]); face(SMOOTH, [p, q, q3, p3], UP); face(SMOOTH, [q2, [u, v + (v < mid ? 2.6 : -2.6), E], [u - s, v + (v < mid ? 2.6 : -2.6), E], [q2[0] - s, q2[1], q2[2]]], [0, 0, -1]); } }
  return g;
}

export function councilHouse() {
  const WARM = "ashlar #cdb083", TRIM = "stone #d9c197", DARK = "ashlar #b99a6c", TILE = "slate #a14a35", LEAD = "lead #a9aeb0", GLASS = "glass #4a5258", GREY = "metal #8d9294", BLACK = "paint #1b1b1c", WHITE = "paint #f2f0e8", IRON = "metal #3a3b3d", GOLD = "gold #c9a24a";
  const k = kit({ turn: HOUSE.turn, STONE: TRIM, GLASS, LEAD }), { g, face, flat, walls, solid, box, tube, pane, panes, ring, dome } = k, sq = (c, h) => [[c[0] - h, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h]];
  /** Whatever has to be repeated along a wall, about `every` meters apart. */
  const along = (a, b, every, edge, f) => { const l = hypot(b[0] - a[0], b[1] - a[1]), c = Math.max(1, Math.round((l - 2 * edge) / every)); for (let i = 0; i <= c; i++) f((edge + ((l - 2 * edge) * i) / c) / l, l); };
  /** A front of three floors: windows between flat pillars under a deep cornice. */
  const front = (a, b, { grand = true, edge = 0.5, every = 3.45, top = 19.4 } = {}) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]], out = (o) => [[a[0] + n[0] * o, a[1] + n[1] * o], [b[0] + n[0] * o, b[1] + n[1] * o]];
    walls([[DARK, LOW, 0.9], [WARM, 0.9, 5.3], [TRIM, 5.3, 6], [WARM, 6, 16.4], [DARK, 16.4, 17.6], [WARM, 17.6, top]], [a, b]);
    for (const [z0, z1, o] of [[5.3, 5.9, 0.35], [16.2, 16.6, 0.3], [18, 18.6, 0.6], [18.6, top, 1]]) { const [p, q] = out(o); walls([[TRIM, z0, z1]], [p, q]); for (const [z, m] of [[z1, UP], [z0, [0, 0, -1]]]) face(TRIM, [[...a, z], [...b, z], [...q, z], [...p, z]], m); }
    if (l < 3) return;
    const c = Math.max(1, Math.round((l - 2 * edge) / every)), w = (l - 2 * edge) / c;
    panes(a, b, n, w, 1.7, 1.5, 4.6, { bars: 1, edge }); panes(a, b, n, w, 1.7, 7.1, 11, { arch: grand, bars: 1, edge }); panes(a, b, n, w, 1.6, 12.8, 15.4, { bars: 1, edge });
    if (grand) along(a, b, w, edge, (f) => { const m = [mix(a[0], b[0], f), mix(a[1], b[1], f)], p = (s, o) => [m[0] + t[0] * s + n[0] * o, m[1] + t[1] * s + n[1] * o]; walls([[WARM, 6, 15.4], [TRIM, 15.4, 16.2]], [p(-0.42, 0), p(-0.42, 0.28), p(0.42, 0.28), p(0.42, 0)]); });
  };
  // ---------- Four wings around a court, with one roof of red tiles ----------
  const OUT = [[-40.4, -17.2], [-37.6, -20.6], [-32.6, -22.3], [-6.4, -22.4], [-6.4, -24.4], [12.6, -24.4], [42, -27], [45, -24.6], [45.6, -16.2], [45.4, 0], [47.2, 20], [48.2, 46], [31, 46.6], [30.4, 44.2], [-13, 43.6], [-37.4, 45], [-37.4, 35], [-43.6, 35], [-43.6, 17], [-40.6, 16.6]];
  for (let i = 0; i < OUT.length; i++) if (![3, 4, 16, 17].includes(i)) front(OUT[i], OUT[(i + 1) % OUT.length], { grand: i < 10 || i > 17, edge: [5].includes(i) ? 0.8 : 0.5 });
  const E = 19.4, inner = [[-19.2, -4.4], [28.2, -4.4], [28.2, 23], [-19.2, 21.6]], ridge = [[-30.4, -14.6], [36.4, -15.8], [37.8, 34.6], [-31.4, 33.4]], eave = [[-40.6, -22.4], [45, -26.4], [48, 45.8], [-40.4, 44.4]];
  // The court's plain walls of white glazed brick.
  walls([["plain #d9d5c8", LOW, E - 0.6], [TRIM, E - 0.6, E]], [...inner].reverse(), { closed: true });
  for (let i = 0; i < 4; i++) { const a = inner[(i + 1) % 4], b = inner[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; for (const z of [1.5, 6.6, 12.2]) panes(a, b, n, 3.6, 1.5, z, z + 2.8, { edge: 1.5, frame: null }); }
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(TILE, [[...ridge[i], 24.8], [...ridge[j], 24.8], [...inner[j], E], [...inner[i], E]], UP); }
  // The slope toward the street follows the outline, so its foot sits on the cornice everywhere.
  { const nearest = (q) => { let best; for (let i = 0; i < 4; i++) { const a = ridge[i], b = ridge[(i + 1) % 4], d = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))), s = [a[0] + d[0] * t, a[1] + d[1] * t], r = hypot(q[0] - s[0], q[1] - s[1]); if (!best || r < best.r) best = { s, r }; } return best.s; };
    for (let i = 0; i < OUT.length; i++) { const a = OUT[i], b = OUT[(i + 1) % OUT.length], p = nearest(a), q = nearest(b); face(TILE, [[...a, E], [...b, E], [...q, 24.8]], UP); if (hypot(p[0] - q[0], p[1] - q[1]) > 0.1) face(TILE, [[...a, E], [...q, 24.8], [...p, 24.8]], UP);
      // Where the nearest side of the ridge changes, its corner closes the gap.
      for (const c of ridge) if (hypot(p[0] - q[0], p[1] - q[1]) > 0.1 && Math.abs(p[0] - q[0]) > 1 && Math.abs(p[1] - q[1]) > 1 && hypot(c[0] - p[0], c[1] - p[1]) + hypot(c[0] - q[0], c[1] - q[1]) < hypot(p[0] - q[0], p[1] - q[1]) * 1.42) face(TILE, [[...p, 24.8], [...q, 24.8], [...c, 24.8]], UP); } }
  for (const [x, y, w, d, h] of [[-24, -16, 1.4, 3, 27], [24, -17.4, 1.4, 3, 27], [-31, 6, 3, 1.4, 26.8], [37, 8, 3, 1.4, 27.6], [-8, 34, 1.4, 3, 27.4], [18, 34, 1.4, 3, 27.4]]) box(WARM, [x, y], w, d, 21, h, { lid: TRIM });
  // ---------- The curved gables at the ends of the front and over the side entrances ----------
  const bow = (a, b, z, rise, back = 5) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]], N = 14, arc = (s, o) => Array.from({ length: N + 1 }, (_, i) => { const f = i / N, h = 4 * f * (1 - f); return [mix(a[0], b[0], f) + n[0] * o, mix(a[1], b[1], f) + n[1] * o, z + h * rise * s]; }), foot = (o) => Array.from({ length: N + 1 }, (_, i) => [mix(a[0], b[0], i / N) + n[0] * o, mix(a[1], b[1], i / N) + n[1] * o, z]); k.strip(WARM, foot(0.35), arc(1, 0.35), [...n, 0]); k.strip(TRIM, arc(0.78, 1), arc(1, 1), [...n, 0]); k.strip(TRIM, arc(0.78, 0.35), arc(0.78, 1), [0, 0, -1]); k.strip(TRIM, arc(1, 1), arc(1, 0), UP); k.strip(LEAD, arc(1, 0), arc(1, -back), UP); };
  bow([-32.4, -22.3], [-24, -22.4], E, 3.4); bow([33.6, -26.25], [42, -27], E, 3.4); bow([-40.45, -4], [-40.45, -13], E, 3.4); bow([45.5, -13], [45.45, -4], E, 3.4);
  // ---------- The middle of the front: a great arch under a pediment ----------
  { const [x0, x1, y, back, T] = [-6.9, 13.1, -25.4, -9, 23.5], c = (x0 + x1) / 2, r = 4.5, spring = 15.6, n = [0, -1, 0], arc = steps(180, 0, 12).map((d) => [c + r * cos(rad(d)), y, spring + r * sin(rad(d))]);
    // The face around the arch, then the recess with its mosaic and windows.
    face(WARM, [[x0, y, LOW], [c - r, y, LOW], [c - r, y, T], [x0, y, T]], n); face(WARM, [[c + r, y, LOW], [x1, y, LOW], [x1, y, T], [c + r, y, T]], n);
    k.strip(WARM, arc, arc.map(([u, v]) => [u, v, T]), n); face(WARM, [[c - r, y, LOW], [c + r, y, LOW], [c + r, y, 6], [c - r, y, 6]], n);
    const deep = y + 2.4, back2 = arc.map(([u, , z]) => [u, deep, z]); k.strip(TRIM, arc, back2, (i) => [c - arc[i][0], 0, spring - arc[i][2]]); for (const s of [-1, 1]) face(TRIM, [[c + s * r, y, 6], [c + s * r, deep, 6], [c + s * r, deep, spring], [c + s * r, y, spring]], [-s, 0, 0]);
    face(WARM, [[c - r, deep, 6], [c + r, deep, 6], [c + r, deep, spring], [c - r, deep, spring]], n); k.strip("plain #b98a5a", steps(180, 0, 12).map((d) => [c + r * cos(rad(d)), deep, spring]), back2, n); k.strip("plain #8a5a4a", steps(180, 0, 12).map((d) => [c + 3.1 * cos(rad(d)), deep - 0.06, spring + 0.5]), steps(180, 0, 12).map((d) => [c + 3.1 * cos(rad(d)), deep - 0.06, spring + 0.5 + 3 * sin(rad(d))]), n);
    for (const u of [-2.9, 0, 2.9]) { pane([c - r, deep], [c + r, deep], [0, -1], r + u, 1.7, 7.2, 10.8, { arch: true, bars: 1 }); pane([c - r, deep], [c + r, deep], [0, -1], r + u, 1.7, 12.2, 14.8, { bars: 1 }); }
    const hood = (R, o, z = 0) => steps(180, 0, 12).map((d) => [c + R * cos(rad(d)), y - o, spring + z + R * sin(rad(d))]); k.strip(TRIM, hood(r, 0.3), hood(r + 0.9, 0.3), n); k.strip(TRIM, hood(r + 0.9, 0.3), hood(r + 0.9, 0), (i) => [cos(rad(180 - i * 15)), 0, sin(rad(180 - i * 15)) + 0.1]);
    for (const [u, s] of [[x0, -1], [x1, 1]]) walls([[WARM, LOW, T]], s > 0 ? [[u, y], [u, back]] : [[u, back], [u, y]]); walls([[WARM, 18, T]], [[x1, back], [x0, back]]);
    for (const s of [-1, 1]) { const w = c + s * 7.25; for (const [z0, z1, a] of [[7.2, 10.8, true], [12.2, 14.8, false]]) pane([x0, y], [x1, y], [0, -1], w - x0, 1.6, z0, z1, { arch: a, bars: 1 }); box(TRIM, [w, y - 0.5], 5.6, 1.9, 16.2, 18.8); box(TRIM, [w, y - 0.5], 6, 2.5, 18.8, 19.5);
      for (const u of [5.2, 9.3]) { const p = [c + s * u, y - 0.9]; tube(TRIM, [...p, 6.6], [...p, 7.1], 0.85, 0.65, 10); tube(WARM, [...p, 7.1], [...p, 14.9], 0.62, 0.52, 12); tube(TRIM, [...p, 14.9], [...p, 16.2], 0.52, 0.95, 8); } }
    for (const [z0, z1, o] of [[T - 0.9, T - 0.4, 0.35], [T - 0.4, T, 0.7]]) solid(TRIM, [[x0 - o, y - o], [x1 + o, y - o], [x1 + o, back + o], [x0 - o, back + o]], z0, z1);
    // The pediment and the roof behind it.
    const [p0, p1, R] = [c - 6.7, c + 6.7, 27.4]; face(WARM, [[p0, y, T], [p1, y, T], [c, y, R]], n); for (const [a, s] of [[p0, -1], [p1, 1]]) { face(LEAD, [[a, y - 0.7, T + 0.2], [c, y - 0.7, R + 0.3], [c, back, R + 0.3], [a, back, T + 0.2]], UP); face(TRIM, [[a, y - 0.7, T + 0.2], [c, y - 0.7, R + 0.3], [c, y - 0.7, R - 0.45], [a - s * 1.9, y - 0.7, T]], n); }
    for (const u of [x0 + 0.8, p0 - 0.1, p1 + 0.1, x1 - 0.8]) { box(TRIM, [u, y + 0.8], 1.2, 1.2, T, T + 1); tube(DARK, [u, y + 0.8, T + 1], [u, y + 0.8, T + 2.7], 0.42, 0.22, 6); }
    // The porch with its balcony.
    const [q0, q1, f] = [x0 - 0.6, x1 + 0.6, -28.6]; for (const u of [q0 + 0.6, q0 + 4.6, c - 2.4, c + 2.4, q1 - 4.6, q1 - 0.6]) for (const v of [f + 0.6]) { box(WARM, [u, v], 1.05, 1.05, LOW, 4.9); box(TRIM, [u, v], 1.3, 1.3, 4.5, 4.9); }
    box(TRIM, [c, (f + y) / 2], q1 - q0, y - f, 4.9, 6); flat(TRIM, [[q0, f], [q1, f], [q1, y], [q0, y]], 4.9, [0, 0, -1]); box(TRIM, [c, f + 0.3], q1 - q0, 0.4, 6.7, 6.95); for (const u of steps(q0 + 0.2, q1 - 0.2, 0.55)) box(TRIM, [u, f + 0.3], 0.2, 0.2, 6, 6.7); for (const u of [q0, q1]) box(TRIM, [u, (f + y) / 2], 0.5, y - f, 6, 6.95);
    for (const u of [-7, -3.4, 0, 3.4, 7]) pane([x0, y], [x1, y], [0, -1], (x1 - x0) / 2 + u, u ? 1.6 : 2.4, 0.4, 4.2, { bars: 1, m: u ? GLASS : "plain #5a4030" }); }
  // ---------- The dome ----------
  { const c = [3.4, -5]; solid(WARM, sq(c, 6.6), 15, 25, TRIM); solid(WARM, ring(c, 5.9, 32), 25, 34.2, TRIM); solid(TRIM, ring(c, 6.4, 32), 26.2, 26.8); solid(TRIM, ring(c, 6.3, 32), 33.2, 34); solid(TRIM, ring(c, 6.75, 32), 34, 34.8); solid(TRIM, ring(c, 6.2, 32), 34.8, 35.8);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, e = [cos(a), sin(a)], t = [-e[1], e[0]], q = (s) => [c[0] + e[0] * 5.86 + t[0] * s, c[1] + e[1] * 5.86 + t[1] * s]; if (i % 2) pane(q(-1.1), q(1.1), e, 1.1, 1.3, 27.6, 32.2, { bars: 1 }); for (const s of [-1.35, 1.35]) if (i % 2) tube(TRIM, [...q(s), 26.8], [...q(s), 33.2], 0.3, 0.28, 6); }
    dome(LEAD, c, 6, 35.8, 43.4, 32, 8, 1.3);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 7; j++) { const f = (v) => { const w = (v / 8) * (PI / 2), q = mix(1.3, 6, cos(w)) + 0.05, t = (i / 32) * 2 * PI; return [c[0] + q * cos(t), c[1] + q * sin(t), mix(35.8, 43.4, sin(w)) + 0.04]; }; tube(LEAD, f(j), f(j + 1), 0.09, 0.09, 3); }
    // Eight round windows in the lead.
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, e = [cos(a), sin(a)], at = (r) => [c[0] + e[0] * r, c[1] + e[1] * r, 39.6]; tube(LEAD, at(4.4), at(5.75), 0.85, 0.85, 12); const o = at(5.76), t = [-e[1], e[0]]; for (const [m, r, d] of [[LEAD, 0.85, 0], [GLASS, 0.6, 0.04]]) for (let j = 0; j < 12; j++) { const p = (q) => [o[0] + e[0] * d + t[0] * r * cos((q / 6) * PI), o[1] + e[1] * d + t[1] * r * cos((q / 6) * PI), 39.6 + r * sin((q / 6) * PI)]; face(m, [[o[0] + e[0] * d, o[1] + e[1] * d, 39.6], p(j), p(j + 1)], [...e, 0]); } }
    solid(TRIM, ring(c, 1.55, 12), 43.2, 43.9); for (const q of ring(c, 1.1, 8)) tube(TRIM, [...q, 43.9], [...q, 46.2], 0.2, 0.18, 5); tube("paint #6b5d48", [...c, 43.9], [...c, 46.2], 0.55, 0.55, 8); solid(TRIM, ring(c, 1.55, 12), 46.2, 46.6); dome(LEAD, c, 1.35, 46.6, 47.8, 12, 4); tube(GOLD, [...c, 47.7], [...c, 49.6], 0.2, 0.05, 6); }
  // ---------- The museum's entrance: a pediment on columns ----------
  { const x = -43.6, f = x - 1.6, [y0, y1] = [18.6, 32.6], c = (y0 + y1) / 2, n = [-1, 0, 0]; for (const y of [y0 + 0.7, y0 + 4.9, y1 - 4.9, y1 - 0.7]) { tube(TRIM, [f, y, LOW], [f, y, 5], 0.68, 0.62, 10); box(TRIM, [f, y], 1.5, 1.5, 4.9, 5.4); tube(TRIM, [f, y, 8.2], [f, y, 15.9], 0.6, 0.5, 12); tube(TRIM, [f, y, 15.9], [f, y, 17], 0.5, 0.9, 8); box(TRIM, [f, y], 1.3, 1.3, 7.2, 8.2); }
    box(TRIM, [x - 1.1, c], 2.6, y1 - y0 + 0.8, 5.4, 6.6); box(TRIM, [x - 2, c], 0.35, y1 - y0, 7.5, 7.75); for (const y of steps(y0, y1, 0.6)) box(TRIM, [x - 2, y], 0.2, 0.2, 6.6, 7.5); box(DARK, [x - 1.1, c], 2.4, y1 - y0 + 0.4, 17, 18.6); box(TRIM, [x - 1.2, c], 3.2, y1 - y0 + 1.4, 18.6, 19.6);
    face(WARM, [[x - 2.2, y0, 19.6], [x - 2.2, y1, 19.6], [x - 2.2, c, 23.2]], n); for (const [y, s] of [[y0 - 0.7, -1], [y1 + 0.7, 1]]) { face(TRIM, [[x - 2.8, y, 19.7], [x - 2.8, c, 23.8], [x - 2.8, c, 23.1], [x - 2.8, y - s * 2, 19.6]], n); face(LEAD, [[x - 2.8, y, 19.7], [x - 2.8, c, 23.8], [x + 9, c, 23.8], [x + 9, y, 19.7]], UP); } }
  // ---------- Big Brum ----------
  { const c = [-41.7, 39.3], SIDES = [0, 1, 2, 3], side = (h, i) => { const q = sq(c, h), a = q[i], b = q[(i + 1) % 4]; return [a, b, [a[0] + b[0] - 2 * c[0], a[1] + b[1] - 2 * c[1]]]; }, ledge = (h, z0, z1) => solid(TRIM, sq(c, h), z0, z1);
    solid(WARM, sq(c, 4.7), LOW, 22, TRIM); for (const [z0, z1, h] of [[6.2, 6.8, 5], [8, 8.4, 4.9], [18.6, 19.2, 4.95], [20.8, 21.4, 5.1], [21.4, 22, 5.4]]) ledge(h, z0, z1);
    solid(WARM, sq(c, 3.7), 22, 44, TRIM); for (const [z0, z1, h] of [[22, 24.4, 3.95], [34.6, 35.2, 3.95], [43, 43.6, 4], [43.6, 44.3, 4.35]]) ledge(h, z0, z1);
    for (const i of SIDES) { const [a, b, n] = side(4.7, i); pane(a, b, n, 4.7, 2.4, 1.6, 4.8, { bars: 1 }); pane(a, b, n, 4.7, 2.4, 9, 13, { bars: 1 }); pane(a, b, n, 4.7, 2.4, 14.6, 17.4, { bars: 1 });
      const [d, e, m] = side(3.7, i), l = hypot(...m), w = m.map((v) => v / l), t = [-w[1], w[0]], at = (s, z, o) => [c[0] + w[0] * (3.7 + o) + t[0] * s, c[1] + w[1] * (3.7 + o) + t[1] * s, z];
      pane(d, e, m, 3.7, 1.7, 25, 30.4, { arch: true, bars: 1 }); for (const s of [-1.35, -0.45, 0.45, 1.35]) pane(d, e, m, 3.7 + s, 0.5, 31.4, 33.6, { m: "plain #4a4236", frame: null });
      // Flat pillars at the corners.
      for (const s of [-1, 1]) { const q = [at(s * 3.7, 0, 0.18), at(s * 2.4, 0, 0.18)]; face(WARM, [[q[0][0], q[0][1], 24.4], [q[1][0], q[1][1], 24.4], [q[1][0], q[1][1], 43], [q[0][0], q[0][1], 43]], [...w, 0]); face(DARK, [[q[1][0], q[1][1], 24.4], [q[1][0] - w[0] * 0.18, q[1][1] - w[1] * 0.18, 24.4], [q[1][0] - w[0] * 0.18, q[1][1] - w[1] * 0.18, 43], [q[1][0], q[1][1], 43]], [-t[0] * s, -t[1] * s, 0]); }
      // The clock, under a small gable.
      const disc = (mat, r, o) => { for (let j = 0; j < 32; j++) { const p = (q) => at(r * cos((q / 16) * PI), 37.9 + r * sin((q / 16) * PI), o); face(mat, [at(0, 37.9, o), p(j), p(j + 1)], [...w, 0]); } }; disc(TRIM, 2.35, 0.24); disc(BLACK, 2.05, 0.28); disc(WHITE, 1.88, 0.32);
      const right = [-w[1], w[0]], hand = (deg, r0, r1, h, o = 0.38) => { const x = sin(rad(deg)), y = cos(rad(deg)), p = (r, q) => [c[0] + w[0] * (3.7 + o) + right[0] * (x * r + y * q), c[1] + w[1] * (3.7 + o) + right[1] * (x * r + y * q), 37.9 + y * r - x * q]; face(BLACK, [p(r0, -h), p(r0, h), p(r1, h * 0.6), p(r1, -h * 0.6)], [...w, 0]); }; for (let q = 0; q < 12; q++) hand(q * 30, 1.35, 1.78, 0.08, 0.35); hand(60, -0.3, 1.6, 0.09); hand(305, -0.3, 1.05, 0.12);
      face(TRIM, [at(-2.6, 40.9, 0.4), at(2.6, 40.9, 0.4), at(0, 42.4, 0.4)], [...w, 0]); for (const s of [-1, 1]) face(TRIM, [at(s * 2.6, 40.9, 0.4), at(0, 42.4, 0.4), at(0, 42.4, 0), at(s * 2.6, 40.9, 0)], UP); face(TRIM, [at(-2.6, 40.9, 0.4), at(2.6, 40.9, 0.4), at(2.6, 40.9, 0), at(-2.6, 40.9, 0)], [0, 0, -1]);
      // The steep roof of red tiles, with a dormer, and iron on its flat top.
      const [p, q] = side(4.1, i), [p2, q2] = side(1.7, i); face(TILE, [[...p, 44.3], [...q, 44.3], [...q2, 50.2], [...p2, 50.2]], [...w, 0.4]); for (const [x, y] of [[p, p2]]) tube(LEAD, [...x, 44.4], [...y, 50.3], 0.16, 0.16, 4);
      const dm = (s, z, o) => [c[0] + w[0] * o + t[0] * s, c[1] + w[1] * o + t[1] * s, z]; face(TRIM, [dm(-0.8, 45, 3.95), dm(0.8, 45, 3.95), dm(0.8, 47, 3.95), dm(0, 47.9, 3.95), dm(-0.8, 47, 3.95)], [...w, 0]); face(BLACK, [dm(-0.4, 45.3, 4), dm(0.4, 45.3, 4), dm(0.4, 46.8, 4), dm(-0.4, 46.8, 4)], [...w, 0]); for (const s of [-1, 1]) { face(LEAD, [dm(s * 0.95, 46.9, 4.05), dm(0, 48, 4.05), dm(0, 48, 2.6), dm(s * 0.95, 46.9, 2.9)], UP); face(TRIM, [dm(s * 0.8, 45, 3.95), dm(s * 0.8, 47, 3.95), dm(s * 0.8, 47, 2.9), dm(s * 0.8, 45, 3.8)], [t[0] * s, t[1] * s, 0]); }
      for (const s of [-1, 0, 1]) tube(IRON, dm(s * 1.5, 50.2, 1.55), dm(s * 1.5, s ? 52 : 51.6, 1.55), 0.07, 0.04, 4); face(IRON, [dm(-1.55, 50.3, 1.56), dm(1.55, 50.3, 1.56), dm(1.55, 51.2, 1.56), dm(-1.55, 51.2, 1.56)], [...w, 0]); }
    solid(LEAD, sq(c, 1.75), 50.1, 50.35); }
  return g;
}

const save = process.argv.indexOf("--save");
if (save > 0) writeFileSync(process.argv[save + 1], glb(process.argv[save + 2] === "hall" ? townHall() : councilHouse()));
else {
  const dir = mkdtempSync(join(tmpdir(), "birmingham-civic-")), file = join(dir, "model.glb"), common = { by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite" }, notes = "Drawn in site/scripts/art/birmingham-civic.mjs. Outline from OpenStreetMap, heights from the Environment Agency's 1 m laser scan. Windows and columns read from open photos and simplified, with carvings left out.";
  writeFileSync(file, glb(townHall())); await addLandmark(process.argv[2], file, { ...common, at: HALL.at, building: "w37716925", id: "town-hall", name: "Birmingham Town Hall", notes }, console.log);
  writeFileSync(file, glb(councilHouse())); await addLandmark(process.argv[2], file, { ...common, at: HOUSE.at, building: "w25078214", id: "council-house", name: "Birmingham Council House", replaces: ["w28288365"], notes }, console.log);
  rmSync(dir, { recursive: true });
}
