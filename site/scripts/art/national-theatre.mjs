// The National Theatre on London's South Bank, as sections. It opened in 1976, so this is a simple version and not a replica.
// Levels, terraces and roofs come from the Environment Agency's laser scans of 2012 (0.5 m) and December 2020 (1 m).
// Walls, windows, piers and colors come from openly licensed photos, with the camera of an aerial photo fitted to the scan.
// Run with: node site/scripts/art/national-theatre.mjs
import { writeFileSync } from "node:fs";

// The building stands on a square grid turned 29 degrees. `u` runs downstream along the Thames and `v` toward the river, in meters.
const LAT = 51.507, LON = -0.1142, KY = 111250, KX = 111320 * Math.cos((LAT * Math.PI) / 180), TURN = (29 * Math.PI) / 180;
const spot = ([u, v]) => [+(LAT + (u * Math.sin(TURN) + v * Math.cos(TURN)) / KY).toFixed(7), +(LON + (u * Math.cos(TURN) - v * Math.sin(TURN)) / KX).toFixed(7)];
/** The compass direction of a step on that grid. */
const heading = ([u, v]) => Math.round((Math.atan2(u * Math.cos(TURN) - v * Math.sin(TURN), u * Math.sin(TURN) + v * Math.cos(TURN)) * 180) / Math.PI + 360) % 360;
// Levels below are the scan's, above the sea. The ground around the theatre is 4.7 m above it on average.
const GROUND = 4.7;

const CONCRETE = "#b4a993", SHADE = "#8f877a", PAVING = "#a49c8e", STONE = "#bfae90", GRAVEL = "#a8906f", LEAD = "#857a6e", GLASS = "#2c353a", BRICK = "#968e82", PLANTS = "#6b7048";
const concrete = { wall: CONCRETE, roofColor: PAVING, windows: "none" }, glass = { wall: GLASS, roofColor: SHADE, windows: "glass" }, brick = { wall: BRICK, roofColor: PAVING, windows: "none" };
const lead = { wall: CONCRETE, roofColor: LEAD, windows: "none" }, gravel = { ...concrete, roofColor: GRAVEL }, paved = { ...concrete, roofColor: STONE }, dark = { wall: "#3a3b3a", roofColor: "#3a3b3a", windows: "none" };

const sections = [], round = (n) => +n.toFixed(2);
const poly = (ring, low, high, look = concrete, more = {}) => sections.push({ outline: ring.map(spot), ...(low > GROUND ? { base: round(low - GROUND) } : {}), top: round(high - GROUND), ...look, ...more });
const box = (u0, u1, v0, v1, low, high, look, more) => poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], low, high, look, more);
/** A square turned 45 degrees, like the theatre's towers and piers. `r` is from its middle to a corner. */
const diamond = (u, v, r, low, high, look) => poly([[u + r, v], [u, v + r], [u - r, v], [u, v - r]], low, high, look);

/** Moves a line to its left, with square corners. */
const inside = (line, by, closed) => line.map((p, i) => {
  const n = line.length, a = closed || i ? line[(i + n - 1) % n] : null, b = closed || i < n - 1 ? line[(i + 1) % n] : null;
  const left = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]); return [-(t[1] - s[1]) / l, (t[0] - s[0]) / l]; };
  const m = a ? left(a, p) : left(p, b), k = b ? left(p, b) : m, c = 1 + m[0] * k[0] + m[1] * k[1];
  return [p[0] + ((m[0] + k[0]) * by) / c, p[1] + ((m[1] + k[1]) * by) / c];
});
/** The deep concrete edge of a terrace: from below its floor to a low parapet. The terrace is on the left of the line. */
const UNDER = 1.2, OVER = 0.6, THICK = 0.4;
const edge = (line, floor, { under = UNDER, over = OVER, closed = false, look = { ...concrete, roofColor: CONCRETE } } = {}) => {
  const back = inside(line, THICK, closed), n = line.length;
  for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; poly([line[i], line[j], back[j], back[i]], floor - under, floor + over, look); }
};
/** A terrace without its edge, a little thinner than the edge so the two never fight. */
const floor = (ring, level, look = concrete) => poly(ring, level - UNDER + 0.1, level, look);
const flat = (u0, u1, v0, v1, level, look) => floor([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], level, look);

/** A roof of flat planes that all rise from their own eaves. Each plane is where it is the lowest of them. */
const hipped = (ring, planes, low, look) => planes.forEach((p, i) => {
  let part = ring;
  const at = (q, [n, d, e, s]) => e + s * (q[0] * n[0] + q[1] * n[1] - d);
  planes.forEach((o, j) => {
    if (i === j) return;
    const over = (q) => at(q, o) - at(q, p);
    part = part.flatMap((a, k) => { const b = part[(k + 1) % part.length], x = over(a), y = over(b), cut = x * y < 0 ? [[a[0] + ((b[0] - a[0]) * x) / (x - y), a[1] + ((b[1] - a[1]) * x) / (x - y)]] : []; return x >= 0 ? [a, ...cut] : cut; });
  });
  part = part.filter((a, k) => { const b = part[(k + 1) % part.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.05; });
  if (part.length < 3) return;
  const z = part.map((q) => at(q, p)), top = Math.max(...z), foot = Math.max(low, Math.min(...z));
  poly(part, low, top, look, { roof: "slope", roofHeight: round(top - foot), slopeToward: heading([-p[0][0], -p[0][1]]) });
});

// --- The workshops behind, with their glass roofs, and the Max Rayne Centre at the back.
box(-40.9, 60.2, -60.1, -32.2, 0, 13.1, { ...brick, roofColor: "#77756f" });
edge([[-41, 3], [-41, -60.2], [60.3, -60.2], [60.3, -32.2]], 13.1, { over: 0.35, under: 2.2 });
box(-40.9, -35.2, -32.2, 3, 0, 13.1, { ...brick, roofColor: GRAVEL });
for (const v of [-43.4, -48.8, -56]) for (const [a, b] of v < -55 ? [[-37.5, 19.5], [23.5, 58]] : [[-37.5, 58]]) box(a, b, v - 1.2, v + 1.2, 13, 15, { wall: "#8b9a9c", roofColor: "#93a6aa", windows: "none" }, { roof: "gable", roofHeight: 1.7 });
box(-20, 45, -53.6, -51.4, 13, 13.4, { ...concrete, roofColor: PLANTS });
const FINS = { wall: "#6f675b", roofColor: "#b5ab9a", windows: "none" };
box(15.6, 57.6, -76.6, -63.2, 0, 8.6, { ...glass, roofColor: SHADE });
box(14.6, 58.7, -77.6, -71.6, 8.6, 17.6, FINS); box(14.6, 58.7, -64.3, -62, 8.6, 17.6, FINS); box(14.6, 26, -71.6, -64.3, 8.6, 17.6, FINS); box(54.5, 58.7, -71.6, -64.3, 8.6, 17.6, FINS);
box(26, 54.5, -71.6, -64.3, 8.6, 15.3, { ...FINS, roofColor: "#4d5557" }); box(26, 54.5, -68.7, -67.7, 15.3, 17.5, { ...glass, roofColor: "#b5ab9a" });
for (let u = 14.6; u < 58.8; u += 1.47) { box(u - 0.09, u + 0.09, -77.9, -77.6, 8.6, 17.8, { ...FINS, wall: "#8d8473" }); box(u - 0.09, u + 0.09, -62, -61.7, 8.6, 17.8, { ...FINS, wall: "#8d8473" }); }
for (let v = -77.5; v < -62; v += 1.55) { box(14.3, 14.6, v - 0.09, v + 0.09, 8.6, 17.8, { ...FINS, wall: "#8d8473" }); box(58.7, 59, v - 0.09, v + 0.09, 8.6, 17.8, { ...FINS, wall: "#8d8473" }); }

// --- The ground floor, set back under the terraces: glass foyers toward the river and the square, and brick at the back.
poly([[-39, 3], [-35.2, 3], [-35.2, -32.2], [4, -32.2], [4, 31], [-3, 36], [-32, 36], [-39, 29]], 0, 9, glass);
poly([[4, 0], [14, 0], [14, -32.2], [62.5, -32.2], [62.5, 42], [40, 42], [40, 49], [4, 49]].slice(0, 2).concat([[14, 49], [4, 49]]), 0, 9, glass);
box(24.4, 62.5, -32.2, 42, 0, 13.8, brick); box(14, 24.4, -2.4, 49, 0, 13.8, glass); box(24.4, 41, 42, 49, 0, 13.8, glass); box(4, 24.4, -32.2, -12.4, 0, 13.8, brick);
box(4, 14.2, -12.4, -2.4, 0, 13.8, brick);
// The gallery along the stage door side, and the leaning struts that carry the terraces over it.
box(62.5, 64.2, -30, 46, 7, 8.9, { ...concrete, roofColor: SHADE }); box(62.5, 62.6, -28, 40, 8.9, 11, glass);
for (let v = -28.5; v <= 47; v += 7.5) for (let i = 0; i < 20; i++) box(63.1 + i * 0.32, 64.7 + i * 0.32, v - 0.35, v + 0.35, i ? 4.7 + i * 0.456 : 0, 4.7 + (i + 1) * 0.456, concrete);

// --- The lowest terrace, on piers, which leads to Waterloo Bridge.
const T10 = 10;
floor([[-47.5, 4.2], [-42.5, 4.2], [-42.5, 5.8], [-39, 5.8], [-39, 36], [-4, 36], [-4, 49], [11, 49], [11, 57.4], [14.8, 61.5], [14.8, 64.8], [-9, 64.8], [-13, 61.8], [-13, 44.2], [-47.5, 44.2]], T10, paved);
flat(-62.2, -47.5, 8.8, 13, T10, paved);
edge([[14.8, 61.5], [14.8, 64.8], [-8.8, 64.8]], T10); edge([[-13, 61.9], [-13, 44.2], [-47.5, 44.2], [-47.5, 13], [-62.2, 13]], T10); edge([[-62.2, 8.8], [-47.5, 8.8], [-47.5, 4.2], [-41, 4.2]], T10);
// Its stair down to the river walk, with a landing halfway.
const down = (a, b) => [(a + b) / Math.SQRT2, (b - a) / Math.SQRT2], stair = (s0, s1, t0, t1, low, high, look = concrete) => { const at = (s, t) => { const [x, y] = down(-s, t); return [-10.9 + x, 63 + y]; }; poly([at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], low, high, look); };
for (let i = 0; i < 7; i++) stair(0.4 + i * 0.75, 1.2 + i * 0.75, -2.3, 2.3, 7.6 - i * 0.25, T10 - 0.2 - i * 0.28);
for (const t of [-2.6, 2.6]) stair(0, 6, t - 0.2, t + 0.2, 6.5, 9.9);
poly([[-19.7, 65.7], [-17.9, 64.1], [-11.6, 70.7], [-13, 72.2], [-20, 71.9]], 6.4, 8.35); stair(6.5, 8.6, -1.6, 1.6, 0, 6.4);
for (const [u, v] of [[-46, 42.7], [-38, 42.7], [-30, 42.7], [-22, 42.7], [-14.5, 42.7], [-46, 35], [-46, 27], [-46, 19], [-46, 11], [-11.5, 50], [-11.5, 57.5], [-4, 63], [4, 63], [12.5, 62.5]]) box(u - (v > 44 && u > -10 ? 0.25 : u < -45 && v < 40 ? 0.9 : 0.25), u + (v > 44 && u > -10 ? 0.25 : u < -45 && v < 40 ? 0.9 : 0.25), v - (u < -45 && v < 40 ? 0.25 : 0.9), v + (u < -45 && v < 40 ? 0.25 : 0.9), 0, 8.95, concrete);

// --- The terrace above it, around the Lyttelton and along the river. The planted ledge is half a floor lower.
const T15 = 15;
box(-41, -36, 12, 37.6, 9.9, 11.2, concrete); box(-36, -16.5, 30, 37.6, 9.9, 11.2, concrete);
edge([[-16.5, 37.6], [-41, 37.6], [-41, 12]], 11.2, { under: 0.1 }); box(-40.4, -17, 36.5, 37.2, 11.2, 12, { ...concrete, wall: PLANTS, roofColor: PLANTS });
poly([[-35.5, 5], [-3, 5], [-3, 31.5], [-5, 32.5], [-35.5, 32.5]], 9.9, 13.9, glass);
for (const v of [12.5, 19, 25.5, 32]) box(-37.6, -35.4, v - 0.25, v + 0.25, 11.8, 13.85, concrete);
for (const u of [-29, -22, -15]) box(u - 0.25, u + 0.25, 32.4, 34.4, 9.9, 13.85, concrete);
box(-35.2, -29, -32.4, 12, 13.1, T15, concrete); box(-29, 4.2, -32.4, -27, 13.1, T15, concrete); box(3, 4.6, -27, -5.5, 13.1, T15, concrete); box(-29, 4.6, -5.5, 12, 13.1, T15, concrete);
box(-29, 3, -27, -5.5, 12, 13.2, gravel);
flat(-38.9, 1, 12, 35.4, T15); flat(-3.8, 43, 35.4, 56, T15); flat(1, 43, 9.5, 35.4, T15);
box(4.6, 70.8, -32.4, -14.6, 13.7, T15, concrete); box(25.8, 70.8, -14.6, 49.6, 13.8, T15 - 0.05, concrete); box(4.6, 12.3, -14.6, 9.5, 13.7, T15, concrete); box(12.3, 25.8, -1, 9.5, 13.7, T15, concrete);
edge([[43, 49.6], [43, 56], [-3.8, 56], [-3.8, 35.4], [-38.9, 35.4], [-38.9, 12], [-35.2, 12], [-35.2, -32.4], [70.8, -32.4], [70.8, 49.6], [43, 49.6]], T15);
for (const [a, b, c, d] of [[-35.4, -29.3, 14.6, 32.3], [-12.5, -6.3, 21.8, 32.3]]) box(a, b, c, d, T15, 15.4, { ...concrete, roofColor: PLANTS });
for (const [a, b, c, d] of [[-27, -14.8, 29.3, 32.4], [-27, -14.8, 21.5, 23.2], [-27, -23.4, 23.2, 27.8], [-17.8, -14.8, 23.2, 27.8]]) box(a, b, c, d, T15, 15.4, { ...concrete, roofColor: "#7d7a45" });
box(-23.4, -17.8, 23.2, 29.3, T15, 15.12, { ...concrete, roofColor: "#c9bda6" });
// The curved stair on the bridge side, and a square shaft.
const arc = (u, v, r, from, to, low, high, n = 8) => { for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, at = (g, q) => [u + q * Math.cos((g * Math.PI) / 180), v + q * Math.sin((g * Math.PI) / 180)]; poly([at(a, r), at(b, r), at(b, r - 0.3), at(a, r - 0.3)], low, high, concrete); } };
arc(-40.9, 7.6, 2, 90, 270, 9.9, 13.4); box(-40.9, -35.2, 5.6, 5.9, 11, 13.6, concrete); box(-40.9, -35.2, 9.3, 9.6, 11, 15.4, concrete);
for (let i = 0; i < 8; i++) box(-40.9 + i * 0.71, -40.2 + i * 0.71, 5.9, 9.3, 9.9, 11.4 + i * 0.48, concrete);
box(-32.2, -28.2, -1, 2.8, T15, 18.4, concrete); edge([[-32.2, -1], [-28.2, -1], [-28.2, 2.8], [-32.2, 2.8]], 18.4, { closed: true, over: 1.2, under: 0.1 });

// --- The Lyttelton: its low roof and its plain fly tower.
box(-27.4, -0.8, -5.5, 19.8, T15 - 0.2, 15.9, concrete);
hipped([[-25.6, -5.4], [-0.9, -5.4], [-0.9, 18.4], [-25.6, 18.4]], [[[0, -1], -18.4, 16.55, 0.155], [[1, 0], -25.6, 16.6, 0.55], [[-1, 0], 0.9, 16.6, 0.55]], 15.8, lead);
box(-24.5, -1.6, -22.4, 0.1, 13.2, 31.1, gravel); box(-24.1, -2, -22, -18.7, 31.1, 33.7, { ...concrete, roofColor: "#9b9a98" });
edge([[-24.5, -22.4], [-1.6, -22.4], [-1.6, 0.1], [-24.5, 0.1]], 31.1, { closed: true, over: 2.7, under: 0.1 });
box(-15.2, -13, -3.6, -0.4, 31.1, 33.2, concrete); box(-5, -2, -4.6, -0.3, 31.1, 33.6, concrete);
for (let u = -22.5; u < -2.5; u += 2.2) box(u, u + 0.2, -18.7, -16, 33.1, 33.35, { ...concrete, wall: "#8d8b86", roofColor: "#8d8b86" });

// --- The next terrace up runs only along the bridge side and around the back.
const T18 = 18.1;
box(-0.2, 0.9, 9.5, 26, 16.8, T18, concrete); edge([[1, 26], [-1.3, 26], [-1.3, 9.5]], T18);
flat(26.3, 43, 49, 53.8, T18); edge([[43, 53.8], [26.3, 53.8], [26.3, 50]], T18);
edge([[4.6, 9.5], [4.6, -30.9], [69.7, -30.9], [69.7, 48.6], [43, 48.6]], T18);
box(6, 68.4, -29.4, -14.6, T15, 20, glass); box(26.5, 68.4, -14.6, 46.8, T15, 20, glass); box(6, 11.5, -14.6, 9.5, T15, 20, glass); box(11.5, 26.5, -0.3, 9.5, T15, 20, glass);
for (const [r, z] of [[[[69.7, -30.9], [69.7, 48.6]], T18]]) for (let v = r[0][1] + 3; v < r[1][1]; v += 3.75) for (const low of [15.6, 18.7]) box(68.3, 69, v - 0.15, v + 0.15, low, low + 1.35, concrete);
for (let u = 8; u < 68; u += 3.75) for (const low of [15.6, 18.7]) box(u - 0.15, u + 0.15, -30.1, -29.3, low, low + 1.35, concrete);
// The courtyard in the middle.
box(12.3, 14.2, -14.6, -0.9, 0, T15, { ...concrete, windows: "bands" }); box(24.3, 25.9, -14.6, -0.9, 0, T15, { ...concrete, windows: "bands" }); box(14.2, 24.3, -14.6, -12.4, 0, T15, { ...concrete, windows: "bands" }); box(14.2, 24.3, -2.5, -0.9, 0, T15, { ...concrete, windows: "bands" });

// --- The main terrace and roof, around the Olivier.
const T21 = 21.05;
box(5.7, 68.6, -29.7, -14.6, 19.95, T21, gravel); box(26, 68.6, -14.6, 47.4, 19.95, T21, { ...gravel, roofColor: PAVING }); box(5.7, 12.3, -14.6, 9.5, 19.95, T21, gravel); box(12.3, 26, -0.9, 9.5, 19.95, T21, gravel); box(0.3, 43, 9.5, 52.3, 19.95, T21, concrete);
box(26.1, 62, -29.6, -9.8, T21, 21.1, gravel);
edge([[43, 47.4], [43, 52.3], [0.3, 52.3], [0.3, 9.5], [5.7, 9.5], [5.7, -29.7], [68.6, -29.7], [68.6, 47.4], [43, 47.4]], T21, { over: 0.4 });
edge([[12.3, -0.9], [26, -0.9], [26, -14.6], [12.3, -14.6]], T21, { closed: true, over: 0.2 });
// Foyer glass between piers that stand cornerwise, under the towers.
poly([[4.4, 9.5], [4.4, 45.5], [7.2, 48.3], [43, 48.3], [43, 9.5]], T15, 20, glass);
for (const [u, v] of [[10.9, 48.4], [15.4, 48.4], [21.5, 48.4], [3.9, 41.3], [3.9, 36.8], [3.9, 30.6]]) diamond(u, v, 3, T15, 20, concrete);
for (const u of [28.5, 35, 41.5]) box(u - 0.3, u + 0.3, 48.2, 51, T15, 20, concrete);
for (const v of [12, 18, 24]) box(1.6, 4.5, v - 0.3, v + 0.3, T15, 20, concrete);
for (const [u, v] of [[0.5, 49.5], [8, 52.5], [15.5, 52.5], [23, 52.5], [30.5, 52.5], [38, 52.5]]) diamond(u, v, 1.6, 0, 13.85, concrete);

// --- The Olivier: a band with two pairs of towers at its corner, then two steps up to its roof.
const T24 = 24.3;
poly([[3.4, 9.5], [3.4, 44.6], [8.2, 49.4], [43, 49.4], [43, 9.5]], T21, 23.4, glass);
poly([[2, 9.6], [7.4, 9.6], [7.4, 33.4], [18.6, 45.2], [43, 45.2], [43, 50.4], [2, 50.4]], 23.2, T24, { ...concrete, roofColor: "#b3aa9b" });
edge([[43, 45.2], [43, 50.4], [2, 50.4], [2, 9.6], [7.4, 9.6]], T24, { over: 0.35, under: 1.6 });
for (const [a, b] of [[[11, 48.9], [15.4, 48.9]], [[3.7, 41.2], [3.7, 36.8]]]) {
  for (const [u, v] of [a, b]) { diamond(u, v, 2.45, 20, 30.5, concrete); edge([[u + 2.45, v], [u, v + 2.45], [u - 2.45, v], [u, v - 2.45]], 30.5, { closed: true, over: 0.4, under: 0.1 }); }
  const [u, v] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = u > 8 ? [2.2, 1.1] : [1.1, 2.2];
  box(u - k[0], u + k[0], v - k[1], v + k[1], 20, 28.6, concrete);
}
box(27.6, 41, 49, 49.6, 24.9, 27.4, dark);
const T27 = 27.1;
poly([[7.4, 2], [27, 2], [27, -9.7], [48, -9.7], [48, 25.8], [50.4, 25.8], [50.4, 45.3], [18.6, 45.3], [7.4, 33.5]], T21 - 0.5, T27, concrete);
box(48, 62.3, -9.7, 25.8, T21 - 0.5, 27.3, concrete); box(50.4, 56, 25.8, 31.6, T21, 24.9, concrete); box(56, 64, 27, 32.4, T21, 24.4, concrete); box(50.4, 53.6, 31.6, 42.6, T21, 24.7, concrete);
const BOWL = [[9.8, 8.4], [13.6, 4.7], [48, 4.7], [48, 40], [45.4, 42.7], [25.4, 42.7], [9.8, 27.3]], R = Math.SQRT1_2;
poly(BOWL, T27, 29.45, concrete);
hipped(BOWL, [[[1, 0], 9.8, 29.55, 0.235], [[0, 1], 4.7, 29.55, 0.235], [[0, -1], -42.7, 29.55, 0.225], [[-1, 0], -48, 29.55, 0.23], [[R, -R], (9.8 - 27.35) * R, 29.55, 0.235], [[-R, R], -(28 - 4.7) * R - 0.4, 29.55, 0.22]], 29.4, { ...lead, wall: SHADE });

// The Olivier's fly tower, set cornerwise, with a sunken roof in front of the raised back.
const FLY = [[29.5, -0.9], [47, -0.9], [53.1, 5], [53.1, 23.1], [47.3, 23.1], [47.3, 19.3], [36.8, 19.3], [33.2, 15.7], [33.2, 4.7], [29.5, 4.7]];
poly(FLY, T27 - 0.2, 43.4, { ...concrete, roofColor: "#6c6a68" });
edge(FLY, 43.4, { closed: true, over: 3.75, under: 0.1 });
poly([[41, -0.5], [46.9, -0.5], [52.7, 5.1], [52.7, 12]], 43.4, 46.5, { ...concrete, roofColor: "#6c6a68" });
box(29.9, 34.8, -0.5, 4.3, 43.4, 46.9, concrete); box(47.7, 52.7, 17.8, 22.7, 43.4, 46.9, concrete);
for (let i = 1; i < 9; i++) { const u = 40 + i * 1.35, v = -0.5 + i * 1.42; poly([[u, v], [u - 2.2, v + 2.2], [u - 2.05, v + 2.35], [u + 0.15, v + 0.15]], 46.2, 46.45, { ...concrete, wall: "#a5a39e", roofColor: "#a5a39e" }); }
// Two square vent shafts behind it, joined by a lower block.
poly([[46.6, -2], [55, -2], [55, 5.6], [53.2, 5.6], [53.2, 5]], T27, 32.2, concrete);
for (const [a, b, c, d] of [[47.6, 55.1, -9.6, -2.2], [54.9, 62.2, -2, 5.1]]) {
  box(a, b, c, d, T27 - 0.5, 34, { ...concrete, roofColor: "#5b5955" }); edge([[a, c], [b, c], [b, d], [a, d]], 34, { closed: true, over: 3.7, under: 0.1 });
  for (let k = 0; k < 6; k++) { const u = a + 0.9 + (k * (b - a - 2.2)) / 5; if (d > 0) box(u, u + 0.4, d, d + 0.06, 28.5, 32, dark); else box(u, u + 0.4, c - 0.06, c, 28.5, 32, dark); }
}

// --- On the roofs: the glass pavilion with cut corners, and the larger machines.
const cut = (u0, u1, v0, v1, c) => [[u0 + c, v0], [u1 - c, v0], [u1, v0 + c], [u1, v1 - c], [u1 - c, v1], [u0 + c, v1], [u0, v1 - c], [u0, v0 + c]];
poly(cut(54.5, 66, 33, 44, 2), T21, 24.8, { wall: "#4b6368", roofColor: SHADE, windows: "glass" }); poly(cut(54, 66.5, 32.5, 44.5, 2.2), 24.8, 26.4, { wall: "#cfc8b9", roofColor: "#d6cab0", windows: "none" });
for (const [a, b, c, d, z] of [[30.3, 33, -18, -10.5, 23.1], [38.6, 44.5, -14.4, -11.5, 23.6], [39.8, 44, -20, -16, 23.8], [46.8, 49.4, -23, -17, 23.6], [25.6, 33.9, -23.6, -20.3, 24]]) box(a, b, c, d, T21, z, { ...concrete, wall: "#a9a8a4", roofColor: "#b3b2ae" });
box(34.2, 37.6, -23.4, -20, T21, 25.9, concrete);

const building = {
  id: "r2023676", name: "National Theatre", by: "jasoncartwright",
  shapeSources: [
    "https://environment.data.gov.uk/survey",
    "https://www.openstreetmap.org/relation/2023676",
    "https://commons.wikimedia.org/wiki/File:National_Theatre_2026-07-08.jpg",
    "https://commons.wikimedia.org/wiki/File:National_Theatre,_London.jpg",
    "https://commons.wikimedia.org/wiki/File:19_4_2018_Royal_National_Theatre_axis_view.jpg",
    "https://commons.wikimedia.org/wiki/File:A_view_of_the_National_Theatre_from_the_Embankment.jpg",
    "https://commons.wikimedia.org/wiki/File:Lasdun_National_Theatre_detail_east_side.jpg",
    "https://commons.wikimedia.org/wiki/File:Lasdun_National_Theatre_detail_north_side.jpg",
  ],
  notes: "Levels, terraces and roofs come from the Environment Agency's laser scans of 2012 (0.5 m) and 12 December 2020 (1 m), under the Open Government Licence, measured from the average ground around the building. Windows, piers, struts and colors are estimated from photos, and the back is less exact. The depth of the terrace edges is a guess of about 1.8 m. Railings, signs and small roof equipment are left out. It is kept simple on purpose, because the building is recent.",
  sections,
};
const path = new URL("../../../places/gb/london/buildings/r2023676.json", import.meta.url);
writeFileSync(path, `${JSON.stringify(building, null, 1)}\n`);
console.log(`${sections.length} sections, ${Math.max(...sections.map((s) => s.top))} m`);
