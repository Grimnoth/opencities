// The grounds of the Frankfurt Temple in Friedrichsdorf: the round plaza of granite setts, a plain colonnade, two flat pools and the steps between them, low granite walls, red and green flower strips, clipped yews,
// meadow beds with grasses along the walls, the long skylight, lawns, curving walks with two round squares, benches, lights and the parking lot.
// Outlines follow the aerial photo of Hesse's survey office (HVBG, Datenlizenz Deutschland Zero 2.0) and OpenStreetMap's lawns and walks. The land is the office's terrain model.
// The paving and the planting follow photos on Wikimedia Commons: "Frankfurt-Germany-Temple-msu-1463-0845", "-0853", "-0859", "-0871" and "-0876" by Matthias Süßen (CC BY-SA 4.0).
// Which plant stands where in a bed and which parking spaces are taken is typical, not recorded.
//   node site/scripts/art/frankfurt-temple-grounds.mjs OUT.glb
import { gon, rect, roll, smooth } from "./temple-kit.mjs";
import { beside, GREEN, reachTo, site, walked, within } from "./south-jordan-parts.mjs";
import { arc, at, HALF, land, PLACE, PLAZA, RISERS, STAIR, TEMPLE, TERRACE, uv } from "./frankfurt-temple-land.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, cos, floor, hypot, max, min, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/frankfurt-temple-grounds.mjs OUT.glb");
// The land never lies under the map's own ground.
const p = site({ place: PLACE, at: TEMPLE, from: TEMPLE, land: (g, x, y) => max(land(x, y), g + 0.02) }), { k, ground } = p;
const GRANITE = "stone #d3d1ca", PALE = "stone #dfddd6", SETT = "dull #b7b5ae", SETT2 = "dull #aaa8a2", SLAB = "dull #cbc8c0", WALK = "dull #c9c4b8", WATER = "metal #7fa9b4", WALL = "stone #d2c8b2", CAP = "stone #ded6c4", MULCH = "dull #6d5443", BOX = "planting #3e5b34", YEW = "planting #2f4a2e", IRON = "metal #34383a", TONES = ["lawn #4f7a3b", "lawn #558140", "lawn #527d3e"];
const ccw = (r) => (r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) < 0 ? [...r].reverse() : r), up3 = (m, a, b, c) => { const n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (n >= 0) k.tri(m, a, b, c); else k.tri(m, a, c, b); };
const MID = arc(0, 0);
/** An upright side that faces the way `d` points. */
const outward = (m, q, d) => { const n = [q[1][1] - q[0][1], q[0][0] - q[1][0]]; k.quad(m, ...(n[0] * d[0] + n[1] * d[1] > 0 ? q : [q[1], q[0], q[3], q[2]])); };
/** A piece of the colonnade's ring between two radii and two angles, as a solid. */
function ringPart(m, r0, r1, a0, a1, low, high, { n = 14, top = m, cap = true, base = false } = {}) {
  const P = (r, i, z) => [...arc(r, a0 + ((a1 - a0) * i) / n), z];
  for (let i = 0; i < n; i++) {
    if (cap) { up3(top, P(r0, i, high), P(r1, i, high), P(r1, i + 1, high)); up3(top, P(r0, i, high), P(r1, i + 1, high), P(r0, i + 1, high)); }
    if (base) for (const t of [[P(r0, i, low), P(r1, i, low), P(r1, i + 1, low)], [P(r0, i, low), P(r1, i + 1, low), P(r0, i + 1, low)]]) { const [a, b, c] = t, q = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (q < 0) k.tri(m, a, b, c); else k.tri(m, a, c, b); }
    // Each side once, facing out. Drawn from both sides, the two would flicker through each other.
    const [x, y] = arc(1, a0 + ((a1 - a0) * (i + 0.5)) / n), d = [x - MID[0], y - MID[1]];
    outward(m, [P(r0, i, low), P(r0, i + 1, low), P(r0, i + 1, high), P(r0, i, high)], [-d[0], -d[1]]); outward(m, [P(r1, i, low), P(r1, i + 1, low), P(r1, i + 1, high), P(r1, i, high)], d);
  }
  for (const [i, j] of [[0, 1], [n, n - 1]]) { const e = P(r1, i, 0), f = P(r1, j, 0); outward(m, [P(r0, i, low), P(r1, i, low), P(r1, i, high), P(r0, i, high)], [e[0] - f[0], e[1] - f[1]]); }
}

// ---- Lawns ----
// Grass under everything, so no gap shows between a lawn and a wall.
p.area("lawn #4c7539", ccw([[-27.8, 30.6], [-14.8, 40.8], [-6, 47.2], [-3.6, 45.4], ...Array.from({ length: 13 }, (_, i) => arc(14.25, -43 + (i * 86) / 12)), [19.4, 45.2], [20.6, 47], [23, 49.4], [30.4, 47.4], [52, 3], [35, -17], [29.4, -25], [28.4, -34], [29, -42], [31, -50], [39.6, -55], [46.4, -62], [36.6, -69], [26, -74], [15, -74.6], [7, -73], [0, -68.4], [-8, -58], [-14, -51.4], [-23, -46.4], [-35.4, -40.8], [-44, -32.8], [-47.4, -25], [-48, -20.6], [-54.4, -16.4], [-55, -12], [-50.4, -8.4], [-47.6, -2], [-46, 3], [-40, 10.4], [-33, 19.6], [-29, 28.6]]), 0, 2);
p.area("lawn #4c7539", ccw([[22.9, 50], [31, 49.4], [42.8, 62.4], [40.7, 68.1], [45.6, 76], [44.6, 78.4], [22.8, 63.6]]), 0, 2);
const LAWN = { h: 0.03, tones: TONES, cell: 3 };
const WEST = [[-20.2, 32], [-28.3, -24], [-26.2, -26.4], [3.6, -52.6], [20.7, -66.2], [18.2, -67.9], [13.7, -69.4], [8.7, -68.8], [3.1, -66.8], [-7.8, -53], [-12.8, -48.1], [-20.1, -44.1], [-30.7, -39.5], [-36, -35.8], [-42.1, -29.7], [-44.2, -25.2], [-45.8, -20.6], [-42.6, -17.6], [-41.6, -14], [-42.8, -10], [-45.7, -7.3], [-43, 0.4], [-39.8, 4.8], [-34.2, 11.1], [-29.9, 17.8], [-25.7, 26.1]];
p.lawn(ccw(WEST), LAWN);
p.lawn(ccw([[-20, 32], [-14.9, 33.3], [-16.1, 25], [-17.8, 14.7], [-22.7, -20], [-23, -23.2], [-1.2, -46.2], [3.4, -52.2], [-26, -26.2], [-28, -23.8]]), { ...LAWN, tones: ["lawn #4a7238", "lawn #50783d", "lawn #4d753a"] });
p.lawn(ccw([[-1, -46.2], [13.3, -30.2], [16.8, -23.6], [18.6, -11], [22.7, 16.8], [30.9, 16], [34, 15.1], [37.2, 12.9], [40.2, 9.3], [44, 6.5], [51.6, 2.6], [34.3, -14.9], [29, -23.4], [26.1, -31.7], [26.2, -39.1], [27.7, -45.7], [29.2, -50.2], [27.4, -53], [27.3, -56.4], [28.6, -59.4], [23.4, -64.4], [21.2, -65.8], [3.8, -52.4]]), LAWN);
p.lawn(ccw([[17.4, 41.7], [24.8, 30.5], [23.4, 20], [25, 17], [34, 15.3], [50.6, 4], [30.6, 45], [22.6, 47], [20, 44.8]]), LAWN);
for (const r of [[[30.6, -60.8], [35.7, -61.6], [38.8, -59.7], [44.2, -63.5], [36.6, -68.6], [26, -73.6], [17.8, -74.3], [15, -71.5], [22.7, -69]], [[23.2, 50.4], [31, 49.7], [42.8, 62.4], [40.7, 68.1], [31.5, 64.2], [23.4, 57.6]], [[-33, 32.6], [-28.9, 27.2], [-31.8, 20.5], [-33.1, 21], [-39.2, 28.9], [-45.3, 36.1], [-36.7, 32.2]], [[-34.5, 17], [-34.2, 16.1], [-36, 13.2], [-44, 3.8], [-48.8, 7.9], [-43.3, 11.4], [-38.6, 14.6]], [[-51.6, -8.6], [-49, -8], [-45.8, 1.4], [-50.2, 6.6], [-51.3, 2.9], [-53.3, -5.9]], [[-54.8, -13.2], [-54, -10], [-62.8, -12.1], [-69.8, -17.6], [-63.7, -15.6]], [[-8.6, 40.2], [-7.4, 38.7], [-14.6, 33.8], [-19.7, 32.8]]]) p.lawn(ccw(r), LAWN);

// ---- Walks of granite setts, with darker edges ----
const walk = (points, wide) => { const line = points.length > 2 ? smooth(points, 1.6) : points; p.walk(line, wide, { m: WALK, h: 0.05, joint: "dull #b1aca0", every: 1.4 }); for (const s of [-1, 1]) p.band(SETT2, beside(line, (s * wide) / 2 - s * 0.12), 0.2, 0.06); };
walk([[2.4, 51.2], [-6, 45.2], [-14.6, 38.4], [-26.6, 29.4], [-31, 20.4], [-36.6, 11.4], [-44, 2.6], [-47, -5.2], [-47.6, -7.6]], 3.1);
walk([[-46.4, -20.2], [-45.6, -24.4], [-42.6, -31.2], [-34.6, -38.6], [-22.4, -44.6], [-13.6, -49.4], [-7, -56.2], [1.3, -66.6], [7.9, -71], [14.2, -70.4], [21.6, -67.6], [28.6, -60.2]], 2.9);
walk([[-54.6, -14.4], [-60.4, -15.9], [-68, -19.6], [-74, -26.5]], 3); walk([[-51.8, -8.6], [-57.6, -2.6]], 2.2); walk([[-44.2, 3.6], [-47.6, 5.6], [-57.8, 18.2]], 1.9);
walk([[29.4, -50.4], [27.2, -42], [26.6, -34], [28.9, -25.2], [34.3, -16.4]], 2.8); walk([[38.4, -58.6], [45.6, -62.9], [58.3, -74.3]], 2.8);
walk([[22.4, 62.2], [28.6, 65.6], [36, 71.2], [44.6, 77.4]], 2.8); walk([[22.8, 48.4], [27.4, 47.7], [31.8, 47]], 2); walk([[-26.8, 29.4], [-38.6, 43.4]], 2.2);
walk([[-7, 39.9], [-14.2, 34.3], [-15.4, 28], [-14.9, 23.4], [-12.6, 21.2], [-10, 20.6]], 1.5); walk([[-14.6, -23.2], [-16.9, -25.4], [-15.9, -28.6], [-10.8, -35.4], [-7, -40.6], [0.9, -43.6]], 1.2);
/** A round square where walks meet, with a bed of flowers in its middle and curved benches at its edge. */
function round([x, y], r, seats, colors) {
  k.disc(WALK, x, y, 2.3, r, 0.14, 48); for (const q of [r - 0.12, 2.42]) k.disc(SETT2, x, y, q - 0.11, q + 0.11, 0.16, 48);
  for (let q = 3.2; q < r - 0.4; q += 0.8) k.disc("dull #b1aca0", x, y, q - 0.018, q + 0.018, 0.155, 40); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; p.band("dull #b1aca0", [[x + 2.6 * cos(a), y + 2.6 * sin(a)], [x + (r - 0.2) * cos(a), y + (r - 0.2) * sin(a)]], 0.04, 0.072); }
  k.post(GRANITE, x, y, [[2.32, -0.2], [2.32, 0.3], [2.1, 0.3], [2.1, 0.2]], 36, { cap: false }); k.bed(gon(x, y, 2.08, 20), { colors, step: 0.34, edge: null, high: 0.42, band: 0.55, soil: MULCH, leaf: "planting #4c7038" });
  for (const a0 of seats) for (let i = 0; i < 5; i++) { const [a, b] = [a0 - 14 + i * 5.6, a0 - 14 + (i + 1) * 5.6].map((v) => (v * PI) / 180), R = r - 0.75, q = (A, R2, z) => [x + R2 * cos(A), y + R2 * sin(A), ground(x, y) + 0.14 + z]; for (const [r0, z] of [[R - 0.42, 0.44], [R - 0.27, 0.44], [R - 0.12, 0.44]]) k.bar("paint #7d5f45", q(a, r0, z), q(b, r0, z), 0.12, 0.05); for (const z of [0.6, 0.76]) k.bar("paint #7d5f45", q(a, R + 0.04, z), q(b, R + 0.04, z), 0.05, 0.12); if (i % 2 === 0) { k.bar(IRON, q(a, R - 0.42, 0), q(a, R - 0.42, 0.42), 0.05); k.bar(IRON, q(a, R, 0), q(a, R + 0.05, 0.82), 0.05); k.bar(IRON, q(a, R - 0.42, 0.4), q(a, R, 0.4), 0.05); } }
}
round([-48.2, -14], 6.4, [208, 243], ["planting #8f5aa3", "planting #d9b13c", "planting #eee9da", "planting #b3566f"]); round([33.4, -55.2], 6.2, [262, 291], ["planting #c12f3d", "planting #c93a45", "planting #b52838", "planting #efe6d2"]);

// ---- The plaza: setts laid in arcs around the tower, between bands of smooth granite ----
const TW = at(51.95, 0.45), inPlaza = (q) => within(q, PLAZA) && hypot(q[0] - TW[0], q[1] - TW[1]) > 1.5;
p.area(SETT, ccw(PLAZA), 0.04, 1.5);
{
  const z = -1 + 0.125, seg = (m, r0, r1, a0, a1, h = z) => { const P = (r, a) => [TW[0] + r * cos(a), TW[1] + r * sin(a), h]; if (inPlaza(P(r0, (a0 + a1) / 2)) && inPlaza(P(r1, a0)) && inPlaza(P(r1, a1))) k.quad(m, P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1)); };
  for (let r = 4.3; r < 16; r += 0.42) { const n = max(20, floor(r * 6)); for (let i = 0; i < n; i++) seg(i % 3 ? "dull #95938d" : "dull #a19f99", r, r + 0.035, (i / n) * 2 * PI, ((i + 1) / n) * 2 * PI); }
  for (let r = 4.3, j = 0; r < 14.5; r += 0.42, j++) { const n = floor((2 * PI * r) / 0.62); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) / 2) / n) * 2 * PI, w = 0.014 / r; seg("dull #9b9993", r, r + 0.42, a - w, a + w); } }
  for (let i = 0; i < 48; i++) { const [a, b] = [i, i + 1].map((v) => (v / 48) * 2 * PI); seg(SLAB, 2.2, 4.1, a, b, z + 0.02); for (const r of [7.4, 11]) seg(SLAB, r, r + 0.5, a, b, z + 0.02); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI; seg("dull #aaa79f", 2.6, 4.1, a - 0.006, a + 0.006, z + 0.03); }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI + 0.147, d = [cos(a), sin(a)]; for (let r = 4.1; r < 15; r += 0.75) { const q = [r, r + 0.72].map((v) => [TW[0] + d[0] * v, TW[1] + d[1] * v]); if (q.every(inPlaza)) { const n = [-d[1] * 0.42, d[0] * 0.42], h = z + 0.02; k.quad(SLAB, [q[0][0] - n[0], q[0][1] - n[1], h], [q[1][0] - n[0], q[1][1] - n[1], h], [q[1][0] + n[0], q[1][1] + n[1], h], [q[0][0] + n[0], q[0][1] + n[1], h]); } } }
}

// ---- The steps, the terrace before the doors and the colonnade ----
for (let i = 0; i < RISERS; i++) { const r = 9.2 + i * 0.335; ringPart(GRANITE, r, i === RISERS - 1 ? 11.4 : r + 0.36, -STAIR, STAIR, -1.3, -1 + (i + 1) / RISERS + (i === RISERS - 1 ? 0.02 : 0), { n: 12, top: PALE }); ringPart("paint #8d8c86", r - 0.004, r + 0.012, -STAIR, STAIR, -1 + (i + 1) / RISERS - 0.012, -1 + (i + 1) / RISERS + 0.022, { n: 12 }); }
ringPart(SLAB, 11.35, 14.3, -HALF, HALF, -0.3, 0.05, { n: 24 }); { const q = [arc(14.2, -8), arc(14.2, 8), at(40.1, 1.3), at(40.1, -1.3)]; k.prism(SLAB, ccw(q), -0.3, 0.06); for (const r of [12.2, 13.1]) ringPart("dull #aeaba3", r, r + 0.02, -HALF, HALF, 0, 0.055, { n: 24 }); for (let a = -40; a < 41; a += 5) ringPart("dull #aeaba3", 11.4, 14.25, a - 0.05, a + 0.05, 0, 0.055, { n: 1 }); }
// The colonnade is a simple shape: a plain flat roof on plain square columns.
{
  const LO = 2.84, HI = 3.42; ringPart(PALE, 11.35, 14.1, -HALF, HALF, LO, HI, { n: 28, base: true });
  for (const s of [-1, 1]) for (const a of [21.6, 31, 40.6]) for (const r of [11.78, 13.66]) { const [x, y] = arc(r, a * s); k.prism(PALE, ccw(rect(x, y, 0.5, 0.5, -98.45 - a * s)), 0.02, LO, { cap: false }); }
}
// ---- The fountains, as simple shapes: a flat pool with a plain rim on each side of the steps ----
for (const s of [-1, 1]) {
  const [a0, a1] = [STAIR, 54], S2 = (r0, r1, b0, b1, ...o) => ringPart(o[0], r0, r1, min(s * b0, s * b1), max(s * b0, s * b1), ...o.slice(1));
  S2(8.0, 8.4, a0, a1, GRANITE, -1.3, 0.04, { top: PALE }); S2(11.0, 11.42, a0, a1, GRANITE, -1.3, 0.04, { top: PALE });
  for (const [b0, b1] of [[a0, a0 + 2], [a1 - 6, a1]]) S2(8.4, 11.0, b0, b1, GRANITE, -1.3, 0.04, { n: 3, top: PALE }); S2(8.4, 11.0, a0 + 2, a1 - 6, WATER, -1.2, -0.1);
}

// ---- Low granite walls ----
/** A wall of blocks with a wider cap along a line, level with the higher ground beside it. */
function lowWall(line, { high = 0.45, wide = 0.42, m = WALL, cap = CAP, blocks = 1.25 } = {}) {
  const all = walked(line, blocks); all.push({ at: line.at(-1), d: all.at(-1).d, n: all.at(-1).n });
  const top = (q, n) => max(ground(q[0] + n[0] * 0.7, q[1] + n[1] * 0.7), ground(q[0] - n[0] * 0.7, q[1] - n[1] * 0.7), ground(...q)) + high;
  for (let i = 0; i + 1 < all.length; i++) { const [a, b] = [all[i], all[i + 1]], n = a.n, l = hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]); if (l < 0.05) continue; const za = top(a.at, n), zb = top(b.at, n), lo = min(ground(...a.at), ground(...b.at)) - 1.1;
    for (const [w, d0, d1, mm] of [[wide / 2, null, 0.13, m], [wide / 2 + 0.05, 0.13, 0, cap]]) { const Q = (q, s, z) => [q[0] + n[0] * w * s, q[1] + n[1] * w * s, z], z0 = d0 === null ? [lo, lo] : [za - d0, zb - d0], z1 = [za - d1, zb - d1];
      for (const s of [1, -1]) { const t = [Q(a.at, s, z0[0]), Q(b.at, s, z0[1]), Q(b.at, s, z1[1]), Q(a.at, s, z1[0])]; k.quad(mm, ...(s < 0 ? t : t.reverse())); }
      k.quad(mm, Q(a.at, -1, z1[0]), Q(b.at, -1, z1[1]), Q(b.at, 1, z1[1]), Q(a.at, 1, z1[0])); for (const [e, i2] of [[a.at, 0], [b.at, 1]]) { const t = [Q(e, -1, z0[i2]), Q(e, 1, z0[i2]), Q(e, 1, z1[i2]), Q(e, -1, z1[i2])]; k.quad(mm, ...(i2 ? t : t.reverse())); } }
    for (const s of [1, -1]) k.bar("paint #a39a85", [a.at[0] + n[0] * (wide / 2 + 0.004) * s, a.at[1] + n[1] * (wide / 2 + 0.004) * s, lo + 1], [a.at[0] + n[0] * (wide / 2 + 0.004) * s, a.at[1] + n[1] * (wide / 2 + 0.004) * s, za - 0.13], 0.018); }
}
lowWall([[-26.2, -26.2], [3.8, -52.4]], { high: 0.5, wide: 0.5 }); lowWall([[-17.6, 14.7], [-20, -1.6], [-22.7, -20.2], [-23, -23]], { high: 0.3 }); lowWall([[-16.1, 25], [-17.6, 14.7]], { high: 0.25 });
lowWall([[16.8, 41.9], [24.7, 30.3], [23.3, 20.6]], { high: 0.32 }); lowWall([[22.5, 16.6], [20.6, 3], [18.4, -11], [16.7, -23.2], [13.4, -29.8]], { high: 0.32 }); lowWall([[13.2, -30.2], [-1.2, -46]], { high: 0.32 });
lowWall([[16.4, 42.4], [19, 44.9]], { high: 0.4 }); for (const l of [[[14, -2.9], [18.4, -9.6]], [[8, -26.2], [12, -31.4]], [[-13.6, 4.6], [-18.8, 5.2]], [[14.4, 32.8], [18.2, 35.4]], [[-7.4, 40.4], [-3, 34.4]]]) lowWall(l, { high: 0.16, wide: 0.5 });
p.curb([[-20.2, 32], [-28.3, -24], [-26.2, -26.2]], { m: CAP, closed: false, h: 0.14, w: 0.24 }); p.curb([[-50.1, 1.4], [-49.3, -0.6], [-50.4, -3.6], [-53.2, -5.9], [-60, -9.9], [-69, -16.4]], { m: CAP, closed: false, h: 0.1, w: 0.2 });

// ---- The long skylight west of the temple ----
{
  const q = [[-21.4, 15], [-17.9, 14.5], [-21.6, -10.5], [-25.2, -11]], z = q.map(([x, y], i) => max(land(x - (i === 0 || i === 3 ? 0.8 : 0), y) + 0.35, (i === 0 || i === 3 ? 1.35 : 0.75))), P = (s, t, h = 0) => { const a = [0, 1].map((j) => q[0][j] + (q[3][j] - q[0][j]) * s), b = [0, 1].map((j) => q[1][j] + (q[2][j] - q[1][j]) * s), za = z[0] + (z[3] - z[0]) * s, zb = z[1] + (z[2] - z[1]) * s; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t + h]; }, N = 26;
  k.skin(PALE, [[ccw(q), -1.2], [ccw(q), min(...z) - 0.12]], { cap: false }); for (const [a, b] of [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0, 1]], [[0, 1], [0, 0]]]) { const A = P(...a, -0.02), B = P(...b, -0.02), t = [[A[0], A[1], -0.9], [B[0], B[1], -0.9], B, A]; k.quad(PALE, ...t); k.quad(PALE, ...t.reverse()); k.bar(PALE, P(...a, 0.05), P(...b, 0.05), 0.36, 0.16); }
  for (let i = 0; i < N; i++) { const [a, b] = [i / N, (i + 1) / N], t = [P(a, 0.04, 0.02), P(b, 0.04, 0.02), P(b, 0.96, 0.02), P(a, 0.96, 0.02)]; k.quad(i % 7 === 3 ? "glass #a9bcc4" : "glass #8fa6b2", ...t); if (i) k.bar("metal #c8cdce", P(a, 0.02, 0.05), P(a, 0.98, 0.05), 0.06, 0.07); } for (const t of [0.34, 0.67]) k.bar("metal #c8cdce", P(0, t, 0.05), P(1, t, 0.05), 0.05, 0.06);
}

// ---- Planting ----
/** The shared greens for a shrub, as plants. */
const green = (luck) => GREEN[floor(luck * 4)].replace(/^\w+/, "planting");
const F = Math.PI / 180, RED = ["planting #c8303c", "planting #d23f49", "planting #b92634"], MEADOW = [[0.24, 0.42, 0.5, "planting #5f7f3f"], [0.16, 0.4, 0.42, "planting #7f9650"], [0.16, 0.42, 0.55, "planting #557a3a"], [0.14, 0.36, 0.5, "planting #4c7036"], [0.08, 0.34, 0.45, "planting #a39d52"], [0.14, 0.4, 0.6, "planting #44653a"], [0.08, 0.36, 0.42, "planting #8c9c5c"]];
/** A tuft of feathery grass. */
const grass = (x, y, h = 0.85) => { const g = ground(x, y) + 0.1; for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + x, r = h * (0.22 + 0.2 * roll(i * 3 + x + y)), m = i % 3 ? "planting #c9b27e" : "planting #b9925f", q = [x + r * cos(a), y + r * sin(a), g + h * (0.8 + 0.25 * roll(i + y))]; k.bar("planting #93955a", [x + 0.05 * cos(a), y + 0.05 * sin(a), g], [x + r * 0.5 * cos(a), y + r * 0.5 * sin(a), g + h * 0.55], 0.03); k.bar(m, [x + r * 0.5 * cos(a), y + r * 0.5 * sin(a), g + h * 0.55], q, 0.045); } };
/** Low blossoms in an outline, in rows. */
const drift = (ring, colors, { step = 0.42, high = 0.3, clear = 0.18, leaf = "planting #46683a" } = {}) => { const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); let row = 0; for (let x = min(...xs); x < max(...xs); x += step, row++) for (let y = min(...ys) + (row % 2) * step * 0.5; y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * 0.14, y + (roll(y * 5 + x) - 0.5) * 0.14]; if (!within(q, ring) || reachTo(q, ring) < clear) continue; const g = ground(...q) + 0.12, h = high * (0.8 + 0.4 * roll(x + y * 3)), t = roll(x * 3 + y) * 70; k.skin(leaf, [[gon(...q, step * 0.42, 5, t), g], [gon(...q, step * 0.5, 5, t), g + h * 0.6]]); k.skin(colors[floor(roll(x * 11 + y * 3) * colors.length)], [[gon(...q, step * 0.44, 5, t + 30), g + h * 0.58], [gon(...q, step * 0.36, 5, t + 30), g + h], [gon(...q, step * 0.1, 5, t + 30), g + h * 1.08]]); } };
const soil = (r, h = 0.05) => p.area(MULCH, ccw(r), h, 1.5), yew = (x, y, r = 0.72, h = 1.75) => k.post(YEW, x, y, [[r * 0.82, 0], [r, h * 0.3], [r * 0.98, h * 0.7], [r * 0.8, h * 0.93], [r * 0.35, h]], 12);
/** A bed of meadow plants, taller shrubs and grasses. */
const meadow = (r, { every = 0.72, grasses = 0.1, shrubs = 0.035, blooms = ["planting #d9683a", "planting #c94a3a", "planting #e0b33e", "planting #8a63a8"] } = {}) => { const ring = ccw(r); soil(ring); const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); let i = 0; for (let x = min(...xs) + 0.3; x < max(...xs); x += every) for (let y = min(...ys) + (i % 2) * every * 0.5; y < max(...ys); y += every, i++) { const q = [x + (roll(i * 3) - 0.5) * 0.4, y + (roll(i * 5 + 1) - 0.5) * 0.4]; if (!within(q, ring) || reachTo(q, ring) < 0.4) continue; const l = roll(i * 7.7 + x); if (l < grasses) grass(...q, 0.75 + roll(i) * 0.35); else if (l < grasses + shrubs) p.bush(...q, 0.62, 1.05, { m: green(roll(i + 4)), luck: roll(i + 4) }); else { const m = MEADOW[floor(min(0.999, 0.5 + 0.5 * sin(q[0] * 0.55 + 2 * sin(q[1] * 0.31)) * 0.75 + (roll(i * 1.7 + 3) - 0.5) * 0.45 > 0 ? min(0.999, 0.5 + 0.37 * sin(q[0] * 0.55 + 2 * sin(q[1] * 0.31)) + (roll(i * 1.7 + 3) - 0.5) * 0.26) : 0) * MEADOW.length)]; p.bush(...q, m[1], m[2] * 0.8, { m: m[3], bloom: roll(i * 2.3) < 0.13 ? blooms[floor(roll(i) * blooms.length)] : undefined, luck: roll(i) }); } } };
// Along the west side.
meadow([[-6.6, 37.8], [-3.7, 34.4], [-11.2, 24.6], [-14, 23.8], [-14.5, 28], [-13.6, 33]]); meadow([[-16.2, 23], [-13.6, 20], [-10, 19.6], [-9.4, 19], [-12, 4.8], [-18.6, 5.8], [-17.2, 14.6]]); meadow([[-18.9, 4.2], [-14.2, 4], [-15, 2.6], [-12.9, -0.4], [-15.2, -17], [-17.8, -18.8], [-22, -19.8], [-20.2, -7]], { grasses: 0.07 });
soil([[-22.4, -20.4], [-18.2, -19.4], [-15, -23.2], [-17.6, -25.6]]); meadow([[-14.2, -24.2], [-15.4, -26.6], [-9.6, -34.6], [-6.4, -39.4], [-4.6, -37], [-6.4, -35.6]], { grasses: 0.16 }); meadow([[-22.6, -22.6], [-17.6, -26.4], [-7.6, -41], [-1.4, -45.4]], { shrubs: 0.09 });
// Around the south point, and along the east side.
meadow([[-3.6, -37], [-6, -39.4], [0.4, -42.8], [11.4, -31.6], [7.6, -26.6]], { grasses: 0.08 }); meadow([[8.8, -26], [12.6, -30.8], [16, -23.4], [12.4, -23.2]]); meadow([[12.2, -5.2], [14, -3.6], [18, -9.8], [16.4, -22.6], [12.2, -22.8], [10.2, -20.6]]); meadow([[14.6, 16.6], [13.1, 1], [15, -2], [18.4, -8.6], [22.2, 16.2], [19, 19.4]]); meadow([[14.6, 32.2], [18.6, 34.8], [18, 38.8], [24, 30.2], [22.9, 21.6], [19.8, 24.6], [17.6, 22.4]]);
// Clipped yews between the windows.
for (const [x, y] of [[-10.3, 18], [-11, 13.4], [-11.9, 9], [-12.9, 6.6], [-14, 0.4], [-13.7, -3.2], [-14.4, -8], [-15.2, -12.2], [-16, -15.4], [15.5, 14], [15, 9.7], [14.5, 5.3], [14.4, 2], [12.8, -7], [12.1, -12], [11.3, -16.2], [10.9, -19.6], [17, 16.8], [-11.6, 22.6]]) yew(x, y);
// The two sides of the entrance: red flowers in a curved strip, and boxwood before and behind it.
for (const s of [-1, 1]) {
  const strip = (r0, r1, a0, a1, n = 14) => ccw([...Array.from({ length: n + 1 }, (_, i) => arc(r0, s * (a0 + ((a1 - a0) * i) / n))), ...Array.from({ length: n + 1 }, (_, i) => arc(r1, s * (a1 - ((a1 - a0) * i) / n)))]);
  const near = strip(14.35, 16, 12, 43), red = strip(16.1, 17.6, 20, 44.5), far = strip(18.3, 20.2, 27, 43);
  soil(near); drift(near, ["planting #4a6b39", "planting #54763f", "planting #44633a"], { step: 0.5, high: 0.5, leaf: BOX }); soil(red, 0.055); drift(red, RED, { step: 0.36, high: 0.3 }); p.curb(red, { m: CAP, h: 0.12, w: 0.1 }); soil(far); drift(far, ["planting #4a6b39", "planting #3f5f35"], { step: 0.55, high: 0.55, leaf: BOX }); for (const [r, a] of [[15.2, 20], [15.2, 34]]) { const [x, y] = arc(r, s * a); p.bush(x, y, 0.75, 1.2, { m: "planting #3b5a33" }); }
  p.band(CAP, Array.from({ length: 11 }, (_, i) => arc(17.95, s * (25 + i * 1.9))), 0.5, 0.05);
}
// The curved ground cover along the lawn, and flowers around the plaza.
meadow([[2, 52.4], [0.2, 50.8], [-10.4, 43.6], [-11.8, 45.4], [0.4, 54.4], [1.8, 54.4]], { grasses: 0.04 }); for (const [i, { at: [x, y] }] of walked([[23.6, 59], [26, 61.2], [31, 64.6], [37.4, 69.6], [43.4, 74]], 2.7).entries()) { k.post("paint #6a5442", x, y, [[0.07, 0], [0.06, 1.3]], 6); k.lathe(i % 2 ? "planting #5d7f42" : "planting #56773d", x, y, [[0.05, ground(x, y) + 1.05], [0.75, ground(x, y) + 1.5], [0.95, ground(x, y) + 2.1], [0.75, ground(x, y) + 2.8], [0.05, ground(x, y) + 3.15]], 12); }
for (const [x, y, r] of [[-38.6, -1, 1.45], [-30.4, 21.8, 0.01]]) if (r > 1) k.post("planting #41633a", x, y, [[r * 0.8, 0], [r, 0.5], [r * 1.02, 1.1], [r * 0.85, 1.75], [r * 0.45, 2.15], [0.05, 2.25]], 18);
for (let i = 0; i < 15; i++) { const t = i / 14, x = 24.6 + t * 6, y = 57.6 - t * 6.4; p.bush(x + (roll(i) - 0.5) * 2.4, y, 0.7, 0.9, { m: green(roll(i * 3 + 1)), bloom: roll(i * 3) < 0.3 ? "planting #b86f9a" : undefined }); }

// ---- Lights: louvered bollards along the walks, and small floodlights in the beds ----
const bollard = (x, y) => { k.post("metal #8d918f", x, y, [[0.1, 0], [0.1, 0.62]], 12); for (let i = 0; i < 4; i++) { k.post("lamp #ffe9bf", x, y, [[0.075, 0.62 + i * 0.07], [0.075, 0.665 + i * 0.07]], 10, { cap: false }); k.post("metal #8d918f", x, y, [[0.1, 0.665 + i * 0.07], [0.1, 0.69 + i * 0.07]], 12); } k.post("metal #8d918f", x, y, [[0.1, 0.9], [0.1, 1.02], [0.02, 1.04]], 12); };
for (const line of [[[-8, 41.6], [-27.4, 27], [-38, 6.8], [-45.6, -5.4]], [[-43.6, -24.6], [-33.6, -36.8], [-12.4, -47.4], [2.8, -65.2]], [[25, -47], [24.8, -34], [27, -24.8]]]) for (const { at: [x, y] } of walked(line, 7.5, { from: 2 })) bollard(x, y); for (const [x, y] of [[1.2, 56.9], [2.4, 61.4], [22.4, 57], [22.4, 50.6], [-3.4, 45.2], [18.4, 46.6]]) bollard(x, y);
const spot = (x, y, face) => { const g = ground(x, y) + 0.12, a = face * F, d = [cos(a) * 0.16, sin(a) * 0.16]; k.box(IRON, x, y, 0.05, 0.05, g, g + 0.22); k.bar(IRON, [x - d[0], y - d[1], g + 0.2], [x + d[0], y + d[1], g + 0.36], 0.22, 0.18); k.bar("lamp #fff3d6", [x + d[0], y + d[1], g + 0.36], [x + d[0] * 1.1, y + d[1] * 1.1, g + 0.375], 0.19, 0.15); };
for (const [x, y, f] of [[-12.4, -36, 50], [-9.4, -40, 60], [6, -37, 120], [10, -33, 125], [18, -14, 170], [19.6, -2, 172], [21, 8, 172], [-20.4, 0, -8], [-19, 10, -8], [-21.6, -10, -8], [-10.6, 33, -40], [-6, 36.6, -55], [21, 32, 215], [19, 36, 225], [23.6, 52, 180]]) spot(x, y, f);

// ---- The parking lot by the street, with its cars ----
{ const lot = ccw([[30.4, 47.2], [52.1, 3], [66.4, 15.6], [42.4, 61]]); p.area("dull #b4b1aa", lot, 0.02, 4); p.curb([[30.6, 47], [52, 3.4]], { m: GRANITE, closed: false, h: 0.12, w: 0.2 }); p.row([[31.2, 47], [51.6, 5.6]], { sides: [1], from: 0.4, deep: 5, wide: 2.7, full: 0.5 }); for (const { at: [x, y] } of walked([[29.4, 46.4], [50.8, 3.6]], 6)) p.bush(x, y, 0.55, 0.8, { m: green(roll(x * 3.1 + y * 7.7)) }); }
p.save(out);
