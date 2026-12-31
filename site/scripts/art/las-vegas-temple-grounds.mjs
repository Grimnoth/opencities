// The grounds of the Las Vegas Nevada Temple: lawns, the entrance court with its round planters, the round patio on the west, walks, desert beds, rose-colored stone walls, the white fence of small arches, the name sign, the drive and the parking.
// Where the lawns, walks, patios, walls, the drive and the rows of spaces lie follows the public domain aerial photo (USDA NAIP). Drives also follow OpenStreetMap, and the slope is the map's own.
// The sign, fence, benches, lamps, stone and kinds of plants follow openly licensed photos on Wikimedia Commons. SOURCES.md in places/us/sunrise-manor lists them.
// Which plant stands where in a bed, how many benches and lamps there are, and which spaces are taken are typical, not recorded. Large trees and palms are the map's own.
// They are two models, so the letters stay sharp: the grounds, and with `sign` the name sign with its flower bed.
//   node site/scripts/art/las-vegas-temple-grounds.mjs OUT.glb [sign]
import { beside, reachTo, site, text, walked } from "./south-jordan-parts.mjs";
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";

const [out, part] = process.argv.slice(2), { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/las-vegas-temple-grounds.mjs OUT.glb");
const AT = [36.174609, -115.019989], p = site({ place: "us/sunrise-manor", at: AT, from: AT, land: (g) => g + 0.15 }), { k } = p, g = k.ground;
const PINK = "stone #b88f81", PINKTOP = "stone #c49c8d", WALK = "concrete #d3cec4", JOINT = "concrete #b5afa4", PAVER = "concrete #bfa592", PALE = "concrete #dccfc0", GRAVEL = "dull #c0a184", ROSE = "dull #b98c74", ASPHALT = "dull #77767a", CURB = "concrete #cbc6bc", IRON = "metal #2c2b2c", FENCE = "paint #e8ebec", GOLD = "gold #a9853f", STONE = "stone #ac8974", WHITE = "paint #e7e5de";
const DESERT = ["planting #7f8f66", "planting #93a07c", "planting #6b8350", "planting #a0a583", "planting #5f7a45"], CLIPPED = ["planting #5d7a3c", "planting #6c8744", "planting #53703a"], YELLOW = ["planting #f0b323", "planting #f4c63c", "planting #e99b1e"], PANSY = ["planting #6b2f6e", "planting #f3efe6", "planting #f0c22e", "planting #a02846", "planting #52408c"], RED = ["planting #c0203a", "planting #d8405c", "planting #a9182f", "planting #e58aa0"];
const arc = (x, y, r, a0, a1, n = 16, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * PI) / 180; return [x + r * cos(a), y + ry * sin(a)]; });

// ---- What lies on the ground ----

const DRIVE = smooth([[-60.6, -66], [-61.2, -52], [-66, -33], [-70.3, -14], [-71.8, 2], [-70.2, 18], [-65.6, 34], [-57, 50], [-45, 65], [-31, 79], [-16, 93.5], [2, 111], [20, 128], [32, 141]], 3);
const SOUTH = smooth([[-28.5, -20.5], [-23, -27.5], [-19.3, -34], [-16, -39.5], [-9.5, -45], [0, -46.6], [9, -43.6], [13.8, -36.5], [18, -30.4], [25, -26], [34.5, -24]], 1.6), NORTH = smooth([[34, 17.5], [27, 23.5], [20, 29.5], [14.5, 35.5], [9.5, 41.3], [4, 46], [-2, 47.6], [-8, 45.8], [-13, 41.5], [-18, 34], [-27.5, 23.5]], 1.6);
const inner = beside(DRIVE, -4.2).filter(([, y]) => y > -57 && y < 43), LAWNS = [
  [...inner, [-46, 40.2], [-35.5, 29.5], [-27, 24], [-21, 21.5], [-19.5, 17], [-19.5, -17], [-29, -20.5], [-23.6, -28], [-20, -34.4], [-16.8, -40.2], [-10, -45.8], [0, -47.4], [0, -57]],
  [[0, -57], [0, -47.4], [9.4, -44.3], [14.4, -37], [18.4, -31], [25.3, -26.7], [36, -24.8], [44, -21], [48, -16], [52, -12.5], [56, -10], [57, -7], [52, -6.4], [47.5, -4.5], [47, -1], [65.6, -1], [65.6, -48], [62.5, -54], [56, -57]],
  [[47, 3], [65.6, 3], [65.6, 21], [57.5, 21], [58, 12], [55, 8.6], [50, 8]],
];
for (const l of LAWNS) p.lawn(l, { tones: ["lawn #5e8038", "lawn #64873d", "lawn #61833b"] });
for (const l of [[[66.6, -57], [73, -57], [73, -1], [66.6, -1]], [[66.6, 3], [73, 3], [73, 21.5], [66.6, 21.5]]]) p.area(GRAVEL, l, 0.07);
p.area(GRAVEL, [[-56, -62.2], [70, -62.2], [74.6, -60.6], [74.6, -57], [66.6, -57], [66.1, -51.5], [59.4, -58.3], [-56, -58.3]], 0.06);
p.area(GRAVEL, [[-54.5, 46], [-47.5, 40.6], [-35.4, 28.6], [-28, 24], [-20, 34], [-13.5, 42.4], [-8, 46.8], [-2, 48.8], [4, 58], [-24, 80], [-39, 65.5]], 0.05);
// The garden of trees west of the drive: rose-colored gravel around a long lawn.
p.area(ROSE, [[-115, -62], ...beside(DRIVE, 4.2).filter(([, y]) => y > -62 && y < 60), [-54, 66], [-78, 92], [-96, 104], [-114, 112]], 0.05);
p.lawn(smooth([[-103, -57], [-80, -57], [-82, -40], [-90, -20], [-92, 4], [-90, 24], [-92, 44], [-79, 62], [-90, 80], [-102, 92]], 6, true), { h: 0.1, tones: ["lawn #5e8038", "lawn #64873d", "lawn #61833b"] });
// Desert beds between the walks and the walls.
const BEDS = [[[-28, -21], [-19.5, -17], [-21, -21.5], [-14, -28.6], [0, -40], [13, -28.5], [21, -21], [28, -18.8], [32.5, -14], [37, -18.5], [36, -23], [25, -25], [17.3, -29.6], [13, -35.8], [8.4, -42.6], [0, -45.4], [-9, -44], [-15.2, -39], [-18.4, -33.6], [-22.2, -27]], [[-26.5, 23], [-21, 21.5], [-14, 29.5], [0, 41], [12.5, 30], [20, 22], [28, 19], [32, 14.5], [34, 16.4], [26.4, 22.6], [19.4, 28.6], [13.8, 34.6], [8.8, 40.4], [3.6, 45], [-2, 46.4], [-7.4, 44.8], [-12.2, 40.7], [-17, 33.4]], [[17, -16], [23.5, -8], [23.5, 8], [17, 16]]];
for (const b of BEDS) p.area(GRAVEL, b, 0.08);

p.band(ASPHALT, DRIVE, 7.6, 0.11); for (const s of [-3.9, 3.9]) p.curb(beside(DRIVE, s).filter(([, y]) => y < 60), { m: CURB, closed: false, h: 0.17 });
p.walk(SOUTH, 2.3, { m: WALK, joint: JOINT, h: 0.15 }); p.walk(NORTH, 2.4, { m: WALK, joint: JOINT, h: 0.15 });
for (const [a, b] of [[[-17.4, -36.4], [-13.4, -31.2]], [[15, -34.4], [12.2, -31]], [[14.8, 35.2], [12.4, 32]], [[0, 47.6], [-5.5, 56]]]) p.walk([a, b], 2, { m: WALK, joint: JOINT, h: 0.15 });
p.walk([[45.5, 1], [60, 1], [74.5, 1]], 3.4, { m: WALK, joint: JOINT, h: 0.15, every: 2.4 }); p.walk([[75.5, -58], [75.5, -20], [75.5, 21]], 1.8, { m: WALK, joint: JOINT, h: 0.14 });

// The entrance court: two paved patios that meet before the round front, each around a planter.
const COURT = [[[41.6, 1], [41.4, 5.4], [39.6, 8.6], [38.6, 11.4], [40.4, 13.6], [38.4, 16.6], [40.4, 22.2], [45.2, 22.2], [46.4, 19.4], [51.5, 19.2], [55.5, 16.8], [57, 13], [55.5, 9.8], [50.5, 9.2], [47.4, 7.2], [46.2, 4], [46.2, 1]], [[41.6, 1], [46.2, 1], [46.2, -2], [47.4, -5], [49, -7.4], [53, -7.4], [55, -9.8], [51.4, -12], [48.4, -15.2], [46.4, -19.2], [43.6, -20.2], [41.2, -16.6], [40.4, -13.4], [38.8, -11], [40, -8], [41.6, -4]]];
for (const [i, c] of COURT.entries()) { p.area(PAVER, c, 0.15); p.curb(c.slice(i ? 2 : 1, i ? -1 : -1), { m: PALE, closed: false, h: 0.17, w: 0.3 }); }
for (const s of [1, -1]) {
  const x = 44.2, y = 1 + s * 11.3; for (const r of [3.3, 4.2, 5.1]) for (const { at: q, d } of walked(arc(x, y, r, 0, 360, 40), 0.9)) if (inside(q, COURT[s > 0 ? 0 : 1])) p.up(PALE, [[-0.45, -0.05], [0.45, -0.05], [0.45, 0.05], [-0.45, 0.05]].map(([u, v]) => [q[0] + d[0] * u - d[1] * v, q[1] + d[1] * u + d[0] * v]), 0.168);
  stoneRing(x, y, 2.3, 0.62); p.k.disc("dull #6d5340", x, y, 0, 2, 0.62, 24); for (let i = 0; i < 70; i++) { const a = i * 2.4, q = 0.225 * Math.sqrt(i); bloom(x + q * cos(a), y + q * sin(a), i % 9 < 5 ? RED[i % 4] : PANSY[i % 5], 0.62); }
}
/** Low flowers: a few small heads of one color over leaves. `z` is how high the soil is. */
function bloom(x, y, m, z = 0.2, r = 0.2) {
  const h = g(x, y) + z, v = roll(x * 7 + y * 3), R = r * (0.9 + 0.3 * v), a = v * TAU, ring = (cx, cy, q, up, n = 5) => [Array.from({ length: n }, (_, i) => [cx + q * cos(a + (i / n) * TAU), cy + q * sin(a + (i / n) * TAU)]), h + up]; k.skin("planting #4d6b38", [ring(x, y, R * 0.8, -0.05), ring(x, y, R, 0.09), ring(x, y, R * 0.5, 0.17)]);
  for (let i = 0; i < 4; i++) { const b = a + i * 1.7, q = i ? R * 0.62 : 0, up = 0.15 + 0.07 * roll(x * 5 + i * 3 + y), cx = x + q * cos(b), cy = y + q * sin(b), [base] = ring(cx, cy, R * 0.44, up, 5); base.forEach((c, n) => k.tri(m, [...c, h + up], [...base[(n + 1) % 5], h + up], [cx, cy, h + up + 0.075])); }
}
/** A round planter of rose-colored stone, with a soft rim. */
function stoneRing(x, y, r, high) { k.post(PINK, x, y, [[r - 0.12, -0.2], [r - 0.12, high - 0.16]], 32, { cap: false }); k.post(PINKTOP, x, y, [[r - 0.1, high - 0.17], [r, high - 0.12], [r + 0.04, high - 0.05], [r, high + 0.01], [r - 0.35, high + 0.02], [r - 0.36, high - 0.15]], 32, { cap: false }); }
/** A low wall of rose-colored stone along a line, with a rounded coping, that follows the land. */
function stoneWall(line, high, thick = 0.38) {
  const pts = line.length > 2 ? smooth(line, 1.1) : walked(line, 1.1).map((q) => q.at), L = beside(pts, thick / 2), R = beside(pts, -thick / 2), Lo = beside(pts, thick / 2 + 0.05), Ro = beside(pts, -thick / 2 - 0.05), z = pts.map((q) => g(...q) + high);
  for (let i = 0; i + 1 < pts.length; i++) { const j = i + 1, f = (r, a, t) => [...r[a], t]; k.quad(PINK, f(R, i, z[i] - high - 0.6), f(R, j, z[j] - high - 0.6), f(R, j, z[j] - 0.14), f(R, i, z[i] - 0.14)); k.quad(PINK, f(L, j, z[j] - high - 0.6), f(L, i, z[i] - high - 0.6), f(L, i, z[i] - 0.14), f(L, j, z[j] - 0.14)); k.quad(PINKTOP, f(Ro, i, z[i] - 0.14), f(Ro, j, z[j] - 0.14), f(Ro, j, z[j]), f(Ro, i, z[i])); k.quad(PINKTOP, f(Lo, j, z[j] - 0.14), f(Lo, i, z[i] - 0.14), f(Lo, i, z[i]), f(Lo, j, z[j])); k.quad(PINKTOP, f(Ro, i, z[i]), f(Ro, j, z[j]), f(Lo, j, z[j]), f(Lo, i, z[i])); }
  for (const [i, s] of [[0, 1], [pts.length - 1, -1]]) { const q = [[...L[i], z[i] - high - 0.6], [...R[i], z[i] - high - 0.6], [...R[i], z[i]], [...L[i], z[i]]]; k.quad(PINK, ...(s > 0 ? q : q.reverse())); }
}
/** An upright slab of the same stone, with a sunk panel on both faces. */
function standing(x, y, turn, wide, high, thick = 0.42) { const a = (turn * PI) / 180, u = [cos(a), sin(a)], n = [-u[1], u[0]], b = g(x, y); k.prism(PINK, rect(x, y, wide, thick, turn), b - 0.6, b + high, {}); for (const s of [-1, 1]) for (const [w, z0, z1] of [[wide - 0.24, 0.12, high - 0.14]]) { const f = (v, z, o = thick / 2 + 0.03) => [x + u[0] * v * s + n[0] * -o * s, y + u[1] * v * s + n[1] * -o * s, b + z], c = [[-w / 2, z0], [w / 2, z0], [w / 2, z1], [-w / 2, z1]]; k.quad(PINKTOP, ...c.map((q) => f(...q))); c.forEach((q, i) => { const r = c[(i + 1) % 4]; k.quad(PINKTOP, f(...q, thick / 2 - 0.02), f(...r, thick / 2 - 0.02), f(...r), f(...q)); }); } }
/** A bench of the same stone: a thick top with a round edge on a low block. */
function stoneBench(x, y, turn) { const b = g(x, y) + 0.2, top = (o) => rect(x, y, 2 + o, 0.62 + o, turn); k.prism(PINK, rect(x, y, 1.62, 0.36, turn), b - 0.3, b + 0.32, {}); k.skin("stone #c9ab97", [[top(-0.12), b + 0.31], [top(-0.02), b + 0.34], [top(0.06), b + 0.39], [top(0.06), b + 0.43], [top(-0.03), b + 0.47], [top(-0.05), b + 0.5]], { base: true }); }

// The round patio on the west, with pale rings in its paving, a planted island and the walk that curves around it.
{
  const X = -45, Y = 1.5, rx = 7.2, ry = 8.8, oval = (f) => arc(X, Y, rx * f, 0, 360, 48, ry * f).slice(0, -1), ring = smooth([[-41, 17.5], [-35.5, 11.5], [-30.6, 6], [-29, 1.2], [-30.4, -4], [-34, -8.5], [-37.5, -13]], 1.4);
  p.area(PAVER, oval(1), 0.15); for (const f of [0.28, 0.46, 0.64, 0.82]) p.band(PALE, oval(f), 0.1, 0.168, { closed: true }); p.curb(oval(1), { m: PALE, h: 0.17, w: 0.3 });
  p.walk(ring, 3, { m: PAVER, joint: PALE, h: 0.15, every: 1.9 }); for (const s of [[[-31, 7], [-26, 9.4], [-20.6, 9.2]], [[-30.4, -4], [-25, -5.4], [-21, -6.2]], [[-38, 7.5], [-34.8, 10.6]], [[-38.6, -5.2], [-34.4, -8.8]]]) p.walk(smooth(s, 1.4), 2.2, { m: PAVER, joint: PALE, h: 0.152 });
  stoneWall(arc(X, Y, rx + 0.5, 112, 248, 12, ry + 0.5), 0.75); for (const a of [128, 152, 180, 208, 232]) { const t = (a * PI) / 180; stoneBench(X + (rx - 1) * cos(t), Y + (ry - 1) * sin(t), a - 90); }
  p.area(GRAVEL, arc(-34.6, 1.2, 3.4, 0, 360, 24, 5.6).slice(0, -1), 0.12); scatter(arc(-34.6, 1.2, 3, 0, 360, 24, 5.2), 34, DESERT, 0.5, 0.8); for (let i = 0; i < 40; i++) { const a = i * 2.4; bloom(-34.6 + 3 * cos(a) * (0.86 + 0.1 * roll(i)), 1.2 + 5 * sin(a) * (0.88 + 0.1 * roll(i * 3)), YELLOW[i % 3], 0.28); }
}

// ---- Plants ----

/** Loose shrubs inside an outline. */
function scatter(ring, many, colors, r = 0.5, high = 0.7, { keep = () => true, seed = 1 } = {}) { const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); let i = 0, done = 0; while (done < many && i++ < many * 12) { const x = min(...xs) + (max(...xs) - min(...xs)) * roll(i * 1.7 + seed), y = min(...ys) + (max(...ys) - min(...ys)) * roll(i * 2.9 + seed * 3); if (!inside([x, y], ring) || !keep(x, y)) continue; done++; p.bush(x, y, r * (0.7 + 0.6 * roll(i * 5)), high * (0.7 + 0.6 * roll(i * 7)), { m: colors[i % colors.length] }); } }
/** A shrub clipped to a ball. */
const ball = (x, y, r = 0.62) => k.post(CLIPPED[floor(roll(x + y * 3) * 3)], x, y, [[r * 0.55, 0.05], [r * 0.93, r * 0.42], [r, r * 0.85], [r * 0.86, r * 1.35], [r * 0.45, r * 1.7], [0.05, r * 1.8]], 10);
/** An agave: a rosette of stiff pointed leaves. */
function agave(x, y, r = 0.7) { const b = g(x, y) + 0.12; for (let i = 0; i < 16; i++) { const a = i * 2.4, up = 0.25 + 0.75 * (i / 16), c = [cos(a), sin(a)], d = [-c[1], c[0]], q = (t, w, z) => [x + c[0] * t + d[0] * w, y + c[1] * t + d[1] * w, b + z], tip = q(r * (1.05 - up * 0.6), 0, r * up * 1.05), L = q(r * 0.3, -0.09, r * up * 0.4), R = q(r * 0.3, 0.09, r * up * 0.4), O = q(0.04, 0, 0); for (const t of [[O, R, L], [L, R, tip]]) { k.tri("planting #8ba394", ...t); k.tri("planting #7a9283", ...t.reverse()); } } }
/** A low date palm: a short trunk under a wide fountain of drooping fronds. */
function date(x, y, r = 2.7, trunk = 0.9) {
  const b = g(x, y); k.post("paint #7d6349", x, y, [[0.34, -0.1], [0.4, trunk * 0.7], [0.3, trunk + 0.15]], 9);
  for (let i = 0; i < 30; i++) {
    const a = i * 2.3999 + x, up = 1.5 - 1.55 * (i / 30), c = [cos(a), sin(a)], d = [-c[1], c[0]], R = r * (0.72 + 0.34 * (i / 30)), at = (t) => [R * t, trunk + 0.1 + r * 0.95 * (up * t - 0.95 * t * t)], N = 5, m = i % 3 ? "planting #54743c" : "planting #668648";
    for (let j = 0; j < N; j++) { const [q, z] = at(j / N), [q1, z1] = at((j + 1) / N), w = 0.34 * sin(PI * (0.14 + 0.8 * (j / N))), w1 = j === N - 1 ? 0.02 : 0.34 * sin(PI * (0.14 + 0.8 * ((j + 1) / N))), P = (t, v, h) => [x + c[0] * t + d[0] * v, y + c[1] * t + d[1] * v, b + h]; for (const s of [-1, 1]) { const f = [P(q, 0, z), P(q1, 0, z1), P(q1, s * w1, z1 - w1 * 0.55), P(q, s * w, z - w * 0.55)]; k.quad(m, ...f); k.quad(m, ...f.reverse()); } }
  }
}
for (const [x, y, r] of [[-6.4, -38.6, 2.8], [-9.6, -35.4, 2.6], [5.6, -38.8, 2.8], [9, -35.6, 2.7], [-6, 41.2, 2.6], [5.4, 41.6, 2.7], [9.6, 37.4, 2.5], [-26, -24.5, 2.3], [37.6, 21.4, 2.2], [42.6, -22.4, 2.3], [60.6, -52, 2.4]]) date(x, y, r);
// Rocks before the south point, among agaves.
for (let i = 0; i < 26; i++) { const x = -4 + 8 * roll(i * 3.1), y = -44.4 + 2.6 * roll(i * 5.3), r = 0.3 + 0.55 * roll(i * 7), b = g(x, y), n = 6; k.skin(i % 3 ? "stone #c7a593" : "stone #d6bcab", [[1, -0.1], [1.05, 0.4], [0.62, 0.95]].map(([q, z], j) => [Array.from({ length: n }, (_, c) => { const a = (c / n) * TAU + i, v = r * q * (0.75 + 0.5 * roll(i * 9 + j * 3 + c)); return [x + v * cos(a), y + v * sin(a) * 0.8]; }), b + r * z * 0.9])); }
for (const [x, y] of [[-6, -43.5], [5.4, -43], [-13, -38], [12, -36.4], [-20.6, -26.4], [24, -23.4], [30, -21.8], [70, -40], [69, -20], [70.4, 10], [-60, -57], [30, 17.6]]) agave(x, y, 0.8);
// Clipped balls and low hedges along the foot of the walls.
for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const t = i / 8, x = s * (2.6 + t * 8.2) - 0.4; ball(x, -41.6 + t * 9.6, 0.55 + 0.14 * roll(i)); ball(x, 42.4 - t * 9.4, 0.52 + 0.14 * roll(i * 2)); }
for (const y of [...Array(13)].map((_, i) => -16 + i * 2.6)) if (abs(y) > 3.6) { ball(-19.6, y, 0.7); if (y > 11 || y < -8.5) p.bush(-21.4, y + 1.2, 0.75, 0.9, { m: CLIPPED[1] }); }
scatter(BEDS[0], 60, DESERT, 0.42, 0.5, { keep: (x, y) => reachTo([x, y], SOUTH, false) > 1.7 && !(abs(x) < 11 && y > -36), seed: 5 }); scatter(BEDS[1], 60, DESERT, 0.45, 0.55, { keep: (x, y) => reachTo([x, y], NORTH, false) > 1.7 && !(abs(x) < 11 && y < 37), seed: 8 }); scatter(BEDS[2], 26, CLIPPED, 0.6, 0.9, { keep: (x) => x > 18.4, seed: 3 });
for (const { at: q, n, t } of walked(SOUTH, 0.55, { from: 3 })) if (t < 76 && floor(t / 7) % 2 === 0) for (const o of [1.45, 1.85]) bloom(q[0] - n[0] * -o, q[1] - n[1] * -o, (floor(t / 14) % 2 ? YELLOW : PANSY)[floor(t * 1.8 + o * 3) % 3], 0.2);
// Red flowers in a curve before the carved front, with gray leaves at their edge.
{ const cx = 30.9, cy = 0.3; p.area("dull #6d5340", [...arc(cx, cy, 10.5, -46, 46, 20), ...arc(cx, cy, 12.7, 42, -42, 20)], 0.16); for (const [r, m, s] of [[10.95, RED, 0.46], [11.45, RED, 0.46], [11.9, ["planting #e58aa0", "planting #f3efe6"], 0.46], [12.35, ["planting #9aa58d", "planting #a9b39c"], 0.5]]) for (const [i, { at: q }] of walked(arc(cx, cy, r, -41, 41, 40), s).entries()) bloom(q[0], q[1], m[i % m.length], 0.34, 0.23); }
for (const s of [1, -1]) for (let i = 0; i < 9; i++) { ball(48.5 + i * 1.9, 1 + s * 2.7, 0.42); for (const d of [0.7, 1.2]) bloom(48.5 + i * 1.9 + d, 1 + s * 2.6, RED[i % 4], 0.22); }
// Creosote, sage and rocks in the gravel by the street and in the west garden.
for (const [r, n, s] of [[[[66.9, -56], [72.6, -56], [72.6, -1.5], [66.9, -1.5]], 44, 11], [[[66.9, 3.5], [72.6, 3.5], [72.6, 21], [66.9, 21]], 18, 12], [[[-114, -60], [-104, -60], [-104, 90], [-114, 106]], 60, 13], [[[-78, -56], [-68, -56], [-79, 0], [-76, 30], [-66, 52], [-74, 58], [-88, 40], [-88, 0]], 40, 14]]) scatter(r, n, DESERT, 0.6, 0.75, { seed: s });

// ---- Walls of rose-colored stone ----

stoneWall([[-30, -26.4], [-27.4, -30.6], [-23.4, -32.6], [-21, -31.4]], 0.7); stoneWall([[-26.4, -22], [-23.4, -24.8], [-20.6, -28.8]], 0.55); stoneWall([[18.6, -28.4], [24.6, -24.7], [30, -23.2], [35.4, -22.9]], 0.65);
for (const [x, y] of [[17.4, -27.2], [20, -25.2], [22.7, -23.4], [26.2, -20.6], [30.4, -19.6]]) { stoneRing(x, y, 1.15, 0.5); k.disc("dull #6d5340", x, y, 0, 0.95, 0.46, 14); p.bush(x, y, 0.85, 1.35, { m: "planting #4d6b38" }); }
stoneWall(arc(51, 14, 7.2, -30, 62, 10), 0.6); for (const [x, y, t] of [[53.6, 17.4, -48], [55.2, 12.6, 82], [51.4, -9.4, -30], [47.2, -16.6, 60], [41.6, 19.4, 75]]) stoneBench(x, y, t);
// A long raised bed on the south lawn, near the fence.
{ const r = [[-12, -56.4], [11.5, -56.4], [11.5, -53.6], [-12, -53.6]]; for (let i = 0; i < 4; i++) stoneWall([r[i], r[(i + 1) % 4]], 0.5); p.area("dull #6d5340", [[-11.8, -56.2], [11.3, -56.2], [11.3, -53.8], [-11.8, -53.8]], 0.2); for (let x = -11.4; x < 11.2; x += 0.56) for (const [j, y] of [-55.9, -55.4, -54.9, -54.4].entries()) bloom(x + (j % 2) * 0.26, y, (floor((x + 12) / 3.4) % 2 ? YELLOW : PANSY)[floor((x + 12) * 3 + j) % 3], 0.42, 0.24); }

// ---- The white fence, with small arches over every second gap ----

const FENCES = [[[-56, -58.2], [-13.8, -58.2]], [[-13.8, -58.2], [13.4, -58.2]], [[13.4, -58.2], [59.4, -58.2]], [[59.4, -58.2], [66.1, -51.5]], [[66.1, -51.5], [66.1, -1.3]], [[66.1, 3.3], [66.1, 21.6]]];
for (const [a, b] of FENCES) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), n = round(L / 2.3), w = L / n, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  for (let i = 0; i < n; i++) {
    const P = (t, z) => { const s = [i, i + 1].map((c) => { const q = [a[0] + u[0] * w * c, a[1] + u[1] * w * c]; return g(...q); }); return [a[0] + u[0] * (w * i + t), a[1] + u[1] * (w * i + t), s[0] + ((s[1] - s[0]) * t) / w + z]; };
    for (const t of [0.04, w - 0.04]) k.bar(FENCE, P(t, -0.1), P(t, 1.62), 0.07); for (const z of [0.14, 1.33, 1.54]) p.rod(FENCE, P(0.04, z), P(w - 0.04, z), 0.034);
    const N = 9, d = (w - 0.2) / N; for (let j = 0; j <= N; j++) p.rod(FENCE, P(0.1 + j * d, 0.14), P(0.1 + j * d, 1.58), 0.026);
    for (let j = 0; j < N; j += 2) for (let q = 0; q < 4; q++) { const f = (v) => P(0.1 + (j + 0.5 - 0.5 * cos((v / 4) * PI)) * d, 1.56 + 0.24 * sin((v / 4) * PI)); p.rod(FENCE, f(q), f(q + 1), 0.028); }
  }
}
for (const [x, y, t] of [[-6.6, -58.9, 0], [-5.1, -58.7, 12], [7.4, -58.7, -12], [8.9, -58.9, 0], [-56.8, -58.2, 90], [66.1, -2.4, 90], [66.1, 4.4, 90], [66.1, 22.4, 90]]) standing(x, y, t, 1.4, 1.75);

// ---- The name sign at the corner of the two streets, a model of its own ----

if (part === "sign") {
  k.s.sets.clear();
  const X = 65.4, Y = -57.6, turn = 45, a = (turn * PI) / 180, u = [cos(a), sin(a)], n = [u[1], -u[0]], b = max(g(X, Y), g(X + n[0] * 2, Y + n[1] * 2)), Q = (v, z, o) => [X + u[0] * v + n[0] * o, Y + u[1] * v + n[1] * o, b + z], slab = (m, wide, thick, z0, z1, o = 0) => k.prism(m, rect(X + n[0] * o, Y + n[1] * o, wide, thick, turn), b + z0, b + z1, { base: true });
  slab(PINK, 5, 0.42, -0.6, 0.84); for (const v of [-1.25, 0, 1.25]) k.bar("paint #97705f", Q(v, 0, 0.212), Q(v, 0.84, 0.212), 0.02); slab(PINK, 5.6, 0.62, 0.84, 1.62); slab(PINK, 5.7, 0.72, 0.84, 0.9); slab(PINKTOP, 5.42, 0.1, 0.95, 1.55, 0.3);
  text(k, GOLD, "Las Vegas Nevada Temple".toUpperCase(), 0.175, (v, z) => Q(v, 1.3 + z, 0.362)); text(k, GOLD, "The Church of Jesus Christ of Latter-day Saints".toUpperCase(), 0.115, (v, z) => Q(v, 1.08 + z, 0.362), { gap: 0.05 });
  for (const s of [-1, 1]) { const [x, y] = Q(s * 3.7, 0, -0.3); standing(x, y, turn + s * 14, 1.5, 2.05); const [lx, ly] = Q(s * 1.7, 0, 2.3), z = g(lx, ly); k.post("concrete #b9b3a8", lx, ly, [[0.24, 0], [0.24, 0.2]], 12); k.post(IRON, lx, ly, [[0.04, 0.2], [0.04, 0.5]], 6); k.bar(IRON, [lx - u[0] * 0.22, ly - u[1] * 0.22, z + 0.58], [lx + u[0] * 0.22, ly + u[1] * 0.22, z + 0.58], 0.22); }
  const bed = [[-3.2, 0.5], [3.2, 0.5], [3.4, 1.4], [2, 2.9], [0, 3.4], [-2, 2.9], [-3.4, 1.4]].map(([v, o]) => Q(v, 0, o).slice(0, 2)); p.area("dull #6d5340", bed, 0.12); p.curb(bed, { m: PALE, h: 0.16 });
  for (let v = -3.1; v < 3.2; v += 0.36) for (let o = 0.7; o < 3.2; o += 0.36) { const [x, y] = Q(v + 0.12 * roll(v * 9 + o), 0, o + 0.12 * roll(o * 7 + v)); if (!inside([x, y], bed)) continue; bloom(x, y, abs(v) < 2.1 ? YELLOW[floor(roll(v * 5 + o * 3) * 3)] : PANSY[floor(roll(v * 3 + o * 7) * 5)], 0.26 + (abs(v) < 2.1 ? 0.06 : 0), 0.23); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const [x, y] = Q(s * (3.3 + i * 0.5), 0, 0.4 + 0.2 * i); p.bush(x, y, 0.55, 0.75, { m: CLIPPED[i % 3] }); }
  p.save(out); process.exit();
}

// ---- Lamps, and the parking on the north ----

/** A walk lamp: a dark pole whose round hood hangs to one side. */
function hood(x, y, turn = 0, tall = 4.4) { const a = (turn * PI) / 180, q = [x + 0.42 * cos(a), y + 0.42 * sin(a)], z = g(...q) + tall; k.post(IRON, x, y, [[0.11, -0.1], [0.11, 0.5], [0.075, 0.55], [0.07, tall + 0.05]], 8); k.bar(IRON, [x, y, z - 0.05], [...q, z - 0.05], 0.07); k.lathe(IRON, ...q, [[0.36, z - 0.18], [0.37, z - 0.06], [0.3, z + 0.1], [0.16, z + 0.2], [0.02, z + 0.23]], 14); k.lathe("lamp #ffe9c4", ...q, [[0.02, z - 0.2], [0.33, z - 0.17]], 14, { base: true }); k.lamps.push([...q, tall]); }
for (const { at: q, n } of walked(SOUTH, 13, { from: 5 })) hood(q[0] + n[0] * -1.6, q[1] + n[1] * -1.6, (atan2(n[1], n[0]) * 180) / PI); for (const { at: q, n } of walked(NORTH, 13, { from: 5 })) hood(q[0] + n[0] * 1.7, q[1] + n[1] * 1.7, (atan2(-n[1], -n[0]) * 180) / PI);
for (const [x, y, t] of [[-38.6, 9.6, 215], [-38.6, -7.4, 140], [52, 3.6, 270], [60, -1.6, 90], [47.8, 20.4, 225], [48.4, -17.4, 150]]) hood(x, y, t);
for (const { at: q, n } of walked(beside(DRIVE, 5).filter(([, y]) => y < 50), 26, { from: 12 })) hood(q[0], q[1], (atan2(-n[1], -n[0]) * 180) / PI, 5.2);
const LOT = [[-91, 109], [-53, 68], [-47, 73], [-33, 82], [-25, 80], [38, 27], [70, 26.4], [73, 30], [73, 156], [-32, 178], [-72, 150]];
p.area(ASPHALT, LOT, 0.09); p.area(ASPHALT, [[66, 23.4], [75, 23.4], [75, 30], [66, 30]], 0.1);
/** A planted strip with spaces on one or both sides. */
function row(a, b, sides = [1, -1], strip = 2) {
  const line = [a, b], full = 0.78; if (strip) { const L = beside(line, strip / 2), R = beside(line, -strip / 2), ring = [L[0], L[1], R[1], R[0]]; p.area(GRAVEL, ring, 0.17); p.curb(ring, { m: CURB, h: 0.2 }); for (const [i, { at: q, n }] of walked(line, 1.7, { from: 1 }).entries()) p.bush(q[0] + n[0] * 0.35 * sin(i * 2), q[1] + n[1] * 0.35 * sin(i * 2), 0.45 + 0.25 * roll(i + a[0]), 0.7, { m: DESERT[i % 5] }); }
  p.row(line, { sides, from: strip / 2 + 0.1, full, paint: WHITE });
}
for (const r of [[[-21, 76], [-3, 60], [1, -1]], [[-11, 91], [36, 47.5]], [[2.5, 99], [40, 65]], [[9, 109], [41, 80]], [[17, 118], [39, 98]], [[27, 128], [40, 116], [-1]], [[-79, 101], [-54, 74], [-1], 0], [[-64, 107], [-39, 82]], [[-60, 120], [-28, 90]], [[-48, 130], [-15, 99]], [[-29, 141], [1, 113]], [[-8, 154], [14, 134]], [[46.5, 136], [46.5, 100], [-1]], [[46.5, 92], [46.5, 68], [-1]], [[66, 142], [66, 44], [1], 0.8]]) row(...r);
for (const [x, y, t] of [[12, 70, -43], [24, 82, -43], [-22, 101, -43], [-46, 99, -43], [-14, 126, -43], [28, 107, -43], [55, 60, 0], [55, 100, 0], [55, 134, 0]]) p.lot(x, y, t);
for (const b of [[[64, 41], [66.8, 41], [66.8, 27], [55, 27], [56, 32]], [[67, 44], [73, 44], [73, 142], [67, 142]]]) { p.area(ROSE, b, 0.16); p.curb(b, { m: CURB, h: 0.19 }); } scatter([[67.4, 45], [72.6, 45], [72.6, 141], [67.4, 141]], 70, DESERT, 0.6, 0.8, { seed: 21 });

p.save(out);
console.log(`${p.cars} cars.`);
