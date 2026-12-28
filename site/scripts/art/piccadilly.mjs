// Draws the train shed of Manchester Piccadilly station and the raised tracks in front of it.
//   node site/scripts/art/piccadilly.mjs places/gb/manchester
// The map has the shed as four bare roofs, and those aren't drawn as buildings. The ends, valleys and tops of the four roofs, and the raised floor, are measured from the Environment Agency's 1 m laser scan. Tracks and platforms are OpenStreetMap's.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, abs, hypot, max, round } = Math, rad = (d) => (d * PI) / 180, UP = [0, 0, 1], DOWN = [0, 0, -1];
/** Spots are meters along the shed from its northern front corner, across it to the north, and up from the ground at `SPOT`, which is 40.9 m above the sea. */
const MID = [53.47747, -2.230654], TURN = -21.19, SPOT = [95, -20], SEA = 40.9, FLOOR = 48.95 - SEA;
/** The four roofs: from the south edge to the north edge, the heights of both edges and of the top, and where each ends toward the tracks. */
const ROOFS = [[-76.3, -54.8, 59.3, 60.2, 66.8, 121], [-54.8, -29.7, 60.2, 59.6, 67, 153], [-29.7, 0, 59.6, 60.3, 67.2, 191], [0, 28.8, 60.3, 59.3, 67.2, 191]].map(([a, b, z0, z1, top, end]) => ({ a, b, z0: z0 - SEA, z1: z1 - SEA, top: top - SEA, end }));
const FRONT = 3;
/** The edge of the raised floor. */
const EDGE = [[FRONT, -76.3], [121.5, -76.5], [162, -74], [192.7, -57.2], [255.3, -40], [275, -46], [361, -28], [362, 24], [328.5, 35], [191.4, 29.4], [FRONT, 28.8]];
const TRACKS = [
  [14.1, -19.4, 17.3, -19.4, 100.4, -19.5, 191.5, -19.6],
  [305, -18.7, 291.3, -20.5, 283.9, -21.8, 246.3, -28.2, 236.3, -29.9],
  [14, -5.3, 17.4, -5.4, 51.2, -5.3, 102.5, -5.1],
  [17.4, -10.8, 83.7, -10.3, 101.8, -10.6, 191.5, -9.7],
  [308.8, 18.9, 288.3, 21.1, 268.4, 22, 255.3, 22, 191.3, 22.1],
  [313.8, -22.4, 330.3, -21.4, 345.5, -20.8, 360.2, -20.8, 379.2, -22.4],
  [17.7, 17.9, 103.5, 18.4, 191.4, 18.3],
  [17.7, 5.2, 103.6, 5.4],
  [333.5, -27.1, 344.7, -25, 354.8, -23.6, 362.5, -22.9, 379.2, -22.4],
  [202.7, 28.1, 262.4, 27.5, 288.2, 26.1, 308.1, 24.5, 317.9, 23.2, 324.6, 22.1, 331.6, 20.9, 338.8, 19.1, 346.2, 16.9, 391.9, 0.4],
  [51.7, -153.4, 61.9, -144.3, 71, -136.1, 87.1, -121.8, 100.5, -111.4, 115.3, -100.5, 124.1, -93.9, 134.9, -86.4, 160.5, -68.9, 165.9, -65.6, 175.6, -60.1, 184.5, -55.3, 195.6, -49.8, 203.9, -46.1, 214.4, -42.5, 223.9, -39.6, 234.3, -36.8, 246.4, -34.1, 265.9, -29.7, 280.3, -26.9],
  [14.1, -34.3, 16.9, -34.3, 99.2, -35.2],
  [318, -29.8, 226.1, -51.9, 216.8, -54.5, 206.5, -58.4, 196.1, -63.1, 177.5, -73.1, 114.3, -115.9, 95.1, -128],
  [14.1, -24.2, 17.2, -24.2, 100.1, -24.2, 191.5, -24],
  [261.9, 12.8, 309.1, 10.4],
  [83.7, -10.3, 51.2, -5.3],
  [305, -18.7, 313, -18.1, 333.8, -17.2, 363.2, -17],
  [236.3, -29.9, 218.8, -33.5, 210.9, -34.5, 202.8, -35.5, 192.5, -36.7, 177.1, -38.4, 166.8, -38.9, 156.1, -39.2],
  [430.9, -34.4, 415.3, -31, 386.7, -26.8, 370.5, -25.8, 354.9, -25.8, 343, -26.6, 333.5, -27.1],
  [261.9, 12.8, 255.2, 12.4, 210.3, 9.8, 194.1, 9.5, 191.4, 9.4],
  [394.7, -3.5, 348.6, 6.5, 334.4, 8.8, 309.1, 10.4],
  [362.2, 8, 325.6, 13.5, 314.3, 14.1, 302.3, 14.6, 291.4, 14.4, 261.9, 12.8],
  [333.5, -27.1, 318, -29.8],
  [280.3, -26.9, 313.8, -22.4],
  [191.3, 22.1, 103.4, 22.4, 17.7, 21.7, 13.9, 21.6],
  [191.4, 18.3, 242, 18.6, 255.3, 18.3, 268.6, 18.3, 308.8, 18.9],
  [191.4, 9.4, 103.5, 9.6, 17.8, 9.4],
  [191.4, 5.6, 193.5, 5.6, 206.7, 6.1, 211.5, 6.2, 230.9, 7.2, 254.9, 8.9, 269.2, 10, 297.8, 10.7, 309.1, 10.4],
  [191.5, -5.7, 213.4, -4.7, 271.4, 0.6, 290, 1.9, 309.2, 2.6, 329.8, 1.7, 342.8, 0.1, 355.4, -1.6, 370.3, -3.8, 400, -10.8],
  [191.5, -9.7, 212.8, -8.7, 285.5, -2.3, 298, -1.4, 311.6, -1.5, 330.7, -2.8, 348.4, -4.8],
  [191.5, -19.6, 205, -18.7, 228, -16, 263.2, -11.4, 297.1, -7.3, 307.6, -6, 317.8, -5.1, 331.7, -4.7, 348.4, -4.8],
  [191.5, -24, 205.7, -23.1, 223.6, -20.8, 266.2, -15.1, 280.3, -13.5, 297.4, -11.7, 313.7, -10.8, 329, -10.2, 346.7, -9.8, 365.1, -10.9, 379.6, -12, 395.8, -13.5],
  [156.2, -35.8, 157.2, -35.8, 164.9, -35.9, 174.2, -35.4, 185.2, -34.5, 196, -33.3, 205.9, -31.8, 216.5, -30.1, 236.7, -26.4, 253.1, -23.8, 263.7, -22.4, 279.5, -20.9, 305, -18.7],
  [156.1, -39.2, 132.9, -39.6, 98.6, -39.8, 47.7, -40.1, 17, -39.8, 14.2, -39.6],
  [156.2, -57.4, 167.7, -54, 199.2, -41.9, 207.4, -39.1, 214.3, -36.8, 221.5, -34.2, 226.9, -32.6, 236.3, -29.9],
  [17.8, 9.4, 14.2, 9.4],
  [14.1, -10.8, 17.4, -10.8],
  [14, 5.2, 17.7, 5.2],
  [99.2, -35.2, 156.2, -35.8],
  [103.6, 5.4, 191.4, 5.6],
  [102.5, -5.1, 191.5, -5.7],
  [362.2, 8, 337.2, 14.9, 323.7, 17, 308.8, 18.9],
  [13.8, 17.9, 17.7, 17.9]
];
const PLATFORMS = [
  [185.4, 29.3, 9.8, 29, 9.7, 24.9, 9.9, 23.5, 191.5, 23.4, 250.7, 23.5, 250.7, 25.5, 199.2, 27, 199.1, 29.4, 191.3, 29.3],
  [208.8, 15.2, 250.3, 15.1, 250.1, 17, 184.8, 17.5, 10.2, 16.9, 10.3, 15.7, 10.4, 14.3],
  [185.6, 10.9, 10.5, 11.1, 10.5, 12.1, 10.4, 14.3, 208.8, 15.2, 250.3, 15.1, 250.5, 13.3, 238.4, 12.8, 212.9, 11.4, 191.8, 11],
  [241.3, 2.8, 201.7, 0.6, 10.7, 0.3, 10.7, 2.1, 10.6, 4.2, 193.5, 4.5, 211.7, 4.8, 231, 5.9, 250.4, 7.1, 258.5, 7.5, 258.7, 5.7],
  [351.9, 0.5, 343.2, 1.4, 336.6, 2.2, 326.9, 2.9, 317.2, 3.4, 308.5, 3.5, 299, 3.3, 290.2, 3.1, 280.4, 2.4, 271.2, 1.8, 213.1, -2.9, 188.8, -4.1, 10.8, -4.1, 10.8, -2.8, 10.7, 0.3, 201.7, 0.6, 241.3, 2.8, 258.7, 5.7, 266.5, 6.4, 294.2, 7, 306.9, 6.8, 316.4, 6.7, 326.7, 6, 336.2, 5.2, 352.3, 2.9],
  [288.3, -5.1, 287.4, -3.5, 213.4, -10.5, 192.2, -11.1, 10.9, -12.2, 10.9, -13.5, 10.8, -15.3, 191.3, -14.5, 211.9, -13.7],
  [288.3, -5.1, 289.3, -6.8, 273.8, -8.5, 227.4, -14.5, 204.8, -17.4, 187.2, -18.8, 10.9, -18.5, 10.9, -17.1, 10.8, -15.3, 191.3, -14.5, 211.9, -13.7],
  [355.4, -13.6, 355.3, -11.9, 346.8, -11.4, 337.9, -11.4, 328.6, -11.5, 312.4, -12.3, 304.3, -12.8, 296.7, -13.4, 288.3, -14, 279.2, -15, 272.5, -15.7, 263.7, -16.7, 243.9, -19.5, 233.8, -20.9, 223.9, -22.2, 214.9, -23.3, 205.5, -24.2, 187.4, -25.2, 157.4, -25.3, 149.2, -25.4, 11.4, -25.6, 11.4, -27, 11.4, -29, 123.4, -28.3, 189.3, -28, 202.2, -27, 264.9, -17.8, 288.4, -15.4, 305.6, -14.5, 335.6, -14],
  [355.4, -13.6, 355.5, -15.6, 344.9, -15.8, 333.9, -16.1, 323.3, -16.5, 312.7, -17.2, 305.4, -17.7, 293.2, -18.3, 279.8, -19.5, 273.2, -20.2, 264.1, -21.1, 252.5, -22.6, 245.3, -23.7, 237.3, -25, 216.8, -28.6, 195.8, -32.2, 174.1, -34.2, 159.5, -34.8, 157.6, -35, 149.5, -34.8, 11.5, -32.7, 11.4, -29.7, 11.4, -29, 123.4, -28.3, 189.3, -28, 202.2, -27, 264.9, -17.8, 288.4, -15.4, 305.6, -14.5, 335.6, -14],
  [156.1, -41.1, 11.2, -41, 11.2, -42.8, 11.2, -46.4, 82.7, -46.8, 140.3, -47.1, 148.2, -47.2, 152.8, -46.9, 156.1, -46.8, 172.5, -45.3, 187.5, -42.4, 186.9, -39.3, 184.1, -39.6, 157.2, -41.1],
  [143.5, -52.8, 152.4, -50.6, 156.8, -49.6, 172.5, -45.3, 187.5, -42.4, 187.7, -45.1, 167.1, -52.4, 157.5, -55.1, 154.7, -55.8, 142.2, -59, 135.4, -60.5, 125.2, -62.2, 103.9, -64, 86, -64.6, 3.9, -64.3, 3.8, -59, 4.7, -59, 85.5, -58.2, 103.5, -58, 123.7, -56.5, 134, -55, 138.7, -53.9],
  [150.7, -63.6, 136.8, -70.1, 127.3, -74.6, 106.9, -76.1, 3.6, -76.3, 3.8, -72, 3.8, -71.4, 104.3, -71.5, 135.4, -67.4]
];
const PANES = "paint #aebbc0", RIB = "paint #e4e7e6", UNDER = "paint #8f999d", SCREEN = "glass #6f8288", BRICK = "brick #8b5142", BALLAST = "plain #6d675f", TRACK = "plain #4d4640", PAVING = "concrete #b1ada4", STEEL = "metal #59656c";

const spots = (list) => Array.from({ length: list.length / 2 }, (_, i) => [list[2 * i], list[2 * i + 1]]);
const holds = (plan, [x, y]) => plan.reduce((odd, [ax, ay], i) => { const [bx, by] = plan[(i + 1) % plan.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd; }, false);

const steps = (from, to, size) => { const n = max(1, round(abs(to - from) / size)); return Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n)); };
/** Spots are [along, across, up] in meters. `turn` is how many degrees "along" points north of east, and `spot` is where the model hangs on the map. */
function ground({ turn = 0, spot = [0, 0] } = {}) {
  const g = shape(), c = cos(rad(turn)), s = sin(rad(turn));
  const p = ([u, v, h]) => { const x = u - spot[0], y = v - spot[1]; return [x * c - y * s, h, -(x * s + y * c)]; };
  /** A flat piece, seen from the side that `n` points to. */
  const face = (m, pts, n) => {
    const [a, b, d] = pts, x = b.map((q, i) => q - a[i]), y = d.map((q, i) => q - a[i]), k = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2], q = (k < 0 ? [...pts].reverse() : pts).map(p);
    for (let i = 1; i + 1 < q.length; i++) g.tri(m, q[0], q[i], q[i + 1]);
  };
  /** A plan filled at a height, or at the height that `h` gives for each corner. */
  const flat = (m, plan, h, n = UP) => { const z = typeof h === "function" ? h : () => h; for (const t of ShapeUtils.triangulateShape(plan.map(([x, y]) => new Vector2(x, y)), [])) face(m, t.map((i) => [...plan[i], z(...plan[i])]), n); };
  /** A wall between two spots, in bands: [material, bottom, top]. The top of the last band may differ at the two ends. */
  const wall = (bands, a, b, n) => { for (const [m, lo, hi, hi2 = hi, lo2 = lo] of bands) face(m, [[...a, lo], [...b, lo2], [...b, hi2], [...a, hi]], n); };
  const turning = (plan) => plan.reduce((t, a, i) => { const b = plan[(i + 1) % plan.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0);
  /** Walls along a line of spots, seen from its right side, or from outside when it is closed. */
  const walls = (bands, line, { closed = false } = {}) => { const w = closed && turning(line) < 0 ? -1 : 1; for (let i = 0; i + (closed ? 0 : 1) < line.length; i++) { const a = line[i], b = line[(i + 1) % line.length]; wall(typeof bands === "function" ? bands(i) : bands, a, b, [(b[1] - a[1]) * w, (a[0] - b[0]) * w, 0]); } };
  const solid = (m, plan, h0, h1, lid = m) => { walls([[m, h0, h1]], plan, { closed: true }); flat(lid, plan, h1); };
  const box = (m, [x, y], w, d, h0, h1, { turn: q = 0, lid = m } = {}) => { const e = cos(rad(q)), f = sin(rad(q)); solid(m, [[-w, -d], [w, -d], [w, d], [-w, d]].map(([i, j]) => [x + (i * e - j * f) / 2, y + (i * f + j * e) / 2]), h0, h1, lid); };
  const tube = (m, a, b, r0, r1 = r0, n = 6) => {
    const A = p(a), B = p(b), d = B.map((v, i) => v - A[i]), l = hypot(...d), t = d.map((v) => v / l), o = abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], x3 = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    let u = x3(t, o); const lu = hypot(...u); u = u.map((v) => v / lu); const w = x3(t, u), ring = (q, r) => Array.from({ length: n }, (_, i) => { const f = (i / n) * 2 * PI; return q.map((v, j) => v + r * (cos(f) * u[j] + sin(f) * w[j])); }), P = ring(A, r0), Q = ring(B, r1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quad(m, P[i], P[j], Q[j], Q[i]); }
  };
  /** Joins two lines of the same number of spots. `n` is where the piece faces. */
  const strip = (m, a, b, n) => { for (let i = 0; i + 1 < a.length; i++) { const f = typeof n === "function" ? n(i) : n; face(m, [a[i], a[i + 1], b[i + 1]], f); face(m, [a[i], b[i + 1], b[i]], f); } };
  return { g, face, flat, walls, box, tube, strip };
}

export function piccadilly() {
  const { g, face, flat, walls, box, tube, strip } = ground({ turn: TURN, spot: SPOT });
  // ---------- The raised floor, with its tracks and platforms ----------
  walls([[BRICK, -3, FLOOR]], EDGE, { closed: true });
  flat(BALLAST, EDGE, FLOOR);
  for (const line of TRACKS.map(spots)) for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]], n = Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / 8);
    for (let k = 0; k < n; k++) {
      const a = p.map((v, j) => mix(v, q[j], k / n)), b = p.map((v, j) => mix(v, q[j], (k + 1) / n)), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = [((a[1] - b[1]) / l) * 1.2, ((b[0] - a[0]) / l) * 1.2];
      if (holds(EDGE, a) && holds(EDGE, b)) face(TRACK, [[a[0] - w[0], a[1] - w[1], FLOOR + 0.06], [b[0] - w[0], b[1] - w[1], FLOOR + 0.06], [b[0] + w[0], b[1] + w[1], FLOOR + 0.06], [a[0] + w[0], a[1] + w[1], FLOOR + 0.06]], UP);
    }
  }
  for (const plan of PLATFORMS.map(spots)) { walls([[PAVING, FLOOR, FLOOR + 0.95]], plan, { closed: true }); flat(PAVING, plan, FLOOR + 0.95); }

  // ---------- The four arched roofs ----------
  for (const { a, b, z0, z1, top, end } of ROOFS) {
    const bits = 10, arch = (x, o = 0) => Array.from({ length: bits + 1 }, (_, i) => { const t = i / bits; return [x, mix(a, b, t), mix(z0, z1, t) + (top - (z0 + z1) / 2) * (1 - (2 * t - 1) ** 2) + o]; });
    const bays = steps(FRONT, end, 9);
    for (let i = 0; i + 1 < bays.length; i++) { strip(PANES, arch(bays[i]), arch(bays[i + 1]), UP); strip(UNDER, arch(bays[i], -0.35), arch(bays[i + 1], -0.35), DOWN); }
    for (const x of bays) { const line = arch(x, 0.12); for (let i = 0; i < bits; i++) tube(RIB, line[i], line[i + 1], 0.22, 0.22, 4); }
    // A raised ridge along the top, and glass screens at both ends that leave the platforms open.
    const m = (a + b) / 2;
    box(RIB, [(FRONT + end) / 2, m], end - FRONT, 1.6, top - 0.1, top + 0.45);
    for (const [x, out] of [[FRONT, -1], [end, 1]]) { const line = arch(x), foot = line.map(([, y]) => [x, y, Math.min(z0, z1) - 1.6]); strip(SCREEN, foot, line, [out, 0, 0]); strip(SCREEN, foot, line, [-out, 0, 0]); for (let i = 0; i <= bits; i += 1) tube(RIB, foot[i], line[i], 0.12, 0.12, 4); tube(RIB, foot[0], foot[bits], 0.25, 0.25, 4); }
    // Columns under the valleys.
    for (const x of bays) for (const [y, z] of [[a, z0], [b, z1]]) if (abs(y) < 60 && y < 20) tube(STEEL, [x, y, FLOOR], [x, y, z], 0.3, 0.3, 8);
  }
  // The outer walls, with a row of windows.
  for (const [y, end, z, n] of [[ROOFS[0].a, ROOFS[0].end, ROOFS[0].z0, -1], [ROOFS[3].b, ROOFS[3].end, ROOFS[3].z1, 1]]) {
    const bays = steps(FRONT, end, 9);
    for (let i = 0; i + 1 < bays.length; i++) for (const side of [n, -n]) for (const [mat, lo, hi, x0, x1] of [[BRICK, FLOOR, FLOOR + 3.5, 0, 1], [BRICK, FLOOR + 3.5, FLOOR + 8.5, 0, 0.2], [SCREEN, FLOOR + 3.5, FLOOR + 8.5, 0.2, 0.8], [BRICK, FLOOR + 3.5, FLOOR + 8.5, 0.8, 1], [BRICK, FLOOR + 8.5, z, 0, 1]]) { const p = mix(bays[i], bays[i + 1], x0), q = mix(bays[i], bays[i + 1], x1); face(mat, [[p, y, lo], [q, y, lo], [q, y, hi], [p, y, hi]], [0, side, 0]); }
  }
  return g;
}

/** Where `SPOT` is on the map. */
const spot = () => { const [x, y] = SPOT, c = cos(rad(TURN)), s = sin(rad(TURN)); return [MID[0] + (x * s + y * c) / 111320, MID[1] + (x * c - y * s) / (111320 * cos(rad(MID[0])))]; };

if (process.argv[1]?.endsWith("piccadilly.mjs")) {
  const dir = mkdtempSync(join(tmpdir(), "piccadilly-")), file = join(dir, "piccadilly.glb");
  writeFileSync(file, glb(piccadilly()));
  await addLandmark(process.argv[2], file, {
    building: "w137862323", partly: true, id: "piccadilly-station", name: "Manchester Piccadilly", by: "jasoncartwright", at: spot(),
    source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, LIDAR Composite",
    notes: "Drawn in site/scripts/art/piccadilly.mjs. The four roofs of the train shed and the raised floor are measured from the Environment Agency's 1 m laser scan. Tracks and platforms are OpenStreetMap's. Side walls, end screens, columns and colors are estimated.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
