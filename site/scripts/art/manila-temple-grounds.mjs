// The grounds of the Manila Philippines Temple, in simple shapes: the raised flower bed, the paved forecourt with its curbs and islands, the stepped walls of the south garden, the terrace over the valley, hedges and trees, and along the street a plain wall, a plain fence with square posts, two plain gatehouses and a plain stone. Lamps, benches and parking.
// Drives, lawns, islands, walks, parking and gates have their outlines from OpenStreetMap. Heights, colors and where walls and planting stand come from the photos on Wikimedia Commons by JDipterocarpus (2023, CC BY-SA 4.0) that SOURCES.md lists.
// The garden behind the temple shows in no photo, so it is plain. Which spaces are taken and which flower stands where are typical, not recorded.
//   node --experimental-strip-types site/scripts/art/manila-temple-grounds.mjs OUT.glb   Once it is on the map, run manila-floors.mjs, so that people walk on its terrace.
import { L, level, lift, M, MANILA, PAD, terraces } from "./manila.mjs";
import { gon, inside, rect, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/manila-temple-grounds.mjs OUT.glb");
const k = grounds(...MANILA, { land: terraces() }), g = k.ground, UP = lift(), P = level(), O = (list) => list.map(M), T = (list) => list.map(([u, v]) => L(u, v));
const LAWN = "lawn #5d8a3a", LAWN2 = "lawn #66953f", LOT = "concrete #a29e95", SEAM = "concrete #8e8a82", WALK = "concrete #bdb9b0", CURB = "paint #f2f2ee", WHITE = "paint #f0efeb", ROUGH = "stone #dcdbd6", GOLD = "metal #a8903a", BLACK = "metal #26282a", STEEL = "metal #b4b8ba", YELLOW = "paint #e0a92c", SOIL = "dull #57442f", STONE = "stone #a6a49f";
const LEAF = ["planting #3f6a2f", "planting #4b7a36", "planting #588a3e"], CROTON = ["planting #c9a83e", "planting #b98a35", "planting #d5bd62", "planting #8f9a3c"], IXORA = ["planting #d8492f", "planting #e2703a", "planting #c93b3b"], BOUGAIN = ["planting #c2307f", "planting #d64f98", "planting #a82a78"], PINK = ["planting #e07a9a", "planting #d85a7c", "planting #f0b6c4"];
const area = (r) => abs(r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, box = (r) => [min(...r.map((p) => p[0])), max(...r.map((p) => p[0])), min(...r.map((p) => p[1])), max(...r.map((p) => p[1]))];
const mown = (x, y) => (floor((x + y * 0.3) / 2.2) & 1 ? LAWN : LAWN2), curb = (line, o = {}) => k.curb(line, { m: CURB, h: 0.3, thick: 0.34, ...o }), closed = (r) => [...r, r[0]];
/** Spots inside an outline, in rows with a little disorder. */
function scatter(ring, step, f) { const [x0, x1, y0, y1] = box(ring); let i = 0; for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + (i++ % 2 ? step : step / 2); y < y1; y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * step * 0.5, y + (roll(y * 5 + x) - 0.5) * step * 0.5]; if (inside(q, ring)) f(...q, roll(x * 3 + y * 11)); } }

// ---- The forecourt, the drives and the parking ----
const COURT = O([[-90.5, 41], [-48.3, 41.6], [-46.4, 37], [-46.4, 27], [-49, 15], [-57, 2], [-69, -13.8], [-70, -19.3], [-67.9, -24.6], [-54, -36], [-42.4, -47.6], [-39.8, -52.2], [-39.4, -68.6], [-36, -70.2], [5.5, -67.4], [8.4, -64], [7.9, -40.8], [14.9, -40.8], [15.6, -66], [10.4, -73], [-10, -74.6], [-10.2, -82.4], [-32.4, -83], [-32.2, -75.6], [-37, -75.8], [-35.6, -116.4], [-33.6, -118.2], [-27.8, -118.4], [-23.6, -115.6], [-20.8, -119.4], [-26.6, -124.4], [-34.6, -124.4], [-41, -119], [-42.4, -77.8], [-45, -76.6], [-55.6, -77.4], [-58, -80], [-50.6, -79.6], [-49.4, -103.4], [-56.6, -104], [-57, -118], [-62.6, -127], [-67.6, -129.2], [-66.8, -123.2], [-64.4, -117.4], [-64.4, -104.6], [-71.4, -105], [-73.8, -54], [-66.8, -53.8], [-67.6, -35], [-76, -26.4], [-87.4, -26.2], [-87.6, -19.4], [-79.4, -18.6], [-79.6, -14.6], [-88.2, -13.6], [-88.2, -6.6], [-77.6, -6.4], [-68.4, 3], [-68.2, 17.4], [-90, 17.6], [-90, 24.4], [-99, 24.6], [-99, 34]]);
k.area(LOT, COURT, 0.09, { cell: 4 });
for (const line of [[[-51.5, 12], [-51.5, 34]], [[-66, 28], [-97, 27.6]], [[-73, -20], [-57, -34]], [[-60, -36], [-61, -104]], [[-39.6, -76], [-39, -116]], [[-35, -73.4], [8, -71.6]], [[11.4, -64], [11, -42]], [[-85, -10], [-75, -10]], [[-85, -23], [-75, -22.6]]]) k.walk(O(line), 0.06, { m: SEAM, h: 0.102, every: 0 });
const bays = (ring, turn, step = 2.65, seed = 1, full = 0.45) => { // yellow lines across a strip of parking, and cars in some spaces
  const r = O(ring), [a, b, c, d] = r, long = hypot(b[0] - a[0], b[1] - a[1]), n = floor(long / step), at = (t, s) => [0, 1].map((j) => (a[j] + (b[j] - a[j]) * t) * (1 - s) + (d[j] + (c[j] - d[j]) * t) * s), dir = (atan2(d[1] - a[1], d[0] - a[0]) * 180) / PI, w = 0.07 / long;
  for (let i = 0; i <= n; i++) { const t = i / n, q = [at(max(0, t - w), 0.05), at(min(1, t + w), 0.05), at(min(1, t + w), 0.95), at(max(0, t - w), 0.95)].map((p) => [...p, g(...p) + 0.112]); const up = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0; k.quad(YELLOW, ...(up ? q : q.reverse())); if (i < n && roll(seed * 13 + i * 3.7) < full) k.car(...at((i + 0.5) / n, 0.5), dir + (roll(i + seed) < 0.7 ? 0 : 180), ["#e9ebec", "#b9bdc0", "#33383d", "#8f949a", "#5a6b7c", "#7c2a2c"][floor(roll(seed * 5 + i * 2.3) * 6)], roll(i * 9 + seed) < 0.6); }
};
bays([[-90, 40.6], [-48.8, 41.2], [-48.7, 35.6], [-90, 34.8]], 0, 2.65, 1, 0.35); bays([[-89, 18.2], [-71.4, 18.6], [-71.6, 24], [-89.2, 23.6]], 0, 2.65, 2, 0.3); bays([[-73.4, -54.4], [-71.2, -104.4], [-64.8, -104.2], [-67.2, -54.2]], 0, 2.65, 3, 0.35); bays([[-50.8, -79.8], [-49.8, -103], [-56.4, -103.4], [-57.6, -80.2]], 0, 2.65, 4, 0.5); bays([[-32, -82.4], [-10.4, -81.9], [-10.4, -76], [-32, -76.5]], 0, 2.65, 5, 0.4);

// ---- Lawns between the fence and the paving, with bold white curbs ----
const WEST = O([[-101.6, 48.6], [-48, 48.6], [-48.3, 41.6], [-90.5, 41], [-99, 34], [-99, 24.6], [-100.6, 24]]), NOOK = O([[-100.4, 22], [-90, 17.6], [-68.2, 17.4], [-68.4, 3], [-77.6, -6.4], [-88, -6.6], [-88.2, 6.8]]), MIDDLE = O([[-88, -13.6], [-79.6, -14.6], [-79.4, -18.6], [-87.4, -19.4]]), SOUTH = O([[-87, -26.2], [-76, -26.4], [-67.6, -35], [-66.8, -53.8], [-73.8, -54], [-71.4, -105], [-64.4, -104.6], [-64.4, -117.4], [-66.8, -123.2], [-67.6, -126], [-84.2, -49.8]]);
for (const r of [WEST, NOOK, MIDDLE, SOUTH]) k.area(mown, r, 0.1, { cell: 2 });
curb(O([[-99, 34], [-90.5, 41], [-48.3, 41.6]])); curb(O([[-99, 24.6], [-90, 24.4], [-90, 17.6], [-68.2, 17.4], [-68.4, 3], [-77.6, -6.4], [-88.2, -6.6]])); curb(O([[-88.2, -13.6], [-79.6, -14.6], [-79.4, -18.6], [-87.6, -19.4]])); curb(O([[-87.4, -26.2], [-76, -26.4], [-67.6, -35], [-66.8, -53.8], [-73.8, -54], [-71.4, -105], [-64.4, -104.6], [-64.4, -117.4], [-66.8, -123.2]]));
const MEDIAN = O([[-67, -129.2], [-61.4, -128.3], [-56.2, -123.9], [-54.2, -116.8], [-55.6, -104], [-49.4, -103.4], [-50.5, -79.4], [-57.9, -79.8], [-55.7, -77.3], [-44.7, -76.4], [-42.1, -77.8], [-41.6, -79.9], [-41.1, -118.8], [-37.9, -123.2], [-28, -125], [-26.3, -130.7], [-64.9, -138.9]]); k.area(mown, MEDIAN, 0.12, { cell: 2 }); curb(closed(MEDIAN.slice(0, 15)));
const SOUTHEAST = O([[-26.3, -130.7], [-22, -119], [-28, -116], [-10.7, -95], [-10.4, -83.4], [-10, -75], [10.4, -73.4], [15.6, -66], [14.9, -40.8], [22, -35.6], [36, -40], [36, -69], [41.6, -114.8]]); k.area(LAWN, SOUTHEAST, 0.05, { cell: 4 });

// ---- The two islands ----
{ // the oval one: lawn, three lamps, a round stone cover
  const c = M([-53.5, -59.9]), r = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * TAU; return [c[0] + 4.1 * Math.sign(cos(a)) * abs(cos(a)) ** 0.7, c[1] + 9.1 * Math.sign(sin(a)) * abs(sin(a)) ** 0.85]; }); k.area(mown, r, 0.2, { cell: 1.6 }); curb(closed(r)); k.post(STONE, c[0] + 0.6, c[1] - 3.4, [[1, 0.1], [1, 0.36], [0.9, 0.4]], 20); for (const [i, j] of [[-1.4, 0.3], [0.2, 0.55], [1.2, 0.5], [-0.6, 0.2]]) k.slab("stone #b9b6ad", c[0] + i, c[1] - 6.4 + j * 2, 0.6, 0.5, 0.16, 0.24);
  // the round one: a pole without a flag, in a ring of ixora
  const d = M([-58.1, 21.6]); k.area(LAWN, gon(...d, 3.9, 32), 0.2, { cell: 1.6 }); curb(closed(gon(...d, 3.95, 32))); k.area(SOIL, gon(...d, 2.9, 28), 0.22, { cell: 1.6 }); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; k.bush(d[0] + 2.55 * cos(a), d[1] + 2.55 * sin(a), 0.4, 0.52, i % 3 ? IXORA[i % 3] : CROTON[i % 4], { sides: 6, rings: 2 }); } scatter(gon(...d, 2, 16), 0.85, (x, y, v) => { if (hypot(x - d[0], y - d[1]) > 0.7) k.bush(x, y, 0.42, 0.55, v < 0.5 ? LEAF[floor(v * 6) % 3] : CROTON[floor(v * 9) % 4], { sides: 6, rings: 2 }); });
  k.post(CURB, ...d, [[0.5, 0.1], [0.5, 0.5], [0.2, 0.62]], 10); k.post(STEEL, ...d, [[0.12, 0.5], [0.09, 4], [0.05, 12.4]], 10); k.post("gold #d3ae49", ...d, [[0.02, 12.38], [0.12, 12.48], [0.12, 12.58], [0.02, 12.7]], 8);
  // the long bed at the end of the parking
  const e = M([-69.8, 21]), f = rect(...e, 3, 6.4); k.area(SOIL, f, 0.22, { cell: 1.6 }); curb(closed(f)); scatter(k.inset(f, 0.3), 0.62, (x, y, v) => { const edge = min(abs(x - e[0]) < 1.5 ? 1.5 - abs(x - e[0]) : 0, 3.2 - abs(y - e[1])); k.bush(x, y, 0.36, edge < 0.85 ? 0.42 : 0.7, edge < 0.85 ? (v < 0.75 ? IXORA[floor(v * 9) % 3] : CROTON[1]) : LEAF[floor(v * 9) % 3], { sides: 6, rings: 2 }); });
}

// ---- The raised flower bed before the front, inside a low white wall ----
const BED = O([[-43.6, -31.4], [-55.7, -31.7], [-66.1, -22.4], [-68.2, -18.6], [-67.6, -14.6], [-57.7, -1.7], [-44.6, -1.7]]), LOW = UP - 0.02;
{
  k.hold(BED, LOW + 0.05, { m: WHITE, cap: WHITE, thick: 0.4, joint: "paint #dedcd5", every: 4, deep: 0.8 });
  const hall = T([[-31.4, 0], [-22.4, 12.4], [-22.4, -12.4]]), floorAt = () => LOW - 0.12; k.area(SOIL, [...BED, ...T([[-23, 13], [-31, 1.3], [-31, -1.3], [-23, -13]])], 0, { level: floorAt, cell: 2 });
  const tall = L(-41.2, 0), side = [L(-22.1, 12.95), L(-21.5, -13)];
  scatter(BED, 0.62, (x, y, v) => {
    if (inside([x, y], hall) || hypot(x - tall[0], y - tall[1]) < 2.1 || side.some((s) => hypot(x - s[0], y - s[1]) < 1.9)) return; const d = hypot(x - tall[0], y - tall[1]), far = min(...BED.map((a, i) => { const b = BED[(i + 1) % BED.length], l = hypot(b[0] - a[0], b[1] - a[1]), t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l / l)); return hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y); })); if (far < 0.35) return;
    const z = LOW - 0.14, blue = far < 2.6 && y < tall[1] + 6, m = d < 4.4 && v < 0.8 ? CROTON[floor(v * 11) % 3] : blue ? (v < 0.34 ? "planting #8f86c9" : LEAF[floor(v * 9) % 3]) : v > 0.9 ? "planting #e6c63a" : LEAF[floor(v * 9) % 3]; k.bush(x, y, 0.4, 0.34 + 0.2 * roll(x + y * 2), m, { z, sides: 6, rings: 2 });
  });
  for (const [u, v] of [[-39, 6.5], [-34, 9.4], [-39, -6.5], [-33, -9.4], [-44.6, 2.6], [-44.6, -2.6]]) { const [x, y] = L(u, v); k.box(BLACK, x, y, 0.36, 0.3, LOW + 0.24, LOW + 0.52); k.flat("lamp #fff1d2", rect(x, y, 0.28, 0.22), LOW + 0.525); }
}

// ---- The walk around it, and the steps up to the doors ----
const WALKLINE = O([[-46, 34.5], [-46, 26.8], [-45.9, 14.8], [-57.6, 1.2], [-69.4, -14.2], [-69.9, -19.2], [-67.7, -24.2], [-54.8, -35.2], [-42.6, -47.3], [-40.2, -51.9], [-39.9, -67.7], [-36.4, -69.4], [5.5, -66.4], [7.9, -63.4], [7.2, -41.2]]);
k.walk(WALKLINE, 1.7, { m: WALK, h: 0.2, joint: SEAM, every: 2.4 }); { const [l, r] = k.ribbon(WALKLINE, 2.06); curb(area([...WALKLINE, L(0, 0)]) > 0 ? r : l); void l; }
k.area(WALK, O([[-57.4, 1.4], [-45, 1.6], [-45, 3.8], [-46, 4.6], [-54.4, 4.6]]), 0.2, { cell: 2 }); k.area(mown, O([[-46.6, 13.4], [-53.6, 5], [-46.6, 5]]), 0.22, { cell: 1.2 }); k.area(WALK, O([[-62, -33.8], [-58, -33.4], [-45, -33.2], [-45, -37.6], [-52.6, -37.6]]), 0.2, { cell: 2 });
for (const [v, s] of [[17.3, 1], [-17.4, -1]]) { // five steps, white planters with pink flowers beside them, and slim rails
  const at = (u, w) => L(u, v + w), base = g(...at(-28, 0)) + 0.2, top = UP + 0.12, n = 5; for (let i = 0; i < n; i++) { const u = -26 + i * 0.42; k.prism(WALK, T([[u, v - 1.5], [-23.2, v - 1.5], [-23.2, v + 1.5], [u, v + 1.5]]), base - 0.5, base + ((top - base) * (i + 1)) / n); }
  for (const e of [-1, 1]) { const ring = T([[-26.6, v + e * 1.62], [-23.7, v + e * 1.62], [-23.7, v + e * 3], [-26.6, v + e * 3]]), r = e > 0 ? ring : [...ring].reverse(); k.hold(r, top + 0.16, { m: WHITE, cap: WHITE, thick: 0.24, every: 9, deep: 0.8, closed: true }); k.area(SOIL, k.inset(r, 0.1), 0, { level: () => top, cell: 1.6 }); scatter(k.inset(r, 0.2), 0.48, (x, y, q) => k.bush(x, y, 0.3, 0.62, q < 0.55 ? PINK[floor(q * 9) % 3] : LEAF[1], { z: top - 0.02, sides: 6, rings: 2 })); const p = (u, h) => [...at(u, e * 1.4), h]; k.bar(STEEL, p(-26.1, base), p(-26.1, base + 0.95), 0.045); k.bar(STEEL, p(-24, top), p(-24, top + 0.95), 0.045); k.bar(STEEL, p(-26.1, base + 0.95), p(-24, top + 0.95), 0.045); }
  void s;
}

// ---- The terrace on the valley side, held by white walls with a rail and pink-flowering shrubs ----
k.area(LAWN, k.inset(PAD, -(area(PAD) > 0 ? 0.02 : 0.02)), 0.06, { level: () => P, cell: 4 });
{
  const edge = T([[-23.4, 58.5], [6, 58.5], [6, 34], [30, 34], [43.5, 14], [47.5, 0], [43.5, -14], [26.6, -23.45]]).reverse(); k.hold(edge, P + 0.62, { m: WHITE, cap: WHITE, thick: 0.36, joint: "paint #dcdad3", every: 3.2, deep: 1.4, foot: (x, y) => k.bare(x, y) }); k.along(edge, 2.4, (a, b) => { k.bar(STEEL, [...a, P + 0.62], [...a, P + 1.12], 0.05); k.bar(STEEL, [...a, P + 1.12], [...b, P + 1.12], 0.06); k.bar(STEEL, [...a, P + 0.88], [...b, P + 0.88], 0.035); });
  for (const [x, y] of k.spots(T([[24, -21.6], [42, -12.6], [45.6, 0], [42, 12.6], [29.4, 32.2], [8, 32.4]]), 1.5)) { const v = roll(x * 3 + y); k.bush(x, y, 0.8, 1.05 + 0.3 * v, LEAF[floor(v * 9) % 3], { z: P + 0.02 }); for (let i = 0; i < 4; i++) { const a = roll(x + i) * TAU; k.bush(x + 0.55 * cos(a), y + 0.55 * sin(a), 0.16, 0.2, PINK[i % 3], { z: P + 0.6 + 0.5 * roll(y + i), sides: 5, rings: 2 }); } }
  { const a = L(24.7, -30.6), b = L(24.7, -23.3); k.stairs(a, b, 2.4, { m: WALK, from: g(...a) + 0.12, to: P + 0.1, rail: STEEL }); k.hold(T([[23.1, -30.6], [23.1, -23.3]]), (x, y) => { const t = max(0, min(1, (y - a[1]) / (b[1] - a[1]))); return g(...a) + 0.4 + (P - g(...a)) * t; }, { m: WHITE, cap: WHITE, thick: 0.26, every: 9, deep: 1 }); k.hold(T([[26.3, -30.6], [26.3, -23.3]]), (x, y) => { const t = max(0, min(1, (y - a[1]) / (b[1] - a[1]))); return g(...a) + 0.4 + (P - g(...a)) * t; }, { m: WHITE, cap: WHITE, thick: 0.26, every: 9, deep: 1 }); k.walk([a, L(27.4, -31.4)], 2, { m: WALK, h: 0.12, joint: SEAM }); k.walk(T([[24.7, -23.2], [30, -18.6], [33.4, -17.2]]), 1.8, { m: WALK, h: 0.09, joint: SEAM, level: () => P }); }
  k.walk(T([[33.4, -17.2], [37, -9.6], [38.2, -3], [38.2, 3], [37, 9.6], [26, 24.6], [11, 25.4], [-18, 24.2]]), 1.8, { m: WALK, h: 0.09, joint: SEAM, every: 2, level: () => P }); k.walk(T([[14.4, 30.8], [14.4, 25.4]]), 1.6, { m: WALK, h: 0.1, joint: SEAM, level: () => P });
  for (const [a, b] of [[[31.5, 2.6], [23.6, 11.6]], [[23.6, -11.6], [31.5, -2.6]]]) for (const [x, y] of k.spots(T([a, b]), 1.05)) k.bush(x, y, 0.55, 0.7, LEAF[floor(roll(x * 5) * 3)], { z: P + 0.02, sides: 7, rings: 3 });
  for (let u = -17; u < 14; u += 1.2) k.bush(...L(u, 14.2), 0.5, 0.62, u % 3 ? LEAF[abs(floor(u)) % 3] : CROTON[0], { z: P + 0.02, sides: 6, rings: 2 });
}

// ---- The south garden: white walls that step down the hill, with planter boxes that hang out of them ----
{
  const u = -18.6, line = [[-23.6, -24.4], [-31, -31.4], [-38.4, -38.6], [-45.6, -45.8], [-51.4, -51.4]]; k.area(mown, O([[-38.2, -29.4], [-37.8, -67], [-1.2, -65.2], [1.1, -64.7], [3.4, -63.2], [2.9, -38.4], [-8.4, -38.4], [-8.4, -29.4]]), 0.09, { cell: 2 });
  for (let i = 0; i + 1 < line.length; i++) { const a = -23.9 - i * 6.9, b = a - 6.9, top = g(...L(u, (a + b) / 2)) + 1.45; k.hold(T([[u, a], [u, b]]), top, { m: WHITE, cap: WHITE, thick: 0.34, every: 9, deep: 1 });
    const c = (a + b) / 2 - 1.2, r = T([[u - 1.25, c - 1.6], [u + 0.05, c - 1.6], [u + 0.05, c + 1.6], [u - 1.25, c + 1.6]]); k.prism(WHITE, r, top - 0.75, top + 0.14, { base: true }); k.quad(SOIL, ...k.inset(r, 0.12).map((p) => [...p, top + 0.15])); for (let j = 0; j < 9; j++) { const [x, y] = L(u - 0.95 + (j % 2) * 0.5, c - 1.35 + j * 0.34); k.bush(x, y, 0.34, 0.42, j % 3 ? LEAF[j % 3] : BOUGAIN[1], { z: top + 0.1, sides: 6, rings: 2 }); if (j % 2) k.bar(LEAF[0], [x, y, top + 0.2], [...L(u - 1.36, c - 1.35 + j * 0.34), top - 0.35], 0.09, 0.05); } }
  // in front of the walls: a clipped hedge, then low plants in yellow and dark red
  k.leafy(T([[-21.4, -24], [-21.4, -50.6]]), { wide: 0.8, high: 0.6, m: LEAF[0] }); scatter(T([[-20.8, -23.6], [-19.2, -23.6], [-19.2, -51], [-20.8, -51]]), 0.8, (x, y, v) => k.bush(x, y, 0.46, 0.7, v < 0.4 ? CROTON[floor(v * 10) % 3] : v < 0.6 ? "planting #7d3a3c" : LEAF[floor(v * 9) % 3], { sides: 6, rings: 2 })); k.leafy(T([[-19, -52.4], [19, -50.4]]), { wide: 0.8, high: 0.6, m: LEAF[0] });
  for (let x = -16; x < 12; x += 1.25) { const q = L(x, -14.4), v = roll(x * 3); k.bush(...q, 0.6, 0.8 + 0.25 * v, v < 0.25 ? CROTON[1] : LEAF[floor(v * 9) % 3]); }
  for (const [x, y] of [[-12, -46], [-2, -45], [8, -44]]) k.bed(gon(...L(x, y), 1.7, 14), { leaf: LEAF[0], colors: [IXORA[0], "planting #f0c43a", PINK[2]], step: 0.5, high: 0.34, band: 0.6, edge: "paint #eeeeea" });
}

// ---- Planting along the annex ----
k.leafy(T([[-24.6, 50], [-24.6, 46]]), { wide: 0.7, high: 0.42, m: LEAF[0] }); k.leafy(T([[-24.6, 41.4], [-24.6, 26.4]]), { wide: 0.7, high: 0.42, m: LEAF[0] }); for (let v = 27; v < 41; v += 0.8) k.bush(...L(-25.2, v), 0.32, 0.36, floor(v) % 2 ? "planting #e4c94a" : LEAF[2], { sides: 6, rings: 2 });
for (const [v, h] of [[53.2, 2.3], [55.2, 2.9]]) { const [x, y] = L(-22.2, v), z = P + 0.05; k.bar("dull #6b5a45", [x, y, z], [x, y, z + h * 0.5], 0.12); for (const [q, r] of [[0.36, 0.72], [0.66, 0.62]]) k.bush(x, y, r, 0.95, LEAF[0], { z: z + h * q, sides: 10, rings: 5 }); }

// ---- Clipped hedges in the lawns, and the row of square-cut trees along the parking ----
const thick = (line, high = 1.05) => k.leafy(O(line), { wide: 1.35, high, m: LEAF[0] });
thick([[-86, -27.6], [-77.4, -27.8]]); thick([[-75.4, -28.6], [-69.4, -35]]); thick([[-86.6, -5.4], [-79, -5.2]]); thick([[-76.6, -3.6], [-70.2, 3.2]]); thick([[-85.6, -31.2], [-83.2, -48]], 0.8);
for (const [x, y] of k.spots(O([[-43.8, -128], [-46.2, -80.6]]), 3.05)) { const z = g(x, y) + 0.1; k.bar("dull #6b5a45", [x, y, z], [x, y, z + 1.75], 0.16); const r = (q, h) => [rect(x, y, q, q * 1.02, 88), z + h]; k.skin(LEAF[1], [r(2.2, 1.6), r(2.42, 1.9), r(2.44, 2.8), r(2.3, 3.15)], { base: true }); }
for (const [x, y, r, h] of [[-80, 8.4, 0.9, 1.1], [-76.4, 11.4, 0.8, 0.9], [-83, 11.6, 1, 1.2], [-73.4, 7, 0.7, 0.9], [-79.4, -33.6, 0.9, 1.1], [-81, -40, 0.8, 1]]) { const [a, b] = M([x, y]); k.bush(a, b, r, h, LEAF[floor(r * 10) % 3], { sides: 10, rings: 5 }); }
for (const ring of [[[-86, -34], [-79, -35], [-76, -46], [-82.4, -47]], [[-98.6, 47.4], [-52, 47.4], [-52, 44.4], [-98.6, 44.4]], [[-79, -56], [-75.8, -56], [-73.4, -100], [-75.4, -100]]]) scatter(O(ring), 1.5, (x, y, v) => k.bush(x, y, 0.62, 0.5 + 0.5 * v, v < 0.2 ? CROTON[floor(v * 20) % 4] : v > 0.9 ? IXORA[0] : LEAF[floor(v * 9) % 3], { sides: 7, rings: 3 }));

// ---- The street front: a plain fence, walls, gates and gatehouses ----
/** A plain square post. */
function post(x, y, turn, high = 2.75) { k.prism(WHITE, rect(x, y, 0.62, 0.62, turn), g(x, y) - 0.6, g(x, y) + high); }
/** A plain fence: two rails and upright bars. */
function gold(a, b, { low = 0.12, high = 2.25 } = {}) { const long = hypot(b[0] - a[0], b[1] - a[1]), za = g(...a), zb = g(...b), p = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t + h], n = max(2, Math.round(long / 0.3)); for (const h of [low, high]) k.bar(GOLD, p(0, h), p(1, h), 0.07); for (let i = 0; i <= n; i++) k.bar(GOLD, p(i / n, low), p(i / n, high), 0.04); }
/** A plain wall with a white cap, and flowering shrubs along the top. */
function plainWall(a, b, { high = 2.6 } = {}) { const long = hypot(b[0] - a[0], b[1] - a[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn = turnOf(a, b), T1 = max(g(...a), g(...b)) + high; k.prism(ROUGH, rect(...c, long, 0.4, turn), min(g(...a), g(...b)) - 0.7, T1 - 0.4); k.prism(WHITE, rect(...c, long, 0.8, turn), T1 - 0.4, T1, { base: true });
  for (let u = 0.3; u < long; u += 0.42) for (const o of [-0.16, 0.16]) { const t = u / long, d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], v = roll(u * 7 + o * 31 + a[1]); k.bush(a[0] + (b[0] - a[0]) * t + d[1] * o, a[1] + (b[1] - a[1]) * t - d[0] * o, 0.36, 0.34 + 0.3 * v, v < 0.5 ? BOUGAIN[floor(v * 9) % 3] : LEAF[floor(v * 9) % 3], { z: T1 - 0.05, sides: 6, rings: 3 }); } }
/** Plants along the foot of the street front: cannas with red heads, or a low hedge of ixora. */
function foot(a, b, kind, off = -1.15) { const long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; for (let u = 0.35; u < long; u += kind === "canna" ? 0.42 : 0.55) { const v = roll(u * 5 + a[1]), o = off + 0.3 * (v - 0.5), x = a[0] + d[0] * u + d[1] * -o * -1, y = a[1] + d[1] * u - d[0] * -o * -1, z = g(x, y); if (kind !== "canna") { k.bush(x, y, 0.44, 0.5 + 0.2 * v, v < 0.3 ? IXORA[floor(v * 10) % 3] : LEAF[floor(v * 9) % 3], { sides: 6, rings: 2 }); continue; } for (let j = 0; j < 5; j++) { const t = roll(u + j) * TAU, r = 0.3, h = 0.75 + 0.4 * roll(u * 3 + j), q = [x + r * cos(t), y + r * sin(t)], w = [-sin(t) * 0.09, cos(t) * 0.09]; for (const s of [1, -1]) { k.tri(LEAF[j % 3], [x - w[0] * s, y - w[1] * s, z + 0.1], [x + w[0] * s, y + w[1] * s, z + 0.1], [...q, z + h]); } } if (v < 0.4) { k.bar(LEAF[2], [x, y, z], [x, y, z + 1.25], 0.025); k.bush(x, y, 0.09, 0.2, IXORA[2], { z: z + 1.2, sides: 5, rings: 2 }); } } }
const turnOf = (a, b) => (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI;
/** A stretch of street front between two spots, as a list of [kind, share of its length]. */
function front(a, b, parts) { const A = M(a), B = M(b), all = parts.reduce((t, q) => t + q[1], 0), at = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], turn = turnOf(A, B); let u = 0; for (const [kind, q] of parts) { const p = at(u / all), r = at((u + q) / all), l = hypot(r[0] - p[0], r[1] - p[1]), i = (t) => [p[0] + ((r[0] - p[0]) * t) / l, p[1] + ((r[1] - p[1]) * t) / l]; post(...p, turn); if (kind === "wall") { plainWall(i(0.3), i(l - 0.3)); foot(i(0.6), i(l - 0.6), "canna", STREET); } else if (kind === "fence") { const c = i(l / 2); k.prism(WHITE, rect(...c, l, 0.32, turn), min(g(...p), g(...r)) - 0.5, max(g(...p), g(...r)) + 0.42); gold(i(0.34), i(l - 0.34), { low: 0.5, high: 2.5 }); foot(i(0.4), i(l - 0.4), "ixora", STREET); } else gold(i(0.36), i(l - 0.36), { gate: kind === "gate", high: 2.55 }); u += q; } post(...B, turn); }
const STREET = 1.05;
// From the north corner down Temple Drive. The two gates stand where OpenStreetMap has them.
front([-88.05, 5.6], [-88.05, -6.6], [["open", 6], ["open", 6]]); front([-88.05, -6.6], [-88.1, -13.6], [["gate", 7]]); front([-88.1, -13.6], [-87.4, -19.4], [["open", 6]]); front([-87.4, -19.4], [-87.1, -26.2], [["gate", 7]]);
front([-87.1, -26.2], [-84.6, -49.7], [["open", 6], ["wall", 8.6], ["fence", 9]]); front([-84.6, -49.7], [-68.6, -122.2], [["wall", 9.4], ["fence", 9.2], ["wall", 9.4], ["fence", 9.2], ["wall", 9.4], ["fence", 9.2], ["wall", 9.4], ["fence", 9.2]]); front([-67.6, -122.6], [-67.2, -129.6], [["gate", 7]]);
/** A small white gatehouse: a box with a flat roof and one plain window on each side that faces the drive. */
function gatehouse([cx, cy], w, d, turn, faces) { const [x, y] = M([cx, cy]), z = g(x, y), r = rect(x, y, w, d, turn), H = 2.9; k.prism(WHITE, r, z - 0.6, z + H); k.prism(WHITE, rect(x, y, w + 0.7, d + 0.7, turn), z + H - 0.2, z + H + 0.16, { base: true }); for (const i of faces) { const a = r[i], b = r[(i + 1) % 4], l = hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (t, h) => [a[0] + e[0] * l * t + e[1] * 0.02, a[1] + e[1] * l * t - e[0] * 0.02, z + h]; k.quad("glass #1f2526", p(0.25, 0.95), p(0.75, 0.95), p(0.75, 2.05), p(0.25, 2.05)); } }
gatehouse([-88.3, 9.7], 5.6, 3.7, 50, [0, 2, 3]); gatehouse([-66.2, -119.6], 3.4, 3.6, 83, [2, 3]);
{ // the visitors' door in the lawn, where a path of stone slabs leads to the street
  const [x, y] = M([-79.6, -40.6]), z = g(x, y); k.prism(WHITE, rect(x, y, 3, 2.6, -8), z - 0.4, z + 2.75); k.quad("glass #23211c", [x - 1.75, y + 0.95, z + 0.05], [x - 1.75, y - 0.95, z + 0.05], [x - 1.75, y - 0.95, z + 2.1], [x - 1.75, y + 0.95, z + 2.1]);
  for (let i = 0; i < 7; i++) for (const e of [-0.55, 0.55]) k.slab("stone #a5a094", ...M([-81.9 - i * 0.02, -30.4 - i * 1.3]).map((v, j) => v + (j ? 0 : e)), 1, 1.1, 0.1, 0.17); const p = (yy, h) => { const q = M([-80.6, yy]); return [...q, g(...q) + h]; }; for (const h of [0.5, 0.95]) k.bar(STEEL, p(-30, h), p(-38, h), 0.05); for (let i = 0; i < 5; i++) k.bar(STEEL, p(-30 - i * 2, 0), p(-30 - i * 2, 0.95), 0.05);
}
{ // the long low wall with a plain stone in it, north of the gate, and the round shrubs before it
  const A = M([-91.4, 12.6]), B = M([-101.7, 22.7]), C = M([-102.4, 48.8]), l = hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-d[1], d[0]].map((v) => -v), z = g((A[0] + B[0]) / 2, (A[1] + B[1]) / 2), out2 = (d[1] * -1 < 0 ? 1 : 1), side = n[0] < 0 ? 1 : -1, N = [n[0] * side, n[1] * side], turn = turnOf(A, B); void out2;
  const wall = (a, b, h) => { const t = turnOf(a, b), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = hypot(b[0] - a[0], b[1] - a[1]), z0 = min(g(...a), g(...b)), z1 = max(g(...a), g(...b)); k.prism(ROUGH, rect(...c, w, 0.4, t), z0 - 0.6, z1 + h - 0.42); k.prism(WHITE, rect(...c, w + 0.1, 0.95, t), z1 + h - 0.42, z1 + h, { base: true }); return z1; };
  const top = wall(A, B, 2.3), up = [N[1] * -1, N[0]], c = [(A[0] + B[0]) / 2 + N[0] * 0.24, (A[1] + B[1]) / 2 + N[1] * 0.24], e = [N[1] * -1, N[0]], q = (u, h, o = 0) => [c[0] + e[0] * u + N[0] * o, c[1] + e[1] * u + N[1] * o, top + h]; void z; void up; void turn;
  k.quad(STONE, q(-2.7, 0.62, 0.03), q(2.7, 0.62, 0.03), q(2.7, 1.72, 0.03), q(-2.7, 1.72, 0.03));
  for (let i = 0; i < 12; i++) { const u = -6.4 + i * 1.18, v = roll(i * 3.3), s = q(u, 0, 1.2 + 0.5 * v); k.bush(s[0], s[1], 0.5 + 0.32 * v, (abs(u) < 2.6 ? 0.5 : 0.8) + 0.35 * v, [LEAF[0], CROTON[1], LEAF[1], IXORA[1]][i % 4], { sides: 9, rings: 4 }); }
  for (const [u, o] of [[-6.6, 0.7], [-7.6, 0.9]]) { const s = q(u, 0, o); k.cone(s[0], s[1], 0.5, 2.3, "planting #5d6e33"); }
  wall(B, C, 2.2); foot(B, C, "ixora", 1.3); k.area(mown, O([[-93, 11], [-102.2, 22], [-103, 48.6], [-107, 48.6], [-109, 36], [-106, 20], [-99.6, 6], [-92.6, 5.6], [-91.8, 8]]), 0.08, { cell: 2 }); curb(O([[-107, 48.6], [-109, 36], [-106, 20], [-99.6, 6], [-92.6, 5.6]]), { h: 0.22 });
}
// The half-round lawns between the two gates and the street, and the paving in front of the gates.
{ const lawn = O([[-88.6, -13.8], [-91, -13.2], [-94, -13.6], [-95.6, -15.4], [-95.4, -17.6], [-93.4, -19.4], [-90.6, -19.8], [-88.2, -19.4]]); k.area(LOT, O([[-88.4, 5], [-92.6, 5.4], [-99.4, 4.8], [-98.8, -8], [-93.4, -34], [-91.2, -34], [-87.6, -26.4]]), 0.07, { cell: 3 }); k.area(mown, lawn, 0.16, { cell: 1.4 }); curb(lawn, { h: 0.34 }); const north = O([[-88.6, 4.8], [-88.6, -6.4], [-92, -5.4], [-95.6, -1.6], [-96, 3.4]]); k.area(mown, north, 0.16, { cell: 1.4 }); curb(north.slice(1), { h: 0.34 }); const south = O([[-87.4, -27.2], [-90.8, -27.6], [-93, -30], [-92.2, -34.2], [-86.6, -46]]); k.area(mown, south, 0.12, { cell: 1.4 }); curb(south.slice(0, 4), { h: 0.34 }); }
{ // the strip of grass and the walk outside the wall, along the street
  const at = (t, o) => { const a = M([-86.4, -46]), b = M([-68.8, -121]), l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + d[0] * l * t + d[1] * o, a[1] + d[1] * l * t - d[0] * o]; }; k.area(LAWN, [at(0, 0.2), at(1, 0.2), at(1, 1.9), at(0, 1.9)], 0.07, { cell: 3 }); k.area(WALK, [at(0, 1.9), at(1, 1.9), at(1, 3.2), at(0, 3.2)], 0.08, { cell: 3 });
}

// ---- Lamps, benches, bins ----
/** A plain post with a plain lamp on it. */
function lamp(x, y, tall = 4.4) { const z = g(x, y); k.post(BLACK, x, y, [[0.1, 0], [0.07, tall - 0.5]], 8); k.prism("lamp #ffeccb", gon(x, y, 0.17, 8), z + tall - 0.5, z + tall); k.lamps.push([x, y, tall - 0.3]); }
for (const q of [[-54.4, -54.6], [-52.6, -61], [-54.2, -66.4], [-70.6, 1.4], [-82, -2.6], [-83.4, -29], [-69.6, -38.4], [-76.4, -58], [-74.4, -80], [-69.4, -108], [-47.4, -84], [-46, -106], [-60.2, 44], [-80, 43.4], [-96, 36.6], [-70, 14.6], [-88, 14.8], [-34, -71.4], [-12, -70.6], [7, -69.6], [-69.8, 23], [-84, -16.6]]) lamp(...M(q));
for (const [x, y] of [[-15, -17.6], [0, -17.2], [35, -8], [35.4, 8], [20, 27], [-6, 26.4], [24, -20.8]]) lamp(...L(x, y), 3.8);
for (const [q, t] of [[[-74.6, 12.6], 0], [[-78.8, -30.2], 10], [[-70, 44.6], 0], [[-86, 44.6], 0], [[-44.6, -92], 90], [[-44, -112], 90], [[-66.8, -44], 90]]) { const [x, y] = M(q); k.slab("stone #e4e2dc", x, y, 1.7, 0.5, 0.42, 0.54, t); for (const e of [-0.5, 0.5]) k.slab("stone #d8d5cd", x + e * cos((t * PI) / 180), y + e * sin((t * PI) / 180), 0.24, 0.42, 0, 0.42, t); }
for (const q of [[-66.4, 8], [-70.8, -36.4], [-47.6, 16.6]]) { const [x, y] = M(q); k.post(BLACK, x, y, [[0.26, 0.05], [0.28, 0.85], [0.31, 0.88], [0.31, 0.95], [0.18, 0.97]], 14); }
for (const [u, v] of [[40, -8.4], [40, 8.4]]) { const [x, y] = L(u, v); k.bench(x, y, v > 0 ? 200 : -20, { wood: "paint #e8e6df", iron: "stone #d6d3cb" }); }
k.save(out);
