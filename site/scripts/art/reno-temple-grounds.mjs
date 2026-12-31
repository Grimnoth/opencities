// The grounds of the Reno Nevada Temple: the entrance court with its granite planters and two flights of stairs, the garden walks with their round beds, the iron fence with rings between granite piers, the walls that hold the hill, and the parking.
// Walks, lawns, beds, stairs and drives have their outlines from OpenStreetMap. The land, the piers, the fence's line, the walls and the light masts come from the public domain USGS 3DEP laser scan of 2017. The stairs and drives are drawn here, and the rest is in reno-temple-grounds.json.
// The piers, fence, gates, lanterns, planters and planting follow the photos on Wikimedia Commons that SOURCES.md lists. Which spaces are taken and where each plant stands is typical, not recorded.
//   node site/scripts/art/reno-temple-grounds.mjs OUT.glb   Once it is on the map, run reno-floors.mjs, so that people walk on its terraces.
import { readFileSync } from "node:fs";
import { RENO, lift, terraces } from "./reno.mjs";
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/reno-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("./reno-temple-grounds.json", import.meta.url), "utf8")), k = grounds(...RENO, { land: terraces(plan) }), g = k.ground, UP = lift();
const LAWN = "lawn #628744", LAWN2 = "lawn #6a8f4a", WALK = "concrete #cfcbc2", JOINT = "concrete #aba79e", ASPHALT = "dull #57585a", PALE = "concrete #cdcac0", CURB = "concrete #c9c5bb", RED = "paint #b23a38", STONE = "ashlar #c3c2bf", CAP = "stone #b5b0a6", BASE = "stone #b9b5ab", GRANITE = "stone #cccbc8", SEAM = "stone #a19f9b", IRON = "metal #1f2021", STEEL = "metal #6d6a64", BRONZE = "metal #3b332c", ROCK = "dull #a3937c", BARK = "dull #6f5442", BLOCK = "concrete #b3a48d", BLOCKCAP = "concrete #c1b39c", LINE = "paint #ecebe5";
const GREEN = ["planting #4c6b3a", "planting #587842", "planting #3f5f36", "planting #688248"], PINE = ["planting #3a5636", "planting #44623c"], RUST = ["planting #8a5a45", "planting #96694c", "planting #7f6a45"], SAGE = ["planting #8b9a78", "planting #788a68"], TAN = ["planting #c0a567", "planting #ad9458"], HEATH = ["planting #8a5a86", "planting #75507f"], ROSES = ["planting #b8263b", "planting #c93a4a"], SUN = ["planting #dcb53a", "planting #e6c85a"];
const area = (r) => abs(r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, mid = (r) => [0, 1].map((j) => r.reduce((t, p) => t + p[j], 0) / r.length);
/** How far a spot lies from the edge of an outline. */
const depth = (q, ring) => min(...ring.map((a, i) => { const b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l / l)); return hypot(a[0] + (b[0] - a[0]) * t - q[0], a[1] + (b[1] - a[1]) * t - q[1]); }));

// ---- Plants ----
/** Calls `f(spot, a number from 0 to 1)` for spots spread over an outline, `edge` meters inside it. */
function spread(ring, step, edge, f) { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = 0; for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + (i++ % 2 ? step : step / 2); y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * step * 0.5, y + (roll(y * 5 + x) - 0.5) * step * 0.5]; if (inside(q, ring) && depth(q, ring) > edge) f(q, roll(x * 3.3 + y * 11.7)); } }
const at = (list, r) => list[floor(r * 997) % list.length];
/** A clump of tall grass with pale plumes. */
function plume(x, y, high = 1.3, z = g(x, y)) { for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + roll(x + i), r = 0.22 + 0.4 * roll(y * 3 + i), h = high * (0.72 + 0.35 * roll(x * 5 + i)), d = [cos(a), sin(a)], p = (t, w) => [x + d[0] * r * t - d[1] * w, y + d[1] * r * t + d[0] * w, z + h * (t < 0.6 ? t * 1.4 : 0.84 + (t - 0.6) * 0.4)], m = i % 3 ? TAN[1] : "planting #8d9a57"; k.tri(m, p(0, -0.06), p(0, 0.06), p(0.6, 0.03)); k.tri(m, p(0, 0.06), p(0, -0.06), p(0.6, 0.03)); const [b, c, e] = [p(0.6, 0), p(0.85, 0), p(1, 0)]; k.skin(TAN[0], [[gon(b[0], b[1], 0.025, 4), b[2] - 0.05], [gon(c[0], c[1], 0.055, 4), c[2]], [gon(e[0], e[1], 0.01, 4), e[2] + 0.14]], { cap: false }); } }
/** A low tuft of leaves with a handful of small flowers over it. */
function tuft(x, y, colors, z = g(x, y), r = 0.26, h = 0.34) {
  const t = roll(x * 3 + y) * 6, c = at(colors, roll(x + y * 7)); for (let i = 0; i < 5; i++) { const a = t + (i / 5) * TAU, d = [cos(a), sin(a)], p = (q, v, e) => [x + d[0] * r * q - d[1] * v, y + d[1] * r * q + d[0] * v, z + e], A = p(0.05, -0.04, 0), B = p(0.05, 0.04, 0), C = p(1.15, 0.03, h * 0.62), E = p(0.6, -0.09, h * 0.6); k.quad(GREEN[i % 4], A, B, C, E); k.quad(GREEN[i % 4], E, C, B, A); }
  for (let i = 0; i < 6; i++) { const a = t + i * 2.4, q = i ? r * (0.45 + 0.45 * roll(i + x)) : 0, X = x + q * cos(a), Y = y + q * sin(a), Z = z + h * (0.72 + 0.34 * roll(i * 3 + y)), R = 0.062 + 0.025 * roll(i + y), P = (e) => [X + R * cos(e), Y + R * sin(e), Z]; for (let j = 0; j < 4; j++) { const e = t + (j / 4) * TAU; k.tri(c, P(e), P(e + TAU / 4), [X, Y, Z + R * 0.9]); k.tri(c, P(e + TAU / 4), P(e), [X, Y, Z - R * 0.5]); } }
}
/** A shrub: a loose core with leafy twigs that stick out of it on all sides. Far from the walks it is only the core. */
function shrub(x, y, r, h, m, z = g(x, y)) {
  const close = x > -62 && x < 24 && y > -41 && y < 38; k.bush(x, y, r * (close ? 0.8 : 1), h * (close ? 0.86 : 1), m, { sides: close ? 7 : 6, rings: 3, z }); if (!close) return;
  const n = 15, tone = (i) => { const c = parseInt(m.slice(-6), 16), f = 0.86 + 0.34 * roll(i * 3 + x), p = [16, 8, 0].map((b) => min(255, Math.round((((c >> b) & 255) * f) / 12) * 12)); return `planting #${p.map((v) => v.toString(16).padStart(2, "0")).join("")}`; };
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + roll(x + y) * 6, up = 0.12 + 0.88 * ((i + 0.5) / n), c = Math.sqrt(max(0, 1 - (up * 0.92) ** 2)), d = [cos(a) * c, sin(a) * c], w = 0.13 + 0.07 * roll(i + y), t = 1.02 + 0.26 * roll(i * 5 + x), P = (q, v, e) => [x + d[0] * r * q - sin(a) * v, y + d[1] * r * q + cos(a) * v, z + h * (up * q * 0.92 + e)], A = P(0.62, -w, 0.02), B = P(0.62, w, 0.02), C = P(t, w * 0.35, 0.05), E = P(t, -w * 0.35, 0.1); const M = tone(i % 4); k.quad(M, A, B, C, E); k.quad(M, E, C, B, A); }
}
/** A mixed bed in river stones, as along the fence: round shrubs, some with dark red leaves, and clumps of grass. */
function mixed(ring, { step = 1.35, edge = 0.42, soil = ROCK, tall = 1, grass = 0.1, kinds = [GREEN, SAGE, GREEN, RUST, GREEN], h = 0.09 } = {}) { k.area(soil, ring, h, { cell: 2 }); spread(ring, step, edge, ([x, y], r) => { if (r < grass) return plume(x, y, 1.05 * tall + 0.3 * r); const c = at(kinds, r * 3.7), s = 0.75 + 0.5 * roll(x * 9 + y); shrub(x, y, 0.42 * s * (step / 1.25), 0.62 * s * tall, at(c, r)); }); }
/** Round stones on the ground of a bed that people see up close. */
function pebbles(ring, step = 0.42, h = 0.08) { spread(ring, step, 0.12, ([x, y], r) => { if (r > 0.62) return; const s = 0.07 + 0.08 * r, z = g(x, y) + h; k.skin(["stone #b5a68e", "stone #9b8f7f", "stone #c9beaa", "stone #8d7a66"][floor(r * 40) % 4], [[gon(x, y, s, 5, r * 300), z], [gon(x, y, s * 0.75, 5, r * 300), z + s * 0.6], [gon(x, y, 0.01, 5), z + s * 0.72]], { cap: false }); }); }

// ---- The land: lawn, then the walks and beds that lie in it ----
for (const strip of [[[-15, 23.6], [21.4, 23.6], [21.4, 36], [-15, 36]], [[-13.5, -37.5], [21.3, -37.5], [21.3, -25.4], [-13.5, -25.4]], [[13.2, -25.4], [21.4, -25.4], [21.4, 23.6], [13.2, 23.6]]]) k.area(LAWN, strip, 0.035, { cell: 3 });
for (const strip of [[[-38.4, -39], [-14, -39], [-14, -24], [-29, -24], [-36, -26]], [[-41, 19], [-34.6, 3.4], [-29.6, 7], [-20, 9], [-20, 31], [-34, 25.4]]]) k.area(LAWN, strip, 0.02, { cell: 3 });
for (const l of plan.lawns) if (mid(l.ring)[0] < -48) k.curb([...l.ring, l.ring[0]], { m: CURB, h: 0.2, thick: 0.18 }); for (const l of plan.lawns) k.area((x, y) => (floor((x + y * 0.4) / 2.2) & 1 ? LAWN : LAWN2), l.ring, 0.075, { cell: 2 });
const ISLAND = [[-63.6, -5.2], [-61.5, -4.5], [-46, -4.4], [-43.6, -5.6], [-42.6, -8.9], [-43.6, -12.2], [-46, -13.4], [-61.5, -13.6], [-63.6, -12.6]];
k.area((x, y) => (floor(y / 2.2) & 1 ? LAWN : LAWN2), ISLAND, 0.13, { cell: 2 });

// ---- Drives and parking ----
const N = [0.9195, 0.3931], D = [0.3931, -0.9195], lot = (n, t) => [N[0] * n + D[0] * t, N[1] * n + D[1] * t];
const NORTH = [lot(-50.2, -40.5), lot(-4.6, -44), lot(-4.6, -92), lot(-9, -99), lot(-20, -105), lot(-38, -108), lot(-46.5, -106.5), lot(-50.2, -101)];
k.area(ASPHALT, NORTH, 0.07, { cell: 4 }); k.area(ASPHALT, plan.lot, 0.07, { cell: 4 });
const SOUTH = [[-26.6, -45], [15.4, -44.6], [15.6, -49.4], [19.8, -51.6], [22.8, -55.4], [23, -72.5], [20.8, -78.2], [15.4, -81.6], [15.4, -86.6], [-21, -86.8], [-27.2, -85.6], [-25.2, -81.4], [-28.4, -78.6], [-30.6, -74], [-30.7, -61], [-32.4, -58.2], [-36, -55], [-32, -48.6]];
k.area(PALE, SOUTH, 0.09, { cell: 4 }); for (let x = -28; x < 22; x += 5) k.walk([[x, -86], [x, x < -26 ? -76 : -46]].map(([a, b]) => [a, b]), 0.03, { m: JOINT, h: 0.1, every: 0 });
const MAIN = smooth([[-55.2, 24.1], [-49.1, 26.8], [-45.8, 19.1], [-41.1, 8.1], [-39.7, 3.7], [-38.9, -1], [-38.6, -7.3], [-39, -13.7], [-39.7, -18], [-40.8, -23], [-42.6, -31], [-43, -36.3], [-42.4, -39.5], [-41.4, -42.5], [-39.8, -45.3], [-37.8, -47.8], [-35.4, -50], [-32, -52.4]].slice(1), 2);
k.walk([[-51.5, 32.4], ...MAIN.filter(([, y]) => y > -19.5)], 8.4, { m: ASPHALT, h: 0.075, every: 0 }); k.walk(MAIN.filter(([, y]) => y < -18), 8.4, { m: PALE, h: 0.085, joint: JOINT, every: 4.5 });
for (const line of [[[-75.8, -5.7], [-73.2, -3.9], [-70.4, -2.6], [-66, -1.5], [-63.3, -1.3], [-38.8, -1]], [[-75.7, -13.4], [-72.9, -15], [-70, -16], [-66.6, -16.7], [-63.1, -16.9], [-39.6, -16.6]]]) k.walk(line, 6, { m: ASPHALT, h: 0.08, every: 0 });
k.walk(smooth([[-51, 84.6], [-43.5, 87.8], [-38.8, 88.6], [-34.1, 87.3], [-23.7, 80.7], [-19.9, 76.8], [-14, 65]], 3), 6.5, { m: ASPHALT, h: 0.07, every: 0 });
/** An arrow on a drive. */
function arrow(x, y, turn) { const a = (turn * PI) / 180, p = (u, v) => { const q = [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; return [...q, g(...q) + 0.135]; }; k.quad(LINE, p(-1.4, -0.09), p(0.3, -0.09), p(0.3, 0.09), p(-1.4, 0.09)); k.tri(LINE, p(0.3, -0.38), p(1.3, 0), p(0.3, 0.38)); }
arrow(-56, -1.2, 180); arrow(-52, -16.7, 0); arrow(-38.7, -8, 90); arrow(-40.6, 8, 112); arrow(-36.9, 4, -76);
// The paving between the drives, up to the curbs.
k.area(ASPHALT, [[-56.4, 21.6], [-49.8, 28.6], [-42.4, 26.6], [-42.4, 18.4], [-39.2, 12.6], [-34.4, 1], [-33.4, -5], [-33.4, -12], [-34, -17.8], [-64.5, -20.2], [-68, -17], [-68, -1.2], [-64, 1.8], [-46, 1.6], [-47.6, 6.6], [-49.6, 9.8], [-52.8, 16.8]], 0.072, { cell: 3 }); k.area(PALE, [[-34, -17.8], [-46, -18.6], [-47, -24], [-48, -33], [-47, -41], [-43, -48], [-32, -57], [-26, -46], [-33, -43.6], [-37.6, -37], [-39.2, -30], [-36.4, -23.6]], 0.082, { cell: 3 });
// The curbs: red along the front walk, where no car may stop.
const FRONT = smooth([[-42.9, 18.6], [-39.9, 13.4], [-35.4, 3.2], [-34.3, -0.3], [-33.5, -3.1], [-33.1, -6.5], [-33.1, -9.9], [-33.4, -13.5], [-33.9, -16.7], [-34.8, -20.2], [-36.2, -23.8]], 1.6);
k.curb(FRONT, { m: RED, h: 0.2, thick: 0.17 }); k.curb(gon(-38.2, 21.05, 4.35, 30).filter(([x, y]) => x < -37 && y < 24.6 && x + y * 0.4 < -31), { m: RED, h: 0.2, thick: 0.17 });
k.curb([...ISLAND, ISLAND[0]], { m: CURB, h: 0.24, thick: 0.3 });
const stall = (a, b, off, o = {}) => k.bays([a, b], off, { step: 2.72, deep: 5.3, full: 0.4, h: 0.1, ...o });
stall(lot(-41.4, -48), lot(-41.4, -101), 3.6, { seed: 3, full: 0.45 }); stall(lot(-41.4, -48), lot(-41.4, -97), -3.6, { seed: 5, full: 0.4 }); stall(lot(-13.6, -46), lot(-13.6, -97), 3.6, { seed: 8, full: 0.42 }); stall(lot(-13.6, -46), lot(-13.6, -92), -3.6, { seed: 11, full: 0.3 });
stall([-25.8, -53.6], [15.2, -53.2], 3.4, { seed: 2, full: 0.5 }); stall([-19.4, -54.3], [12.6, -54], -3.2, { seed: 4, full: 0.42 }); stall([-19.4, -74.8], [12.6, -74.4], 3.2, { seed: 6, full: 0.3 }); stall([-20.8, -77.4], [15, -77.2], -3.6, { seed: 7, full: 0.3 });
{ const a = [-22.7, 73.6], b = [-14.6, 54.6]; stall(b, a, -0.4, { seed: 9, full: 0.2, deep: 5 }); stall([2.6, 46.6], [-8.4, 72.2], 0.6, { seed: 12, full: 0.2, deep: 5 }); }

// ---- Beds ----
const PLANTERS = ["71", "72", "73", "74", "76", "77", "78", "79"].map((n) => `w12745613${n}`), ROUND = ["w1274561359", "w1274561360", "w1274561387", "w1274561451", "w1274561455", "w1274561456"], SIGN = plan.beds.find((b) => { const [x, y] = mid(b.ring); return x < -53 && x > -61 && abs(y + 9) < 3; })?.id, RING = plan.beds.find((b) => { const [x, y] = mid(b.ring); return hypot(x + 46.2, y + 8.9) < 1.5; })?.id;
const HOUSE = ["w1274561364", "w1274561365"], EDGEBED = "w1274561427";
for (const b of plan.beds) {
  if (PLANTERS.includes(b.id) || b.id === SIGN) continue; const r = b.ring, a = area(r);
  if (ROUND.includes(b.id) || b.id === RING) { const [x, y] = mid(r), R = Math.sqrt(a / PI); k.area(BARK, gon(x, y, R + 0.05, 28), 0.12, { cell: 2 }); k.curb([...gon(x, y, R + 0.08, 28), gon(x, y, R + 0.08, 28)[0]], { m: CURB, h: 0.24, thick: 0.16 }); const n = R > 2 ? 11 : 9; for (let i = 0; i < n; i++) { const t = (i / n) * TAU, q = [x + (R - 0.55) * cos(t), y + (R - 0.55) * sin(t)]; i % 3 === 2 ? plume(...q, 0.95) : shrub(...q, 0.48, 0.55 + 0.2 * roll(i + x), at(i % 3 ? GREEN : RUST, roll(i * 3 + y))); } for (let i = 0; i < 14; i++) { const t = roll(i * 7 + x) * TAU, q = R * 0.62 * Math.sqrt(roll(i * 3 + y)); tuft(x + q * cos(t), y + q * sin(t), i % 2 ? SUN : HEATH); } if (b.id === RING) k.cone(x, y, 0.72, 4.2, PINE[0], { column: true }); continue; }
  if (HOUSE.includes(b.id)) { mixed(r, { step: 1.28, edge: 0.55, soil: BARK, grass: 0.05, tall: 1.1, kinds: [GREEN, PINE, GREEN, RUST, GREEN, SAGE, HEATH] }); continue; }
  if (b.id === EDGEBED) { mixed(r, { step: 1.5, edge: 0.3, grass: 0.3, tall: 1.1, kinds: [GREEN, RUST, SAGE] }); k.curb([...r, r[0]], { m: CURB, h: 0.2, thick: 0.16 }); continue; }
  if (a > 60 && mid(r)[0] < -40 && mid(r)[1] > 20) { mixed(r, { step: 1.6, edge: 0.4, grass: 0.35 }); continue; }
  mixed(r, { step: 1.25, edge: 0.35, grass: 0.16 }); if (mid(r)[1] > -45 && mid(r)[1] < 45) { pebbles(r, 0.6); k.curb([...r, r[0]], { m: "concrete #b88f7d", h: 0.15, thick: 0.13 }); }
}

// The gravel strip with low shrubs between the fence and the lower parking.
mixed([[-25.6, -36.4], [-22.4, -36.2], [-18.4, -39], [-12.6, -40], [0.2, -40.1], [0.2, -42.3], [-26.4, -42.7], [-31.6, -41.6], [-34, -39.6], [-29, -38.8]], { step: 1.7, edge: 0.4, grass: 0.22 }); mixed([[3.1, -40.1], [12.2, -39.1], [17, -38], [21.4, -34.4], [24.4, -36.6], [19.6, -42], [15.4, -42.6], [3.1, -42.3]], { step: 1.7, edge: 0.4, grass: 0.22 });

// The island before the name stone: flowers and roses to the west, clumps of grass at both ends and evergreens behind.
{
  const r = [[-60.8, -11.5], [-60.8, -6.1], [-53.2, -6.1], [-53.2, -11.5]]; k.area(BARK, r, 0.15, { cell: 2 }); k.curb([...r, r[0]], { m: CURB, h: 0.25, thick: 0.2 }); pebbles([[-59.4, -11.3], [-59.4, -6.3], [-57.6, -6.3], [-57.6, -11.3]], 0.3);
  spread([[-60.7, -11.4], [-60.7, -6.2], [-58.9, -6.2], [-58.9, -11.4]], 0.42, 0.12, ([x, y], v) => tuft(x, y, v < 0.45 ? HEATH : v < 0.8 ? ["planting #efe6e8"] : SUN, g(x, y) + 0.13, 0.2, 0.3));
  for (let i = 0; i < 9; i++) shrub(-57.2 + 0.2 * roll(i), -11 + i * 0.56, 0.4, 0.46 + 0.08 * roll(i * 3), at(GREEN, roll(i * 5))); for (let i = 0; i < 6; i++) { const [x, y] = [-58.3 + 0.2 * roll(i), -10.8 + i * 0.86]; shrub(x, y, 0.32, 0.36, GREEN[2]); for (let j = 0; j < 7; j++) { const a = roll(i * 7 + j) * TAU, q = 0.26 * roll(j * 3 + i), z = g(x, y) + 0.34 + 0.1 * roll(j + i); k.skin(at(ROSES, roll(j + i)), [[gon(x + q * cos(a), y + q * sin(a), 0.03, 5), z], [gon(x + q * cos(a), y + q * sin(a), 0.085, 5), z + 0.07], [gon(x + q * cos(a), y + q * sin(a), 0.03, 5), z + 0.12]]); } }
  for (const y of [-11.1, -6.5]) for (const x of [-56.3, -55.4, -54.6]) plume(x, y + 0.2 * roll(x), 1.5); for (let i = 0; i < 7; i++) shrub(-54.2, -10.9 + i * 0.72, 0.45, 0.7, at(PINE, roll(i)));
}

// ---- Walks, with the round places in them ----
for (const [x, y, R0, R1] of [[-38.2, 21.05, 2.4, 4.3], [-33.8, -29.05, 2.4, 4.1], [-46.2, -8.9, 1.95, 3.6], [-44.7, 35.9, 2.4, 4], [-64.4, 81.2, 2.4, 4], [-0.35, 31.45, 1.95, 3.5], [0.65, -33, 1.35, 3.35]]) { const o = gon(x, y, R1, 40), i = gon(x, y, R0, 40); for (let j = 0; j < 40; j++) k.area(WALK, [o[j], o[(j + 1) % 40], i[(j + 1) % 40], i[j]], 0.155, { cell: 3 }); for (let j = 0; j < 12; j++) { const t = (j / 12) * TAU, p = (r, w) => { const q = [x + r * cos(t) - w * sin(t), y + r * sin(t) + w * cos(t)]; return [...q, g(...q) + 0.167]; }; k.quad(JOINT, p(R0, -0.018), p(R1, -0.018), p(R1, 0.018), p(R0, 0.018)); } }
const round = [[-38.2, 21.05, 3.6], [-33.8, -29.05, 3.4], [-46.2, -8.9, 3], [-44.7, 35.9, 3.3], [-64.4, 81.2, 3.3], [-0.35, 31.45, 2.9], [0.65, -33, 2.8]], COURT = ([x, y]) => x > -29.5 && x < -13.5 && y > -21.5 && y < 6.2;
for (const w of plan.walks) {
  const c = mid(w.line); if (round.some(([x, y, r]) => hypot(c[0] - x, c[1] - y) < 0.8) || w.line.every(COURT)) continue; if (w.line.every(([x]) => x < -69)) continue;
  const wide = w.id === "w1274561418" ? 2.3 : w.id === "w1274561382" || w.id === "w1274561423" || w.id === "w1274561392" ? 1.65 : 1.9; k.walk(w.line.length > 5 ? smooth(w.line, 1.5) : w.line, wide, { m: WALK, h: 0.13, joint: JOINT, every: 1.6 });
}
k.area(WALK, [[16, -12], [21.2, -11.9], [22.6, -10.5], [23.4, -8.9], [23.6, -7.2], [23.2, -5.3], [22.3, -3.7], [21, -2.7], [16, -2.7]], 0.128, { cell: 2 });

// ---- The entrance court: a lower plaza, two flights of stairs, and the terrace before the doors ----
const LOWER = -0.92 + UP, TERRACE = 0.02 + UP, flat = (m, ring, z, o = {}) => k.area(m, ring, 0, { level: () => z, cell: 3, ...o });
const PLAZA = [[-31.8, -1.9], [-29.6, -2], [-29, -3.8], [-29.9, -6.2], [-30.2, -8.4], [-29.9, -10.6], [-29, -13], [-29.6, -14.8], [-31.8, -14.9], [-31.8, -18.5], [-27.9, -18.5], [-27.9, -21.7], [-19.4, -21.7], [-19.4, 6.1], [-27.9, 6.1], [-29.4, 7.6], [-30.2, 7.2], [-28, 1.7], [-31.8, 1.7]];
flat(WALK, [[-33.4, 3], [-32.4, -4], [-32.2, -12], [-33.6, -19], [-28, -21.7], [-19.4, -21.7], [-19.4, 6.1], [-29, 7.4]], LOWER - 0.03); flat(WALK, PLAZA, LOWER); for (let y = -20; y < 6; y += 1.85) k.quad(JOINT, [-28.2, y - 0.018, LOWER + 0.012], [-19.5, y - 0.018, LOWER + 0.012], [-19.5, y + 0.018, LOWER + 0.012], [-28.2, y + 0.018, LOWER + 0.012]); for (let x = -27.6; x < -20; x += 1.85) k.quad(JOINT, [x - 0.018, -21.6, LOWER + 0.012], [x + 0.018, -21.6, LOWER + 0.012], [x + 0.018, 6, LOWER + 0.012], [x - 0.018, 6, LOWER + 0.012]);
const DECK = [[-17.4, -21.6], [-13.8, -21.6], [-13.8, -14.2], [-13, -14.2], [-13, -11.9], [-11, -11.9], [-11, -3.6], [-13.4, -3.6], [-13.4, -2.5], [-14.1, -2.5], [-14.1, 2.1], [-14.5, 2.1], [-14.5, 6.3], [-17.4, 6.3], [-17.4, -4.9], [-20.2, -4.9], [-20.2, -5.9], [-21.2, -6.6], [-21.9, -7.6], [-22, -8.6], [-21.4, -10], [-20.2, -10.8], [-20.2, -11.9], [-17.4, -11.9]];
k.prism(WALK, [...DECK], TERRACE - 1.3, TERRACE, { cap: false }); flat(WALK, DECK, TERRACE); for (let y = -20.6; y < 6; y += 1.85) k.quad(JOINT, [-17.3, y - 0.018, TERRACE + 0.012], [-14.2, y - 0.018, TERRACE + 0.012], [-14.2, y + 0.018, TERRACE + 0.012], [-17.3, y + 0.018, TERRACE + 0.012]); k.quad(JOINT, [-15.72, -21.5, TERRACE + 0.012], [-15.68, -21.5, TERRACE + 0.012], [-15.68, 6.2, TERRACE + 0.012], [-15.72, 6.2, TERRACE + 0.012]);
/** Stairs of six steps with a rail of bronze on both sides. */
function flight(y0, y1) {
  const n = 6, x0 = -19.4, x1 = -17.4, run = (x1 - x0) / n, rise = (TERRACE - LOWER) / n; for (let i = 0; i < n; i++) { const a = x0 + i * run; k.prism("concrete #d8d3c6", [[a - 0.03, y0], [x1 + 0.02, y0], [x1 + 0.02, y1], [a - 0.03, y1]], LOWER - 0.3, LOWER + (i + 1) * rise, { base: false }); k.quad("concrete #b9b3a6", [a - 0.034, y1, LOWER + (i + 1) * rise - 0.035], [a - 0.034, y0, LOWER + (i + 1) * rise - 0.035], [a - 0.034, y0, LOWER + (i + 1) * rise - 0.012], [a - 0.034, y1, LOWER + (i + 1) * rise - 0.012]); }
  for (const y of [y0 + 0.16, (y0 + y1) / 2, y1 - 0.16]) { const p = (x, z) => [x, y, z], a = LOWER + 0.9, b = TERRACE + 0.9; k.bar(STEEL, p(x0 - 0.35, LOWER), p(x0 - 0.35, a), 0.045); k.bar(STEEL, p(x1 + 0.35, TERRACE), p(x1 + 0.35, b), 0.045); k.bar(STEEL, p((x0 + x1) / 2, LOWER + 0.3), p((x0 + x1) / 2, (a + b) / 2), 0.04); k.bar(STEEL, p(x0 - 0.65, a), p(x0 - 0.3, a), 0.05); k.bar(STEEL, p(x0 - 0.35, a), p(x1 + 0.35, b), 0.05); k.bar(STEEL, p(x1 + 0.3, b), p(x1 + 0.65, b), 0.05); k.bar(STEEL, p(x0 - 0.65, a), p(x0 - 0.65, a - 0.2), 0.045); }
}
flight(-2.85, 2.42); flight(-19.25, -13.95);
/** A raised planter of granite blocks with a flat coping. It is filled to just under its top. */
function planter(ring, top, { from = LOWER, fill = "mix", step = 0.95, soil = BARK, wall = 0.24 } = {}) {
  const r = ring.reduce((t, p, i) => { const q = ring[(i + 1) % ring.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? [...ring].reverse() : ring, inner = k.inset(r, wall), over = k.inset(r, -0.05), under = k.inset(r, wall + 0.05), H = top - 0.12;
  k.skin(STONE, [[r, from - 0.35], [r, H]], { cap: false }); k.skin(CAP, [[r, H], [over, H], [over, top - 0.015], [k.inset(r, -0.035), top], [under, top], [under, H - 0.05]], { cap: false }); k.skin(STONE, [[inner, H], [inner, top - 0.5]], { cap: false });
  for (const z of [from + (H - from) * 0.5]) if (H - from > 0.45) k.molding(SEAM, r, [[0.004, z - 0.008], [0.006, z], [0.004, z + 0.008]]);
  r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = hypot(b[0] - a[0], b[1] - a[1]), n = floor(L / 0.9); for (let j = 1; j <= n; j++) { const t = j / (n + 1), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], c = [a[0] + (b[0] - a[0]) * t + d[1] * 0.005, a[1] + (b[1] - a[1]) * t - d[0] * 0.005], q = (u, z) => [c[0] + d[0] * u, c[1] + d[1] * u, z]; k.quad(SEAM, q(-0.008, from), q(0.008, from), q(0.008, H), q(-0.008, H)); } });
  const z = top - 0.12; flat(soil, inner, z, { cell: 2 });
  spread(inner, step, 0.18, ([x, y], v) => { if (fill === "roses") { v < 0.6 ? (shrub(x, y, 0.42, 0.7 + 0.3 * v, at(GREEN, v), z - 0.03), [0, 1, 2, 3, 4].forEach((i) => { const a = roll(x + i * 3 + y) * TAU, q = 0.3 * roll(y + i); k.skin(at(ROSES, roll(i + x)), [[gon(x + q * cos(a), y + q * sin(a), 0.03, 5), z + 0.52 + 0.3 * v], [gon(x + q * cos(a), y + q * sin(a), 0.075, 5), z + 0.6 + 0.3 * v], [gon(x + q * cos(a), y + q * sin(a), 0.03, 5), z + 0.65 + 0.3 * v]]); })) : tuft(x, y, HEATH, z - 0.02); } else if (fill === "flowers") tuft(x, y, v < 0.4 ? SUN : v < 0.7 ? HEATH : ["planting #efe9dc"], z - 0.02, step * 0.44, 0.3); else v < 0.3 ? shrub(x, y, 0.36, 0.4, at(PINE, v), z - 0.03) : v < 0.6 ? shrub(x, y, 0.4, 0.5, at(RUST, v), z - 0.03) : tuft(x, y, v < 0.8 ? SUN : HEATH, z - 0.02); });
  return z;
}
// The curved planters before the terrace, one behind the other, and the wall at the terrace's edge.
planter(plan.beds.find((b) => b.id === "w1274561379").ring, -0.26 + UP, { fill: "flowers", step: 0.55 }); planter(plan.beds.find((b) => b.id === "w1274561378").ring, 0.22 + UP, { fill: "roses", step: 0.62, from: LOWER });
{ const line = [[-17.7, -4.95], [-20.35, -4.95], [-20.35, -5.9], [-21.3, -6.6], [-22, -7.6], [-22.15, -8.6], [-21.55, -10], [-20.35, -10.75], [-20.35, -11.8], [-17.7, -11.8]]; k.hold(line, TERRACE + 0.72, { m: STONE, cap: CAP, thick: 0.3, joint: SEAM, every: 0.95, deep: 0.3, foot: () => LOWER }); }
for (const id of ["72", "74"]) planter(plan.beds.find((b) => b.id === `w12745613${id}`).ring, -0.3 + UP, { fill: "mix", step: 0.72 });
for (const [id, tree] of [["71", 1], ["73", 1], ["76", 0], ["77", 0]]) { const r = plan.beds.find((b) => b.id === `w12745613${id}`).ring, z = planter(r, 0.52 + UP, { fill: "mix", step: 0.8 }), [x, y] = mid(r); if (tree) k.spruce(x, y, 2.3, 0.85, PINE[1], { z }); else weeping(x, y, z); }
/** A small weeping evergreen, as beside the porch. */
function weeping(x, y, z) { k.bar("dull #5f4a3a", [x, y, z - 0.1], [x + 0.1, y, z + 1.35], 0.09); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + roll(i) * 0.4, r = 0.35 + 0.35 * roll(i * 3 + x), t = [x + 0.1 + r * cos(a), y + r * sin(a)], h = 1.35 + 0.18 * roll(i + y), low = 0.25 + 0.5 * roll(i * 5); k.bar(PINE[i % 2], [x + 0.1, y, z + h], [...t, z + h - 0.12], 0.13, 0.09); k.skin(PINE[i % 2], [[gon(...t, 0.02, 5), z + low], [gon(...t, 0.1, 5), z + low + 0.3], [gon(...t, 0.09, 5), z + h - 0.2], [gon(...t, 0.03, 5), z + h - 0.04]]); } }
for (const [x, y] of [[-16.7, -12.4], [-16.7, -3.2], [-14.3, -20.4], [-14.9, 5.3]]) { const z = TERRACE; k.bar(BRONZE, [x, y, z], [x, y, z + 0.34], 0.05); k.box(BRONZE, x, y, 0.22, 0.34, z + 0.3, z + 0.46); k.flat("lamp #fff3da", rect(x, y, 0.16, 0.27), z + 0.465); }

// ---- The fence: black iron with a row of rings under its top rail, on a low curb, between piers of granite ----
/** A pier of granite blocks on a wider foot, with a stepped cap. On it stands a stone ball or a lantern. */
function pier(x, y, turn = 0, { lantern = false, z = g(x, y) } = {}) {
  const sq = (w) => rect(x, y, w, w, turn), W = 0.62, foot = 0.5, top = 2.05; k.skin(BASE, [[sq(W + 0.2), z - 0.5], [sq(W + 0.2), z + foot - 0.06], [sq(W + 0.12), z + foot]], { cap: true }); k.skin(GRANITE, [[sq(W), z + foot - 0.02], [sq(W), z + top]], { cap: false });
  const a = (turn * PI) / 180, side = (q) => { const t = a + (q * PI) / 2, n = [cos(t), sin(t)], d = [-n[1], n[0]]; return (u, h, o = 0.004) => [x + n[0] * (W / 2 + o) + d[0] * u, y + n[1] * (W / 2 + o) + d[1] * u, z + h]; }, rows = 5, h = (top - foot) / rows;
  for (let q = 0; q < 4; q++) { const p = side(q); for (let i = 1; i < rows; i++) k.quad(SEAM, p(-W / 2, foot + i * h - 0.007), p(W / 2, foot + i * h - 0.007), p(W / 2, foot + i * h + 0.007), p(-W / 2, foot + i * h + 0.007)); for (let i = 0; i < rows; i++) { const u = (i + q) % 2 ? 0.1 : -0.1; k.quad(SEAM, p(u - 0.007, foot + i * h), p(u + 0.007, foot + i * h), p(u + 0.007, foot + (i + 1) * h), p(u - 0.007, foot + (i + 1) * h)); } }
  k.skin(CAP, [[sq(W), z + top - 0.04], [sq(W + 0.1), z + top], [sq(W + 0.1), z + top + 0.1], [sq(W - 0.02), z + top + 0.13], [sq(W - 0.02), z + top + 0.2], [sq(W - 0.24), z + top + 0.28]]);
  const t = z + top + 0.26; if (!lantern) k.skin(CAP, Array.from({ length: 11 }, (_, i) => { const b = -PI / 2 + ((i + 0.25) / 10.5) * PI; return [gon(x, y, 0.235 * cos(b), 16), t + 0.22 + 0.235 * sin(b)]; }));
  else { const c = (r, u, n = 8) => [gon(x, y, r, n), t + u]; k.skin(IRON, [c(0.13, -0.04), c(0.13, 0.02), c(0.05, 0.06), c(0.045, 0.16), c(0.11, 0.22)]); k.skin("lamp #ffe7bd", [c(0.1, 0.22), c(0.185, 0.6)], { cap: false }); for (const [u, v] of gon(0, 0, 1, 8)) k.bar(IRON, [x + u * 0.105, y + v * 0.105, t + 0.21], [x + u * 0.195, y + v * 0.195, t + 0.61], 0.018); k.skin(IRON, [c(0.25, 0.58), c(0.26, 0.63), c(0.2, 0.7), c(0.1, 0.82), c(0.035, 0.87), c(0.035, 0.93), c(0.005, 1)], { base: true }); k.lamps.push([x, y, 2.8]); }
}
/** A ring of flat iron, seen from both sides. `p(u, h)` gives a spot on the fence. */
function ring(p, u, h, r, n = 9) { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((v) => (v / n) * TAU), q = [p(u + r * cos(a), h + r * sin(a)), p(u + r * cos(b), h + r * sin(b)), p(u + (r - 0.022) * cos(b), h + (r - 0.022) * sin(b)), p(u + (r - 0.022) * cos(a), h + (r - 0.022) * sin(a))]; k.quad(IRON, ...q); k.quad(IRON, ...q.reverse()); } }
/** One panel between two spots. `arch` lifts its top in the middle, for a gate. */
function panel(a, b, { arch = 0, half = 0, foot = 0.16, rings = true, za = g(...a), zb = g(...b), post = true } = {}) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), p = (u, h) => [a[0] + ((b[0] - a[0]) * u) / L, a[1] + ((b[1] - a[1]) * u) / L, za + ((zb - za) * u) / L + h], T = (u) => 1.72 + arch * (half ? sin(((half > 0 ? u : L - u) / L) * PI * 0.5) : sin((u / L) * PI)), many = arch ? 8 : 1; if (L < 0.3) return;
  if (post) { k.bar(IRON, p(0, -0.1), p(0, 1.86), 0.085); k.bar(IRON, p(0, 1.86), p(0, 1.9), 0.1); }
  for (let i = 0; i < many; i++) { const [u, v] = [(L * i) / many, (L * (i + 1)) / many]; k.bar(IRON, p(u, T(u)), p(v, T(v)), 0.042); k.bar(IRON, p(u, T(u) - 0.19), p(v, T(v) - 0.19), 0.03); } k.bar(IRON, p(0, foot), p(L, foot), 0.038);
  const n = max(2, Math.round(L / 0.15)); for (let i = 1; i < n; i++) { const u = (L * i) / n, q = p(u, foot), r = p(u, T(u) - (i % 2 ? 0.19 : 0.08)); k.bar(IRON, q, r, 0.019); }
  if (rings) { const m = max(1, Math.round(L / 0.19)); for (let i = 0; i < m; i++) { const u = (L * (i + 0.5)) / m; ring(p, u, T(u) - 0.095, 0.088, rings === "few" ? 6 : 9); } }
}
/** The fence along a line, in panels of about 2.4 m, on a curb of concrete. */
function fence(line, { rings = true, every = 2.4 } = {}) { k.curb(line, { m: BASE, h: 0.17, thick: 0.24 }); for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(L / every)), q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let j = 0; j < n; j++) panel(q(j / n), q((j + 1) / n), { rings }); } }
/** A gate that stands open, with an arched top. */
function gate(hinge, along, wide, swing, half) { const a = (along * PI) / 180 + (swing * PI) / 180, e = [hinge[0] + wide * cos(a), hinge[1] + wide * sin(a)], z = max(g(...hinge), LOWER) + 0.02; panel(hinge, e, { arch: 0.34, half, foot: 0.08, za: z, zb: z }); k.bar(IRON, [...e, z + 0.05], [...e, z + 1.72 + (half ? 0.34 : 0)], 0.05); }

const P = { nw: [-34.1, 24.9], a: [-28.2, 9.5], b: [-30.6, 8.3], c: [-31, 1.95], d: [-31, -2.15], e: [-31, -14.45], f: [-31, -18.75], s: [-28.8, -23.7], s2: [-21.1, -25.4], n1: [-17.2, 32.3], n2: [-14.9, 33.4], n3: [12.6, 36.9], n4: [21.6, 27.6], e1: [21.7, 0.4], e2: [21.7, -15.2], e3: [21.6, -27.6], s3: [12.2, -37.7], s4: [3.1, -38.9], s5: [-0.3, -39], s6: [-11.4, -38.8] };
fence([P.a, P.nw]); fence([P.nw, P.n1]); fence([P.b, [-30, 4.4], P.c]); fence([P.d, [-30.4, -5], [-30.4, -11.6], P.e]); fence([P.f, [-30.2, -23.4], P.s]); fence([P.s, [-26.6, -25.2], P.s2]);
fence(smooth([P.s2, [-20.9, -29], [-19.9, -33], [-17.2, -36.6], [-14, -38.3], P.s6], 2.4)); fence([P.s6, P.s5]); fence([P.s4, P.s3]); fence(smooth([P.s3, [16.6, -36.6], [19.8, -33.4], P.e3], 2.4), { rings: "few" });
fence([P.e3, P.e2], { rings: "few" }); fence([P.e1, P.n4], { rings: "few" }); fence(smooth([P.n4, [20.9, 32], [17.6, 35.6], P.n3], 2.4), { rings: "few" }); fence([P.n3, [-13.2, 36.6], P.n2], { rings: "few" });
for (const [n, t] of [["nw", 24], ["a", 24], ["b", 24], ["s", 0], ["s2", 0], ["n1", 24], ["n2", 24], ["n3", 0], ["n4", 0], ["e1", 0], ["e2", 0], ["e3", 0], ["s3", 0], ["s4", 0], ["s5", 0], ["s6", 0]]) pier(...P[n], t);
for (const n of ["c", "d", "e", "f"]) pier(...P[n], 0, { lantern: true });
gate([-28.55, 9.35], 204, 1.9, 85, 0); gate([-31, 1.55], 270, 1.7, 88, 1); gate([-31, -1.75], 90, 1.7, -88, 1); gate([-31, -14.85], 270, 1.8, 88, 1); gate([-31, -18.35], 90, 1.8, -88, 1); gate([2.7, -38.9], 180, 1.4, -86, 1); gate([0.1, -39], 0, 1.4, 86, 1); gate([-15.3, 33.2], 204, 1.5, 84, 0);
// River stones and low shrubs in front of the fence, inside an edge of rose-colored concrete.
for (const line of [[[-29.3, 9.7], [-35, 24.4]], [[-31.7, 7.9], [-31.2, 4.6], [-31.9, 2.4]], [[-31.9, -2.6], [-31.5, -5], [-31.5, -11.6], [-31.9, -14]], [[-32, -19.2], [-31.4, -24], [-29.4, -25.2]]]) { const [l, r] = k.ribbon(line, 1.25), o = [...l, ...[...r].reverse()]; k.area(ROCK, o, 0.16, { cell: 2 }); pebbles(o, 0.34, 0.15); k.curb([...o, o[0]], { m: "concrete #b88f7d", h: 0.21, thick: 0.13 }); for (const [x, y] of k.spots(line, 1.25)) { const v = roll(x * 5 + y * 3); v < 0.18 ? plume(x, y, 1) : shrub(x, y, 0.36 + 0.1 * v, 0.42 + 0.16 * v, at(v < 0.42 ? RUST : GREEN, v)); } }

// ---- The seat wall of the lookout at the east, the walls that hold the hill, and the lower parking's wall ----
{ const c = [18.6, -7.35], r = 5, line = Array.from({ length: 15 }, (_, i) => { const a = -PI * 0.46 + (i / 14) * PI * 0.92; return [c[0] + r * cos(a), c[1] + r * 0.98 * sin(a)]; }), z = max(...line.map((p) => g(...p))); k.hold([[21.7, -15.2], [21.7, -12.4], ...line, [21.7, -2.2], [21.7, 0.4]], z + 0.95, { m: STONE, cap: CAP, thick: 0.36, joint: SEAM, every: 1, deep: 2.4 }); for (const [x, y, t] of [[19.4, -3.9, 0], [19.4, -10.8, 180], [22, -7.35, 270]]) k.bench(x, y, t, { wood: "paint #6d5442", iron: IRON }); }
const inner = (dx, dy) => (x, y) => g(x + dx, y + dy) + 0.1;
k.hold(smooth([[13, 38.2], [18.6, 36.4], [21.8, 32.8], [22.6, 27.6], [22.6, 1.2]], 3), inner(-1.6, 0), { m: BLOCK, cap: BLOCKCAP, thick: 0.5, joint: "concrete #938670", every: 0.9, deep: 3 }); k.hold(smooth([[22.6, -15.9], [22.6, -28], [20.6, -34.2]], 3), inner(-1.6, 0), { m: BLOCK, cap: BLOCKCAP, thick: 0.5, joint: "concrete #938670", every: 0.9, deep: 2.6 });
k.hold([[13, 38.2], [6, 37.7], [-13.6, 37.6], [-14.4, 41], [-17.8, 46.4]], inner(0, -1.6), { m: BLOCK, cap: BLOCKCAP, thick: 0.45, joint: "concrete #938670", every: 0.9, deep: 1.8 });
k.hold(smooth([[8.4, 41.4], [4.6, 47.4], [-1, 60], [-8.6, 76.6], [-16.4, 79.6], [-22.6, 84.8]], 3), inner(-1.8, -0.6), { m: BLOCK, cap: BLOCKCAP, thick: 0.45, joint: "concrete #938670", every: 0.9, deep: 3 });
k.hold([[25.2, -55.4], [25.4, -73], [23, -79.6]], inner(-1.8, 0), { m: BLOCK, cap: BLOCKCAP, thick: 0.45, joint: "concrete #938670", every: 0.9, deep: 2.2 });

// ---- The enclosure at the lower parking, lamps along the walks, and masts ----
{ const r = plan.screens.find((s) => mid(s.line)[1] > 38)?.line; if (r) k.hold(r.slice(0, -1), (x, y) => g(x, y) + 1.9, { m: STONE, cap: CAP, thick: 0.25, joint: SEAM, every: 0.95, deep: 0.5, closed: true }); }
/** A short square post of bronze with slits of light under its pointed cap, as beside the walks. */
function post(x, y, turn = 0) { const z = g(x, y), sq = (w) => rect(x, y, w, w, turn); k.skin(BRONZE, [[sq(0.24), z - 0.1], [sq(0.24), z + 0.66]], { cap: false }); k.box("lamp #ffe5b8", x, y, 0.19, 0.19, z + 0.64, z + 0.9, turn); for (let i = 0; i < 4; i++) k.prism(BRONZE, sq(0.25), z + 0.67 + i * 0.06, z + 0.695 + i * 0.06, { base: true }); k.skin(BRONZE, [[sq(0.25), z + 0.9], [sq(0.26), z + 0.95], [sq(0.02), z + 1.05]], { base: true }); k.lamps.push([x, y, 0.9]); }
for (const [x, y, t] of [[-41.5, 23.4, 24], [-37, 17.2, 24], [-34.4, 22.6, 24], [-41, 18.6, 24], [-27.4, 13, 24], [-21, 17.6, 0], [-18, 26.4, 0], [-9.6, 29.8, 0], [3.4, 29, 0], [12.4, 31.8, 30], [17.6, 24.6, 0], [17.8, 11.6, 0], [14.4, 0.6, 0], [14.6, -14.4, 0], [17.7, -21, 0], [14, -33.6, 30], [-3.6, -31.8, 0], [-16.4, -29.4, 0], [-16.6, -23.4, 0], [-37.6, -26.2, 0], [-30.4, -32.4, 0], [-35.6, -36.4, 0], [-26, -42.3, 0], [-12, -42.2, 0], [4, -42, 0], [-26.9, -20.6, 0], [-26.9, 4.9, 0], [-30.2, 23.2, 24], [-24.6, 30.2, 24], [-48.8, -11.6, 0], [-48.8, -6.2, 0]]) post(x, y, t);
for (const [x, y] of plan.masts) k.mast(x, y, 23, { tall: 7.4, m: BRONZE, base: CURB }); for (const [x, y, t] of [[-20.9, -64.6, 0], [-3.4, -64.5, 90], [14.2, -64.4, 0], [-14.5, -42.9, 90], [8.4, -42.7, 90], [-28.4, -39.2, 0], [-18.6, 31.6, 23]]) k.mast(x, y, t, { tall: 7, heads: 1, m: BRONZE, base: CURB });
for (let i = 0; i < 6; i++) { const y = -2.4 + i * 0.72; k.area(LINE, [[-65.4, y], [-65.4, y + 0.36], [-67, y + 0.36], [-67, y]].map(([a, b]) => [a, b - 0.4]), 0.1); }
k.save(out); console.log(`Lamps ${k.lamps.length}`);
