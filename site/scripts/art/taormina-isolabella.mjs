// Isola Bella below Taormina: its rocks at the water and out in the sea, the villa on its top, and the ruined tower beside it, and the lodge, rooms, terraces and stairs built around it:
//   node site/scripts/art/taormina-isolabella.mjs .cache/taormina/isolabella.glb
// The hill itself is the map's own ground, from the contour lines at 10, 20 and 30 m of the Regione Siciliana's 1:10,000 map (CC BY 4.0). Run this again whenever that ground changes, because the rocks and stairs stand on it.
// The outline and roof of the villa (31 to 31.7 m above the sea) and the highest spot (35.92 m) are from the same map. The shore, the rocks in the sea and the path are OpenStreetMap's.
// Estimated from photos on Wikimedia Commons: the shape and height of every rock, the ruined tower whose top is the 35.92 m spot, and where the lodge, the boathouse, the smaller rooms and the terraces stand.
// The villa was built after 1954 (https://www.balarm.it/news/tra-belle-epoque-piante-esotiche-e-misteri-un-viaggio-sull-isola-bella-a-taormina-21328), and no page we found names its designer. So the houses are plain shapes, without windows, arches or the pool.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { METERS, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, max, min, round, sqrt, ceil, floor, atan2 } = Math;
/** Everything is in meters east and north of this spot, and meters above the sea. */
const HOME = [37.8509, 15.301], KX = METERS * cos((HOME[0] * PI) / 180);
/** The model's own spot lies in the cove south of the island, where the ground is the sea, so every part stands above it. */
const SPOT = [-44, -124];
export const AT = [HOME[0] + SPOT[1] / METERS, HOME[1] + SPOT[0] / KX].map((v) => v.toFixed(6)).join(", ");
const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/it/taormina/${f}`, import.meta.url), "utf8")), map = project(read("place.json").center);
const hills = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], "utf8")).hills : read("scene.json").hills, up = groundFrom(hills), ground = (e, n) => up(map.to({ lat: HOME[0] + n / METERS, lon: HOME[1] + e / KX })) + (hills.low ?? 0);
const ZERO = ground(...SPOT);

const ROCK = "stone #a69b86", PALE = "stone #b7ad98", WET = "stone #7b7262", WALL = "ashlar #b5a081", WALL2 = "ashlar #b5a488", TRIM = "stone #c9bb9e", FLOOR = "stone #b98f72", DARK = "paint #3c352d", STEP = "stone #c4b8a0", TILE = "slate #c79a72", LEAF = ["paint #55663a", "paint #65733f", "paint #747a48"];
const s = shape(), at = (e, n, y) => [e - SPOT[0], y - ZERO, SPOT[1] - n];
/** Random numbers that are the same on every run. */
let seed = 7; const roll = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p), pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
const middle = (p) => [0, 1].map((k) => p.reduce((t, q) => t + q[k], 0) / p.length);
const lid = (m, out, holes, y) => { const v = (p) => p.map(([a, b]) => new Vector2(a, b)), o = ccw(out), h = holes.map((q) => [...ccw(q)].reverse()), all = [...o, ...h.flat()]; for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) { const p = f.map((i) => all[i]); s.tri(m, ...(area(p) < 0 ? p.reverse() : p).map(([a, b]) => at(a, b, y))); } };
const walls = (m, line, y0, y1) => { for (const [p, q] of pairs(line)) s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); };
/** An outline moved inward by some meters. */
const inset = (ring, by) => { const r = ccw(ring); return r.map((p, i) => { const a = r.at(i - 1), b = r[(i + 1) % r.length], q = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; }, [x, y] = q(a, p), [u, v] = q(p, b), l = max(0.6, 1 + x * u + y * v); return [p[0] + ((x + u) / l) * by, p[1] + ((y + v) / l) * by]; }); };
/** A house with a terrace on its roof behind a low wall. */
const house = (m, ring, y0, y1, { parapet = 0.8, thick = 0.35 } = {}) => { const out = ccw(ring), inn = inset(out, thick); walls(m, out, y0, y1); walls(m, [...inn].reverse(), y1 - parapet, y1); lid(TRIM, out, [inn], y1); lid(FLOOR, inn, [], y1 - parapet); };
const box = (e, n, w, d, turn = 0) => { const a = (turn * PI) / 180; return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [e + x * cos(a) - y * sin(a), n + x * sin(a) + y * cos(a)]); };
const circle = (e, n, r, k = 14) => Array.from({ length: k }, (_, i) => [e + r * cos((i / k) * 2 * PI), n + r * sin((i / k) * 2 * PI)]);
/** A wall seen from outside, from its left foot: how far to the right, how high above the sea, and how far out. */
const face = ([a, b], [c, d]) => { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l]; return { l, p: (x, y, z = 0) => at(a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z, y) }; };
/** A jagged rock on an outline: it narrows upward in uneven steps, and starts below the water or the ground. */
const crag = (ring, foot, top, { wet = false, lean = 0.55, color = ROCK } = {}) => {
  const r = ccw(ring), c = middle(r), shift = [roll(-0.15, 0.15), roll(-0.15, 0.15)], size = sqrt(Math.abs(area(r))), steps = [[0, 1.04], [0.35, 0.96], [0.72, 0.74], [1, lean * 0.7]], rough = r.map(() => roll(0.75, 1.15));
  const rings = steps.map(([t, k], j) => r.map(([e, n], i) => { const q = j ? k * roll(0.86, 1.1) : k, y = mix(foot, top, t) + (j ? (top - foot) * 0.13 * (rough[i] - 0.95) * 4 * t : 0); return [c[0] + (e - c[0]) * q + shift[0] * size * t, c[1] + (n - c[1]) * q + shift[1] * size * t, j === 3 ? min(y, top) : y]; }));
  const put = (m, list) => s.skin(m, list.map((q) => q.map(([e, n, y]) => at(e, n, y))), { cap: list === rings || list.length > 2 });
  if (!wet) return put(color, rings);
  // The sea keeps the lowest meter dark.
  const line = rings[0].map(([e, n], i) => [mix(e, rings[1][i][0], 0.4), mix(n, rings[1][i][1], 0.4), 0.7 + roll(-0.15, 0.2)]);
  put(WET, [rings[0].map(([e, n]) => [e, n, -1.5]), line]); put(color, [line, ...rings.slice(1)]);
};
const lump = (e, n, r, sides = 7) => { const k = roll(0, PI), flat = roll(0.65, 1), t = roll(0, PI); return Array.from({ length: sides }, (_, i) => { const a = k + (i / sides) * 2 * PI, q = r * roll(0.8, 1.15), x = q * cos(a), y = q * flat * sin(a); return [e + x * cos(t) - y * sin(t), n + x * sin(t) + y * cos(t)]; }); };

// Rocks out in the sea, on their OpenStreetMap outlines. Their heights are estimated from their size.
const SEA = [
  [[0.1, -29.1], [7.3, -32], [8.9, -31.9], [10.7, -30.3], [11.4, -29], [9.9, -26.5], [7.7, -27], [7, -24.9], [1.6, -23.6], [-0.1, -26.6]],
  [[25.8, -37.5], [26.8, -43.1], [25.9, -45], [26.6, -48.7], [31.1, -49.3], [36.6, -52.6], [38.4, -49.1], [36.6, -47.1], [39, -43.2], [37.2, -39.2], [33.2, -34.4], [28.3, -35]],
  [[41.2, -16.5], [42.9, -20.3], [46.8, -19.2], [47.1, -16.7], [49.6, -13.5], [48.3, -11.1], [41.9, -14.8]],
  [[-67.2, -145.1], [-68.2, -149.2], [-65.8, -152.3], [-64.5, -157.8], [-62, -152.3], [-64.1, -145.3]],
  [[-131.8, -108.3], [-130.3, -114.8], [-122.8, -114.1], [-118.4, -109.8], [-113.4, -108], [-113, -102.9], [-119.2, -97.2], [-124.9, -95.9], [-131.2, -99.8]],
  [[-138.3, -109], [-140.2, -115.8], [-137, -121.1], [-132.7, -121.4], [-131.5, -115.9], [-135.8, -109.1]],
  [[-114.8, -93.8], [-110.3, -96.5], [-105.7, -91.9], [-104.8, -87.8], [-108.4, -88.6], [-111.7, -90.8]],
  [[-41, -151.4], [-38.4, -161.7], [-31.1, -165.7], [-20.8, -160.9], [-18.3, -151], [-32.2, -146.3]],
  [[30.8, -142.6], [31.2, -152.5], [45.5, -155.4], [47.7, -141.9], [43.6, -134.2], [33.4, -130.5]],
];
/** The three that stand highest in photos, by their place in the list, in meters. */
const TALL = { 1: 5, 4: 6.5, 7: 8.5, 8: 13.5 };
SEA.forEach((ring, i) => crag(ring, 0, TALL[i] ?? 1.2 + sqrt(Math.abs(area(ring))) * 0.27, { wet: true, lean: i === 8 ? 1.05 : 0.6 }));
// The great rock at the end of the northern spur.
crag([[-14.5, -15], [-10.5, -8], [-13.5, 1], [-18, 5.5], [-23, 5], [-30, -1.5], [-37, -8], [-38, -14], [-30, -19], [-22, -19]], 0, 13, { wet: true, lean: 0.85 });
crag([[-24, -20], [-33, -16], [-40, -20], [-37, -29], [-27, -29], [-19, -25]], 0, 5.5, { wet: true, lean: 0.8 });

// The shore of the island from the region's map, from the sand bar around and back to it.
const SHORE = [[-90.6, -67.0], [-89.2, -69.5], [-88.2, -73.6], [-88.2, -78.6], [-89.9, -84.3], [-91.0, -88.0], [-90.0, -90.3], [-87.9, -92.7], [-89.0, -97.0], [-89.5, -101.0], [-88.8, -104.9], [-86.1, -108.1], [-82.7, -108.7], [-78.8, -108.5], [-75.8, -109.4], [-73.5, -110.7], [-70.7, -110.4], [-68.2, -112.3], [-71.5, -114.7], [-70.9, -118.2], [-69.4, -121.8], [-65.5, -124.0], [-62.8, -125.6], [-59.4, -125.9], [-58.6, -130.2], [-57.4, -133.9], [-53.5, -135.8], [-51.1, -136.6], [-48.4, -137.2], [-45.0, -138.2], [-40.9, -138.4], [-37.5, -137.3], [-37.3, -134.6], [-39.4, -131.2], [-43.2, -127.9], [-47.7, -126.0], [-53.9, -124.7], [-51.1, -121.6], [-45.8, -122.1], [-38.3, -124.1], [-34, -122.8], [-31.3, -124.1], [-30.4, -128.5], [-28.4, -133.1], [-26.8, -135.5], [-24.8, -138.4], [-23.2, -141.0], [-20.8, -142.0], [-14.5, -148.3], [-10.5, -150.8], [-6.4, -148.7], [-2.3, -144.9], [1.7, -141.8], [5.8, -138.7], [9.9, -135.6], [13.9, -130.8], [18.0, -124.3], [22.1, -120.2], [26.2, -117.7], [30.2, -113.4], [34.2, -108.5], [38.3, -103.7], [42.4, -98.5], [46.5, -75.2], [42.5, -68.5], [38.6, -42.3], [34.6, -37.5], [30.6, -35.0], [26.5, -34.6], [22.5, -35.0], [18.4, -34.5], [14.4, -32.4], [10.3, -27.8], [6.3, -25.4], [2.3, -23.8], [-1.7, -25.0], [-5.8, -26.8], [-9.9, -27.3], [-13.8, -17.2], [-9.8, -4.9], [-13.8, 0.4], [-17.8, 5.8], [-21.9, 6.3], [-25.9, 3.3], [-30.0, -0.1], [-34.0, -4.0], [-38.1, -7.8], [-42.2, -17.1], [-38.2, -29.2], [-42.2, -31.8], [-46.3, -33.9], [-50.3, -36.1], [-54.3, -38.1], [-58.4, -38.7]];
const heart = [-26, -80];
// First one broken ledge all around: it rises out of the water, leans back over the shore and runs into the ground behind.
{
  const line = pairs(ccw(SHORE)).flatMap(([p, q]) => { const l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 3)); return Array.from({ length: n }, (_, i) => [mix(p[0], q[0], i / n), mix(p[1], q[1], i / n)]); }), k = line.length;
  // The way out to sea at each spot, evened out over its neighbors so narrow coves don't fold.
  const out = line.map((_, i) => { const [a, b] = [line[(i + k - 3) % k], line[(i + 3) % k]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const rows = line.map(([e, n], i) => {
    const calm = e < -56 && n > -62 ? 0.25 : n < -116 && e > -34 ? 1.9 : 1, go = (d) => [e + out[i][0] * d, n + out[i][1] * d], j = roll(-0.9, 0.9), rise = calm * roll(1.4, 4.6), back = go(-3.6 + j), far = go(-8 + j);
    return [[...go(2.2 + j), -1.5], [...go(1.5 + j), 0.7], [...go(j * 0.8), rise], [...back, max(rise * 0.9, ground(...back) + calm * roll(0.5, 2))], [...far, ground(...far) - 0.8]];
  });
  for (let i = 0; i < k; i++) for (let j = 0; j < 4; j++) { const [a, b] = [rows[i], rows[(i + 1) % k]], m = j ? (floor(i / 5) % 3 ? ROCK : PALE) : WET; s.quad(m, ...[a[j], b[j], b[j + 1], a[j + 1]].map((q) => at(...q))); }
}
// Then loose boulders on it.
for (const [p, q] of pairs(SHORE)) {
  const l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 9));
  for (let i = 0; i < n; i++) {
    const t = roll(0.1, 0.9), e = mix(p[0], q[0], (i + t) / n), w = mix(p[1], q[1], (i + t) / n), d = hypot(heart[0] - e, heart[1] - w), k = roll(-1, 4) / d, x = e + (heart[0] - e) * k, y = w + (heart[1] - w) * k, calm = x < -56 && y > -62;
    if (calm && i % 2) continue;
    crag(lump(x, y, calm ? roll(1.2, 2.4) : x < -40 ? roll(3, 6) : roll(2.4, 5.2)), 0, max(calm ? 0.9 : 1.8, ground(x, y) + (calm ? 0.5 : roll(0.8, 2.4))), { wet: true, color: roll() < 0.35 ? PALE : ROCK, lean: 0.8 });
  }
}
// Bare rock that breaks through the trees higher up, most of it on the steep sides to the east and south.
for (const [e, n, r, h] of [[25, -63, 7, 2.4], [28, -78, 8, 2.8], [22, -96, 7, 2.4], [6, -118, 7, 2.6], [-15, -126, 7, 3], [-28, -113, 6, 2.2], [-50, -102, 6, 2], [-20, -44, 6, 2.2], [3, -50, 7, 2.6], [-58, -80, 5, 1.8], [-46, -70, 4, 1.8]]) crag(lump(e, n, r, 9), ground(e, n) - 4, ground(e, n) + h, { color: roll() < 0.4 ? PALE : ROCK });
// The highest spot, 35.92 m, is the top of a ruined square tower beside the villa, with a broken edge.
crag(lump(3.6, -72.5, 6.4, 11), 20, 30.5, { lean: 0.95 });
{
  const ring = box(3.4, -73.4, 6.4, 5.6, -16), inn = inset(ring, 0.8), low = 26, tops = [35.4, 35.92, 34.9, 35.7];
  pairs(ring).forEach(([p, q], i) => {
    const f = face(p, q), n = 5, cut = Array.from({ length: n }, (_, k) => (k === n - 1 || !k ? tops[(i + (k ? 1 : 0)) % 4] : mix(tops[i], tops[(i + 1) % 4], k / n) - roll(0.1, 1.1)));
    cut.forEach((y, k) => { const [x0, x1] = [(k * f.l) / n, ((k + 1) * f.l) / n]; s.quad(WALL2, f.p(x0, low, 0), f.p(x1, low, 0), f.p(x1, y, 0), f.p(x0, y, 0)); s.quad(WALL2, f.p(x1, 33, -0.8), f.p(x0, 33, -0.8), f.p(x0, y, -0.8), f.p(x1, y, -0.8)); s.quad(TRIM, f.p(x0, y, 0), f.p(x1, y, 0), f.p(x1, y, -0.8), f.p(x0, y, -0.8)); for (const [x, o] of [[x0, cut[k - 1] ?? 0], [x1, cut[k + 1] ?? 0]]) if (o < y) for (const z of [0, 1]) { const c = [f.p(x, max(o, 33), 0), f.p(x, max(o, 33), -0.8), f.p(x, y, -0.8), f.p(x, y, 0)]; s.quad(WALL2, ...(z ? c.reverse() : c)); } });
  });
  lid(FLOOR, inn, [], 33);
}

// The villa on its measured outline: two floors under a low hipped roof of old tiles, which rises over the gutter at 31.2 m by an estimated 1.7 m.
const VILLA = [[-16.1, -76.4], [-17.9, -83.1], [1.3, -88.2], [3.4, -80.1]], GUTTER = 31.2;
{
  walls(WALL, ccw(VILLA), 21, GUTTER);
  const eave = ccw(inset(VILLA, -0.7)), e = pairs(eave).map(([p, q]) => hypot(q[0] - p[0], q[1] - p[1])), first = e[0] > e[1] ? 0 : 1, c = [0, 1, 2, 3].map((k) => eave[(k + first) % 4]), half = [mix(c[1][0], c[2][0], 0.5), mix(c[1][1], c[2][1], 0.5)], other = [mix(c[3][0], c[0][0], 0.5), mix(c[3][1], c[0][1], 0.5)], tip = (p, q) => [mix(p[0], q[0], 0.2), mix(p[1], q[1], 0.2)], [r1, r2] = [tip(half, other), tip(other, half)], g = (p) => at(...p, GUTTER - 0.05), h = (p) => at(...p, GUTTER + 1.7);
  s.quad(TILE, g(c[0]), g(c[1]), h(r1), h(r2)); s.quad(TILE, g(c[2]), g(c[3]), h(r2), h(r1)); s.tri(TILE, g(c[1]), g(c[2]), h(r1)); s.tri(TILE, g(c[3]), g(c[0]), h(r2)); s.quad(DARK, ...[...c].reverse().map(g));
}
const terrace = (ring, y0, y1) => house(WALL2, ring, y0, y1 + 0.75, { parapet: 0.75, thick: 0.3 });
terrace([[-18.5, -83.8], [-19.6, -90.5], [-10, -93.6], [2.8, -94.4], [5.5, -89.2], [3, -82]], 17, 25.2);
terrace([[-15.6, -74.8], [-18.4, -84.6], [-25.2, -82.8], [-23.4, -73.2]], 17, 25.6);

// Rooms half hidden on the slopes, each with a terrace on its roof: east, north, width, depth, turn and height over the ground.
for (const [e, n, w, d, turn, h] of [[-7, -64, 9, 4, -8, 2.8], [-46, -70, 6, 4.5, 60, 2.5], [19, -72, 4.5, 7, -10, 2.7], [-9, -106, 7, 4, 4, 2.6]]) {
  const ring = box(e, n, w, d, turn), y = ground(e, n) - 0.3, low = min(...ring.map((p) => ground(...p)));
  house(WALL2, ring, low - 1.5, y + h + 0.6, { parapet: 0.6 });
}

// The stone lodge at the cove, two floors under a tile roof that slopes to the water, and the boathouse beside it. Both are placed by eye from photos.
{
  const [e, n, w, d, turn] = [-42, -41, 10, 6, 205], ring = box(e, n, w, d, turn), low = min(...ring.map((p) => ground(...p)), 0) - 1, y = max(1.6, min(...ring.map((p) => ground(...p)))), [front, back] = [y + 5, y + 6.6], r = box(e, n, w + 0.7, d + 0.8, turn), z = [front, front, back, back], up = (p, i, k = 0) => at(...p, z[i] + k);
  pairs(ring).forEach(([p, q], i) => { const j = (i + 1) % 4; s.quad(WALL, at(...p, low), at(...q, low), up(q, j), up(p, i)); });
  s.quad(TILE, ...r.map((p, i) => up(p, i, 0.15))); s.quad(DARK, ...r.map((p, i) => up(p, i)).reverse());
  crag([[-38, -26], [-45, -29], [-45, -36], [-38, -37], [-33, -31]], -1, 5, { lean: 1.2, color: ROCK });
  house(ROCK, box(-44, -33, 5.6, 3.4, 250), -1.5, 4.2, { parapet: 0.2 });
}

// The path up from the sand bar, on OpenStreetMap's line, as steps between low walls.
{
  const line = [[-76.1, -65.9], [-60.7, -60.4], [-54.1, -58], [-43, -52.8], [-35, -52], [-28.4, -59.6], [-29.8, -71.3], [-37.4, -79], [-38, -87.6], [-33.5, -90.8], [-20.5, -92.2]], half = 0.9;
  let before = -Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = ceil(l / 1.6), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], turn = (atan2(u[1], u[0]) * 180) / PI;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, e = mix(a[0], b[0], t), m = mix(a[1], b[1], t), side = [-1, 1].map((q) => ground(e - u[1] * half * q, m + u[0] * half * q)), y = max(...side) + 0.15, low = min(...side) - 1;
      const ring = box(e, m, l / n + 0.35, half * 2, turn); walls(STEP, ccw(ring), low, y); lid(STEP, ring, [], y); before = y;
      const q = box(e - u[1] * (half + 0.15), m + u[0] * (half + 0.15), l / n + 0.35, 0.3, turn); walls(WALL2, ccw(q), low, y + 0.7); lid(TRIM, q, [], y + 0.7);
    }
  }
}

// Low bushes between the map's own trees: prickly pear, broom and wild olive cover almost all of the island. Each is placed at random, away from the houses, the path and the shore.
{
  const clear = [[-8, -80, 14], [-21, -79, 7], [-8, -91, 10], [-42, -39, 8], [-44, -33, 6], [-7, -64, 6], [-46, -70, 5], [19, -72, 6], [-9, -106, 6]], path = [[-76, -66], [-60.7, -60.4], [-43, -52.8], [-35, -52], [-28.4, -59.6], [-29.8, -71.3], [-37.4, -79], [-38, -87.6], [-20.5, -92.2]];
  const off = (e, n) => min(...path.slice(1).map((q, i) => { const p = path[i], dx = q[0] - p[0], dy = q[1] - p[1], t = max(0, min(1, ((e - p[0]) * dx + (n - p[1]) * dy) / (dx * dx + dy * dy))); return hypot(e - p[0] - t * dx, n - p[1] - t * dy); }));
  for (let i = 0; i < 1000; i++) {
    const e = roll(-88, 44), n = roll(-140, -24), y = ground(e, n), r = roll(1.4, 3.1);
    if (y < 5 || clear.some(([a, b, c]) => hypot(e - a, n - b) < c) || off(e, n) < 1.4 + r) continue;
    const base = lump(e, n, r, 6), k = LEAF[floor(roll(0, 3))], h = r * roll(0.8, 1.25), level = [[-1, 0.9], [h * 0.45, 1.05], [h, 0.45]].map(([up, w]) => base.map(([a, b]) => at(e + (a - e) * w, n + (b - n) * w, y + up + roll(-0.2, 0.2))));
    s.skin(k, level);
  }
}

const file = process.argv[2];
if (!file) throw new Error("Say where to save the model, such as .cache/taormina/isolabella.glb");
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, glb(s));
console.log(`Place it at "${AT}". The map's ground is ${ZERO.toFixed(1)} m above the sea there, and should be 0.`);
