// The grounds of the White House as they were in October 2026: the lawns, drives and paths, the helipad, both fountains, the gardens, the courts, the pool and the fence.
//   node site/scripts/art/white-house-grounds.mjs OUT_FOLDER           saves the .glb files
//   node site/scripts/art/white-house-grounds.mjs OUT_FOLDER --place   also puts them on the map of Washington, with their trees
// Outlines: OpenStreetMap (ODbL). The helipad, the granite drive, the stripes and the colors: openly licensed photos on Wikimedia Commons, listed in SOURCES.md.
// The shrubs and low hedges that OpenStreetMap has are in gardens.json, so they aren't drawn here. The map is flat here, so the grounds are flat too.
// Meters, from the middle of the Residence: [east, north, up].
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { grounds } from "../../../packages/opencities/src/builder/cities/us-washington.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { withPictures } from "./masonry.mjs";
import { gon, inside, kit, rect, roll, smooth } from "./temple-kit.mjs";
import { DRIVE, northDrive, WIDE } from "./white-house-drive.mjs";

const out = process.argv[2]; if (!out) throw new Error("Say where to save the models: OUT_FOLDER");
mkdirSync(out, { recursive: true });
const { PI, abs, ceil, cos, hypot, max, min, sin } = Math, TAU = 2 * PI;
const LAWN = ["lawn #4c6a34", "lawn #42602d"], LAWN_FAR = "lawn #476530", GREEN = "lawn #6b8f45", ASPHALT = "concrete #6f6d69", PALE = "concrete #a09d96", GRANITE = "stone #bdbbb7", CURB = "stone #c9c5bc", SHADE = "lawn #3e582c", MULCH = "dull #43382c", LEAVES = "planting #3f5a2e", IRON = "metal #23272a", STONE = "stone #d9d5cc", EARTH = "dull #9c8a70", WHITE = "paint #f1efe8", RED = "planting #8f2d33", BOX = "planting #38502b";

// ---- Outlines ----
const FENCE = [[-112, 96.5], [-112, -151], [-106.5, -180], [-101.5, -193.5], [-87.5, -215.5], [-69.5, -234.5], [-52.5, -246], [-33.5, -254], [-11.5, -259], [8, -259.5], [29, -256], [50.5, -248], [69.5, -235.5], [86.5, -219.5], [101, -200], [109.5, -180], [112.5, -167], [115.5, -145], [115.5, 97]];
const PAD = [0, -62, 15.24], SOUTH_POOL = [0.7, -175, 11.8], NORTH_POOL = [0, 69, 6.5], POLE = [12, -40.5];
const LOOP_WEST = [[-98, -139], [-85, -129], [-78.5, -121], [-71, -105], [-66, -92], [-62, -76.5], [-55.5, -64], [-47, -53], [-37.5, -44.5], [-31, -40.6]], FRONT = [[-31, -40.6], [-18.5, -35.2], [-5, -32.3], [7.5, -32.3], [19, -35.2], [30.5, -39.7], [37, -43.2]], LOOP_EAST = [[37, -43.2], [48, -55], [57, -74], [61, -92], [61, -112], [58.5, -140]];
const SOUTH_DRIVE = [[-111, -139.4], [-75.5, -140], [-42, -142], [-23.5, -145.5], [0.5, -146.5], [22.5, -145.5], [43, -142], [58.5, -140.5], [83, -139.5], [115, -140]], SERVICE = [[-75.5, -140], [-88, -155], [-90.5, -168.5], [-87, -178], [-77.5, -184.5], [-63, -182.5]];
const NORTH_WEST = [[-73, 96.5], [-71.5, 86], [-69, 76.5], [-62, 62.5], [-52.5, 50.5], [-45.5, 43]], NORTH_EAST = [[74, 97], [71, 79.5], [65, 66], [56.5, 54], [45.5, 43.6], [39.5, 38.4], [33.5, 33.2]];
const WEST_DRIVE = [[-71.5, 86], [-79, 82], [-85.5, 74], [-90, 58.5], [-93, 40], [-94, 25.5], [-94.5, 17], [-94, 4]], WEST_ARM = [[-94, 13], [-84.5, 7], [-60, 5.5], [-48, 6]];
const WALKS = [[[-79, 80], [-68, 55.5], [-55, 41]], [[-91, 23], [-50, 23]], [[-61, -46], [-66, -52], [-78, -56], [-88, -60]]];
const BEDS = [
  [[48.5, -97.5], [46.5, -95.5], [42, -95], [39.5, -96], [37, -98.5], [36, -101.5], [36, -105], [34, -107.5], [31, -109.5], [30.5, -111.5], [31.5, -114.5], [32.5, -116], [36, -116.5], [38, -114.5], [40.5, -112], [43.5, -110.5], [48, -108.5], [50, -106], [51, -103], [50.5, -100]],
  [[-48.5, -133.5], [-46.5, -131], [-44, -127], [-43.5, -122], [-42.5, -114.5], [-39.5, -111.5], [-34, -109], [-29.5, -106], [-25, -103.5], [-24, -101], [-28, -99], [-32.5, -100], [-38.5, -101.5], [-45, -102.5], [-51.5, -102.5], [-56.5, -103.5], [-61, -106], [-61, -116], [-58, -122], [-55.5, -126.5], [-52, -130.5]],
  [[-24, -115.5], [-27.5, -115.5], [-32, -116.5], [-34, -119.5], [-33, -123], [-28.5, -129], [-26.5, -133], [-22, -134.5], [-17.5, -133], [-14.5, -129.5], [-15, -124.5], [-16.5, -119.5], [-19.5, -117]],
  [[-69, -109], [-72, -115], [-74, -118.5], [-73, -123.5], [-69, -131.5], [-66, -136], [-58, -136], [-62, -129], [-64.5, -123], [-66.5, -116]],
  [[-21.5, -198], [-26, -199.5], [-28, -202], [-28.5, -205], [-27.5, -208], [-22.5, -210], [-20, -212], [-18.5, -215.5], [-15.5, -217.5], [-12, -217], [-12, -214], [-15.5, -204], [-18.5, -199]],
  [[12, -201], [18, -196], [28, -195], [34, -198], [33, -207], [26, -210], [18, -214], [11, -215.5], [9.5, -210]],
  [[26, -15], [26, -27], [28, -34.5], [23, -32], [18.5, -30.5], [14.5, -29.5], [10.5, -28.5], [7, -28], [5.5, -25], [9, -23], [11.5, -20.5], [11, -15]], [[-26, -15], [-26, -27], [-28, -34.5], [-23, -32], [-18.5, -30.5], [-14.5, -29.5], [-10.5, -28.5], [-7, -28], [-5.5, -25], [-9, -23], [-11.5, -20.5], [-11, -15]],
  [[-84, 1], [-79, 3], [-61, 3], [-45, 4], [-45, 1.8], [-77, 1.8], [-82, -4]],
], WOODS = [[[-110, -154], [-94, -152], [-93, -170], [-90, -181], [-78, -188], [-60, -186], [-59, -205], [-54, -217], [-34, -218], [-22, -236], [-18, -247], [-36, -252], [-53, -245], [-70, -233], [-88, -214], [-102, -192], [-107, -178]], [[84, -150], [110, -148], [112, -165], [108, -180], [99, -200], [85, -218], [68, -234], [49, -246], [30, -254], [22, -248], [25, -232], [44, -222], [58, -208], [62, -190], [74, -176], [82, -165]]];
const ROSE = [[-60.5, -30.5], [-29.5, -30.5], [-29.5, -15], [-60.5, -15]], POOL = [[[-102, -79.5], [-95.5, -79.5], [-95.5, -66.5], [-102, -66.5]], [[-102, -66.5], [-93.5, -66.5], [-93.5, -62.5], [-102, -62.5]]], POOLSIDE = [[-105.5, -83], [-91, -83], [-91, -59], [-105.5, -59]];
const TENNIS = [-48.8, -171.3], KITCHEN = [[-57.5, -203], [-57.5, -210], [-51.5, -216], [-34.5, -216], [-34.5, -200.5], [-48.5, -200.5]], WORKS = [[52, -97], [113, -97], [113, 27], [52, 27]];

// ---- Cutting flat shapes into convex pieces, so nothing on the ground overlaps ----
const areaOf = (r) => r.reduce((t, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return t + x * v - u * y; }, 0) / 2, wound = (r) => (areaOf(r) < 0 ? [...r].reverse() : r);
/** The part of a convex piece to the left of the line from a to b, or to the right with `other`. */
function half(p, a, b, other = false) {
  const side = ([x, y]) => ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) * (other ? -1 : 1), o = [];
  p.forEach((q, i) => { const r = p[(i + 1) % p.length], s = side(q), t = side(r); if (s >= 0) o.push(q); if (s * t < 0) { const k = s / (s - t); o.push([q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]); } });
  return o.length > 2 && areaOf(o) > 0.002 ? o : null;
}
/** Convex pieces of any simple outline: its triangles. */
function convex(ring) {
  const r = wound(ring), turns = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (r.every((p, i) => turns(p, r[(i + 1) % r.length], r[(i + 2) % r.length]) >= -1e-6)) return [r];
  const list = [...r], o = [];
  for (let guard = 0; list.length > 3 && guard < 5000; guard++) {
    const n = list.length, i = list.findIndex((b, j) => { const a = list[(j + n - 1) % n], c = list[(j + 1) % n]; return turns(a, b, c) > 1e-9 && !list.some((p) => p !== a && p !== b && p !== c && turns(a, b, p) >= 0 && turns(b, c, p) >= 0 && turns(c, a, p) >= 0); });
    if (i < 0) break; o.push([list[(i + n - 1) % n], list[i], list[(i + 1) % n]]); list.splice(i, 1);
  }
  return [...o, list];
}
const boxOf = (p) => [min(...p.map((q) => q[0])), min(...p.map((q) => q[1])), max(...p.map((q) => q[0])), max(...p.map((q) => q[1]))], apart = (a, b) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];
/** Lays shapes on the ground. What is laid first stays whole, and what comes later goes around it. */
function floor(k, height) {
  const taken = [];
  const lay = (m, piece, lift = 0) => {
    let left = [wound(piece)]; const box = boxOf(piece), here = taken.filter((t) => !apart(t.box, box));
    for (const t of here) left = left.flatMap((p) => { if (apart(boxOf(p), t.box)) return [p]; const o = []; let rest = p; for (let i = 0; i < t.p.length && rest; i++) { const a = t.p[i], b = t.p[(i + 1) % t.p.length], cut = half(rest, a, b, true); if (cut) o.push(cut); rest = half(rest, a, b); } return o; });
    if (m) for (const p of left) for (let i = 1; i + 1 < p.length; i++) k.tri(m, [...p[0], height + lift], [...p[i], height + lift], [...p[i + 1], height + lift]);
    return { box, p: wound(piece) };
  };
  return {
    shape(m, ring, lift) { const mine = convex(ring).map((p) => lay(m, p, lift)); taken.push(...mine); },
    /** A band along a line. */
    band(m, line, wide, step = 2.5) {
      const pts = smooth(line, step), side = pts.map((_, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * (wide / 2), ((b[0] - a[0]) / l) * (wide / 2)]; });
      for (let i = 0; i + 1 < pts.length; i++) { const [a, b, s, t] = [pts[i], pts[i + 1], side[i], side[i + 1]]; taken.push(lay(m, [[a[0] - s[0], a[1] - s[1]], [b[0] - t[0], b[1] - t[1]], [b[0] + t[0], b[1] + t[1]], [a[0] + s[0], a[1] + s[1]]])); }
    },
    /** A ring between two circles. */
    ring(m, x, y, r0, r1, n = 48) { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((v) => (v / n) * TAU), p = (r, q) => [x + r * cos(q), y + r * sin(q)]; taken.push(lay(m, r0 > 0 ? [p(r0, a), p(r1, a), p(r1, b), p(r0, b)] : [[x, y], p(r1, a), p(r1, b)])); } },
    lay,
  };
}

/** Everything that lies flat. `far` is the version seen from far away: fewer pieces, and a little higher so that it never sinks into the map's ground. */
function flat(k, far) {
  const f = floor(k, far ? 0.5 : 0.05), n = far ? 28 : 72, step = far ? 9 : 2.5;
  // What stands on the ground already: the buildings, and the slope up to the north door.
  for (const r of [[[-40, -2], [33, -2], [33, 44], [-40, 44]], rect(0, -5, 51, 17), [[-110, -37.8], [-79.4, -37.8], [-79.4, -7.3], [-110, -7.3]], [[-79.4, -31.6], [-63.6, -31.6], [-63.6, -7], [-79.4, -7]], [[-77, -9], [-26, -9], [-26, 1.5], [-77, 1.5]]]) f.shape(null, r);
  // The drive's own paving goes a little under both ends of the ramp, so no gap shows where they meet.
  const under = ([ax, ay], [bx, by]) => [ax + (bx - ax) * 0.2, ay + (by - ay) * 0.2]; f.band(null, [under(northDrive[0], northDrive[1]), ...northDrive.slice(1, -1), under(northDrive.at(-1), northDrive.at(-2))], WIDE, step);
  // The helipad: the seal of the president in black and white granite, 100 feet across, with its path to the house.
  if (far) { f.ring("stone #63656a", PAD[0], PAD[1], 0, PAD[2] * 0.36, n); f.ring("stone #3b3d43", PAD[0], PAD[1], PAD[2] * 0.36, PAD[2] * 0.68, n); f.ring("stone #a5a4a4", PAD[0], PAD[1], PAD[2] * 0.68, PAD[2] * 0.73, n); f.ring("stone #55575c", PAD[0], PAD[1], PAD[2] * 0.73, PAD[2] * 0.93, n); f.ring("stone #cbc9c8", PAD[0], PAD[1], PAD[2] * 0.93, PAD[2], n); } else f.shape(null, gon(PAD[0], PAD[1], PAD[2], n));
  f.shape(GRANITE, [[-2.2, -47.4], [2.2, -47.4], [2.9, -34], [-2.9, -34]]); f.band(GRANITE, FRONT, 5.6, step); f.shape(GRANITE, [[-6.5, -30.5], [6.5, -30.5], [3.4, -19], [-3.4, -19]]);
  // Drives and walks.
  f.band(ASPHALT, LOOP_WEST, 5.6, step); f.band(ASPHALT, LOOP_EAST, 5.6, step); f.band(PALE, SOUTH_DRIVE, 5.4, step); f.band(ASPHALT, SERVICE, 4.6, step); f.band(DRIVE, NORTH_WEST, 7, step); f.band(DRIVE, NORTH_EAST, 7, step); f.band(ASPHALT, WEST_DRIVE, 6.5, step); f.band(ASPHALT, WEST_ARM, 5, step); f.shape(ASPHALT, [[-104, -5.5], [-83, -5.5], [-86, 5], [-91, 12], [-98, 9], [-104, 1]]);
  for (const w of WALKS) f.band(PALE, w, 1.9, step);
  // The fountains with their flower beds, and the flagpole's bed with its ring of white stones.
  f.ring(null, SOUTH_POOL[0], SOUTH_POOL[1], 0, SOUTH_POOL[2] + 0.5, n); f.ring(far ? "planting #7d3233" : MULCH, SOUTH_POOL[0], SOUTH_POOL[1], SOUTH_POOL[2] + 0.5, 14.8, n); f.ring(null, NORTH_POOL[0], NORTH_POOL[1], 0, NORTH_POOL[2] + 0.4, n); f.ring(far ? "planting #7d3233" : MULCH, NORTH_POOL[0], NORTH_POOL[1], NORTH_POOL[2] + 0.4, 8.4, n);
  f.ring(MULCH, ...POLE, 0, 2.9, far ? 12 : 32); f.ring("stone #e6e4de", ...POLE, 2.9, 3.9, far ? 12 : 32);
  // The Rose Garden, paved since 2025, between its beds.
  f.shape("stone #d3cfc5", ROSE); f.shape(LEAVES, [[-63, -14.5], [-28, -14.5], [-28, -10], [-63, -10]]); f.shape(LEAVES, [[-63, -37], [-28, -37], [-28, -31], [-63, -31]]);
  // The pool, the courts, the putting green and the kitchen garden.
  for (const p of POOL) f.shape(null, p); f.shape("stone #cfcac0", POOLSIDE); f.shape(null, rect(...TENNIS, 11, 23.8)); f.shape("paint #3f6247", rect(...TENNIS, 17.6, 35.6)); f.shape("paint #4a6d58", [[-92.5, -169], [-99.5, -170], [-98.5, -177], [-91.5, -175.5]]);
  f.shape(GREEN, gon(-41.5, -72.5, 6, 20).map(([x, y]) => [-41.5 + (x + 41.5) * 1.18, y])); f.shape(far ? "dull #7b7355" : "dull #a89a82", KITCHEN);
  // The site of the new East Wing, the beds, and the darker grass under the old trees.
  f.shape(EARTH, WORKS); for (const b of BEDS) f.shape(MULCH, b); for (const b of WOODS) f.shape(SHADE, b);
  // The lawn, mown in stripes that run a little east of north.
  if (far) { for (let y = -262; y < 100; y += 45) { let p = wound(FENCE); p = half(p, [-200, y], [200, y]) ?? []; p = p.length ? half(p, [200, y + 45], [-200, y + 45]) : null; if (p) f.lay(LAWN_FAR, p); } return; }
  const wide = 2.6, lean = 0.113;
  for (let i = -60; i < 60; i++) for (const south of [true, false]) { let p = wound(FENCE), e = i * wide, line = (v) => [[v - 300 * lean, -300], [v + 300 * lean, 300]], [a, b] = line(e), [c, d] = line(e + wide); p = half(p, a, b, true); p = p && half(p, c, d); p = p && half(p, [-200, 0], [200, 0], south); if (p) f.lay(LAWN[abs(i) % 2], p); }
}

/** What stands on the grounds. */
function standing(k, far) {
  const n = far ? 24 : 64, pool = (x, y, r, rim, jet) => {
    k.lathe("stone #dcd8ce", x, y, [[r + 0.5, 0], [r + 0.5, rim - 0.06], [r + 0.45, rim], [r, rim], [r, rim - 0.25]], n, { cap: false }); k.flat("glass #74c2b3", gon(x, y, r, n), far ? rim : rim - 0.18); if (far) return;
    const foam = "paint #e9f2f2", arc = (a, r0, r1, top) => { const p = (t) => [x + (r0 + (r1 - r0) * t) * cos(a), y + (r0 + (r1 - r0) * t) * sin(a), rim - 0.18 + 4 * top * t * (1 - t)]; for (let i = 0; i < 7; i++) k.bar(foam, p(i / 7), p((i + 1) / 7), 0.07 * (1 - i * 0.07)); };
    for (const [dx, dy, h, w] of [[0, 0, 1, 0.13], [0.16, 0.05, 0.85, 0.1], [-0.1, 0.14, 0.78, 0.1], [-0.08, -0.15, 0.7, 0.08]]) k.lathe(foam, x + dx, y + dy, [[w, rim - 0.18], [w * 1.5, rim + jet * h * 0.55], [w * 0.9, rim + jet * h * 0.9], [0.01, rim + jet * h]], 7);
    for (let i = 0; i < 10; i++) arc((i / 10) * TAU, 0.3, 1.5, jet * 0.4);
  };
  pool(...SOUTH_POOL, 0.55, 4.2); pool(...NORTH_POOL, 0.7, 3.6);
  // The big pool of the first family's garden.
  for (const p of POOL) k.flat("glass #4f97c4", p, far ? 0.5 : 0.04);
  for (const [x, y, z] of [[...POLE, 26.8], [-12, 77, 26.8]]) { k.lathe("metal #dcdcd8", x, y, [[0.17, 0], [0.15, 9], [0.06, z - 0.2]], far ? 5 : 10); if (!far) k.lathe("gold #c9a24a", x, y, [[0.02, z - 0.22], [0.15, z - 0.08], [0.15, z + 0.06], [0.02, z + 0.18]], 10); }
  // The tall clipped yews beside the south drive.
  for (const [x, y, r, h] of [[-33.2, -152.4, 2.3, 5.6], [-29.3, -151.6, 2.5, 6], [-25, -151, 2.4, 5.8]]) k.lathe(BOX, x, y, [[r * 0.92, 0], [r, 0.8], [r, h * 0.86], [r * 0.86, h * 0.97], [r * 0.3, h]], far ? 8 : 18);
  // The press tents by the west drive, the white tent of the kitchen garden and the guard booth beside the loop.
  k.box("paint #e4e2da", -101, 57.5, 5, 28, 0, 2.5); k.skin("paint #1f5148", [[rect(-101, 57.5, 5.8, 29), 2.5], [rect(-101, 57.5, 0.3, 28), 4]], { base: true });
  k.box(WHITE, -55.3, -42.6, 2.6, 2.6, 0, 0.9); k.box("glass #46535b", -55.3, -42.6, 2.4, 2.4, 0.9, 2.3); k.skin(WHITE, [[rect(-55.3, -42.6, 3.2, 3.2), 2.3], [rect(-55.3, -42.6, 3.2, 3.2), 2.5], [rect(-55.3, -42.6, 0.4, 0.4), 3.2]], { base: true });
  k.box(WHITE, 60, -143.6, 2.4, 2.4, 0, 2.5); k.box("paint #d9d7d0", 60, -143.6, 2.9, 2.9, 2.5, 2.7);
  // The gateposts on Pennsylvania Avenue.
  for (const x of [-77.6, -68.4, 69.4, 78.6]) { k.box(STONE, x, 96.8, 1.5, 1.5, 0, 3.6); k.box(STONE, x, 96.8, 1.9, 1.9, 3.6, 3.95); if (!far) { k.lathe(IRON, x, 96.8, [[0.12, 3.95], [0.1, 4.3]], 8); k.lathe("lamp #ffe9c4", x, 96.8, [[0.18, 4.3], [0.3, 4.9]], 8); k.lathe(IRON, x, 96.8, [[0.34, 4.9], [0.05, 5.3]], 8); } }
  if (far) return;

  // The kitchen garden: beds of vegetables in low wooden frames, with gravel between them.
  const greens = ["planting #5f7d38", "planting #47663a", "planting #7a8f45", "planting #54703f", "planting #6d4a55", "planting #86984f"]; let bed = 0;
  for (let x = -55; x < -36; x += 3.3) for (let y = -213; y < -203; y += 5.4) { const r = rect(x, y, 2.2, 4.3); if (!r.every((p) => inside(p, KITCHEN))) continue; k.prism("paint #7b6549", r, 0, 0.32); k.prism("dull #3e2f26", rect(x, y, 1.9, 4), 0.32, 0.35); for (let i = 0; i < 7; i++) for (const q of [-0.5, 0.5]) k.shrub(x + q, y - 1.7 + i * 0.57, 0.24 + 0.14 * roll(i + bed * 7 + q), 0.7 + 0.5 * roll(bed + i * 3 + q), { m: greens[bed % 6] }); bed++; }
  for (const q of [-1, 1]) k.bar(WHITE, [-46 + q * 1.2, -207.6, 0], [-46 + q * 1.2, -207.6, 2.3], 0.12); k.bar(WHITE, [-47.4, -207.6, 2.3], [-44.6, -207.6, 2.3], 0.14); k.skin(WHITE, [[rect(-43, -198.5, 3.2, 3.2), 2.1], [rect(-43, -198.5, 0.2, 0.2), 3.1]], { base: true }); for (const [x, y] of rect(-43, -198.5, 3, 3)) k.bar(WHITE, [x, y, 0], [x, y, 2.1], 0.08);
  k.box(WHITE, -23, -207.5, 0.5, 0.5, 0.3, 1.2); k.box(WHITE, -23, -207.5, 0.6, 0.6, 1.2, 1.3);

  // Chrysanthemums around the fountains, low evergreens around the flagpole, and roses along the Rose Garden.
  const flowers = (x, y, r0, r1, m, high) => { for (let r = r0 + 0.35; r < r1; r += 0.72) { const many = Math.round((TAU * r) / 0.78); for (let i = 0; i < many; i++) { const a = ((i + 0.5 * roll(r)) / many) * TAU + 0.02 * roll(i * 3 + r); k.post(m, x + r * cos(a), y + r * sin(a), [[0.3, 0.05], [0.43, high * 0.6], [0.2, high * (0.9 + 0.2 * roll(i + r * 9))]], 5); } } };
  flowers(SOUTH_POOL[0], SOUTH_POOL[1], 12.5, 14.7, RED, 0.45); flowers(NORTH_POOL[0], NORTH_POOL[1], 7.1, 8.3, RED, 0.4);
  for (let i = 0; i < 26; i++) { const a = roll(i) * TAU, r = 0.5 + 2 * Math.sqrt(roll(i + 40)); k.shrub(POLE[0] + r * cos(a), POLE[1] + r * sin(a), 0.42, 0.55 + 0.25 * roll(i + 9), { m: LEAVES }); }
  const roses = ["planting #c9767f", "planting #e6d9cf", "planting #a83b46", "planting #d8b06a"];
  for (const [y0, y1] of [[-13.9, -12.4], [-36.2, -31.8]]) for (let x = -61.5; x < -29; x += 0.95) for (let y = y0; y < y1; y += 1) { const q = roll(x * 5 + y * 3); k.shrub(x + 0.3 * q, y + 0.3 * roll(x + y), 0.38, 0.5 + 0.4 * q, { m: q > 0.55 ? roses[Math.floor(roll(x * 2 + y) * 4)] : LEAVES }); }
  // Small white tables on the stone, as in the photos of October 2026.
  for (let x = -57; x < -32; x += 4.6) for (const y of [-26.8, -22.7, -18.6]) { k.lathe(WHITE, x, y, [[0.25, 0.05], [0.05, 0.1], [0.05, 0.7], [0.55, 0.72], [0.55, 0.76]], 12); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6, c = [x + 0.95 * cos(a), y + 0.95 * sin(a)]; k.box(WHITE, ...c, 0.42, 0.42, 0.42, 0.48, (a * 180) / PI); k.box(WHITE, c[0] + 0.2 * cos(a), c[1] + 0.2 * sin(a), 0.05, 0.42, 0.48, 0.92, (a * 180) / PI); for (const q of [-0.16, 0.16]) k.bar(WHITE, [c[0] + q, c[1], 0.05], [c[0] + q, c[1], 0.44], 0.04); } }
  // Shrubs in the beds under the trees.
  for (const [j, b] of BEDS.entries()) { const [x0, y0, x1, y1] = boxOf(b); for (let x = x0; x < x1; x += 1.7) for (let y = y0; y < y1; y += 1.7) { const q = [x + 1.2 * roll(x * 3 + y), y + 1.2 * roll(y * 7 + x)], v = roll(x * 11 + y * 5 + j); if (v < 0.35 || !inside(q, b) || [FRONT, LOOP_WEST].some((l) => l.some((p) => hypot(p[0] - q[0], p[1] - q[1]) < 3.4))) continue; k.shrub(...q, 0.55 + 0.5 * v, 0.5 + 0.8 * v, { m: [LEAVES, BOX, "planting #55703c", "planting #4b6640"][Math.floor(v * 37) % 4] }); } }

  // The tennis court, with its net and a fence of thin wire on posts.
  const [tx, ty] = TENNIS, court = "paint #4f8458", line = (x0, y0, x1, y1) => k.quad("paint #eeeee8", [x0, y0, 0.075], [x1, y0, 0.075], [x1, y1, 0.075], [x0, y1, 0.075]); k.flat(court, rect(tx, ty, 11, 23.8), 0.05);
  for (const x of [-5.485, -4.115, 4.115, 5.485]) line(tx + x - 0.05, ty - 11.89, tx + x + 0.05, ty + 11.89); for (const y of [-11.89, -6.4, 6.4, 11.89]) line(tx - (abs(y) > 7 ? 5.485 : 4.115), ty + y - 0.05, tx + (abs(y) > 7 ? 5.485 : 4.115), ty + y + 0.05); line(tx - 0.05, ty - 6.4, tx + 0.05, ty + 6.4);
  for (const q of [-1, 1]) k.bar(IRON, [tx + q * 6.3, ty, 0], [tx + q * 6.3, ty, 1.07], 0.09); k.box("paint #dfe0da", tx, ty, 12.6, 0.03, 0.95, 1.02); k.box("metal #4a5052", tx, ty, 12.6, 0.02, 0.1, 0.95);
  k.fence(rect(tx, ty, 17.6, 35.6), { high: 3, iron: "metal #2f3b34", bars: 2.2, postWide: 0, closed: true });
  // The hoop of the basketball court.
  k.bar(IRON, [-95, -169.2, 0], [-95, -169.2, 3], 0.12); k.box(WHITE, -95, -169.8, 1.8, 0.06, 2.9, 3.95); k.lathe("paint #c8552b", -95, -170.1, [[0.23, 3.03], [0.25, 3.05], [0.23, 3.07]], 12, { cap: false });
  // Flags on the putting green.
  for (const [x, y] of [[-44.5, -70.8], [-38.7, -73.6], [-42, -75.8]]) { k.bar(WHITE, [x, y, 0], [x, y, 1.5], 0.03); k.quad("paint #b8323a", [x, y, 1.2], [x + 0.35, y, 1.2], [x + 0.35, y, 1.5], [x, y, 1.5]); k.quad("paint #a92f37", [x, y, 1.5], [x + 0.35, y, 1.5], [x + 0.35, y, 1.2], [x, y, 1.2]); }
  // Lamps along the drives, and two iron benches by the south door.
  for (const [l, s, gap] of [[LOOP_WEST, 4, 24], [FRONT, -4.2, 24], [SOUTH_DRIVE.slice(1, 8), 4, 27], [NORTH_WEST, -4.8, 20], [NORTH_EAST, 4.8, 20], [WEST_DRIVE, 4.6, 24]]) { const p = smooth(l, 1); for (let i = 10; i < p.length - 6; i += gap) { const [a, b] = [p[i - 1], p[i + 1]], d = hypot(b[0] - a[0], b[1] - a[1]), q = [p[i][0] - ((b[1] - a[1]) / d) * s, p[i][1] + ((b[0] - a[0]) / d) * s]; if (abs(q[0]) > 7 || q[1] < -100 || q[1] > 0) k.lamp(...q, { tall: 3.6 }); } }
  for (const x of [-5.5, 5.5]) k.bench(x, -26.5, 180, { wood: IRON, iron: IRON });
}

/** The tall steel fence around it all, drawn with fewer and thicker bars than the real one has. */
const fence = (k) => { const gate = (x, y) => (y > 96 && (abs(x + 73) < 4.5 || abs(x - 74) < 4.5)) || (y < -136 && y > -143 && abs(x) > 100); k.fence([...FENCE].reverse(), { high: 3.9, iron: IRON, bars: 0.62, wall: 0.45, stone: "stone #a9a59b", postWide: 0, closed: true, skip: gate }); for (const x of [-73, 74]) k.fence([[x - 4, 96.7], [x + 4, 96.7]], { high: 3.3, iron: IRON, bars: 0.3, postWide: 0 }); };

async function build() {
  const k = kit(); flat(k); standing(k); fence(k);
  const file = join(out, "white-house-grounds.glb"); k.save(file);
  // The seal is one picture on a disc.
  const png = await sharp(new URL("white-house-seal.jpg", import.meta.url).pathname).png().toBuffer(), position = [], uv = [], ring = gon(PAD[0], PAD[1], PAD[2], 72);
  ring.forEach((a, i) => { for (const [x, y] of [[PAD[0], PAD[1]], a, ring[(i + 1) % ring.length]]) { position.push(x, 0.05, -y); uv.push(0.5 + (x - PAD[0]) / PAD[2] / 2, 0.5 - (y - PAD[1]) / PAD[2] / 2); } });
  writeFileSync(file, withPictures(readFileSync(file), [{ png, surface: "stone", position, uv }]));
  const p = kit(), plain = join(out, "white-house-grounds-far.glb"); flat(p, true); standing(p, true); p.save(plain);
  return [file, plain];
}

const [file, plain] = await build();
if (process.argv.includes("--place")) {
  const folder = "places/us/washington", read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
  const model = await addLandmark(folder, file, { building: "w990977037", id: "white-house-grounds", name: "White House South Lawn", by: "andyszy", at: grounds.center, plain, open: true, hollow: true, source: "https://www.openstreetmap.org/way/990977037", license: "ODbL-1.0", notes: "Outlines are from OpenStreetMap. The helipad, the granite drive and the colors are drawn by eye from openly licensed photos of October 2026, and the seal on the helipad is the public domain drawing, without its words, because the map never names a country. The site of the new East Wing is bare earth. The lamps, the shrubs in the beds, the vegetables and the tables are estimates. The real lawn falls about 11 m toward the south. The map is flat here, so it is left out." }, console.log);
  // The map has these too: the fence around the grounds, and the low walls that the house's own slope covers. `npm run fences` leaves them out.
  saveModel(folder, { ...model, fences: ["w238385551", "w238456704", "w238458067", "w244112777", "w330832670", "w824377827", "w1444732734", "w1444732735", "w1444732736", "w1444732737", "w1445434534", "w1445437605", "w1445437606", "w1445437612", "w1445437613"] });
  // The trees go straight into trees.bin. The ones already within the fence make room for them, so this can run again.
  const to = project(center).to, trees = new Int16Array(new Uint8Array(readFileSync(join(folder, "trees.bin"))).buffer), kept = [], [lat, lon] = grounds.center, mid = to({ lat, lon });
  for (let i = 0; i + 2 < trees.length; i += 3) if (!inside([(trees[i] - mid[0]) / 2, (trees[i + 1] - mid[1]) / 2], FENCE)) kept.push(trees[i], trees[i + 1], trees[i + 2]);
  const own = grounds.trees(); for (const t of own) kept.push(...to(t), withShape(Math.round(t.tall * 10), t.shape));
  writeFileSync(join(folder, "trees.bin"), Buffer.from(new Int16Array(kept).buffer)); console.log(`${own.length} trees on the grounds.`);
}
