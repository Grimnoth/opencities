// The Baños de la Reina in Calpe, Roman tanks for live fish cut into the rock of the shore. Drawn in code and put on the map.
// Sizes come from Ricardo Olcina Doménech's survey of the site from 2011 (https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/Spain-Portugal/AlicanteFishTanks-Domenech2011.pdf): one long and two short walls 0.5 to 0.7 m thick, openings of about 0.7 m, channels about 1.5 m wide, a rock face 4 to 5 m high on the north side, and 7 to 12 m of rock toward the sea.
// The rock's heights come from Spain's laser scan, and the place of the pool, the reef, the channels and the cut platforms from its official aerial photo (PNOA, Instituto Geográfico Nacional, CC BY 4.0). The town's page counts six pools and four channels (https://calpe.es/en/discover-calpe/banos-de-la-reina-archaelogical-site).
// The small bumps in the rock, its colors and the openings on the east side are estimated.
// Run with: node site/scripts/art/calpe-banos.mjs. Run it again after the map's ground changes.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { inside, middle, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { spainGround } from "../../../packages/opencities/src/builder/spain.mjs";
import { putPits } from "./calpe-kit.mjs";
import { along, glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, floor, hypot } = Math, folder = new URL("../../../places/es/calpe/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const AT = [38.6409, 0.061], KY = 111320, KX = KY * cos((AT[0] * PI) / 180), { to } = project(read("place.json").center), hills = read("scene.json").hills, up = groundFrom(hills, true);
/** Meters east and north of AT, to a spot on the map. */
const spot = ([x, y]) => [AT[0] + y / KY, AT[1] + x / KX], ground = (x, y) => { const [lat, lon] = spot([x, y]); return up(to({ lat, lon })); };
/** Where the map's own ground is cut away, because it is too coarse beside the pool. */
const OPEN = [[-8, -2], [16.6, -2], [16.6, 11.8], [4, 11.8], [4, 10], [-8, 10]], cutOpen = (x, y) => inside([x, y], OPEN);
const step = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Even bumps that are the same on every run, from -1 to 1. */
const spike = (i, j) => { const n = sin(i * 127.1 + j * 311.7) * 43758.5453; return (n - floor(n)) * 2 - 1; };
const bumps = (x, y) => { const i = floor(x), j = floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j); return mix(mix(spike(i, j), spike(i + 1, j), u), mix(spike(i, j + 1), spike(i + 1, j + 1), u), v); };
const rough = (x, y) => 0.2 * bumps(x / 0.55 + 3, y / 0.55) + 0.55 * bumps(x / 4.1, y / 4.1) + 0.3 * bumps(x / 1.7 + 9, y / 1.7) + 0.15 * bumps(x / 0.7, y / 0.7 + 5);

const scan = await spainGround([AT[0] - 5e-4, AT[1] - 6e-4, AT[0] + 5e-4, AT[1] + 6e-4]), height = (x, y) => scan(...spot([x, y])) - (hills.low ?? 0);

// The pool, from west to east and from south to north, with its walls and the 0.8 m ledge along the sea side.
const W = -6.2, E = 13.6, S = -0.6, N = 8, LEDGE = 0.2, SEA = 0.22;
const WEST = [-1, -0.4], EAST = [6.5, 7.1], ROW = [3.6, 4.2];
/** Channels as pieces with straight sides: a fork that lets the sea into two tanks on both sides of a wedge of rock, and a narrow one behind the east wall with its bends into the tanks. */
const CHANNELS = [
  [[6, -11], [7.4, -11], [7.4, -4.6], [6, -4.6]], [[6, -4.61], [7.4, -4.61], [4.9, S], [3.5, S]], [[6, -4.61], [7.4, -4.61], [10, S], [8.6, S]],
  [[14.6, -6], [15.8, -6], [15.8, 10.6], [14.6, 10.6]], [[E, 1.1], [14.61, 1.1], [14.61, 1.9], [E, 1.9]], [[E, 5.8], [14.61, 5.8], [14.61, 6.6], [E, 6.6]],
];
const POOL = [[W, S], [E, S], [E, N], [W, N]], CUTS = [POOL, ...CHANNELS];
/** How far the drawing goes. */
const RIM = [[-34, -4], [-34, 19], [-28, 22.5], [-20, 23], [-12, 19], [-6, 14.5], [-3, 13], [16, 13], [24, 13.5], [33, 12], [35, 4], [33, -5], [16, -8], [4, -8.5], [-12, -8]];
/** Flat rock that the photo shows and the scan evens out: [outline, height above zero, how much it is worn]. */
const PLATES = [
  [[[-12.6, -1.2], [-9, 0.1], [W, 0], [W, S - 0.05], [14.6, S - 0.05], [14.6, -3.4], [9.5, -3.8], [4, -5.4], [-1, -7], [-6, -6.4], [-12.4, -5.4]], 0.62, 0.3],
  [[[-7.6, -1], [W, -1], [W, 9.4], [-7.4, 9]], 0.55, 0.25],
  [[[-33, 15], [-26, 17.5], [-21, 16], [-16, 13], [-12, 11], [-7, 8.2], [4.8, N], [4.8, 13.6], [-5, 14.5], [-12, 19], [-20, 22.5], [-28, 21.5], [-33, 19]], 0.62, 0.3], [[[17.8, 2], [24, 0.6], [31, 0.8], [33.5, 5], [27, 8.6], [21, 7.8], [20.8, 3.4]], 0.8, 0.4],
  [[[4.6, N], [14.6, N], [14.6, 10.4], [4.6, 10.4]], 0.42, 0.12], [[[E, -3.2], [14.6, -3.2], [14.6, 10.6], [E, 10.6]], 0.95, 0.15],
  [[[4.8, 10.4], [14.6, 10.4], [14.4, 13.6], [4.8, 13.6]], 1.6, 0.12],
  [[[15.8, 2.6], [18.2, 2.4], [18.7, 3.3], [21, 3.4], [21, 7.6], [17.8, 8.6], [15.8, 8.6]], 1.7, 0.12], [[[17.6, 8.6], [21, 7.6], [27, 8.4], [30, 14], [15, 14], [15.8, 11.4]], 2.45, 0.15],
];
const toRing = (ring) => (x, y) => { let near = Infinity; ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], ex = bx - ax, ey = by - ay, t = min(1, max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); near = min(near, hypot(x - ax - t * ex, y - ay - t * ey)); }); return inside([x, y], ring) ? near : -near; };
const toRim = toRing(RIM), toOpen = toRing(OPEN), plates = PLATES.map(([ring, h, worn]) => ({ to: toRing(ring), h, worn }));

/** How high the rock is: the scan, with bumps, and the flat pieces that are sharper than it can see. */
function rock(x, y) {
  const n = rough(x, y), h = height(x, y), land = ground(x, y);
  let up = h + (0.12 + 0.3 * n) * step(0.24, 0.6, h) + 0.1 * n;
  // The sea wears down the edges of what it reaches.
  for (const p of plates) { const d = p.to(x, y) + 0.35 * bumps(x / 1.3 + 40, y / 1.3); up = mix(up, max(p.h + p.worn * n, p.h > 1 ? 0 : up), step(-0.15, 0.45, d)); }
  // Along the shore it ends just above the map's own ground, and in the sea below the water.
  const edge = step(0, 2.4, toRim(x, y));
  return mix(land < 0.45 ? land - 0.4 : land - 0.05, land > 0.4 && toOpen(x, y) < 0.8 ? max(up, land + 0.1 + 0.08 * n) : up, edge);
}

// Rock colors: pale dry stone on top, brown where the sea wets it, and a dark edge with seaweed at the water.
const RAMP = ["5a563e", "675f45", "746749", "81704f", "8f7d5b", "9c8a67", "a89674", "b3a27f", "bead8b"].map((c) => `cliff #${c}`), WEED = RAMP[0], WET = RAMP[2], DRY = RAMP[5];
const s = shape(), put = ([x, y, h]) => [x, h - SEA_FOOT, -y], SEA_FOOT = Math.round(10 * up(to({ lat: AT[0], lon: AT[1] }))) / 10;
const mossy = (x, y) => 1.6 * step(2, -5, x) * step(24, 18, y);
const tone = (h, x, y) => RAMP[floor(min(8.9, max(0, along([[0.2, 0], [0.45, 2], [0.7, 4.6], [1.1, 7], [4, 7.8]], h) - mossy(x, y) + 1.3 * bumps(x / 2.7 + 20, y / 2.7) + 0.9 * bumps(x / 0.8, y / 0.8 + 60))))];
const tri = (m, a, b, c) => { const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (abs(turn) > 1e-6) s.tri(m, ...(turn > 0 ? [a, b, c] : [a, c, b]).map(put)); };

/** The parts of a flat piece on one side of a line: the left side with `k` 1, the right side with -1. */
const clip = (ring, a, b, k) => ring.flatMap((p, i) => {
  const q = ring[(i + 1) % ring.length], off = (r) => k * ((b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0])), u = off(p), v = off(q), cross = p.map((c, j) => c + ((q[j] - c) * u) / (u - v));
  return u >= 0 ? (v < 0 ? [p, cross] : [p]) : v > 0 ? [cross] : [];
});
/** What is left of a piece outside a cut whose corners run counterclockwise. */
const without = (ring, cut) => { const out = []; let rest = ring; cut.forEach((a, i) => { const b = cut[(i + 1) % cut.length]; if (rest.length > 2) { out.push(clip(rest, a, b, -1)); rest = clip(rest, a, b, 1); } }); return out.filter((r) => r.length > 2); };

const G = 0.5, corner = new Map(), high = (i, j) => { const k = i * 1000 + j; if (!corner.has(k)) corner.set(k, rock(i * G, j * G)); return corner.get(k); };
/** The drawn height of the rock, which is flat between the corners of its grid. */
const top = (x, y) => { const i = floor(x / G), j = floor(y / G), u = x / G - i, v = y / G - j; return u + v < 1 ? high(i, j) + u * (high(i + 1, j) - high(i, j)) + v * (high(i, j + 1) - high(i, j)) : high(i + 1, j + 1) + (1 - u) * (high(i, j + 1) - high(i + 1, j + 1)) + (1 - v) * (high(i + 1, j) - high(i + 1, j + 1)); };
for (let i = -70; i < 72; i++) for (let j = -22; j < 48; j++) {
  const at = (a, b) => [(i + a) * G, (j + b) * G, high(i + a, j + b)];
  for (const t of [[at(0, 0), at(1, 0), at(0, 1)], [at(1, 0), at(1, 1), at(0, 1)]]) {
    if (t.every(([x, y, h]) => h < (cutOpen(x, y) ? 0.1 : ground(x, y) - 0.1)) || t.every(([x, y]) => toRim(x, y) < 0)) continue;
    let left = [t];
    for (const cut of CUTS) left = left.flatMap((r) => without(r, cut));
    const [x, y] = [0, 1].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3), m = tone((t[0][2] + t[1][2] + t[2][2]) / 3, x, y);
    for (const r of left) for (let k = 1; k + 1 < r.length; k++) tri(m, r[0], r[k], r[k + 1]);
  }
}

/** A wall of rock from under the water to `h` at both ends. Its foot is darker, because the sea wets it. */
function face(a, b, ha, hb, low = SEA - 0.3) {
  const q = (p, h) => put([...p, h]), bands = [[low, WEED], [0.36, RAMP[1]], [0.5, WET], [0.7, RAMP[3]], [1, RAMP[4]], [1.5, DRY]];
  bands.forEach(([start, m], i) => {
    const from = max(start, low), to = max(low, bands[i + 1]?.[0] ?? Infinity), lo = [min(ha, from), min(hb, from)], hi = [min(ha, to), min(hb, to)];
    if (hi[0] - lo[0] > 0.005 || hi[1] - lo[1] > 0.005) s.quad(m, q(a, lo[0]), q(b, lo[1]), q(b, hi[1]), q(a, hi[0]));
  });
}
// The cut faces around the pool and along the channels, open where one leads into another. Seen from inside a cut, its edge runs from right to left.
CUTS.forEach((cut, n) => cut.forEach((a, i) => {
  const b = cut[(i + 1) % cut.length], long = hypot(b[0] - a[0], b[1] - a[1]), parts = Math.ceil(long / 0.2), out = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
  for (let k = 0; k < parts; k++) {
    const [p, q] = [k, k + 1].map((t) => [0, 1].map((c) => mix(a[c], b[c], t / parts))), m = [0, 1].map((c) => (p[c] + q[c]) / 2 + 0.03 * out[c]);
    if (CUTS.some((c, o) => o !== n && inside(m, c))) continue;
    const [hp, hq] = [p, q].map((v) => top(...v));
    if (hp < 0.05 && hq < 0.05) continue;
    face(q, p, hq, hp);
  }
}));
/** A wall left standing between two tanks, worn by the sea. `from` and `to` are its two corners. */
function wall([x0, y0], [x1, y1], h, wear = 0.07) {
  const lies = x1 - x0 > y1 - y0, long = lies ? x1 - x0 : y1 - y0, n = max(1, Math.round(long / 0.45));
  const cut = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * long, x = lies ? x0 + t : (x0 + x1) / 2, y = lies ? (y0 + y1) / 2 : y0 + t, hh = h + wear * 2 * bumps(x * 1.3 + 3, y * 1.3 + 8), l = 0.05 * bumps(x * 2, y * 2 + 31), r = 0.05 * bumps(x * 2 + 17, y * 2);
    const side = (v, z) => (lies ? [x, v, z] : [v, y, z]), a = (lies ? y0 : x0) + l, b = (lies ? y1 : x1) + r;
    return [side(a, SEA - 0.3), side(a, hh - 0.05), side(a + 0.06, hh), side(b - 0.06, hh + 0.02), side(b, hh - 0.04), side(b, SEA - 0.3)];
  });
  const quad = (m, a, b, c, d) => (lies ? s.quad(m, ...[a, b, c, d].map(put)) : s.quad(m, ...[d, c, b, a].map(put)));
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) quad(k === 0 || k === 4 ? WEED : h < 0.4 ? WEED : tone(h + 0.12, cut[i][k][0], cut[i][k][1]), cut[i][k], cut[i + 1][k], cut[i + 1][k + 1], cut[i][k + 1]);
  for (const [e, turn] of [[cut[0], true], [cut[n], false]]) for (let k = 1; k < 5; k++) { const t = [e[0], e[k], e[k + 1]]; s.tri(WET, ...(turn === lies ? t : t.reverse()).map(put)); }
}
const TOP = 0.42, GAP = 0.7;
/** One wall with openings of 0.7 m, given by their middles. */
const pierced = (a, b, h, gaps) => { const k = b[0] - a[0] > b[1] - a[1] ? 0 : 1; let from = a[k]; for (const g of [...gaps, Infinity]) { const end = min(b[k], g - GAP / 2), p = [...a], q = [...b]; p[k] = from; q[k] = end; if (end - from > 0.1) wall(p, q, h); from = g + GAP / 2; } };
pierced([W, ROW[0]], [E, ROW[1]], TOP, [-3.6, 1.2, 4.8, 8.7, 12]);
pierced([EAST[0], LEDGE], [EAST[1], ROW[0]], TOP, [1.8]); pierced([EAST[0], ROW[1]], [EAST[1], N], TOP, [6.2]);
// The western wall that the old plan shows is gone today. Its foot still reaches the surface.
pierced([WEST[0], LEDGE], [WEST[1], ROW[0]], SEA + 0.04, [1.8]); pierced([WEST[0], ROW[1]], [WEST[1], N], SEA + 0.04, [6.2]);
for (const [a, b] of [[W, 3.5], [4.9, 8.6], [10, E]]) wall([a, S], [b, LEDGE], 0.4, 0.04);

const dir = mkdtempSync(join(tmpdir(), "banos-")), file = join(dir, "banos.glb");
try {
  // The ground is cut open a little wider than the rock's faces, so they hide its edge. The map paints water on the floor.
  const pit = (name, ring) => ({ name, edge: ring.map((p) => spot(p).map((v) => +v.toFixed(7))), floor: [ring.map((p) => [...spot(p).map((v) => +v.toFixed(7)), +((hills.low ?? 0) + SEA).toFixed(2)])] });
  putPits((n) => n.startsWith("Baños de la Reina"), [pit("Baños de la Reina", OPEN)]);
  writeFileSync(file, glb(s));
  await addLandmark(folder, file, {
    id: "banos-de-la-reina", name: "Baños de la Reina", building: "w43076294", at: AT, by: "journeysbyjoke", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/calpe-banos.mjs", license: "ODbL-1.0", credit: "OpenCities, from PNOA photos and laser heights, Instituto Geográfico Nacional, scne.es",
    notes: "Drawn in code by site/scripts/art/calpe-banos.mjs. The rock's heights come from Spain's laser scan. The pool, reef, channels and cut platforms lie where its official aerial photo shows them. The tanks' sizes, walls and openings follow Ricardo Olcina Doménech's survey from 2011, linked in the script. The western dividing wall is gone today, so only its foot is drawn. The rock's small bumps and colors, and where the openings are in the walls, are estimated.",
  }, console.log);
  // The map's shore is a straight line here. This gives the sea the bays that the photo shows, and the rock covers what stays dry.
  const scene = read("scene.json"), pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i], r[2 * i + 1]]), steps = (p) => { const [lat, lon] = spot(p); return to({ lat, lon }).map(Math.round); }, here = steps([5, 3]);
  const water = [[-36, 13], [-30, 17], [-25, 17.5], [-18, 13.5], [-12, 12], [-8, 12.5], [17, 12.5], [17, 3], [24, 2.5], [35, 1.5], [36, -14], [-36, -14]].flatMap(steps), own = scene.water.findIndex((r) => { const ring = pairs(r), m = middle(ring); return inside(here, ring) && hypot(m[0] - here[0], m[1] - here[1]) < 60; });
  if (own < 0) scene.water.push(water); else scene.water[own] = water;
  writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
} finally { rmSync(dir, { recursive: true }); }
