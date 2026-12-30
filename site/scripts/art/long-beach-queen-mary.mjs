// The Queen Mary, the ocean liner of 1936 that has been a hotel in Long Beach since the 1970s: hull, decks, three funnels and two masts.
//   node site/scripts/art/long-beach-queen-mary.mjs places/us/long-beach
//   GLB=/some/folder node site/scripts/art/long-beach-queen-mary.mjs     (saves only the .glb there)
// The decks, funnels and masts were measured in the points of the US Geological Survey's laser scan CA_LosAngeles_1_B23.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, round, hypot } = Math;
const C = {
  black: "paint #1e242c", white: "paint #eeece4", red: "paint #7c3236", funnel: "paint #c6503c", wood: "wood #978b78", glass: "glass #2f3a42", port: "glass #3a434b", hood: "paint #8a5659", shade: "paint #8d9094",
  roof: "paint #d9d6cc", dark: "paint #33363a", mast: "paint #c9a984", steel: "metal #c9c9c4", orange: "paint #d9713a",
};
// The middle of the ship on the water, and its bearing: `x` runs from the bow (0) to the stern (309.9), `t` to starboard, `z` up from sea level.
const AT = [33.752886, -118.189782], LONG = 309.9, TURN = -23.86;
const s = shape(), P = (x, t, z) => [x - LONG / 2, z, -t];

/** The bars of `tools.mjs` face inward, which shows on trim this thick, so they are turned around. */
{ const { bar } = s; s.bar = (m, ...rest) => { const from = s.sets.get(m)?.length ?? 0; bar(m, ...rest); const p = s.sets.get(m); for (let i = from; i < p.length; i += 9) for (let n = 0; n < 3; n++) [p[i + 3 + n], p[i + 6 + n]] = [p[i + 6 + n], p[i + 3 + n]]; }; }
/** A face whose front looks toward `out`, an [x, t, z] direction. */
function face(m, out, ...p) {
  const [a, b, c] = p, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) p.reverse();
  for (let i = 1; i + 1 < p.length; i++) s.tri(m, P(...p[0]), P(...p[i]), P(...p[i + 1]));
}
const bar = (m, a, b, w, h = w) => s.bar(m, P(...a), P(...b), w, h);
/** A box between two spots along the ship, two across it and two heights. The heights may slope from its front to its back. */
function box(m, x0, x1, t0, t1, z0, z1, { roof = m, z0b = z0, z1b = z1 } = {}) {
  face(m, [-1, 0, 0], [x0, t0, z0], [x0, t1, z0], [x0, t1, z1], [x0, t0, z1]); face(m, [1, 0, 0], [x1, t0, z0b], [x1, t1, z0b], [x1, t1, z1b], [x1, t0, z1b]);
  for (const [t, e] of [[t0, -1], [t1, 1]]) face(m, [0, e, 0], [x0, t, z0], [x1, t, z0b], [x1, t, z1b], [x0, t, z1]);
  face(roof, [0, 0, 1], [x0, t0, z1], [x1, t0, z1b], [x1, t1, z1b], [x0, t1, z1]); face(m, [0, 0, -1], [x0, t0, z0], [x1, t0, z0b], [x1, t1, z0b], [x0, t1, z0]);
}
const pair = (draw) => { for (const e of [-1, 1]) draw(e); };

// ---- The hull. Half its width at deck height, and at the water, where it is finer at both ends.
const deckHalf = [[0, 0.12], [1.5, 2.1], [4.5, 3.6], [7.5, 4.7], [10.5, 5.8], [13.5, 6.8], [19.5, 8.1], [25.5, 9.4], [31.5, 10.1], [43.5, 11.3], [55.5, 12.8], [67.5, 14.2], [79.5, 15.7], [91.5, 16.8], [103.5, 17.6], [115.5, 18.2], [130, 18.4], [190, 18.4], [210, 18.2], [222, 18], [234, 17.7], [246, 17.1], [258, 16.3], [270, 15.2], [282, 13.3], [291, 11.6], [297, 10.5], [301, 9.4], [305, 7.7], [307.5, 6], [309, 3.8], [309.9, 0.3]];
const waterHalf = [[0, 0.1], [10, 1.8], [22, 4.2], [40, 8.2], [60, 12], [80, 14.9], [100, 16.7], [120, 17.6], [140, 17.9], [200, 17.9], [220, 17.4], [240, 16], [260, 13.2], [275, 10.2], [290, 6.4], [300, 3.4], [306, 1.6], [309.9, 0.1]];
const half = (x) => along(deckHalf, x), KEEL = -4;
/** Where the hull stops at each height: the stem leans forward, and the stern is round. */
const stem = (z) => mix(5.6, 0, min(1, max(0, z / 21)) ** 0.9), end = (z) => mix(307.2, LONG, min(1, max(0, z / 9)) ** 0.6);
function hull(q, z) { // q from 0 to 1 along the ship
  const x = mix(stem(z), end(z), q), f = min(1, max(0, z / 17)) ** 1.35;
  return [x, mix(along(waterHalf, q * LONG), half(q * LONG), f), z];
}
const N = 120, stops = Array.from({ length: N + 1 }, (_, i) => { const v = i / N; return v < 0.12 ? v * 0.75 : v > 0.88 ? 1 - (1 - v) * 0.75 : mix(0.09, 0.91, (v - 0.12) / 0.76); });
/** Plates between two lines. Each line is a height by spot along the ship. */
function plates(m, low, high, a = 0, b = LONG, out = 0) {
  for (let i = 0; i < N; i++) {
    const q0 = max(stops[i], a / LONG), q1 = min(stops[i + 1], b / LONG); if (q1 - q0 < 1e-6) continue;
    pair((e) => { const p = (q, line) => { const [x, t, z] = hull(q, line(q * LONG)); return [x, e * (t + out), z]; }; face(m, [0, e, 0], p(q0, low), p(q1, low), p(q1, high), p(q0, high)); });
  }
}
// The deck's edge: the forecastle, the well in front of the bridge, the long promenade, and three steps down to the stern.
const FORE = [[0, 21.4], [32.4, 19.7]], fore = (x) => along([[0, 20.2], [61, 17.6], [76, 17.2]], x);
const SUN = (x) => along([[75, 22.8], [100, 22.3], [160, 21.8], [220, 22], [262, 22.6]], x), LINE = (x) => along([[0, 17], [25, 15.6], [50, 14.2], [80, 13.2], [130, 12.4], [190, 13], [250, 14.3], [300, 15], [309.9, 15.2]], x); // Where the black paint ends, all along the ship.
const steps = [[0, 32.4, (x) => along(FORE, x)], [32.4, 48, () => 16.7], [48, 75, (x) => fore(x) + 1], [75, 262, SUN], [262, 278, () => 20.8], [278, 291, () => 18.3], [291, LONG, () => 15.8]];
const BOOT = () => 1.7; // The top of the red paint, with its white line.
plates(C.red, () => KEEL, BOOT); plates(C.white, BOOT, () => 2);
for (const [a, b] of [[2, 6], [6, 11]]) plates(C.black, () => a, () => b);
for (const [a, b, top] of steps) {
  plates(C.black, () => 11, LINE, a, b); plates(C.white, LINE, top, a, b);
}
plates(C.shade, (x) => SUN(x) - 4.05, (x) => SUN(x) - 3.8, 75, 262, 0.06); // The shadow under the promenade, which stands out a little.
// The stem's own thickness closes the bow.
for (const [m, z0, z1] of [[C.red, KEEL, 1.7], [C.white, 1.7, 2], [C.black, 2, 9.5], [C.black, 9.5, 17], [C.white, 17, 21.4]]) { const [ax, at] = hull(0, z0), [bx, bt] = hull(0, z1); face(m, [-1, 0, 0], [ax, -at, z0], [ax, at, z0], [bx, bt, z1], [bx, -bt, z1]); }
const cross = (m, x, z0, z1, to, w = half(x)) => face(m, [to, 0, 0], [x, -w, z0], [x, w, z0], [x, w, z1], [x, -w, z1]);
function deck(m, x0, x1, line, wide = (x) => half(x) - 0.12, n = max(1, round((x1 - x0) / 4))) { for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n); face(m, [0, 0, 1], [a, -wide(a), line(a)], [b, -wide(b), line(b)], [b, wide(b), line(b)], [a, wide(a), line(a)]); } }
/** Posts and two rails along the edge of a deck. */
function rail(x0, x1, line, wide = (x) => half(x) - 0.2, tall = 1.05, step = 2.4) {
  const n = max(1, round((x1 - x0) / step));
  pair((e) => { for (let i = 0; i <= n; i++) { const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n), t = e * wide(a); bar(C.white, [a, t, line(a)], [a, t, line(a) + tall], 0.06); if (i < n) for (const h of [tall, tall / 2]) bar(C.white, [a, t, line(a) + h], [b, e * wide(b), line(b) + h], 0.06); } });
}
const railAcross = (x, z, w) => { const n = max(2, round(w)); for (let i = 0; i <= n; i++) bar(C.white, [x, mix(-w, w, i / n), z], [x, mix(-w, w, i / n), z + 1.05], 0.06); for (const h of [0.55, 1.05]) bar(C.white, [x, -w, z + h], [x, w, z + h], 0.06); };

// Decks from the bow to the stern.
deck(C.wood, 0.4, 32.4, fore); deck(C.wood, 32.4, 48, () => 15.6); deck(C.wood, 48, 76, fore); deck(C.wood, 74, 262, (x) => SUN(x) - 0.2); deck(C.wood, 262, 278, () => 19.8); deck(C.wood, 278, 291, () => 17.2); deck(C.wood, 291, 309.6, () => 14.8, (x) => max(0.1, half(x) - 0.12), 12);
cross(C.white, 75, 16, SUN(75), -1); cross(C.white, 32.4, 15.6, fore(32.4), 1); cross(C.white, 48, 15.6, fore(48), -1); cross(C.white, 262, 19.8, SUN(262), 1); cross(C.white, 278, 17.2, 20.8, 1); cross(C.white, 291, 14.8, 18.3, 1);
box(C.white, 32.4, 48, -3.6, 3.6, 15.6, 18.8, { roof: C.wood, z1b: 18.2 });
rail(32.6, 47.8, () => 15.6); rail(77, 261.5, (x) => SUN(x) - 0.2); rail(262.4, 277.6, () => 19.8); rail(278.4, 290.6, () => 17.2); rail(291.5, 308.8, () => 14.8);

/** A straight run of windows in a white side: dark panes with the wall's own bars between them. */
function windows(x0, x1, count, wide, z0, z1, side, m = C.glass) { for (let i = 0; i < count; i++) { const x = mix(x0, x1, (i + 0.5) / count), a = x - wide / 2, b = x + wide / 2; pair((e) => { const p = (u, z) => [u, e * (side(u, z) + 0.05), z]; face(m, [0, e, 0], p(a, z0(a)), p(b, z0(b)), p(b, z1(b)), p(a, z1(a))); }); } }
const skin = (u, z) => mix(along(waterHalf, u), half(u), min(1, max(0, z / 17)) ** 1.35);
windows(78, 260, 104, 1.35, (x) => SUN(x) - 2.95, (x) => SUN(x) - 1.35, skin); // The glass of the promenade.
windows(80, 260, 90, 0.5, (x) => SUN(x) - 4.75, (x) => SUN(x) - 4.2, skin);
/** Rows of round windows: one above the black paint, and three in it, which hardly show. */
for (const [z, x0, x1, n] of [[0, 52, 296, 112], [11.3, 30, 288, 100], [8.8, 34, 280, 92], [6.3, 40, 270, 80]]) for (let i = 0; i < n; i++) {
  const x = mix(x0, x1, (i + ((i * 7) % 3) * 0.12) / n); pair((e) => face(C.port, [0, e, 0], ...Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 2 * PI, u = x + 0.27 * cos(a), w = (z || LINE(x) + 1.1) + 0.27 * sin(a); return [u + 0, e * (skinAt(u, w) + 0.05), w]; })));
}
function skinAt(x, z) { const q = (x - stem(z)) / (end(z) - stem(z)); return hull(q, z)[1]; }
// Anchors in the bow, and the bulwark's white edge.
pair((e) => { const x = 11, t = skinAt(x, 15) + 0.25; bar(C.dark, [x, e * t, 13.4], [x - 0.3, e * (t + 0.25), 16.2], 0.5); bar(C.dark, [x - 1.5, e * (t - 0.15), 13.8], [x + 1.5, e * (t + 0.35), 13.6], 0.55, 0.7); });

// ---- Houses on the decks. Their fronts are round, seen from above.
/** `front` and `back` say how far the middle of each end bows out. */
function plan(x0, x1, w, front = 0, back = 0) {
  const one = [], n = 10;
  for (let i = 0; i <= (front ? n : 1); i++) { const v = mix(1, -1, i / (front ? n : 1)); one.push([x0 + front * v * v, v * w]); }
  for (let i = 0; i <= (back ? n : 1); i++) { const v = mix(-1, 1, i / (back ? n : 1)); one.push([x1 - back * v * v, v * w]); }
  return one;
}
function house(x0, x1, w, z0, z1, { front, back, roof = C.roof, m = C.white, rows = [], edge = 0.25, wide = 0.9, every = 2.2 } = {}) {
  const p = plan(x0, x1, w, front, back), mid = [(x0 + x1) / 2, 0];
  p.forEach(([ax, at], i) => {
    const [bx, bt] = p[(i + 1) % p.length], l = hypot(bx - ax, bt - at); if (l < 0.01) return;
    const out = [bt - at, ax - bx].map((v) => v / l), flip = out[0] * ((ax + bx) / 2 - mid[0]) + out[1] * ((at + bt) / 2) < 0 ? -1 : 1, o = out.map((v) => v * flip);
    face(m, [...o, 0], [ax, at, z0], [bx, bt, z0], [bx, bt, z1], [ax, at, z1]);
    const n = max(1, round(l / every)); if (l > 0.8) for (const [low, high] of rows) for (let k = 0; k < n; k++) { const c = (k + 0.5) / n, h = min(wide, l * 0.8) / l / 2, at2 = (u, z) => [mix(ax, bx, u) + o[0] * 0.05, mix(at, bt, u) + o[1] * 0.05, z]; face(C.glass, [...o, 0], at2(c - h, low), at2(c + h, low), at2(c + h, high), at2(c - h, high)); }
    if (edge) { const lip = (u, t, z) => [u + o[0] * edge, t + o[1] * edge, z]; face(C.white, [...o, 0], lip(ax, at, z1 - 0.18), lip(bx, bt, z1 - 0.18), lip(bx, bt, z1 + 0.05), lip(ax, at, z1 + 0.05)); face(C.white, [0, 0, 1], [ax, at, z1 + 0.05], [bx, bt, z1 + 0.05], lip(bx, bt, z1 + 0.05), lip(ax, at, z1 + 0.05)); }
  });
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; face(roof, [0, 0, 1], [...mid, z1 + 0.05], [...p[i], z1 + 0.05], [...q, z1 + 0.05]); }
}
house(61.5, 77, 13.6, 17, 20.2, { front: 3.5, rows: [[18.4, 19.2]], roof: C.wood });
house(65.8, 79, 14.6, 20.2, 23.1, { front: 4.5, rows: [[21.2, 22.1]], roof: C.wood });
// The bridge's front is almost as wide as the ship, and its sides are plain. Behind it the houses are narrower.
house(67.4, 80, 15.4, 23.1, 26.6, { front: 6, rows: [[24, 25.6]], roof: C.wood, every: 1.7, wide: 1.25 });
house(68.6, 79.4, 14.6, 26.6, 28.5, { front: 5.4, rows: [[27.2, 28]], every: 2.8, wide: 0.7 });
house(78, 101, 12.2, 22.3, 26.6, { rows: [[24.1, 25.3]], roof: C.wood });
house(100, 145.2, 12.2, 21.9, 26, { rows: [[23.4, 24.7]], roof: C.wood });
house(145, 176, 12.2, 21.6, 24.8, { rows: [[22.9, 24]], roof: C.wood });
house(176, 205.5, 12.2, 21.6, 25.5, { rows: [[23, 24.2]], roof: C.wood });
house(69, 100, 10.4, 26.6, 29.3, { front: 4.6, rows: [[27.6, 28.5]], roof: C.wood });
house(69.4, 87.2, 8.4, 29.3, 31.7, { front: 3.2, rows: [[30.2, 31.2]], every: 1.25, wide: 1 }); // The wheelhouse.
house(73.5, 77.5, 2.6, 31.7, 33.6); house(82.3, 86.4, 3.4, 31.7, 33.9, { rows: [[32.4, 33.1]] });
house(114.5, 131.3, 8.4, 26, 28.7, { rows: [[27, 27.9]] }); house(123, 129.2, 3.6, 28.7, 29.7);
house(145.6, 173.2, 8, 24.8, 27.7, { rows: [[25.7, 26.7]] });
house(176.6, 192.4, 6.4, 25.5, 27.6, { rows: [[26.2, 26.9]] }); house(192, 204.4, 8.4, 25.5, 28.7, { rows: [[26.8, 27.7]] });
house(205, 243.6, 12.6, 21.7, 25.5, { back: 1.6, rows: [[23, 24.3]], roof: C.wood }); house(205.4, 243, 12.2, 25.5, 29.3, { back: 1.8, rows: [[26.7, 28.1]] });
house(210, 216, 5.4, 29.3, 30.6); house(222, 236, 4.6, 29.3, 30.5);
house(262, 276.6, 8.4, 19.8, 22.2, { back: 1.2, rows: [[20.7, 21.6]] }); house(279, 286, 4, 17.2, 19.2, { rows: [[17.9, 18.6]] });
rail(101, 114, () => 26, () => 12); rail(178, 192, () => 25.5, () => 12); rail(206, 242, () => 29.3, () => 12); rail(78, 99, () => 29.3, () => 10.2); rail(146, 172, () => 24.8, () => 12); rail(116, 144, () => 26, () => 12);
railAcross(242.9, 29.3, 10.4); railAcross(261.8, SUN(261) - 0.2, 15.8); railAcross(277.8, 19.8, 14); railAcross(290.8, 17.2, 11.4);
// The bridge's wings reach over the ship's sides, and the smaller bridge near the stern does too.
box(C.white, 73.4, 76.1, -20.5, 20.5, 28.5, 29.1); pair((e) => { box(C.white, 73.4, 73.55, ...[e * 9, e * 20.5].sort((a, b) => a - b), 29.1, 30.3); box(C.white, 75.95, 76.1, ...[e * 9, e * 20.5].sort((a, b) => a - b), 29.1, 30.3); box(C.white, 73.4, 76.1, ...[e * 18.2, e * 20.5].sort((a, b) => a - b), 29.1, 31.4, { roof: C.roof }); face(C.glass, [-1, 0, 0], [73.34, e * 18.5, 30.2], [73.34, e * 20.2, 30.2], [73.34, e * 20.2, 31.1], [73.34, e * 18.5, 31.1]); for (const t of [13, 16.8]) bar(C.white, [74.7, e * t, SUN(75)], [74.7, e * t, 28.6], 0.22); });
box(C.white, 289.4, 291.6, -12.2, 12.2, 19.6, 19.9); railAcross(289.5, 19.9, 12.1); railAcross(291.5, 19.9, 12.1); for (const t of [-11, -5, 5, 11]) bar(C.white, [290.5, t, 17.2], [290.5, t, 19.7], 0.18);

// The tall curved hoods in pairs beside the funnels.
for (const [x0, x1, base, top] of [[95, 100, 26.6, 32], [130, 135, 26, 31.5], [144.2, 149.2, 24.8, 31.3], [171.7, 176.6, 24.8, 31.2]]) pair((e) => {
  const n = 8, line = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (PI / 2); return [x0 + (x1 - x0) * (0.25 + 0.75 * sin(a)), base + 1.8 + (top - base - 1.8) * cos(a)]; }), t0 = e * 9, t1 = e * 13; line.unshift([x0, top]);
  for (const [t, o] of [[t0, -e], [t1, e]]) for (let i = 0; i < line.length - 1; i++) face(C.white, [0, o, 0], [line[i][0], t, base], [line[i + 1][0], t, base], [line[i + 1][0], t, line[i + 1][1]], [line[i][0], t, line[i][1]]);
  for (let i = 0; i < line.length - 1; i++) face(C.white, [1, 0, 1], [line[i][0], t0, line[i][1]], [line[i + 1][0], t0, line[i + 1][1]], [line[i + 1][0], t1, line[i + 1][1]], [line[i][0], t1, line[i][1]]);
  face(C.white, [1, 0, 0], [x1, t0, base], [x1, t1, base], [x1, t1, base + 1.8], [x1, t0, base + 1.8]); face(C.hood, [-1, 0, 0], [x0, t0, base], [x0, t1, base], [x0, t1, top], [x0, t0, top]);
});

// The frames that held the lifeboats, in pairs. Two boats were left when the scan was made.
for (const x of [78, 85.6, 97.5, 101.5, 110.6, 114.4, 123.4, 127.1, 136.2, 140, 149.1, 152.9, 162, 165.2, 174.4, 177.6, 186.7, 190, 199, 202.2, 211.2, 214.6, 223.8]) pair((e) => {
  const z = SUN(x) - 0.2; bar(C.white, [x, e * 13.6, z], [x, e * 14.4, 27.4], 0.42); bar(C.white, [x, e * 14.4, 27.4], [x, e * 17.2, 26.6], 0.42); bar(C.white, [x, e * 17, 26.8], [x, e * 16.6, z], 0.3); bar(C.white, [x, e * 13.6, z + 2.4], [x, e * 16.8, z + 2.2], 0.26);
});
function boat(x0, x1, t, z) { const n = 10, ring = (i) => { const v = i / n, w = 1.5 * sin(PI * mix(0.06, 0.94, v)) ** 0.6, x = mix(x0, x1, v), k = 1.5 - 0.5 * w / 1.5; return [[x, t - w, z + 1.7], [x, t - w * 0.7, z + k * 0.35], [x, t, z], [x, t + w * 0.7, z + k * 0.35], [x, t + w, z + 1.7]]; }; for (let i = 0; i < n; i++) { const a = ring(i), b = ring(i + 1); for (let j = 0; j < 4; j++) face(C.white, [0, j < 2 ? -1 : 1, -0.5], a[j], a[j + 1], b[j + 1], b[j]); face(C.orange, [0, 0, 1], a[0], a[4], b[4], b[0]); } for (const i of [0, n]) face(C.white, [i ? 1 : -1, 0, 0], ...ring(i)); }
boat(88.2, 97.6, 15.6, 24.9); boat(78.4, 85.4, -15.6, 24.9);

// ---- The funnels lean back, and their tops are square to that lean, so they slope.
const LEAN = 0.14;
function funnel(x, base, top) { // `x` is its middle at the top, and `top` the height there
  const a = 5.45, b = 3.75, n = 40, mid = (z) => x - LEAN * (top - z), at = (k, z, g = 0) => { const v = (k / n) * 2 * PI, u = (a + g) * cos(v); return [mid(z) + u, (b + g) * sin(v), z - u * LEAN * min(1, (z - base) / 4)]; };
  const band = (m, z0, z1, g = 0) => { for (let k = 0; k < n; k++) { const v = ((k + 0.5) / n) * 2 * PI; face(m, [cos(v), sin(v), 0], at(k, z0, g), at(k + 1, z0, g), at(k + 1, z1, g), at(k, z1, g)); } }, ring = (m, z, g0, g1, up) => { for (let k = 0; k < n; k++) face(m, [0, 0, up], at(k, z, g0), at(k + 1, z, g0), at(k + 1, z, g1), at(k, z, g1)); };
  const cap = top - 4.9; for (let z = base; z < cap - 0.01; z += (cap - base) / 4) band(C.funnel, z, z + (cap - base) / 4); band(C.black, cap, top);
  for (const v of [cap - 3.3, cap - 7.6]) if (v > base + 1) { band(C.black, v - 0.14, v + 0.14, 0.06); ring(C.black, v + 0.14, 0, 0.06, 1); }
  // A lip, and the dark inside.
  band(C.black, top - 0.3, top, 0.16); ring(C.black, top, -0.25, 0.16, 1); ring(C.black, top - 0.3, 0, 0.16, -1);
  for (let k = 0; k < n; k++) { const v = ((k + 0.5) / n) * 2 * PI; face(C.dark, [-cos(v), -sin(v), 0], at(k, top - 1.4, -0.25), at(k + 1, top - 1.4, -0.25), at(k + 1, top, -0.25), at(k, top, -0.25)); face(C.dark, [0, 0, 1], [mid(top - 1.4), 0, top - 1.4], at(k, top - 1.4, -0.25), at(k + 1, top - 1.4, -0.25)); }
  house(mid(base) - 7, mid(base) + 6.6, 5.2, base - 1.2, base + 1, { front: 1.5, back: 1.5 });
  // Ladders on both sides, and steam pipes in front and behind.
  for (const v of [0, PI]) { const e = cos(v), q = (z) => [mid(z) + e * (a + 0.4), 0, z - e * a * LEAN]; for (const t of [-0.5, 0.5]) { const p = (z) => { const [u, , w] = q(z); return [u - e * 0.15, t, w]; }; bar(C.funnel, p(base + 1), p(cap), 0.32); bar(C.black, p(cap), p(top + 0.3), 0.32); } }
}
funnel(96.2, 28.6, 45.1); funnel(141, 27, 43.5); funnel(186.4, 26, 41.9);
// Whistles on the first two funnels.
for (const [x, z] of [[88.4, 41.2], [133.4, 39.6]]) { box(C.steel, x - 0.6, x + 1.8, -1.3, 1.3, z - 0.6, z - 0.4); for (const t of [-0.6, 0.6]) bar(C.steel, [x, t, z - 0.5], [x, t, z + 0.9], 0.42); }

// ---- Masts, with the crow's nest, the yards and the heaviest ropes.
function pole(m, a, b, r0, r1, n = 12) { for (let k = 0; k < n; k++) { const p = (q, r, i) => { const v = (i / n) * 2 * PI; return [q[0] + r * cos(v), q[1] + r * sin(v), q[2]]; }, v = ((k + 0.5) / n) * 2 * PI; face(m, [cos(v), sin(v), 0], p(a, r0, k), p(a, r0, k + 1), p(b, r1, k + 1), p(b, r1, k)); face(m, [0, 0, 1], b, p(b, r1, k), p(b, r1, k + 1)); } }
const foremast = (z) => mix(49.1, 54.6, (z - 16) / 44.9), main = (z) => mix(237.8, 240.8, (z - 29) / 17);
pole(C.mast, [foremast(15.6), 0, 15.6], [foremast(43), 0, 43], 0.85, 0.55); pole(C.mast, [foremast(43), 0, 43], [foremast(60.9), 0, 60.9], 0.42, 0.12);
house(foremast(17) - 2.6, foremast(17) + 2.8, 3, 17.6, 20.1);
pole(C.white, [foremast(42) - 0.7, 0, 41.6], [foremast(43) - 0.7, 0, 43.2], 1.25, 1.35, 14); for (const [z, w] of [[36.4, 3.2], [51.8, 4], [57, 1.6]]) bar(C.mast, [foremast(z) + 0.2, -w, z], [foremast(z) + 0.2, w, z], 0.16);
pole(C.mast, [main(29.3), 0, 29.3], [main(46), 0, 46], 0.7, 0.32); pole(C.mast, [main(45.6), 0, 45.6], [246.6, 0, 51.4], 0.2, 0.08); bar(C.mast, [main(40), -3.6, 40], [main(40), 3.6, 40], 0.16);
// Booms that lie along the forward deck.
for (const [a, b] of [[[27.5, 0, 21.5], [48.6, 0, 20.4]], [[50.5, 1, 20.4], [68, 12, 20.9]], [[50.5, -1, 20.4], [68, -12, 20.9]]]) bar(C.mast, a, b, 0.4);
const rope = (a, b) => bar(C.dark, a, b, 0.07); rope([foremast(44), 0, 44], [6, 0, 21.4]); rope([foremast(58), 0, 58], [2, 0, 21.6]); rope([foremast(57), 0, 57], [89.5, 0, 45.9]);
pair((e) => { for (const d of [2, 5, 8]) { rope([foremast(42), e * 0.4, 42], [foremast(17) + d, e * (half(52) - 0.3), 18.6]); rope([main(45), e * 0.3, 45], [main(29) + d, e * 11.8, 29.4]); } });

// ---- On the open decks: hatches, winches, vents and the flagpole at the stern.
for (const [x0, x1, w] of [[21, 27, 3.2], [35, 41, 2.8]]) { const z = x0 < 32 ? fore(x0) : 18.6; box(C.white, x0, x1, -w, w, z - 0.4, z + 0.9, { roof: C.dark }); }
for (const [x, t] of [[12, 1.8], [12, -1.8], [30, 4.6], [30, -4.6], [55, 6.5], [55, -6.5], [58, 6.5], [58, -6.5]]) { box(C.dark, x - 0.8, x + 0.8, t - 0.8, t + 0.8, fore(x) - 0.2, fore(x) + 1.1); }
for (const [x, t, z] of [[17, 3, 0], [17, -3, 0], [57, 9.5, 0], [57, -9.5, 0], [104, 7, 26], [104, -7, 26], [111, 7, 26], [111, -7, 26], [153, 10, 24.8], [153, -10, 24.8], [181, 9.5, 25.5], [181, -9.5, 25.5], [219, 7.5, 29.3], [219, -7.5, 29.3], [248, 8, 22.2], [248, -8, 22.2]]) { const y = z || fore(x); pole(C.white, [x, t, y - 0.1], [x, t, y + 1.7], 0.36, 0.36, 10); pole(C.white, [x - 0.1, t, y + 1.6], [x - 0.35, t, y + 2.4], 0.38, 0.72, 10); }
for (const [x0, x1, z] of [[102.5, 112.5, 26], [248, 258, 22.2], [294, 300, 14.8]]) { box(C.white, x0, x1, -2.2, 2.2, z - 0.1, z + 0.7); box(C.glass, x0 + 0.3, x1 - 0.3, -1.8, 1.8, z + 0.7, z + 1); }
bar(C.white, [309.2, 0, 14.8], [311, 0, 21], 0.12);

s.turn(TURN);
/** The same triangles, `down` meters lower. */
const file = (down = 0) => { for (const p of s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] -= down; return glb(s); };
if (process.env.GLB) writeFileSync(join(process.env.GLB, "queen-mary.glb"), file());
else {
  const folder = process.argv[2]; if (!folder) throw new Error("Give the place's folder, or GLB=/some/folder to save only the model.");
  // The map's own ground under the ship isn't sea level, so the model is moved to keep every height true.
  const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = json("place.json"), { hills } = json("scene.json"), [lat, lon] = AT;
  const zero = groundFrom(hills)(project(center).to({ lat, lon })) + (hills?.low ?? 0), dir = mkdtempSync(join(tmpdir(), "queen-mary-")), path = join(dir, "queen-mary.glb");
  try {
    writeFileSync(path, file(zero));
    await addLandmark(folder, path, {
      id: "queen-mary", name: "Queen Mary", building: "w438331516", replaces: ["w439768915", "w439768916", "w439768917"], at: AT, by: "gdilla", terrainFit: true,
      source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3DEP",
      notes: "Drawn in code by site/scripts/art/long-beach-queen-mary.mjs. Decks, funnels, masts and lifeboat frames were measured in the USGS laser scan CA_LosAngeles_1_B23. The two lifeboats are the ones the city kept in 2022. Colors, the edge of the black paint, the funnels' black tops and the bridge's front are estimated from a photo of 2011 on Wikimedia Commons. It shows the mast near the stern about 16 m taller than the scan of 2023 sees it, and the model follows the scan. The hull near the water, windows, vents and ropes are estimated. The gangways are left out.",
    }, console.log);
  } finally { rmSync(dir, { recursive: true }); }
}
