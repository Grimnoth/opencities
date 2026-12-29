// The Pont Neuf in Albi, or Pont du 22-Août-1944: five round arches of brick, high over the Tarn.
//   BY=your-github-username node site/scripts/art/albi-pont-neuf.mjs FOLDER
// The deck is measured from IGN's laser scan, LiDAR HD, and the four piers stand where IGN's aerial photo shows them (both Licence Ouverte 2.0).
// The arches, the small arches over the piers, the cornice and the colors are estimated from three open photos on Wikimedia Commons, which SOURCES.md lists.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the model, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/albi", import.meta.url).pathname, { hills } = JSON.parse(fs.readFileSync(`${PLACE}/scene.json`, "utf8"));
const { cos, sin, sqrt, max, round, atan2, hypot, PI } = Math, s = shape();
const BRICK = "brick #a9644a", ARCH = "brick #b57355", SHADE = "brick #6e4434", STONE = "stone #b9ad96", PAVE = "stone #a88672", UNDER = "brick #8d5641";
// `u` runs along the bridge from its north end, and `v` to the left of that, up the river. Heights are meters above the sea.
const A = [43.932891, 2.146753], B = [43.931375, 2.147114], kx = 111320 * cos((A[0] * PI) / 180), L = hypot((B[0] - A[0]) * 111320, (B[1] - A[1]) * kx), t = atan2((B[0] - A[0]) * 111320, (B[1] - A[1]) * kx), MID = L / 2;
const top = (u) => 162.95 + u * 0.0127, crest = (u) => top(u) + 0.95, ZERO = top(MID) - 0.2, LOW = 138, WATER = 141.6, SPRING = 147, FIRST = -3, LAST = 173;
const EAST = 5.8, WEST = -6.3, PIERS = [34.2, 66.7, 98.6, 130.5], HALF = 2;
const plan = (u, v) => [(u - MID) * cos(t) - v * sin(t), (u - MID) * sin(t) + v * cos(t)], P = ([u, v, y]) => { const [e, n] = plan(u, v); return [e, y - ZERO, -n]; };
/** A flat piece seen from the side `toward` points to, in the bridge's own directions [u, v, up]. */
function flat(m, corners, toward) {
  const q = corners.map(P), [a, b, c] = q, x = b.map((k, i) => k - a[i]), z = c.map((k, i) => k - a[i]), n = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]];
  const [p, w, h] = toward, out = [p * cos(t) - w * sin(t), h, -(p * sin(t) + w * cos(t))]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) q.reverse();
  if (q.length === 3) s.tri(m, ...q); else s.quad(m, ...q);
}
const along = (a, b, step, draw) => { const n = max(1, round((b - a) / step)); for (let i = 0; i < n; i++) draw(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n); };
const face = (m, a, b, v, w, low, high) => along(a, b, 4, (p, q) => flat(m, [[p, v, low(p)], [q, v, low(q)], [q, v, high(q)], [p, v, high(p)]], [0, w, 0]));
/** A box along the bridge, between two heights that may change along it. */
function bar(m, a, b, v0, v1, low, high) {
  along(a, b, 8, (p, q) => { for (const [v, w] of [[v0, -1], [v1, 1]]) flat(m, [[p, v, low(p)], [q, v, low(q)], [q, v, high(q)], [p, v, high(p)]], [0, w, 0]); flat(m, [[p, v0, high(p)], [q, v0, high(q)], [q, v1, high(q)], [p, v1, high(p)]], [0, 0, 1]); flat(m, [[p, v0, low(p)], [q, v0, low(q)], [q, v1, low(q)], [p, v1, low(p)]], [0, 0, -1]); });
  for (const [u, w] of [[a, -1], [b, 1]]) flat(m, [[u, v0, low(u)], [u, v1, low(u)], [u, v1, high(u)], [u, v0, high(u)]], [w, 0, 0]);
}
const SIDES = [[EAST, 1], [WEST, -1]], gaps = [[4.1, PIERS[0] - HALF], ...PIERS.slice(1).map((u, i) => [PIERS[i] + HALF, u - HALF]), [PIERS[3] + HALF, 160.6]];
const N = 28, ring = (mid, r) => Array.from({ length: N + 1 }, (_, i) => [mid - r * cos((i / N) * PI), SPRING + r * sin((i / N) * PI)]);

for (const [a, b] of gaps) {
  const mid = (a + b) / 2, r = (b - a) / 2, inner = ring(mid, r), outer = ring(mid, r + 1);
  // Five ribs under the vault, with shallow troughs between them.
  const bands = Array.from({ length: 9 }, (_, i) => [WEST + ((EAST - WEST) * i) / 9, WEST + ((EAST - WEST) * (i + 1)) / 9, i % 2]), deep = ring(mid, r + 0.45);
  for (let i = 0; i < N; i++) {
    const [p, y] = inner[i], [q, z] = inner[i + 1], [p1, y1] = outer[i], [q1, z1] = outer[i + 1], under = [mid - (p + q) / 2, 0, SPRING - (y + z) / 2 - 0.01];
    for (const [v, w] of SIDES) {
      const o = v + w * 0.12;
      flat(BRICK, [[p, v, y], [q, v, z], [q, v, crest(q)], [p, v, crest(p)]], [0, w, 0]); flat(ARCH, [[p, o, y], [q, o, z], [q1, o, z1], [p1, o, y1]], [0, w, 0]);
      flat(ARCH, [[p1, o, y1], [q1, o, z1], [q1, v, z1], [p1, v, y1]], under.map((k) => -k)); flat(ARCH, [[p, o, y], [q, o, z], [q, v, z], [p, v, y]], under);
    }
    for (const [v0, v1, trough] of bands) {
      const c = trough ? deep : inner; flat(trough ? UNDER : ARCH, [[c[i][0], v0, c[i][1]], [c[i + 1][0], v0, c[i + 1][1]], [c[i + 1][0], v1, c[i + 1][1]], [c[i][0], v1, c[i][1]]], under);
      if (trough) for (const [v, w] of [[v0, 1], [v1, -1]]) flat(ARCH, [[p, v, y], [q, v, z], [deep[i + 1][0], v, deep[i + 1][1]], [deep[i][0], v, deep[i][1]]], [0, w, 0]);
    }
  }
  for (const [u, w] of [[a, 1], [b, -1]]) flat(BRICK, [[u, WEST, LOW], [u, EAST, LOW], [u, EAST, SPRING], [u, WEST, SPRING]], [w, 0, 0]);
}
for (const [a, b] of [[FIRST, 4.1], ...PIERS.map((u) => [u - HALF, u + HALF]), [160.6, LAST]]) for (const [v, w] of SIDES) face(BRICK, a, b, v, w, () => LOW, crest);
for (const [u, w] of [[FIRST, -1], [LAST, 1]]) flat(BRICK, [[u, WEST, LOW], [u, EAST, LOW], [u, EAST, top(u) - 0.35], [u, WEST, top(u) - 0.35]], [w, 0, 0]);

/** A small arched opening, drawn as deep shade inside a brick rim. `foot` gives the height of its sill along it. */
function niche(u, half, foot, high, v, w) {
  const n = 12, spring = high - half, d = v + w * 0.03, o = v + w * 0.16;
  for (let i = 0; i < n; i++) {
    const at = (j, k = half) => { const a = (j / n) * PI; return [u - k * cos(a), spring + k * sin(a)]; }, [p, y] = at(i), [q, z] = at(i + 1), [p1, y1] = at(i, half + 0.32), [q1, z1] = at(i + 1, half + 0.32);
    flat(SHADE, [[p, d, foot(p)], [q, d, foot(q)], [q, d, z], [p, d, y]], [0, w, 0]);
    flat(ARCH, [[p, o, y], [q, o, z], [q1, o, z1], [p1, o, y1]], [0, w, 0]); flat(ARCH, [[p, o, y], [q, o, z], [q, d, z], [p, d, y]], [0, 0, -1]); flat(ARCH, [[p1, o, y1], [q1, o, z1], [q1, v, z1], [p1, v, y1]], [0, 0, 1]);
  }
  bar(STONE, u - half, u + half, ...[v, v + w * 0.25].sort((x, y) => x - y), (x) => foot(x) - 0.22, foot);
}
for (const [v, w] of SIDES) {
  for (const u of PIERS) {
    const high = top(u) - 2.7; niche(u, 1.45, () => SPRING + 6, high, v, w);
    for (const e of [-1, 1]) { const c = u + e * 4.35, mid = u + e * (HALF + 14.05); niche(c, 1.25, (x) => SPRING + sqrt(max(0, 15.25 ** 2 - (x - mid) ** 2)), high, v, w); }
  }
  // A stone cornice on small brackets, a brick parapet and its coping.
  const out = (a, b) => [v + w * a, v + w * b].sort((x, y) => x - y);
  bar(STONE, FIRST, LAST, ...out(0, 0.55), (u) => top(u) - 0.75, (u) => top(u) - 0.35); bar(STONE, FIRST, LAST, ...out(-0.4, 0.12), crest, (u) => crest(u) + 0.18);
  along(FIRST, LAST, 1.05, (p) => bar(STONE, p + 0.3, p + 0.72, ...out(0, 0.42), (u) => top(u) - 1.25, (u) => top(u) - 0.75));
  face(BRICK, FIRST, LAST, v - w * 0.36, -w, (u) => top(u) - 0.4, crest); for (const [u, e] of [[FIRST, -1], [LAST, 1]]) flat(BRICK, [[u, v, top(u) - 0.4], [u, v - w * 0.36, top(u) - 0.4], [u, v - w * 0.36, crest(u)], [u, v, crest(u)]], [e, 0, 0]);
}
// The map draws the road of a bridge as one plain strip. This lays asphalt, white lines and brick sidewalks just over it, where IGN's aerial photo shows them, and goes on over both banks until it meets the street.
const NORTH = [[-30, 162.55], [-18, 162.8], [-10, top(-10)]], over = (u) => { if (u >= -10) return top(u); const i = u < -18 ? 0 : 1, [[a, y], [b, z]] = [NORTH[i], NORTH[i + 1]]; return y + ((z - y) * (u - a)) / (b - a); };
const paint = (m, a, b, v0, v1, up) => along(a, b, 3, (p, q) => flat(m, [[p, v0, over(p) + up], [q, v0, over(q) + up], [q, v1, over(q) + up], [p, v1, over(p) + up]], [0, 0, 1]));
for (const [a, b, y, z] of [[-44, -41, 162.732, 162.767], [-31, -28, 162.888, 162.925], [-17.5, -14.5, 163.047, 163.029]]) flat("paint #e8e6df", [[a, -0.6, y + 0.03], [b, -0.6, z + 0.03], [b, -0.46, z + 0.03], [a, -0.46, y + 0.03]], [0, 0, 1]);
const ROAD = "dull #4d5054", LINE = "paint #e8e6df", LEFT = -4.6, RIGHT = 3.5;
paint(ROAD, FIRST, LAST, LEFT, RIGHT, 0); paint(ROAD, LAST, 180, -5.5, 5.5, 0);
// On the north bank the street, the bridge's strip and a side street cross at nearly one height, so one sheet lies just over all three. Its far end dips into the street.
const SHEET = [[-51, 162, -5.5], [-45, 162.72, -5.6], [-34, 162.85, -10.6], [-18, 163.05, -10.6], [-13, 163.02, -10.6], [-7, 162.98, -10.6], [FIRST, top(FIRST), -5.9]];
SHEET.slice(1).forEach(([b, z, w1], i) => { const [a, y, w0] = SHEET[i]; flat(ROAD, [[a, w0, y], [b, w1, z], [b, 5.5, z], [a, 5.5, y]], [0, 0, 1]); });
for (const [v0, v1] of [[RIGHT, EAST - 0.36], [WEST + 0.36, LEFT]]) bar(PAVE, FIRST, LAST, v0, v1, (u) => top(u) - 0.3, (u) => top(u) + 0.13);
for (const [v0, v1] of [[RIGHT, RIGHT + 0.2], [LEFT - 0.2, LEFT]]) bar(STONE, FIRST, LAST, v0, v1, (u) => top(u) - 0.3, (u) => top(u) + 0.15);
for (let u = -1; u < 178; u += 4.5) { for (const v of [2.6, -3.6]) if (u > FIRST && u < LAST - 3) paint(LINE, u, u + 2.6, v - 0.07, v + 0.07, 0.02); if (Math.round((u + 1) / 4.5) % 3 === 0) paint(LINE, u, u + 3, -0.6, -0.46, 0.02); }

// The banks are full of earth up to the street, but the map's ground, with a height every 16 m, falls away there. A plain wall fills that gap.
for (const [a, b] of [[-18, FIRST], [LAST, 180]]) bar(BRICK, a, b, WEST, EAST, () => LOW, (u) => top(u) - 0.45);

// Each pier stands on a wider base of brick with round ends and a stone rim.
for (const u of PIERS) {
  const outline = (r) => [...Array.from({ length: 13 }, (_, i) => [u + r * cos((i / 12) * PI), EAST + r * sin((i / 12) * PI)]), ...Array.from({ length: 13 }, (_, i) => [u - r * cos((i / 12) * PI), WEST - r * sin((i / 12) * PI)])];
  for (const [m, r, y0, y1] of [[STONE, 3.1, LOW, WATER + 0.35], [BRICK, 2.7, WATER, SPRING - 0.5], [STONE, 2.95, SPRING - 0.55, SPRING - 0.1]]) {
    const o = outline(r); o.forEach((p, i) => { const q = o[(i + 1) % o.length], n = [q[1] - p[1], p[0] - q[0]]; flat(m, [[...p, y0], [...q, y0], [...q, y1], [...p, y1]], [...n, 0.001]); });
    for (let i = 1; i + 1 < o.length; i++) { flat(m, [[...o[0], y1], [...o[i], y1], [...o[i + 1], y1]], [0, 0, 1]); flat(m, [[...o[0], y0], [...o[i], y0], [...o[i + 1], y0]], [0, 0, -1]); }
  }
}

const real = (u, v = 0) => [A[0] + (u * sin(t) + v * cos(t)) / 111320, A[1] + (u * cos(t) - v * sin(t)) / kx].map((x) => round(x * 1e6) / 1e6), lane = 0;
const road = { height: +(top(MID) - hills.low).toFixed(2), width: 7.5, across: 11.2, ends: [real(FIRST - 0.5, lane), real(LAST + 0.5, lane)], along: [...[-30, -18].map((u) => [u, over(u)]), ...[-10, 0, 25, 50, 75, 100, 125, 150, 170, 180].map((u) => [u, top(u)])].map(([u, y]) => [...real(u, lane), +(y - 0.1 - hills.low).toFixed(2)]) };
fs.mkdirSync(folder, { recursive: true }); const file = `${folder}/albi-pont-neuf.glb`; fs.writeFileSync(file, glb(s));
await addLandmark(PLACE, file, { building: "w382247139", name: "Pont Neuf", by: BY, at: real(MID), road, source: "https://www.openstreetmap.org/way/382247139", license: "ODbL-1.0", credit: "OpenStreetMap contributors",
  notes: "Drawn in code by site/scripts/art/albi-pont-neuf.mjs. The deck's line, slope and width are measured from the laser scan of IGN, LiDAR HD, and the four piers stand where the aerial photo of IGN shows them (Licence Ouverte 2.0). The arches, the small arches over the piers, the cornice and the colors are estimated from three open photos." }, console.log);
