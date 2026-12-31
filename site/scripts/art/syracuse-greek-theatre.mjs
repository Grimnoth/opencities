// The Greek Theatre of Syracuse, cut into the rock of the Temenite hill, as it is without its modern stage and wooden seats:
//   node site/scripts/art/syracuse-greek-theatre.mjs .cache/syracuse/greek-theatre.glb
//   node site/scripts/art/syracuse-greek-theatre.mjs --pits     prints the cut for `pits` in place.json
// Radii and heights of the orchestra, both tiers, the walkway between them, the slope above, the stage and the rock face are from the ruin lines, contour lines and spot heights of the Regione Siciliana's 1:2,000 survey (CC BY 4.0). The outline is OpenStreetMap's way 214610849.
// The survey's outer wall lies about 70 m from the middle, which agrees with the 138.6 m across and the nine wedges in https://en.wikipedia.org/wiki/Greek_Theatre_of_Syracuse.
// Estimated from photos on Wikimedia Commons: the size of each step, where the eight stairs run, how worn the rock is, the cuttings on the stage and the caves in the rock face behind.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { along, cross, dot, glb, shape, sub } from "./tools.mjs";

const { PI, cos, sin, min, max, round } = Math;
/** Heights are in meters above the sea, and plans in meters east and north of ORIGIN. The model's spot lies in front of the stage, 70 m south of ORIGIN, where the map's own ground is as low as the orchestra. */
const ORIGIN = [37.076006, 15.275047], SPOT = [0, -70], FOOT = 16.2;
/** The middle of all the circles, and the directions in which the seats end: east and west, counted from east to north. */
const MIDDLE = [-1, -25.3], FROM = -5, TO = 184;
const PALE = "stone #d6cebc", STONE = "stone #c6bda8", WORN = "stone #b3aa95", DARK = "stone #8f8672", CAVE = "stone #4a4338", EARTH = "paint #b9a888", GRASS = "paint #a9a06c", DRY = "paint #b0a573";

const spot = (deg, r) => { const a = (deg * PI) / 180; return [MIDDLE[0] + r * cos(a), MIDDLE[1] + r * sin(a)]; };
const at = ([e, n], up) => [e - SPOT[0], up - FOOT, -(n - SPOT[1])];
let seed = 11;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rough = (k = 1) => (chance() - 0.5) * 2 * k;

// The slope of the hill, from the contour lines: the height at each distance from the middle, and the most it reaches in each direction.
const FIRST = 15.5, WALK = [34.4, 37.8], FLOOR = 17, PATH = 24.35;
const SLOPE = [[FIRST, FLOOR], [WALK[0], PATH], [WALK[1], PATH], [WALK[1] + 0.01, 25.6], [45, 28], [51.7, 30], [58.5, 32], [65, 34], [71, 36]];
const MOST = [[-5, 26], [0, 26.6], [10, 28.9], [20, 29.8], [30, 31.4], [40, 32.6], [50, 33.8], [60, 34.4], [75, 35.2], [90, 36], [130, 36.3], [150, 35.5], [160, 32.6], [170, 30.6], [180, 27], [184, 26.6]];
const height = (deg, r) => min(along(SLOPE, r), along(MOST, deg));
/** How far the carved seats are still there, and how far the slope behind them goes, which is where the ancient outer wall stood. */
const SEATS = [[-5, 43], [15, 45], [23, 52], [74, 52.6], [80, 53.5], [82, 61], [97, 61], [98, 55], [104, 54], [109, 46.5], [140, 45], [184, 43.5]];
const RIM = [[-5, 60], [10, 70], [20, 73], [60, 73], [75, 71], [150, 70], [165, 66], [184, 63]];

if (process.argv.includes("--pits")) {
  const place = ([e, n], ...up) => [ORIGIN[0] + n / 111320, ORIGIN[1] + e / (111320 * cos((37.07 * PI) / 180))].map((v) => round(v * 1e6) / 1e6).concat(up.map((v) => round(v * 100) / 100));
  // The ground lies a little under the seats, so nothing pokes through them. The walkway's floor goes on a little under the wall behind it, because its pieces have straight sides.
  const TURNS = [-5, 0, 10, 20, 30, 40, 50, 60, 75, 90, 105, 120, 135, 150, 160, 170, 180, 184], N = TURNS.length - 1, turn = (i) => TURNS[i], low = (d, r) => height(d, r) - (r > 60 ? 0.4 : r < 45 ? 0.55 : 0.35), ring = [FIRST, WALK[0], WALK[1] + 0.95, 45, 58], floor = [];
  const south = -58;
  const edge = [...Array.from({ length: N + 1 }, (_, i) => spot(turn(i), along(RIM, turn(i)))), spot(TO, 44), [-44.9, -36], [-19.5, -36], [-19.5, south], [22, south], [30, -47], [42, -33], spot(FROM, 43)];
  // First the flat floor of the orchestra and the stage, which also fills any gap.
  floor.push([[-19.5, south], [22, south], [30, -47], [42, -33], spot(FROM, FIRST), spot(TO, FIRST), [-44.9, -36], [-19.5, -36]].map((p) => place(p, FLOOR - 0.1)));
  for (let i = 0; i < N; i++) {
    const a = turn(i), b = turn(i + 1);
    floor.push([MIDDLE, spot(a, FIRST), spot(b, FIRST)].map((p) => place(p, FLOOR - 0.1)));
    for (let k = 0; k < ring.length; k++) {
      const r0 = ring[k], [ra, rb] = k + 1 < ring.length ? [ring[k + 1], ring[k + 1]] : [along(RIM, a), along(RIM, b)];
      const p = [[a, r0], [a, ra], [b, rb], [b, r0]].map(([d, r]) => place(spot(d, r), k === 0 ? (r === FIRST ? FLOOR - 0.35 : PATH - 0.4) : k === 1 ? PATH - 0.4 : low(d, r)));
      floor.push([p[0], p[1], p[2]], [p[0], p[2], p[3]]);
    }
  }
  console.log(JSON.stringify({ name: "Greek Theatre", edge: edge.map((p) => place(p)), floor }));
  process.exit();
}

const s = shape();
/** Four corners, turned so that their front looks up, or in the direction `to`. */
const flat = (m, a, b, c, d, to = [0, 1, 0]) => (dot(cross(sub(c, a), sub(d, b)), to) < 0 ? s.quad(m, d, c, b, a) : s.quad(m, a, b, c, d));
/** An upright face that looks at the orchestra, or away from it. */
const FACE = (m, a, b, low, high, away = false) => { const k = away ? 1 : -1; flat(m, at(a, low), at(b, low), at(b, high), at(a, high), [k * (a[0] - MIDDLE[0]), 0, -k * (a[1] - MIDDLE[1])]); };
/** A rough block of rock: its corners from above, counterclockwise, with an uneven top. */
const rock = (m, ring, low, high, wear = 0.15, top = m) => { const up = ring.map(() => high + rough(wear)), mid = ring.reduce(([e, n], p) => [e + p[0] / ring.length, n + p[1] / ring.length], [0, 0]); ring.forEach((p, i) => { const j = (i + 1) % ring.length; s.quad(m, at(p, low), at(ring[j], low), at(ring[j], up[j]), at(p, up[i])); s.tri(top, at(mid, high), at(p, up[i]), at(ring[j], up[j])); }); };
const box = (m, e0, e1, n0, n1, low, high, wear = 0.08) => rock(m, [[e0, n0], [e1, n0], [e1, n1], [e0, n1]], low, high, wear);

// The seats. Eight narrow stairs part them into nine wedges, in both tiers.
const STAIRS = Array.from({ length: 8 }, (_, i) => FROM + ((TO - FROM) * (i + 1)) / 9), HALF = 0.38;
/** The directions at which a row is cut into blocks, with the stairs at their true width. */
const cuts = (r) => { const w = (HALF / r) * (180 / PI), list = []; [FROM, ...STAIRS].forEach((from, i) => { const a = from + (i ? w : 0), b = i < 8 ? STAIRS[i] - w : TO, n = 7; for (let k = 0; k < n; k++) list.push([a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n, false]); if (i < 8) list.push([b, b + 2 * w, true]); }); return list; };
/** One row: an upright face and a flat top. `before` and `top` give the heights in any direction. The rock is broken at some spots. */
const row = (r0, r1, before, top, worn) => {
  for (const [a, b, stair] of cuts(r0)) {
    if (r0 > (along(SEATS, a) + along(SEATS, b)) / 2) continue;
    const down = [before(a), before(b)], up = [top(a), top(b)];
    if (stair) {
      // Two steps for every seat.
      const mid = (r0 + r1) / 2, half = down.map((v, i) => (v + up[i]) / 2);
      FACE(WORN, spot(a, r0), spot(b, r0), down[0], half[0]); flat(PALE, at(spot(a, r0), half[0]), at(spot(b, r0), half[1]), at(spot(b, mid), half[1]), at(spot(a, mid), half[0]));
      FACE(WORN, spot(a, mid), spot(b, mid), half[0], up[0]); flat(PALE, at(spot(a, mid), up[0]), at(spot(b, mid), up[1]), at(spot(b, r1), up[1]), at(spot(a, r1), up[0]));
      continue;
    }
    const broken = chance() < worn, drop = broken ? 0.1 + chance() * 0.2 : rough(0.02), back = broken ? 0.12 : rough(0.03), c = chance(), m = broken ? WORN : c < 0.45 ? STONE : c < 0.85 ? PALE : WORN, [h0, h1] = up.map((v, i) => max(down[i] + 0.04, v - drop));
    flat(broken ? DARK : WORN, at(spot(a, r0 + back), down[0] - 0.4), at(spot(b, r0 + back), down[1] - 0.4), at(spot(b, r0 + back), h1), at(spot(a, r0 + back), h0), [-cos((a * PI) / 180), 0.01, sin((a * PI) / 180)]);
    flat(m, at(spot(a, r0 + back), h0), at(spot(b, r0 + back), h1), at(spot(b, r1 + 0.05), h1), at(spot(a, r1 + 0.05), h0));
    for (const d of [a, b]) for (const flip of [0, 1]) { const h = d === a ? h0 : h1, q = d === a ? down[0] : down[1], p = [at(spot(d, r0 + back), q), at(spot(d, r1 + 0.05), q), at(spot(d, r1 + 0.05), h), at(spot(d, r0 + back), h)]; if (flip === (d === a ? 0 : 1)) s.quad(WORN, ...(flip ? [...p].reverse() : p)); }
  }
};
const LOWER = 21, STEP = (WALK[0] - 0.9 - FIRST) / LOWER;
for (let k = 0; k < LOWER; k++) row(FIRST + k * STEP, FIRST + (k + 1) * STEP, () => FLOOR + ((PATH - FLOOR) * k) / LOWER, () => FLOOR + ((PATH - FLOOR) * (k + 1)) / LOWER, 0.05);
/** A ring on the ground, flat or sloping, as [distance, height] at its two edges. */
const band = (m, r0, h0, r1, h1, n = 63, from = FROM, to = TO) => { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / n), v = (x, d) => (typeof x === "function" ? x(d) : x); flat(m, at(spot(a, v(r0, a)), v(h0, a)), at(spot(b, v(r0, b)), v(h0, b)), at(spot(b, v(r1, b)), v(h1, b)), at(spot(a, v(r1, a)), v(h1, a))); } };
// The walkway halfway up, trodden to earth, with the upright wall behind it that carries the carved names of gods and of the royal family.
band(PALE, WALK[0] - 0.95, PATH, WALK[0] - 0.2, PATH); band(EARTH, WALK[0] - 0.2, PATH, WALK[1], PATH - 0.02);
for (const [a, b, stair] of cuts(WALK[1])) {
  const top = 25.6;
  if (!stair) { FACE(chance() < 0.7 ? PALE : STONE, spot(a, WALK[1]), spot(b, WALK[1]), PATH - 0.1, top); flat(PALE, at(spot(a, WALK[1]), top), at(spot(b, WALK[1]), top), at(spot(b, 38.75), top), at(spot(a, 38.75), top)); }
  else for (let k = 0; k < 4; k++) { const r = WALK[1] + (k * 0.95) / 4, h = PATH + ((k + 1) * (top - PATH)) / 4; FACE(WORN, spot(a, r), spot(b, r), h - 0.35, h); flat(PALE, at(spot(a, r), h), at(spot(b, r), h), at(spot(b, r + 0.26), h), at(spot(a, r + 0.26), h)); }
}
const UP = 0.84, START = 38.7;
for (let k = 0; START + k * UP < 61; k++) { const r = START + k * UP, h = (q) => (d) => max(25.6, height(d, q)); row(r, r + UP, h(r), h(r + UP), 0.1 + (r > 44 ? 0.12 : 0) + (r > 52 ? 0.1 : 0)); }
// The worn slope above, where the rows were quarried away: broken rock beside the last seats, then grass up to the line of the outer wall.
{
  const n = 72, last = (d) => max(39, along(SEATS, d) - 0.2), wide = (d) => along(RIM, d), ringAt = (d, t) => { const a = last(d), b = wide(d); return a + (b - a) * t; };
  const steps = [0, 0.09, 0.2, 0.5, 0.8, 1], wobble = steps.map((t, k) => Array.from({ length: n + 1 }, () => (k && k < 3 ? rough(0.22) : k === 5 ? 0 : rough(0.06))));
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) {
    const [a, b] = [i, i + 1].map((q) => FROM + ((TO - FROM) * q) / n), p = (d, j, kk) => { const r = ringAt(d, steps[kk]) - (kk ? 0 : 2.6); return at(spot(d, r), height(d, r) + wobble[kk][j] - (kk ? 0 : 0.75)); };
    flat(k < 1 ? WORN : k < 2 ? (chance() < 0.5 ? STONE : DRY) : chance() < 0.6 ? GRASS : DRY, p(a, i, k), p(b, i + 1, k), p(b, i + 1, k + 1), p(a, i, k + 1));
  }
  // Loose rocks among the grass.
  for (let i = 0; i < 90; i++) { const d = FROM + 4 + chance() * (TO - FROM - 8), r = ringAt(d, 0.03 + chance() ** 2 * 0.55), [e, q] = spot(d, r), w = 0.4 + chance() * 0.9, h = height(d, r); rock(chance() < 0.5 ? STONE : WORN, [[e - w, q - w * 0.6], [e + w * 0.8, q - w * 0.7], [e + w, q + w * 0.6], [e - w * 0.7, q + w * 0.8]], h - 0.5, h + 0.15 + chance() * 0.45, 0.12); }
  const bumps = Array.from({ length: n + 1 }, () => [0, rough(0.9), rough(1.5), rough(1.8)]);
  // The outer edge: a low wall in the north, and bare rock in the east, where the hill falls off into the old quarries.
  for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((q) => FROM + ((TO - FROM) * q) / n), [ra, rb] = [wide(a), wide(b)], lift = a > 45 && a < 152 ? 0.5 : 0, [ha, hb] = [height(a, ra) + lift, height(b, rb) + lift], low = a < 60 ? 13 : 20;
    const out = [cos((a * PI) / 180), 0, -sin((a * PI) / 180)];
    if (a >= 60) flat(STONE, at(spot(b, rb), low), at(spot(a, ra), low), at(spot(a, ra), ha), at(spot(b, rb), hb), out);
    else {
      // Rough rock that steps outward on the way down.
      const p = (j, d, r, h, k) => at(spot(d, r + [0, 1.2, 4, 7][k] + (k ? bumps[j][k] : 0)), h + (low - h) * [0, 0.3, 0.6, 1][k]);
      for (let k = 0; k < 3; k++) flat([STONE, WORN, PALE][(i + k * 2) % 3], p(i, a, ra, ha, k), p(i + 1, b, rb, hb, k), p(i + 1, b, rb, hb, k + 1), p(i, a, ra, ha, k + 1), out);
    }
    if (lift) { flat(PALE, at(spot(a, ra - 0.55), ha), at(spot(b, rb - 0.55), hb), at(spot(b, rb), hb), at(spot(a, ra), ha)); FACE(STONE, spot(a, ra - 0.55), spot(b, rb - 0.55), ha - 0.9, ha); } }
}
// The two ends of the seats, where the rock was cut off upright beside the stage.
for (const [d, side] of [[FROM, 0], [TO, 1]]) {
  const cut = (m, r0, r1, low, h0, h1) => { const p = [at(spot(d, r0), low), at(spot(d, r1), low), at(spot(d, r1), h1), at(spot(d, r0), h0)]; s.quad(m, ...(side ? [...p].reverse() : p)); };
  for (let k = 0; k < LOWER; k++) { const h = FLOOR + ((PATH - FLOOR) * (k + 1)) / LOWER; cut(k % 2 ? STONE : WORN, FIRST + k * STEP, FIRST + (k + 1) * STEP, FLOOR - 0.6, h, h); }
  cut(STONE, WALK[0] - 0.95, WALK[1], FLOOR - 0.6, PATH, PATH);
  for (let r = WALK[1]; r < along(RIM, d); r += 1.5) { const q = min(r + 1.5, along(RIM, d)); cut(r % 2 < 1 ? STONE : WORN, r, q, FLOOR - 0.6, max(25.6, height(d, r + 0.1)) * (r > 44 ? 0 : 1) + (r > 44 ? height(d, r) : 0), max(r > 43 ? 0 : 25.6, height(d, q))); }
}
// An arched passage in the eastern end, seen from the stage.
{
  const p = (r, up) => { const [e, n] = spot(FROM, r); return at([e, n - 0.06], up); }, mid = [23.4, 18.9], arch = [[22.2, 17], [24.6, 17], ...Array.from({ length: 9 }, (_, i) => [mid[0] + 1.2 * cos((i * PI) / 8), mid[1] + 1.2 * sin((i * PI) / 8)])];
  arch.forEach((q, i) => { const w = arch[(i + 1) % arch.length]; s.tri(CAVE, p(mid[0], mid[1]), p(...q), p(...w)); });
}

// The orchestra: beaten earth inside, two low rings of stone, and the drain between them.
{
  const n = 48, disc = (m, r, h, from = FROM, to = TO) => { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / n); s.tri(m, at(MIDDLE, h), at(spot(a, r), h), at(spot(b, r), h)); } };
  disc(EARTH, 10.8, FLOOR + 0.03);
  band(PALE, 10.7, FLOOR + 0.13, 11.8, FLOOR + 0.13); for (const [a, b] of cuts(10.7)) FACE(WORN, spot(a, 10.7), spot(b, 10.7), FLOOR, FLOOR + 0.13);
  band(DARK, 11.8, FLOOR + 0.05, 12.7, FLOOR + 0.05); band(STONE, 12.7, FLOOR + 0.17, FIRST + 0.05, FLOOR + 0.17); for (const [a, b] of cuts(12.7)) FACE(WORN, spot(a, 12.7), spot(b, 12.7), FLOOR, FLOOR + 0.17);
}
// The stage, of which only foundations cut into the rock are left. South of them runs a path of pale earth.
{
  const ground = (m, ring, up) => ring.slice(1, -1).forEach((p, i) => s.tri(m, at(ring[0], up), at(p, up), at(ring[i + 2], up)));
  ground(STONE, [[-19.5, -46], [16.5, -46], [16.5, -36.6], [20, -36.6], spot(FROM, 21), [MIDDLE[0] + 12, -25], [MIDDLE[0] - 12, -25], spot(TO, 21), [-19.5, -36]], FLOOR + 0.02);
  ground(EARTH, [[-19.5, -58], [22, -58], [30, -47], [16.5, -46], [-19.5, -46]], FLOOR + 0.04);
  // Long cuttings for the stage building, and the short ones across them.
  for (const [e0, e1, n0, n1] of [[-18, 19, -29.6, -28.7], [-17, 17.5, -33.2, -32.5], [-18, 15, -36.7, -35.6], [-16.5, 14.5, -41.4, -40.8], [-1.6, -0.6, -40.8, -24], [-12.6, -11.8, -44.6, -36.7], [9.4, 10.2, -44.6, -36.7]]) box(DARK, e0, e1, n0, n1, FLOOR - 0.3, FLOOR + 0.05, 0);
  for (const [e0, e1, n0, n1, h] of [[-17, -10, -31.9, -30.4, 0.45], [-8.5, -2.6, -31.8, -30.6, 0.3], [1, 8, -31.9, -30.5, 0.35], [10, 16.8, -31.9, -30.2, 0.55], [-17.4, -13.4, -40.3, -37.4, 0.6], [-10.6, -4, -39.6, -37.6, 0.35], [2.4, 8.4, -39.8, -37.5, 0.4], [11, 15.4, -40.2, -37.2, 0.7], [-15.6, -9, -45.4, -42.4, 0.3], [4, 13.6, -45.2, -42.6, 0.35]]) box(chance() < 0.5 ? PALE : STONE, e0, e1, n0, n1, FLOOR - 0.3, FLOOR + h, 0.14);
  for (let i = 0; i < 46; i++) { const e = -18 + chance() * 35, n = -45 + chance() * 16, w = 0.35 + chance() * 0.9; box(chance() < 0.5 ? PALE : WORN, e, e + w * 1.7, n, n + w, FLOOR - 0.2, FLOOR + 0.2 + chance() * 0.45); }
  // The two masses of rock on either side. The western one is higher, with rooms cut into its top.
  rock(STONE, [[-44.8, -47], [-32, -51], [-19.7, -48.6], [-19.8, -36], [-32, -35.8], [-44.4, -36]], 15.8, 20.7, 0.3, PALE);
  for (const [e0, e1, n0, n1, h] of [[-32.6, -31.6, -47.6, -36.4, 21.8], [-32, -20.4, -47.8, -46.8, 21.6], [-21, -20, -47, -37, 21], [-40.4, -39.4, -49, -36.6, 21.4], [-36.8, -36, -49, -42, 21.2], [-28.6, -24.4, -43, -40, 21.5], [-31.4, -20.6, -37.2, -36.3, 21.9]]) box(chance() < 0.5 ? STONE : WORN, e0, e1, n0, n1, 20, h, 0.2);
  rock(STONE, [[16.6, -46.6], [28.6, -47], [29.8, -46.2], [29, -36.8], [19.7, -36.6], [16.4, -36.6]], 15.8, 18.3, 0.35, PALE);
  rock(WORN, [[29.6, -46], [41, -45], [43, -33.2], [34.5, -30.4], [24, -30.4], [24, -33], [29, -36.8]], 15.8, 20.3, 0.35, STONE);
  rock(STONE, [[-44.9, -35.9], [-34, -35.6], [-23.4, -31.4], [-22.6, -28.8], spot(TO, 24), spot(TO, 44)], 15.8, 18.6, 0.3, EARTH);
}

// The rock face behind the terrace on top, with the cave of the spring in the middle and smaller niches beside it.
{
  const line = [[-52, 55], [-40, 55.4], [-28, 55.8], [-16, 56.2], [-7, 56.8], [3, 57.2], [10, 56.6], [17, 54], [24, 51]], crest = [38.6, 41.2, 42, 42.4, 42.8, 42.8, 42.2, 41, 38.4], under = [43.7, 43.6, 43.8, 43.5, 42.6, 41, 39.8, 38.6, 37.4], BOTTOM = 33, back = 77;
  const dents = line.map(() => [rough(0.35), rough(0.45)]);
  for (let i = 0; i + 1 < line.length; i++) {
    const p = (j, up, push) => at([line[j][0], line[j][1] + push], up), mid = (j) => BOTTOM + (crest[j] - BOTTOM) * 0.62, m = i % 2 ? STONE : PALE;
    s.quad(m, p(i, BOTTOM, -0.3), p(i + 1, BOTTOM, -0.3), p(i + 1, mid(i + 1), dents[i + 1][0]), p(i, mid(i), dents[i][0]));
    s.quad(i % 2 ? PALE : WORN, p(i, mid(i), dents[i][0]), p(i + 1, mid(i + 1), dents[i + 1][0]), p(i + 1, crest[i + 1], 0.7 + dents[i + 1][1]), p(i, crest[i], 0.7 + dents[i][1]));
    s.quad(STONE, p(i, crest[i], 0.7 + dents[i][1]), p(i + 1, crest[i + 1], 0.7 + dents[i + 1][1]), p(i + 1, crest[i + 1] + 0.25, 4), p(i, crest[i] + 0.25, 4));
    s.quad(GRASS, p(i, crest[i] + 0.25, 4), p(i + 1, crest[i + 1] + 0.25, 4), at([line[i + 1][0], back], under[i + 1] - 0.7), at([line[i][0], back], under[i] - 0.7));
  }
  for (const [j, side] of [[0, 1], [line.length - 1, 0]]) { const p = [at([line[j][0], line[j][1] - 0.3], BOTTOM), at([line[j][0], back], BOTTOM), at([line[j][0], back], under[j] - 0.7), at([line[j][0], line[j][1] + 4], crest[j] + 0.25), at([line[j][0], line[j][1] + 0.7], crest[j])]; for (let i = 1; i < 4; i++) s.tri(WORN, ...(side ? [p[0], p[i + 1], p[i]] : [p[0], p[i], p[i + 1]])); }
  /** A cave: a dark arch just in front of the rock, `wide` across and `tall` high, with a paler rim. */
  const cave = (e, n, wide, tall, foot = 36) => { for (const [m, k, out] of [[WORN, 1.12, 0.62], [CAVE, 1, 0.68]]) { const w = (wide / 2) * k, h = tall * k, c = at([e, n - out], foot + h * 0.4), arc = [[-w, 0], [w, 0], ...Array.from({ length: 9 }, (_, i) => [w * cos((i * PI) / 8), h * 0.45 + h * 0.55 * sin((i * PI) / 8)])]; arc.forEach((q, i) => { const r = arc[(i + 1) % arc.length]; s.tri(m, c, at([e + q[0], n - out], foot + q[1]), at([e + r[0], n - out], foot + r[1])); }); } };
  // The cave of the spring is 9.35 m wide and 4.75 m high inside, by the page above.
  cave(-2, 57, 9.35, 4.75); for (const [e, n, w, h] of [[-11.5, 56.5, 1.5, 2.6], [-17, 56.1, 1.7, 2.4], [-24, 55.9, 2.4, 2.2], [-31, 55.7, 1.6, 2.3], [-38, 55.4, 1.8, 2], [7, 56.9, 1.5, 2.4], [12.5, 55.6, 1.8, 2]]) cave(e, n, w, h);
}

const out = process.argv[2];
if (!out) throw new Error("Say where to save the model, such as .cache/syracuse/greek-theatre.glb");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, glb(s));
