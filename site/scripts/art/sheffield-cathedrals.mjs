// Sheffield's two cathedrals, drawn in code: the old parish church of St Peter and St Paul with its spire over the crossing, and St Marie's with its spire on the corner of Norfolk Row.
// The plans come from OpenStreetMap, and the roofs and spires are measured from the Environment Agency's laser scans of 2008 (0.5 m) and March 2021 (1 m).
// Windows, battlements and colors are read from openly licensed photos. Their exact places, the sides no photo shows and the ornament are estimated.
// Run with: node site/scripts/art/sheffield-cathedrals.mjs places/gb/sheffield
// Or save them as files: node site/scripts/art/sheffield-cathedrals.mjs --save folder
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { masons, rect } from "./sheffield-stone.mjs";
import { glb, mix } from "./tools.mjs";

const { PI, cos, sin } = Math;
const TRIM = "stone #7f705a", ROOF = "lead #83878a", SLATE = "slate #5f656a", GLASS = "glass #343b42", DARK = "plain #2a2723", BLUE = "paint #2f6fae", GOLD = "gold #c9a14a", CLEAR = "glass #7d949c", PALE = "stone #9c8d72", BRICK = "brick #8d5a45";
const eight = ([x, y], r) => Array.from({ length: 8 }, (_, i) => [x + r * cos(((i + 0.5) / 8) * 2 * PI), y + r * sin(((i + 0.5) / 8) * 2 * PI)]);

/** A spire with eight sides, thin ribs along its edges and small gabled windows low down. */
function spire(k, c, at, r, z0, z1) {
  k.turned(c, at, [[r, z0], [r * 0.52, mix(z0, z1, 0.5)], [0.12, z1 - 0.9], [0, z1 - 0.8]], 8);
  for (const [x, y] of eight(at, r)) for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 10; k.box(TRIM, [mix(x, at[0], t), mix(y, at[1], t)], 0.24, 0.24, mix(z0, z1, t), mix(z0, z1, t) + 0.35); }
  for (const a of [0, 1, 2, 3]) { const d = [cos((a * PI) / 2), sin((a * PI) / 2)], b = [at[0] + d[0] * r * 0.8, at[1] + d[1] * r * 0.8], s = [-d[1] * 0.5, d[0] * 0.5], z = z0 + (z1 - z0) * 0.12; k.face(TRIM, [[b[0] - s[0], b[1] - s[1], z], [b[0] + s[0], b[1] + s[1], z], [b[0] + s[0], b[1] + s[1], z + 1.6], [b[0], b[1], z + 2.5], [b[0] - s[0], b[1] - s[1], z + 1.6]], [...d, 0]); k.face(DARK, [[b[0] - s[0] * 0.6 + d[0] * 0.05, b[1] - s[1] * 0.6 + d[1] * 0.05, z + 0.2], [b[0] + s[0] * 0.6 + d[0] * 0.05, b[1] + s[1] * 0.6 + d[1] * 0.05, z + 0.2], [b[0] + d[0] * 0.05, b[1] + d[1] * 0.05, z + 1.9]], [...d, 0]); }
  k.tube(GOLD, [...at, z1 - 1], [...at, z1 + 0.6], 0.06, 0.06, 4); k.tube(GOLD, [at[0] - 0.35, at[1], z1 + 0.15], [at[0] + 0.35, at[1], z1 + 0.15], 0.05, 0.05, 4);
}
const buttress = (k, c, w, s, z, { out = 1, wide = 0.7 } = {}) => { k.block(c, w, s - wide / 2, s + wide / 2, -1.5, z * 0.55, out); k.block(c, w, s - wide / 2, s + wide / 2, z * 0.55, z, out * 0.6); };

/** "u" runs south and "v" east, in meters from the middle of the outline. */
const PETER = { at: [53.383222, -1.469413], turn: -88.01 };
export function cathedral() {
  const WALL = "ashlar #8a7e69", k = masons({ turn: PETER.turn }, { wall: WALL, trim: TRIM, roof: ROOF, glass: GLASS, dark: DARK }), { g, face, flat, side, sides, panel, block, window, pinnacle, roof, battlements, body, band, tube } = k, B = -2;
  const solid = (p, z, lid = ROOF, c = WALL) => { body(p, B, z, c); flat(lid, p, z); };
  const lights = (w, list, z0, z1, wide = 2.3, cols = 3) => { for (const s of list) window(w, s, wide, z0, z1, { arch: "pointed", cols, rows: 2, frame: 0.24, out: 0.14 }); };
  // The nave and the choir, with lower aisles along both sides.
  solid(rect(1, 22.9, -14.6, 30), 10.9); for (const w of [side([22.9, -14.6], [22.9, 30]), side([22.9, 30], [1, 30]), side([1, 30], [1, 14])]) { block(WALL, w, 0, w.l, B, 1, 0.2); band(w, 10.5, 0.3, 0.2); battlements(w, 10.9, 0.95); }
  { const s = side([22.9, -14.6], [22.9, 30]); lights(s, [2.6, 6.6, 10.6, 14.6], 3, 9); lights(s, [31.8, 36, 40.4], 3, 9); for (const q of [0.5, 4.6, 8.6, 12.6, 16.6, 29.6, 33.9, 38.2, 42.6]) { buttress(k, WALL, s, q, 9.6); const [x, y] = s.at(q, 0, 0.2); pinnacle(TRIM, [x, y], 11, 0.45, 2.4); }
    const e = side([22.9, 30], [1, 30]); lights(e, [3.4, 18.6], 3, 8.8, 3.2, 3); window(e, 10.9, 5, 3.2, 12.6, { arch: "pointed", cols: 5, rows: 3, frame: 0.35 }); for (const q of [6.6, 15.2]) buttress(k, WALL, e, q, 12.5); }
  body(rect(8, 16.9, -27.4, 29.6), 10.9, 14); flat(ROOF, rect(8, 16.9, -27.4, 29.6), 14); roof(ROOF, [[8.2, -27.2], [8.2, 29.4], [16.7, 29.4], [16.7, -27.2]], 14, 15.2);
  for (const w of [side([16.9, -14], [16.9, 5]), side([16.9, 14.6], [16.9, 29.6]), side([8, 29.6], [8, 14.6]), side([8, 5], [8, -14]), side([16.9, 29.6], [8, 29.6])]) { battlements(w, 14, 0.9); if (w.l > 10) for (let i = 0; i < 5; i++) { window(w, (w.l * (i + 0.5)) / 5, 1.9, 11.4, 13.3, { cols: 3, rows: 1, frame: 0.18 }); const [x, y] = w.at((w.l * i) / 5 + 0.2, 0, 0); pinnacle(TRIM, [x, y], 14, 0.4, 2.2); } }
  // The south transept, with its big window and a gable.
  { const w = side([28, 4.2], [28, 13.8]), m = w.l / 2; solid(rect(22.9, 28, 4.2, 13.8), 10.9); face(WALL, [w.at(0, 10.9), w.at(w.l, 10.9), w.at(m, 14.4)], w.N); for (const d of [-1, 1]) face(TRIM, [w.at(m + d * (m + 0.2), 10.9, 0.25), w.at(m, 14.8, 0.25), w.at(m, 14.8, -0.5), w.at(m + d * (m + 0.2), 10.9, -0.5)], [w.t[0] * d, w.t[1] * d, 0.7]); roof(ROOF, [[17, 4.2], [28, 4.2], [28, 13.8], [17, 13.8]], 10.9, 14.3); window(w, m, 4.6, 2.6, 11.4, { arch: "pointed", cols: 5, rows: 3, frame: 0.35 }); for (const s of [0.4, w.l - 0.4]) { buttress(k, WALL, w, s, 11); const [x, y] = w.at(s, 0, 0.1); pinnacle(TRIM, [x, y], 11, 0.6, 3); } const [x, y] = w.at(m, 0, 0); pinnacle(TRIM, [x, y], 14.4, 0.4, 1.8); for (const q of [side([22.9, 4.2], [28, 4.2]), side([28, 13.8], [22.9, 13.8])]) window(q, 2.5, 1.9, 3, 8.6, { arch: "pointed", cols: 2, rows: 2 }); }
  // The tower over the crossing, with clocks, tall windows, eight pinnacles and the spire.
  { const C = [12.4, 9.6], h = 4.5, p = rect(C[0] - h, C[0] + h, C[1] - h, C[1] + h); body(p, 10.9, 22.6); flat(ROOF, p, 22.6); for (const w of sides(p)) { const m = w.l / 2; band(w, 16, 0.3, 0.2); band(w, 22.2, 0.35, 0.25); battlements(w, 22.6, 1); window(w, m, 2.4, 17, 21.6, { arch: "pointed", cols: 2, rows: 2, glass: DARK, frame: 0.35 }); const disk = (r, o, c) => face(c, Array.from({ length: 20 }, (_, i) => w.at(m + r * cos((i / 10) * PI), 15.2 + r * sin((i / 10) * PI), o)), w.N); disk(1.05, 0.24, GOLD); disk(0.95, 0.27, BLUE); for (const [a, r] of [[50, 0.8], [170, 0.55]]) face(GOLD, [w.at(m, 15.3, 0.3), w.at(m, 15.1, 0.3), w.at(m + r * cos((a * PI) / 180), 15.2 + r * sin((a * PI) / 180), 0.3)], w.N); for (const s of [0.4, w.l - 0.4]) block(WALL, w, s - 0.4, s + 0.4, 10.9, 21.6, 0.45); const [x, y] = w.at(m, 0, 0); pinnacle(TRIM, [x, y], 22.8, 0.45, 2.8); } for (const [x, y] of p) pinnacle(TRIM, [x, y], 22, 1, 6.4); spire(k, "stone #857963", C, 3.7, 22.6, 51.5); }

  // The western part of the 1960s: a taller bay with a lantern, a porch and its tower with stone fins.
  { const p = rect(0.8, 23.2, -21.8, -14.6), w = side([23.2, -21.8], [23.2, -14.6]); solid(p, 15.4, ROOF, PALE); for (const q of sides(p)) { band(q, 14.9, 0.5, 0.15); } window(w, 3.6, 1.6, 3, 13, { arch: "pointed", cols: 2, rows: 5 });
    const L = rect(10.6, 15.6, -20.6, -15.2); body(L, 15.4, 20.4, CLEAR); flat(ROOF, L, 20.4); for (const q of sides(L)) for (let i = 0; i <= 5; i++) panel(TRIM, q, Math.max(0, (q.l * i) / 5 - 0.1), Math.min(q.l, (q.l * i) / 5 + 0.1), 15.4, 20.5, 0.08);
    const E = rect(2.6, 23, -27.4, -21.8), e = side([2.6, -27.4], [23, -27.4]); solid(E, 11.6, ROOF, PALE); body(rect(8, 16.9, -27.4, -21.8), 11.6, 15.4, PALE); flat(ROOF, rect(8, 16.9, -27.4, -21.8), 15.4); window(e, 9.8, 5.4, 3, 13.6, { arch: "pointed", cols: 5, rows: 4 }); for (const s of [3, 16.8]) window(e, s, 2.4, 3, 8.6, { arch: "pointed", cols: 3, rows: 2 }); for (const q of [0.4, 6, 13.6, 20]) buttress(k, PALE, e, q, 11);
    solid(rect(23.2, 30.4, -20.8, -15.2), 10.6, ROOF, PALE);
    const T = rect(30, 37.6, -21.4, -13.8), front = side([37.6, -21.4], [37.6, -13.8]); body(T, B, 17.6, PALE); flat(ROOF, T, 17.6); for (const q of sides(T)) { const m = q.l / 2; for (const [s, z, o, wd] of [[0.35, 21.4, 0.55, 0.7], [q.l - 0.35, 21.4, 0.55, 0.7], [m - 1.35, 20, 0.45, 0.4], [m + 1.35, 20, 0.45, 0.4]]) { block(PALE, q, s - wd / 2, s + wd / 2, B, z * 0.72, o * 1.7); block(PALE, q, s - wd / 2, s + wd / 2, z * 0.72, z, o, -0.3); } for (let i = 0; i < 5; i++) block(TRIM, q, 0.9, q.l - 0.9, 11 + i * 0.5, 11.25 + i * 0.5, 0.2); band(q, 17.3, 0.35, 0.2, PALE); }
    window(front, 3.8, 2, 0, 9.6, { arch: "pointed", cols: 2, rows: 4, glass: CLEAR, sill: false }); for (const s of [1.55, 6.05]) window(front, s, 0.8, 0.4, 8.8, { arch: "pointed", cols: 1, rows: 4, glass: CLEAR, sill: false }); tube("paint #e9e9e6", [33.8, -17.6, 17.6], [33.8, -17.6, 27], 0.08, 0.05, 5); }
  // The chapels and offices to the north.
  { const c = rect(-35.6, 1, -10.2, 0); solid(c, 12.6, ROOF, PALE); roof(ROOF, [[-35.4, -10], [1, -10], [1, -0.2], [-35.4, -0.2]], 12.6, 14); for (const [w, n] of [[side([1, 0], [-35.6, 0]), 9], [side([-35.6, -10.2], [1, -10.2]), 9]]) for (let i = 0; i < n; i++) { window(w, (w.l * (i + 0.5)) / n, 1.5, 4, 11, { arch: "pointed", cols: 2, rows: 3 }); buttress(k, PALE, w, (w.l * i) / n + 0.3, 11.5, { out: 0.8 }); } window(side([-35.6, 0], [-35.6, -10.2]), 5.1, 4.6, 3.4, 11.8, { arch: "pointed", cols: 5, rows: 3 });
    solid(rect(-17.2, 1, 0, 5), 12.4); solid(rect(-11.6, 1, 5, 14), 11.6); { const w = side([1, 14], [-11.6, 14]); for (const s of [2.2, 6.3, 10.4]) window(w, s, 2, 3.4, 9, { arch: "pointed", cols: 3, rows: 2 }); battlements(w, 11.6); }
    const o = rect(-33.9, -11.8, 16.4, 25.2), o2 = rect(-33.9, -25.2, 25.2, 31); solid(o, 9.6, ROOF, PALE); solid(o2, 10, ROOF, PALE); for (const w of [...sides(o), ...sides(o2)]) for (let s = 1.6; s < w.l - 1; s += 2.6) for (const z of [1, 4, 7]) window(w, s, 1.4, z, z + 1.6, { frame: 0.12, cols: 2, rows: 1, sill: false }); solid(rect(-35, 1, 13.9, 16.4), 5); solid(rect(-6.5, 1, 16.4, 28.8), 5.6, ROOF, PALE); solid(rect(-33.9, -11.6, 5, 14), 4, ROOF, PALE); solid(rect(-32, 1, -21.6, -15), 5.6, ROOF, PALE); }
  return g;
}

/** "u" runs along the nave, from Norfolk Row's corner toward Norfolk Street. */
const MARIE = { at: [53.38126, -1.468011], turn: -18.73 };
export function stMaries() {
  const WALL = "ashlar #b09a72", k = masons({ turn: MARIE.turn }, { wall: WALL, trim: TRIM, roof: SLATE, glass: GLASS, dark: DARK }), { g, face, flat, side, sides, block, window, pinnacle, roof, body, band } = k, B = -3;
  const solid = (p, z, lid = SLATE, c = WALL) => { body(p, B, z, c); flat(lid, p, z); }, lean = (p0, p1, p2, p3, z0, z1, c = SLATE) => face(c, [[...p0, z0], [...p1, z0], [...p2, z1], [...p3, z1]], [p0[0] - p3[0], p0[1] - p3[1], 3]);
  const lights = (w, list, z0, z1, wide = 1.8, cols = 2) => { for (const s of list) window(w, s, wide, z0, z1, { arch: "pointed", cols, rows: 2, frame: 0.24, out: 0.14 }); };
  // The nave, its aisles and the choir.
  body(rect(-41.6, -9.6, -5, 4.2), B, 13); roof(SLATE, [[-41.6, -5.4], [-9.6, -5.4], [-9.6, 4.6], [-41.6, 4.6]], 12.6, 19.8); body(rect(-9.6, 4, -4.4, 3.8), B, 12.4); roof(SLATE, [[-9.6, -4.8], [4, -4.8], [4, 4.2], [-9.6, 4.2]], 12, 18);
  body(rect(-41.6, -16.4, -11.2, -5), B, 6.6); lean([-41.6, -11.4], [-16.4, -11.4], [-16.4, -5], [-41.6, -5], 6.5, 9.4); body(rect(-41.6, -16.4, 4.2, 10.6), B, 7); lean([-41.6, 10.8], [-16.4, 10.8], [-16.4, 4.2], [-41.6, 4.2], 6.9, 10.4);
  body(rect(-9.6, 1.2, 3.8, 11.6), B, 8.4); lean([-9.6, 11.8], [1.2, 11.8], [1.2, 3.8], [-9.6, 3.8], 8.4, 13);
  { const s = side([-32.4, -11.2], [-16.4, -11.2]), n = side([-16.4, 10.6], [-41.6, 10.6]), up = side([-32, -5], [-16, -5]), un = side([-16, 4.2], [-41, 4.2]); lights(s, [2.4, 6.2, 10, 13.8], 2, 5.8); lights(n, [2.2, 6.2, 10.2, 14.2, 18.2, 22.2], 2, 6); for (const q of [0.4, 4.3, 8.1, 11.9, 15.7]) buttress(k, WALL, s, q, 5.8, { out: 0.8 }); for (const q of [0.3, 4.2, 8.2, 12.2, 16.2, 20.2, 24.4]) buttress(k, WALL, n, q, 6.2, { out: 0.8 }); lights(up, [2.4, 6.2, 10, 13.8], 9.9, 12.1, 1.5); lights(un, [2.2, 6.2, 10.2, 14.2, 18.2, 22.2], 10.7, 12.5, 1.5);
    const w = side([-41.6, 4.2], [-41.6, -5]), e = side([4, -4.4], [4, 3.8]); window(w, 4.6, 4.6, 5.6, 14.6, { arch: "pointed", cols: 5, rows: 3, frame: 0.35 }); window(w, 4.6, 2, 0, 3.8, { arch: "pointed", cols: 1, rows: 1, glass: DARK, frame: 0.5, sill: false }); window(e, 4.1, 4.8, 4, 13.6, { arch: "pointed", cols: 5, rows: 3, frame: 0.35 }); for (const [q, z] of [[w, 10], [e, 10]]) for (const s of [0.2, q.l - 0.2]) { buttress(k, WALL, q, s, z); const [x, y] = q.at(s, 0, 0.2); pinnacle(TRIM, [x, y], z, 0.6, 3); } }
  // The transepts and the chapel beside the choir.
  for (const [a, b, z, v0, v1] of [[-16.4, -9.8, 15.2, -13.4, -4], [-16.4, -9.8, 15.2, 3, 13.4], [-7.6, -2.4, 13.6, -11.2, -3]]) { const south = v0 < 0, y = south ? v0 : v1, w = south ? side([a, y], [b, y]) : side([b, y], [a, y]), m = w.l / 2; body(rect(a, b, v0, v1), B, 9.4); roof(SLATE, [[a - 0.2, v0], [a - 0.2, v1], [b + 0.2, v1], [b + 0.2, v0]], 9.3, z); window(w, m, m > 3 ? 3.2 : 2.6, 3, 10.6, { arch: "pointed", cols: 3, rows: 3, frame: 0.3 }); for (const s of [0.3, w.l - 0.3]) buttress(k, WALL, w, s, 8.6); }
  // The tower on the corner, with its spire between pinnacles.
  { const C = [-37, -8], h = 4.1, p = rect(C[0] - h, C[0] + h, C[1] - h, C[1] + h); body(p, B, 28.4); flat(TRIM, p, 28.4); for (const w of sides(p)) { const m = w.l / 2; for (const z of [8.6, 18, 27.8]) band(w, z, 0.35, 0.25); for (const s of [0.55, w.l - 0.55]) { block(WALL, w, s - 0.55, s + 0.55, B, 9, 1.3); block(WALL, w, s - 0.5, s + 0.5, 9, 18, 0.95); block(WALL, w, s - 0.45, s + 0.45, 18, 26, 0.6); } window(w, m, 2.3, 20.4, 25.8, { arch: "pointed", cols: 2, rows: 6, glass: DARK, frame: 0.45, bar: 0.16 }); window(w, m, 1.6, 11, 15.8, { arch: "pointed", cols: 2, rows: 2 }); face(TRIM, [w.at(m - 1.6, 28.4, 0.1), w.at(m + 1.6, 28.4, 0.1), w.at(m, 31.8, 0.1)], w.N); for (const d of [-1, 1]) face(TRIM, [w.at(m + d * 1.7, 28.4, 0.15), w.at(m, 32, 0.15), w.at(m, 32, -2), w.at(m + d * 1.7, 28.4, -2)], [w.t[0] * d, w.t[1] * d, 0.5]); }
    const door = side([C[0] - h, C[1] - h], [C[0] + h, C[1] - h]); window(door, h, 2.4, -0.4, 5.4, { arch: "pointed", cols: 1, rows: 1, glass: DARK, frame: 0.6, out: 0.4, sill: false }); for (const [x, y] of p) pinnacle(TRIM, [x + (C[0] - x) * 0.1, y + (C[1] - y) * 0.1], 27.6, 1.3, 7.4); spire(k, "stone #b7a17a", C, 3.5, 28.4, 58.4); }
  k.turned(TRIM, [-1.4, -8], [[1.4, B], [1.4, 12.6], [1.6, 12.7], [0, 17]], 8);
  // The low rooms and the clergy house, in brick.
  solid(rect(3.4, 24.4, -13.8, -6.6), 4.8, ROOF, WALL); { const w = side([4, -13.8], [24, -13.8]); for (let s = 1.8; s < 20; s += 3.1) window(w, s, 1.7, 0.6, 3.6, { cols: 2, rows: 2 }); const h = [[21, -9], [24.6, -9], [32.8, 13], [31.4, 16.6], [11, 14.4], [12.2, 4.4], [21.4, 5.4], [22, 3.6]]; body(h, B, 7.4, BRICK); flat(SLATE, h, 7.4); roof(SLATE, [[12, 5.2], [31, 7.4], [32, 15.8], [11.4, 14]], 7.4, 11, { hip: [3, 3] }); const f = side([24.6, -9], [32.8, 13]); for (let s = 2; s < f.l; s += 3) for (const z of [0.4, 4]) window(f, s, 1.3, z, z + 2.1, { cols: 2, rows: 2, frame: 0.18 }); const b = side([31.4, 16.6], [11, 14.4]); for (let s = 2; s < b.l; s += 3) for (const z of [0.4, 4]) window(b, s, 1.3, z, z + 2.1, { cols: 2, rows: 2, frame: 0.18 }); }
  return g;
}

const ALL = [
  { id: "sheffield-cathedral", name: "Sheffield Cathedral", building: "w60566221", at: PETER.at, draw: cathedral, notes: "The top of the spire is the highest point the scan of 2008 found." },
  { id: "st-maries-cathedral", name: "Cathedral Church of St Marie", building: "w103016334", at: MARIE.at, draw: stMaries, notes: "The scans reach 54 m up the spire and miss its tip, so 59 m is a published height." },
];
const save = process.argv.indexOf("--save");
if (save > 0) for (const o of ALL) writeFileSync(join(process.argv[save + 1], `${o.id}.glb`), glb(o.draw()));
else if (process.argv[1]?.endsWith("sheffield-cathedrals.mjs")) for (const { draw, notes, ...o } of ALL) {
  const dir = mkdtempSync(join(tmpdir(), "sheffield-cathedrals-")), file = join(dir, `${o.id}.glb`);
  writeFileSync(file, glb(draw()));
  await addLandmark(process.argv[2], file, {
    ...o, by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme",
    notes: `Drawn in site/scripts/art/sheffield-cathedrals.mjs. The plan comes from OpenStreetMap. Roofs and spire are measured from the Environment Agency's laser scans of 2008 (0.5 m) and March 2021 (1 m). ${notes} Windows, battlements and colors are read from openly licensed photos. Their exact places, the sides that no photo shows and small ornament are estimated.`,
  }, console.log);
  rmSync(dir, { recursive: true });
}
