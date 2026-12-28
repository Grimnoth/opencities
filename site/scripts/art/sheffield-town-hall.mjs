// Sheffield Town Hall, drawn in code: the front of 1897 on Pinstone Street with its clock tower and Vulcan on top, the wing along Surrey Street, and the south side over the Peace Gardens.
// The plan comes from OpenStreetMap. The roofs and the tower's stages are measured from the Environment Agency's laser scans of 2008 (0.5 m) and March 2021 (1 m). The height of 61 m is a published one: the scans miss the thin statue.
// Windows, gables and colors are read from openly licensed photos. Their exact places, the back yards, the sculpture and everything under about half a meter are estimated.
// Run with: node site/scripts/art/sheffield-town-hall.mjs places/gb/sheffield
// Or save it as a file: node site/scripts/art/sheffield-town-hall.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { UP } from "./sheffield-pieces.mjs";
import { masons, rect } from "./sheffield-stone.mjs";
import { glb, mix } from "./tools.mjs";

const { PI, cos, sin, max } = Math;
/** "u" runs along Surrey Street and "v" away from the Peace Gardens, in meters from `MID`. The model hangs at `SPOT`, and heights are above the street there, 81 m above the sea. */
const MID = [53.380608, -1.469854], TURN = -19.3, SPOT = [30, -15];
const WALL = "ashlar #a58d69", TRIM = "stone #8a7657", ROOF = "slate #63686d", GLASS = "glass #2e363d", DARK = "plain #2a2723", COPPER = "copper #7fae9b", FACE = "lamp #efede4", LEAD = "lead #8b8f92", IRON = "metal #2b2d2f", DOOR = "paint #3a4a58";

export function townHall() {
  const k = masons({ turn: TURN, spot: SPOT }, { wall: WALL, trim: TRIM, roof: ROOF, glass: GLASS, dark: DARK }), { g, face, flat, side, sides, panel, block, window, turned, pinnacle, roof, balustrade, body, band, tube } = k;
  const solid = (plan, z0, z1, lid = LEAD) => { body(plan, z0, z1); flat(lid, plan, z1); };
  const chimney = (x, y, z0, z1, w = 1.7, d = 1.1) => { solid(rect(x - w / 2, x + w / 2, y - d / 2, y + d / 2), z0, z1); for (const s of sides(rect(x - w / 2, x + w / 2, y - d / 2, y + d / 2))) band(s, z1 - 0.7, 0.3, 0.15); };
  /** The usual bay of the old front: an arched window below, a tall one with a pediment above. */
  const bay = (w, s, { wide = 1.9, tall = 11.9, cols = 3, peak = true } = {}) => { window(w, s, wide + 0.3, 1.9, 4.9, { arch: "round", cols, rows: 2 }); window(w, s, wide, 7.7, tall, { cols, rows: 3 }); if (peak) { const z = tall + 0.45; block(TRIM, w, s - wide * 0.78, s + wide * 0.78, z, z + 0.22, 0.4); face(TRIM, [w.at(s - wide * 0.78, z + 0.22, 0.3), w.at(s + wide * 0.78, z + 0.22, 0.3), w.at(s, z + 1.05, 0.3)], w.N); } };
  const courses = (w, top) => { band(w, 5.7, 0.3); band(w, 6.7, 0.25, 0.16); block(WALL, w, 0, w.l, -2.5, 0.9, 0.18); band(w, top - 0.7, 0.4, 0.34); };
  /** A stone gable with steps of volutes, seen from its front, with pinnacles beside it. */
  const gable = (w, s, half, z0, z1, { light = true } = {}) => {
    const line = [[-1, 0], [-1, 0.12], [-0.72, 0.2], [-0.62, 0.46], [-0.4, 0.55], [-0.32, 0.78], [-0.14, 0.86], [0, 1], [0.14, 0.86], [0.32, 0.78], [0.4, 0.55], [0.62, 0.46], [0.72, 0.2], [1, 0.12], [1, 0]].map(([x, z]) => [s + x * half, mix(z0, z1, z)]);
    for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; if (b[0] - a[0] > 0.01) for (const [o, n] of [[0.12, 1], [-0.5, -1]]) face(WALL, [w.at(a[0], z0, o), w.at(b[0], z0, o), w.at(b[0], b[1], o), w.at(a[0], a[1], o)], w.N.map((v) => v * n)); face(TRIM, [w.at(a[0], a[1], 0.3), w.at(b[0], b[1], 0.3), w.at(b[0], b[1], -0.55), w.at(a[0], a[1], -0.55)], [(a[1] - b[1]) * w.t[0], (a[1] - b[1]) * w.t[1], max(0.01, b[0] - a[0])]); face(TRIM, [w.at(a[0], a[1], 0.3), w.at(b[0], b[1], 0.3), w.at(b[0], b[1] - 0.3, 0.3), w.at(a[0], a[1] - 0.3, 0.3)], w.N); }
    const [x, y] = w.at(s, 0, -0.2); pinnacle(TRIM, [x, y], z1 - 0.2, 0.5, 1.8); for (const d of [-1, 1]) { const [p, q] = w.at(s + d * (half - 0.3), 0, -0.1); pinnacle(TRIM, [p, q], z0, 0.6, (z1 - z0) * 0.52); }
    if (light) window({ ...w, at: (q, z, o = 0) => w.at(q, z, o + 0.12) }, s, half * 0.62, z0 + 0.5, mix(z0, z1, 0.55), { cols: 2, rows: 2, arch: "round", out: 0.28 });
  };

  // ---------- Pinstone Street: the west wing ----------
  const W = side([-6.9, -0.5], [-6.9, -40]), TOP = 14.7;
  solid(rect(-6.9, 8.1, -40, -4), -2.5, TOP); courses(W, TOP); balustrade(W, TOP, 1.15);
  roof(ROOF, [[-6.1, -3], [-6.1, -51], [7.6, -51], [7.6, -3]], TOP, 21.6);
  for (const v of [-10.4, -13.8, -17.2, -32.6, -35.2, -37.8]) bay(W, -0.5 - v, { wide: 1.6 });
  // The entrance: a bay between round turrets, with a big arch, a balcony, the Queen above it and a gable on top.
  { const a = [-8.4, -19.6], b = [-8.4, -29.6], w = side(a, b), m = w.l / 2; solid([[-6.8, -29.6], [-6.8, -19.6], a, b].reverse(), -2.5, 15.6); courses(w, 15.4);
    window(w, m, 3.4, 0.2, 5.4, { arch: "round", cols: 1, rows: 1, glass: DARK, frame: 0.6, out: 0.35, sill: false }); panel(DOOR, w, m - 1.6, m + 1.6, 0.2, 3.5, 0.08); block(TRIM, w, m - 2.9, m + 2.9, 6, 6.4, 1.3); for (let i = 0; i < 11; i++) panel(TRIM, w, m - 2.75 + i * 0.52, m - 2.5 + i * 0.52, 6.4, 7.3, 1.2); block(TRIM, w, m - 2.9, m + 2.9, 7.3, 7.55, 1.3, 1);
    window(w, m, 3.6, 7.6, 12.6, { arch: "round", cols: 3, rows: 3, frame: 0.55, out: 0.35 }); block(TRIM, w, m - 3.2, m + 3.2, 13.2, 13.6, 0.5);
    for (const s of [0.5, w.l - 0.5]) { const [x, y] = w.at(s, 0, 0.1); turned(WALL, [x, y], [[1.15, -2.5], [1.15, 15.4], [1.4, 15.5], [1.4, 15.9], [1, 16], [1, 18.2], [1.25, 18.3], [1.25, 18.6], [0.9, 19.3], [0.35, 19.9], [0.12, 21], [0, 21.8]], 10); }
    gable(w, m, 4.1, 15.5, 22.4); roof(ROOF, [[-8, -20.6], [-0.5, -20.6], [-0.5, -28.6], [-8, -28.6]], 15.6, 21.2); }
  // The copper fleche on the ridge behind it.
  turned(COPPER, [-0.3, -24.2], [[1.5, 20.4], [1.3, 21.9], [1.5, 22], [1, 22.6], [0.95, 25], [1.35, 25.1], [1.2, 25.5], [0.6, 26.4], [0.22, 28], [0, 31]], 8); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; tube(DARK, [-0.3 + 0.93 * cos(a), -24.2 + 0.93 * sin(a), 22.9], [-0.3 + 0.93 * cos(a), -24.2 + 0.93 * sin(a), 24.8], 0.22, 0.22, 4); }
  // The Lord Mayor's end, with a gable to the street and a round bay on the corner.
  { const p = rect(-8.6, 7.6, -51.2, -40), w = side([-8.6, -40], [-8.6, -51.2]), q = side([-8.6, -51.2], [7.6, -51.2]); solid(p, -2.5, TOP + 0.4); for (const e of [w, q]) { courses(e, TOP + 0.4); }
    bay(w, 5.6, { wide: 3.6, cols: 4 }); gable(w, 5.6, 3.9, TOP + 0.3, 21.8); roof(ROOF, [[-8.2, -41.8], [-0.5, -41.8], [-0.5, -49.4], [-8.2, -49.4]], TOP + 0.4, 20.8); gable(q, 8.1, 6.4, TOP + 0.3, 23.2); for (const s of [2.6, 13.6]) bay(q, s, { wide: 1.7 }); bay(q, 8.1, { wide: 3.4, cols: 4 }); turned(TRIM, [-8.4, -51], [[1.2, 5], [1.5, 6.4], [1.5, 15.4], [1.8, 15.5], [1.8, 15.9], [1.2, 16], [0.2, 18.6], [0, 20]], 8); }
  // The bay beside the tower.
  { const w = side([-7.9, -0.5], [-7.9, -8.3]); solid(rect(-7.9, 0, -8.3, -0.5), -2.5, TOP + 0.4); courses(w, TOP + 0.4); bay(w, 3.9, { wide: 3.2, cols: 4 }); gable(w, 3.9, 3.4, TOP + 0.3, 21.4); roof(ROOF, [[-7.5, -1], [-0.5, -1], [-0.5, -7.8], [-7.5, -7.8]], TOP + 0.4, 20.2); }

  // ---------- The tower ----------
  { const C = [1, 3.2], H = 4.6, sq = (h, x = C[0], y = C[1]) => rect(x - h, x + h, y - h, y + h);
    body(sq(H), -2.5, 32.6);
    for (const w of sides(sq(H))) {
      const m = w.l / 2; courses(w, TOP); for (const z of [15.6, 21.8, 30.6]) band(w, z, 0.35, 0.25);
      window(w, m - 1.1, 0.8, 8, 11, { cols: 1, rows: 2 }); window(w, m + 1.1, 0.8, 8, 11, { cols: 1, rows: 2 }); for (const d of [-1.1, 1.1]) window(w, m + d, 0.7, 17.4, 19.8, { cols: 1, rows: 2 });
      // A balcony, the clock and its hood.
      block(TRIM, w, m - 1.9, m + 1.9, 22.2, 22.5, 0.95); for (let i = 0; i < 9; i++) panel(TRIM, w, m - 1.75 + i * 0.41, m - 1.55 + i * 0.41, 22.5, 23.3, 0.85); block(TRIM, w, m - 1.9, m + 1.9, 23.3, 23.5, 0.95, 0.7); for (const d of [-0.75, 0.75]) window(w, m + d, 0.8, 22.6, 24.5, { arch: "round", cols: 1, rows: 1, glass: DARK, frame: 0.2 });
      const Z = 27.3, ring = (r, o) => Array.from({ length: 28 }, (_, i) => w.at(m + r * cos((i / 28) * 2 * PI), Z + r * sin((i / 28) * 2 * PI), o)); face(TRIM, ring(2, 0.16), w.N); face(IRON, ring(1.72, 0.2), w.N); face(FACE, ring(1.62, 0.24), w.N);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, P = (r, b) => w.at(m + r * cos(a + b), Z + r * sin(a + b), 0.28); face(IRON, [P(1.18, -0.05), P(1.5, -0.05), P(1.5, 0.05), P(1.18, 0.05)], w.N); }
      for (const [a, r, t] of [[60, 1.4, 0.07], [150, 0.9, 0.1]]) { const c = cos((a * PI) / 180), s = sin((a * PI) / 180); face(IRON, [w.at(m - s * t, Z + c * t, 0.3), w.at(m + s * t, Z - c * t, 0.3), w.at(m + c * r, Z + s * r, 0.3)], w.N); }
      { const h = Array.from({ length: 9 }, (_, i) => { const a = PI - (i / 8) * PI; return [m + 2.4 * cos(a), 28.9 + 1.3 * sin(a)]; }); for (let i = 0; i + 1 < h.length; i++) { const [a, b] = [h[i], h[i + 1]]; face(TRIM, [w.at(a[0], a[1], 0.45), w.at(b[0], b[1], 0.45), w.at(b[0], b[1] + 0.28, 0.45), w.at(a[0], a[1] + 0.28, 0.45)], w.N); face(TRIM, [w.at(a[0], a[1] + 0.28, 0), w.at(b[0], b[1] + 0.28, 0), w.at(b[0], b[1] + 0.28, 0.45), w.at(a[0], a[1] + 0.28, 0.45)], UP); } }
      for (let i = 0; i < 12; i++) block(TRIM, w, 0.25 + i * 0.75, 0.62 + i * 0.75, 31.2, 32.3, 0.22);
      block(TRIM, w, -0.7, w.l + 0.7, 32.5, 33.2, 0.75); }
    // The first open stage: piers with three arches between them, a balustrade and a pinnacle on each corner.
    { const h = 4.35, p = sq(h); body(sq(3.1), 33.2, 38.2, DARK); flat(TRIM, sq(h), 38.2); for (const w of sides(p)) { for (const [s, r] of [[1.5, 0.62], [3.55, 0.6], [5.15, 0.6], [7.2, 0.62]]) window(w, s, r * 2, 33.9, 37, { arch: "round", cols: 1, rows: 1, glass: DARK, frame: 0.24, out: 0.3, sill: false }); for (const [a, b] of [[0, 0.75], [2.25, 2.8], [4.2, 4.5], [5.9, 6.45], [7.95, 8.7]]) panel(WALL, w, a, b, 33.2, 38.2, 0.02); panel(WALL, w, 0, w.l, 33.2, 33.9, 0.01); panel(WALL, w, 0, w.l, 36.6, 38.2, 0); panel(DARK, w, 0, w.l, 33.9, 36.6, -0.4); block(TRIM, w, -0.3, w.l + 0.3, 38, 38.4, 0.35); balustrade(w, 38.4, 1, { step: 2.9 }); }
      for (const [x, y] of sq(h - 0.25)) pinnacle(TRIM, [x, y], 38.4, 0.8, 4); }
    // The second stage: a smaller square with a gable on each side.
    { const h = 3.05, p = sq(h); body(p, 38.2, 43.2); flat(TRIM, p, 43.2); for (const w of sides(p)) { const m = w.l / 2; for (const d of [-0.95, 0.95]) window(w, m + d, 1.2, 39.4, 42, { arch: "round", cols: 1, rows: 1, glass: DARK, frame: 0.22, out: 0.25, sill: false }); block(TRIM, w, -0.25, w.l + 0.25, 42.9, 43.3, 0.35); for (const [o, n] of [[0.1, 1], [-0.6, -1]]) face(WALL, [w.at(m - 2.1, 43.3, o), w.at(m + 2.1, 43.3, o), w.at(m, 47.4, o)], w.N.map((v) => v * n)); for (const d of [-1, 1]) face(TRIM, [w.at(m + d * 2.2, 43.3, 0.2), w.at(m, 47.7, 0.2), w.at(m, 47.7, -2.4), w.at(m + d * 2.2, 43.3, -2.4)], [w.t[0] * d, w.t[1] * d, 0.6]); const [x, y] = w.at(m, 0, 0); pinnacle(TRIM, [x, y], 47.3, 0.4, 1.8); }
      for (const [x, y] of sq(h - 0.15)) pinnacle(TRIM, [x, y], 43.3, 0.55, 3); }
    // The eight-sided stage, the copper dome, the lantern and Vulcan with his arrow.
    { const r = 2.95, n = 8, P = (a, q, z) => [C[0] + q * cos(a), C[1] + q * sin(a), z]; turned(WALL, C, [[r, 43.2], [r, 46.2]], n); turned(DARK, C, [[r - 0.55, 46.2], [r - 0.55, 50]], n); turned(WALL, C, [[r, 49.3], [r, 50.2], [r + 0.35, 50.3], [r + 0.35, 50.8]], n); flat(TRIM, Array.from({ length: n }, (_, i) => P(((i + 0.5) / n) * 2 * PI, r, 0).slice(0, 2)), 46.2);
      for (let i = 0; i < n; i++) { const a = side(P(((i - 0.5) / n) * 2 * PI, r, 0).slice(0, 2), P(((i + 0.5) / n) * 2 * PI, r, 0).slice(0, 2)); window(a, a.l / 2, 1.25, 46.4, 49.4, { arch: "round", cols: 1, rows: 1, glass: DARK, frame: 0.2, out: 0.18, sill: false }); for (const [s, t] of [[0, 0.5], [a.l - 0.5, a.l]]) panel(WALL, a, s, t, 46.2, 49.4); }
      turned(COPPER, C, [[r + 0.45, 50.8], [r + 0.4, 51.3], [r - 0.1, 52.2], [2.1, 53], [1.2, 53.4]], n); turned(DARK, C, [[0.7, 53.4], [0.7, 55]], n); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI; tube(COPPER, P(a, 1.02, 53.4), P(a, 1.02, 55), 0.13, 0.13, 4); } turned(COPPER, C, [[1.45, 55], [1.4, 55.3], [0.75, 56], [0.35, 57], [0.3, 57.9], [0.42, 58], [0.42, 58.2], [0, 58.21]], n);
      const [x, y] = C; tube(COPPER, [x - 0.12, y, 58.2], [x - 0.05, y, 59.2], 0.12, 0.17, 6); tube(COPPER, [x + 0.22, y, 58.2], [x + 0.05, y, 59.2], 0.12, 0.17, 6); tube(COPPER, [x, y, 59.15], [x, y, 60], 0.2, 0.24, 6); turned(COPPER, C, [[0, 60], [0.14, 60.1], [0.14, 60.3], [0, 60.42]], 6); tube(COPPER, [x + 0.2, y, 59.95], [x + 0.32, y + 0.05, 61], 0.08, 0.05, 5); tube(COPPER, [x - 0.2, y, 59.95], [x - 0.42, y, 59.3], 0.08, 0.06, 5); } }

  // ---------- Surrey Street: the north side ----------
  { const old = side([23.9, 4.6], [5.6, 4.6]), T = 14.4; solid(rect(5.6, 24, -5.2, 4.6), -2.5, T); courses(old, T); balustrade(old, T, 1.1); for (const s of [2.4, 5.6, 8.8, 12, 15.2]) bay(old, s, { wide: 1.6 }); roof(ROOF, [[5.6, -5], [24, -5], [24, 3.8], [5.6, 3.8]], T, 17.4);
    // The part added in 1923 has five floors.
    const floors = (w, list, tops, wide = 1.7) => { for (const s of list) { window(w, s, wide + 0.2, 1.2, 4.2, { arch: "round", cols: 2, rows: 2 }); window(w, s, wide, 6.2, 9.2, { cols: 3, rows: 3 }); window(w, s, wide, 10.4, 12.6, { cols: 3, rows: 2 }); if (tops) window(w, s, wide, 13.9, 15.7, { cols: 3, rows: 2 }); } };
    const lines = (w, top) => { block(WALL, w, 0, w.l, -2.5, 0.7, 0.18); band(w, 5.2, 0.3); band(w, 9.7, 0.22, 0.14); band(w, 13.1, 0.3, 0.2); band(w, top - 0.6, 0.4, 0.4); };
    const N1 = side([54, 5.6], [24, 5.6]); solid(rect(24, 54, -11.4, 5.6), -2.5, 17); lines(N1, 17); floors(N1, [3.4, 7.1, 10.8, 14.5, 18.2, 21.9, 25.6].map((s) => s + 0.7), true); balustrade(N1, 17, 1); roof(ROOF, [[24, -4.4], [54, -4.4], [54, 4.8], [24, 4.8]], 17, 19.6); flat(LEAD, rect(32, 50, -11.4, -4), 18.4); body(rect(32, 50, -11.4, -4), 17, 18.4);
    for (const s of [5.4, 23.8]) { gable(N1, s, 3, 17, 22.4); roof(ROOF, [[54 - s - 2.5, 5.2], [54 - s - 2.5, 0], [54 - s + 2.5, 0], [54 - s + 2.5, 5.2]], 17.2, 21); }
    const N2 = side([72, 4.4], [54, 4.4]); solid(rect(54, 72, -12.4, 4.4), -2.5, 15.2); lines(N2, 15.2); floors(N2, [2.6, 6.4, 10.2, 14], false); balustrade(N2, 15.2, 1); roof(ROOF, [[54, -4], [72, -4], [72, 3.6], [54, 3.6]], 15.2, 17.6); body(rect(56, 69, -12.4, -4), 15.2, 17.7); flat(LEAD, rect(56, 69, -12.4, -4), 17.7);
    chimney(20, 0, 15, 20.4); chimney(39, 0, 18, 23.4); chimney(45, 0, 18, 23.4); chimney(62, 0, 16, 20.6);
    // Norfolk Street, the east end, with a turret on each corner.
    const E = side([79.2, -30], [79.2, -3]); solid(rect(63.5, 79.2, -30, 4), -2.5, 15.8); lines(E, 15.8); floors(E, [2.6, 6.4, 10.2, 14, 17.8, 21.6], false); balustrade(E, 15.8, 1); roof(ROOF, [[78.4, -31], [78.4, 0], [66, 0], [66, -31]], 15.8, 20.6); chimney(72.6, -17.6, 17, 24);
    for (const [x, y, z] of [[76.6, 1, 24.2], [76.4, -34.4, 25]]) { turned(WALL, [x, y], [[4.4, -2.5], [4.4, 17], [4.75, 17.1], [4.75, 17.6], [4.3, 17.7], [4.3, 18.6]], 8); turned(ROOF, [x, y], [[4.1, 18.2], [2.2, 21], [1.1, z - 1]], 8); turned(COPPER, [x, y], [[0.95, z - 1], [0.95, z + 0.6], [1.2, z + 0.7], [0.5, z + 1.6], [0, z + 3]], 8); for (let i = 0; i < 8; i++) { const a = side([x + 4.76 * cos(((i - 0.5) / 8) * 2 * PI), y + 4.76 * sin(((i - 0.5) / 8) * 2 * PI)], [x + 4.76 * cos(((i + 0.5) / 8) * 2 * PI), y + 4.76 * sin(((i + 0.5) / 8) * 2 * PI)]), b = { ...a, at: (s, zz, o = 0) => a.at(s, zz, o - 0.32) }; for (const [z0, z1] of [[1.4, 4], [6.2, 9.2], [10.4, 12.6], [13.8, 15.6]]) window(b, a.l / 2, 1.5, z0, z1, { cols: 2, rows: 2 }); } }

    // ---------- The Peace Gardens: the south side ----------
    const S = side([37, -38], [73, -38]); solid(rect(35, 74, -38, -27), -2.5, 17.4); lines(S, 17.4); floors(S, [3, 7, 11, 15, 19, 23, 27, 31], true, 1.9); band(S, 5.55, 0.25, 0.7); balustrade(S, 17.4, 0.9); const back = side([72, -27], [36, -27]); for (let s = 3; s < 34; s += 4) for (const z of [6.4, 10.2, 13.8]) window(back, s, 1.6, z, z + 2, { frame: 0 });
    roof(ROOF, [[36, -37.4], [75, -37.4], [75, -26.8], [36, -26.8]], 17.4, 27.2, { hip: [6, 6] });
    // Gabled windows stand in the steep roof.
    for (const u of [43.5, 50, 56.5, 63]) { const w = side([u - 1.7, -37.5], [u + 1.7, -37.5]); body(rect(u - 1.7, u + 1.7, -37.5, -33), 17.4, 20.8); window(w, 1.7, 2.2, 18.2, 20.4, { cols: 3, rows: 2 }); gable(w, 1.7, 1.9, 20.8, 23.8, { light: false }); roof(ROOF, [[u - 1.7, -37.3], [u - 1.7, -31], [u + 1.7, -31], [u + 1.7, -37.3]].map((p) => p), 20.8, 22.8); }
    chimney(41.2, -31.4, 20, 28.4); chimney(67.6, -31.8, 20, 27.4); }

  // The library: three great arched windows under a shaped gable, beside an eight-sided turret.
  { const p = rect(18, 32.4, -39.4, -17.4), w = side([18, -39.4], [31, -39.4]); solid(p, -2.5, 16.2); courses(w, 16.2); for (const s of [2.4, 6.3, 10.2]) { window(w, s, 2.9, 7.6, 13.4, { arch: "round", cols: 3, rows: 3 }); window(w, s, 2, 1.6, 4.4, { cols: 3, rows: 2 }); } gable(w, 6.3, 5.6, 16.2, 23, { light: true }); roof(ROOF, [[18.6, -39], [18.6, -18], [31.6, -18], [31.6, -39]], 16.2, 21.6);
    const C = [33.7, -37.6]; turned(WALL, C, [[3.5, -2.5], [3.5, 18.2], [3.85, 18.3], [3.85, 18.9], [3.6, 19], [3.6, 19.8]], 8); turned(ROOF, C, [[3.3, 19.2], [1.7, 22.6], [0.95, 24.6]], 8); turned(COPPER, C, [[0.95, 24.6], [0.9, 26.2], [1.2, 26.3], [0.5, 27.4], [0, 29]], 8); for (let i = 0; i < 8; i++) { const a = ((i - 0.5) / 8) * 2 * PI, b = ((i + 0.5) / 8) * 2 * PI, q = side([C[0] + 3.5 * cos(a), C[1] + 3.5 * sin(a)], [C[0] + 3.5 * cos(b), C[1] + 3.5 * sin(b)]); for (const [z0, z1] of [[2, 4.4], [7.6, 10.2], [11.4, 13], [15, 17.2]]) window(q, q.l / 2, 1.3, z0, z1, { cols: 2, rows: 2 }); } }
  // The council chamber, lower and with hipped roofs, and the links across the yard.
  { const w = side([8, -46], [17.8, -46]), e = side([17.8, -46], [17.8, -39.4]); solid(rect(7.8, 17.8, -46, -17.4), -2.5, 13.2); for (const q of [w, e]) { courses(q, 13.2); balustrade(q, 13.2, 0.9); } for (const s of [2, 4.9, 7.8]) { window(w, s, 1.7, 7.4, 11.2, { cols: 2, rows: 3 }); window(w, s, 1.7, 1.6, 4.4, { cols: 2, rows: 2 }); } window(e, 3.3, 2.2, 7.4, 11.2, { cols: 3, rows: 3 });
    roof(ROOF, [[8.4, -45.4], [8.4, -31], [17.2, -31], [17.2, -45.4]], 13.2, 16, { hip: [4, 1] }); solid(rect(9, 17.6, -30, -18), 13.2, 17.4); roof(ROOF, [[9, -30], [9, -18], [17.6, -18], [17.6, -30]], 17.4, 20.2, { hip: [3, 3] });
    solid(rect(8, 17, -17.4, -5.2), -2.5, 12.4); solid(rect(27.4, 42.4, -27, -11.4), -2.5, 11.6); roof(ROOF, [[32.6, -27], [32.6, -12], [41.6, -12], [41.6, -27]], 11.6, 14); solid(rect(49.5, 57, -16.4, -11), -2.5, 10); }
  return g;
}

const save = process.argv.indexOf("--save");
if (save > 0) writeFileSync(process.argv[save + 1], glb(townHall()));
else if (process.argv[1]?.endsWith("sheffield-town-hall.mjs")) {
  const dir = mkdtempSync(join(tmpdir(), "sheffield-town-hall-")), file = join(dir, "sheffield-town-hall.glb"), a = (TURN * PI) / 180, x = SPOT[0] * cos(a) - SPOT[1] * sin(a), y = SPOT[0] * sin(a) + SPOT[1] * cos(a);
  writeFileSync(file, glb(townHall()));
  await addLandmark(process.argv[2], file, {
    building: "r1995564", id: "sheffield-town-hall", name: "Sheffield Town Hall", by: "jasoncartwright", at: [MID[0] + y / 111320, MID[1] + x / (111320 * cos((MID[0] * PI) / 180))],
    source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme",
    notes: "Drawn in site/scripts/art/sheffield-town-hall.mjs. The plan comes from OpenStreetMap. Roofs and the tower's stages are measured from the Environment Agency's laser scans of 2008 (0.5 m) and March 2021 (1 m), and the height to the tip of the statue is a published one. Windows, gables and colors are read from openly licensed photos. Their exact places, the back yards, the sculpture and small ornament are estimated.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
