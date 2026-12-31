// The Pont-Vieux in Albi: eight stone arches over the Tarn, widened in brick on the side the river comes from.
//   BY=your-github-username node site/scripts/art/albi-pont-vieux.mjs FOLDER
// The deck is measured from IGN's laser scan of IGN, LiDAR HD, and the seven piers stand where IGN's aerial photo shows them (both Licence Ouverte 2.0).
// The arches, the brick and the colors are estimated from two open photos on Wikimedia Commons, which SOURCES.md lists. The side the river leaves by is a guess.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the model, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/albi", import.meta.url).pathname, { hills } = JSON.parse(fs.readFileSync(`${PLACE}/scene.json`, "utf8"));
const { abs, cos, sin, sqrt, max, round, atan2, hypot, PI } = Math, s = shape();
const STONE = "ashlar #b3a588", RING = "stone #c2b496", BRICK = "brick #a9644a", ARCH = "brick #b8704f", COPE = "stone #8f8778", PAVE = "stone #a8a49b", FOOT = "stone #9c917c";
// `u` runs along the bridge from its south end, and `v` to the left of that, down the river. Heights are meters above the sea.
const A = [43.930597, 2.14499], B = [43.931823, 2.144132], kx = 111320 * cos((A[0] * PI) / 180), L = hypot((B[0] - A[0]) * 111320, (B[1] - A[1]) * kx), t = atan2((B[0] - A[0]) * 111320, (B[1] - A[1]) * kx), MID = L / 2;
const top = (u) => 153.02 - u * 0.0226, crest = (u) => top(u) + 0.85, ZERO = top(MID) - 0.2, LOW = 135.5, WATER = 138.1;
const OLD = -3.1, EAST = -4.7, WEST = 3.4, FIRST = -1, LAST = 154, PIERS = [19.2, 37.6, 59.7, 79.7, 100.3, 120.7, 141.3], HALF = 3.2;
const plan = (u, v) => [(u - MID) * cos(t) - v * sin(t), (u - MID) * sin(t) + v * cos(t)], P = ([u, v, y]) => { const [e, n] = plan(u, v); return [e, y - ZERO, -n]; };
/** A flat piece seen from the side `toward` points to, in the bridge's own directions [u, v, up]. */
function flat(m, corners, toward) {
  const q = corners.map(P), [a, b, c] = q, x = b.map((k, i) => k - a[i]), z = c.map((k, i) => k - a[i]), n = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]];
  const [p, w, h] = toward, out = [p * cos(t) - w * sin(t), h, -(p * sin(t) + w * cos(t))]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) q.reverse();
  if (q.length === 3) s.tri(m, ...q); else s.quad(m, ...q);
}
const along = (a, b, step, draw) => { const n = max(1, round((b - a) / step)); for (let i = 0; i < n; i++) draw(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n); };
/** A wall along the bridge that faces `w`, between two heights that may change along it. */
const face = (m, a, b, v, w, low, high) => along(a, b, 8, (p, q) => flat(m, [[p, v, low(p)], [q, v, low(q)], [q, v, high(q)], [p, v, high(p)]], [0, w, 0]));
/** Rings of [u, v] corners from the bottom up, closed on top. */
function stack(m, rings) {
  for (let i = 1; i < rings.length; i++) { const [[p, y], [q, z]] = [rings[i - 1], rings[i]], c = [0, 1].map((j) => p.reduce((k, b) => k + b[j], 0) / p.length); p.forEach((a, j) => { const k = (j + 1) % p.length, b = p[k]; let n = [b[1] - a[1], a[0] - b[0]]; if (n[0] * (a[0] - c[0]) + n[1] * (a[1] - c[1]) < 0) n = n.map((g) => -g); flat(m, [[...a, y], [...b, y], [...q[k], z], [...q[j], z]], [...n, 0.01]); }); }
  const [p, y] = rings.at(-1); for (let i = 1; i + 1 < p.length; i++) flat(m, [[...p[0], y], [...p[i], y], [...p[i + 1], y]], [0, 0, 1]);
}
/** The points of an arch from `a` to `b`, that starts at `y0` and ends at `y1`. `point` over 0 makes it pointed. `grow` moves it outward. */
const N = 20, curve = (a, b, y0, y1, point = 0, grow = 0) => Array.from({ length: N + 1 }, (_, i) => { const c = -cos((i / N) * PI), r = (b - a) / 2 + grow, g = r * point, R = r + g, x = r * c; return [(a + b) / 2 + x, y0 + ((y1 - y0 + grow) * sqrt(max(0, R * R - (abs(x) + g) ** 2))) / sqrt(R * R - g * g)]; });
/** One face over an arch, with its ring of stones, and the arch's underside between two sides. */
function arch({ a, b, y0, y1, point, thick, wall, ring, faces, from, to, legs }) {
  const inner = curve(a, b, y0, y1, point), outer = curve(a, b, y0, y1, point, thick);
  for (let i = 0; i < N; i++) {
    const [p, y] = inner[i], [q, z] = inner[i + 1], [p1, y2] = outer[i], [q1, z2] = outer[i + 1], under = [(a + b) / 2 - (p + q) / 2, 0, y0 - 3 - (y + z) / 2];
    for (const [v, w] of faces) { const o = v + w * 0.1; flat(wall, [[p, v, y], [q, v, z], [q, v, crest(q)], [p, v, crest(p)]], [0, w, 0]); flat(ring, [[p, o, y], [q, o, z], [q1, o, z2], [p1, o, y2]], [0, w, 0]); flat(ring, [[p1, o, y2], [q1, o, z2], [q1, v, z2], [p1, v, y2]], under.map((k) => -k)); }
    flat(ring, [[p, from, y], [q, from, z], [q, to, z], [p, to, y]], under);
  }
  for (const [u, w] of [[a, 1], [b, -1]]) flat(legs, [[u, from, LOW], [u, to, LOW], [u, to, y0], [u, from, y0]], [w, 0, 0]);
}

const gaps = [[5.7, PIERS[0] - HALF], ...PIERS.slice(1).map((u, i) => [PIERS[i] + HALF, u - HALF]), [PIERS.at(-1) + HALF, 152]], solid = [[FIRST, gaps[0][0]], ...PIERS.map((u) => [u - HALF, u + HALF]), [152, LAST]];
for (const [a, b] of gaps) {
  const mid = (a + b) / 2, wide = b - a, crown = top(mid) - 2.7;
  // The old arch is pointed. The first one, by the south bank, is round.
  arch({ a, b, y0: crown - wide * (a < 6 ? 0.5 : 0.62), y1: crown, point: a < 6 ? 0 : 0.35, thick: 0.6, wall: STONE, ring: RING, faces: [[OLD, -1], [WEST, 1]], from: OLD, to: WEST, legs: STONE });
  // The brick arch before it is wider and flatter, and rests on the piers.
  arch({ a: a - 0.6, b: b + 0.6, y0: top(mid) - 1.55 - wide * 0.2, y1: top(mid) - 1.55, thick: 0.75, wall: BRICK, ring: ARCH, faces: [[EAST, -1]], from: EAST, to: OLD, legs: BRICK });
}
const split = (u) => top(u) - 6;
for (const [a, b] of solid) {
  face(STONE, a, b, WEST, 1, () => LOW, crest);
  const [p, q] = [a === FIRST ? a : a + 0.6, b === LAST ? b : b - 0.6];
  face(STONE, p, q, EAST, -1, () => LOW, split); face(BRICK, p, q, EAST, -1, split, crest);
}
for (const [u, w] of [[FIRST, -1], [LAST, 1]]) flat(STONE, [[u, EAST, LOW], [u, WEST, LOW], [u, WEST, top(u) - 0.35], [u, EAST, top(u) - 0.35]], [w, 0, 0]);
// A pointed cutwater where the river comes from, with a narrower brick pier above it, on a footing that shows just over the water.
for (const u of PIERS) {
  const beak = (h, tip) => [[u - h, EAST], [u - h, EAST - 1], [u - 0.4, EAST - tip], [u + 0.4, EAST - tip], [u + h, EAST - 1], [u + h, EAST]], y = top(u);
  stack(FOOT, [[[[u - 4.3, WEST + 1.5], [u - 4.3, EAST - 1.6], [u, EAST - 7], [u + 4.3, EAST - 1.6], [u + 4.3, WEST + 1.5]], LOW], [[[u - 4.3, WEST + 1.5], [u - 4.3, EAST - 1.6], [u, EAST - 7], [u + 4.3, EAST - 1.6], [u + 4.3, WEST + 1.5]], WATER + 0.6]]);
  stack(STONE, [[beak(3.2, 5.2), LOW], [beak(3.1, 5), 145.4]]); stack(BRICK, [[beak(2.6, 2.6), 145.3], [beak(2.4, 2.2), y - 1.4], [beak(2.1, 1.01), y - 0.2]]);
}
// Parapets with a coping, and the paving just under the map's own road.
for (const [v, w] of [[EAST, -1], [WEST, 1]]) {
  const i = v - w * 0.45, o = v + w * 0.08, up = (u) => crest(u) + 0.14;
  face(w < 0 ? BRICK : STONE, FIRST, LAST, i, -w, (u) => top(u) - 0.4, crest); face(COPE, FIRST, LAST, o, w, crest, up); face(COPE, FIRST, LAST, i - w * 0.06, -w, crest, up);
  along(FIRST, LAST, 8, (p, q) => { flat(COPE, [[p, o, up(p)], [q, o, up(q)], [q, i - w * 0.06, up(q)], [p, i - w * 0.06, up(p)]], [0, 0, 1]); });
  for (const [u, e] of [[FIRST, -1], [LAST, 1]]) flat(STONE, [[u, v, top(u) - 0.4], [u, i, top(u) - 0.4], [u, i, up(u)], [u, v, up(u)]], [e, 0, 0]);
}
along(FIRST, LAST, 6, (p, q) => flat(PAVE, [[p, EAST, top(p) - 0.3], [q, EAST, top(q) - 0.3], [q, WEST, top(q) - 0.3], [p, WEST, top(p) - 0.3]], [0, 0, 1]));

const real = (u, v = 0) => [A[0] + (u * sin(t) + v * cos(t)) / 111320, A[1] + (u * cos(t) - v * sin(t)) / kx].map((x) => round(x * 1e6) / 1e6), lane = (EAST + WEST) / 2;
const road = { height: +(top(MID) - hills.low).toFixed(2), width: 6.4, across: 7, ends: [real(FIRST - 0.5, lane), real(LAST + 0.5, lane)], along: [[-10, 153.5], [-5, 153.3], ...[0, 25, 50, 75, 100, 125, 150].map((u) => [u, top(u)]), [160, 149.5]].map(([u, y]) => [...real(u, lane), +(y - hills.low).toFixed(2)]) };
fs.mkdirSync(folder, { recursive: true }); const file = `${folder}/albi-pont-vieux.glb`; fs.writeFileSync(file, glb(s));
await addLandmark(PLACE, file, { building: "w34007318", name: "Pont-Vieux", by: BY, at: real(MID), road, source: "https://www.openstreetmap.org/way/34007318", license: "ODbL-1.0", credit: "OpenStreetMap contributors",
  notes: "Drawn in code by site/scripts/art/albi-pont-vieux.mjs. The deck's line, slope and width are measured from the laser scan of IGN, LiDAR HD, and the seven piers stand where the aerial photo of IGN shows them (Licence Ouverte 2.0). The arches, the brick widening and the colors are estimated from two open photos, and the side the river leaves by is a guess." }, console.log);
