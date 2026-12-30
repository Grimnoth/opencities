// Highway 1 through the Presidio in San Francisco: the General Douglas MacArthur Tunnel with a front at each end, and both cuttings that lead to it.
// Run with: node site/scripts/art/san-francisco-highway-1.mjs. It can run again at any time, and has to after `npm run roads`, which leaves tunnels out.
// It changes `hills`, `roads`, `decks`, `oneWay` and `models` in scene.json, `tunnels` in place.json, the two fronts in models/ and their names in facts.json.
// Heights are the USGS 3D Elevation Program's bare ground of 2023, every meter. The survey takes bridges off, so only roads on the ground are read.
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { Readable } from "node:stream";
import { finished } from "node:stream/promises";
import sharp from "sharp";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { toUtm } from "../../../packages/opencities/src/builder/lidarbc.mjs";

const { round, hypot, floor, max, min, cos, PI } = Math;
const root = new URL("../../../", import.meta.url).pathname, folder = `${root}places/us/san-francisco/`, scene = JSON.parse(readFileSync(`${folder}scene.json`, "utf8")), placeText = readFileSync(`${folder}place.json`, "utf8"), place = JSON.parse(placeText);
const [LAT, LON] = place.center, KX = METERS * cos((LAT * PI) / 180);

// ---------------------------------------------------------------- the survey
const STORE = "https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CA_SanFrancisco_B23/TIFF";
/** Two squares of 10 km. Each is 10,012 m wide, with its northwest corner 6 m outside the round number. */
const TILES = [418, 419].map((n) => ({ name: `USGS_1M_10_x54y${n}_CA_SanFrancisco_B23.tif`, west: 539994, north: n * 10000 + 6 }));
mkdirSync(`${root}.cache`, { recursive: true });
for (const { name } of TILES) {
  const file = `${root}.cache/${name}`; if (existsSync(file)) continue;
  console.log(`Downloading ${name}`);
  const r = await fetch(`${STORE}/${name}`); if (!r.ok) throw new Error(`${name}: ${r.status}`);
  await finished(Readable.fromWeb(r.body).pipe(createWriteStream(`${file}.part`))); renameSync(`${file}.part`, file);
}
/** The part of the survey around the highway, by whole meters east and north. */
const [[W, S], [E, N]] = [toUtm(37.7885, -122.4725, 10), toUtm(37.8, -122.467, 10)].map((p) => p.map(floor)), wide = E - W, up = new Float32Array(wide * (N - S)).fill(NaN);
for (const { name, west, north } of TILES) {
  const top = max(0, north - N), high = min(10012, north - S) - top; if (high <= 0) continue;
  const { data, info } = await sharp(`${root}.cache/${name}`, { limitInputPixels: false }).extract({ left: W - west, top, width: wide, height: high }).raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
  const v = new Float32Array(data.buffer, data.byteOffset, data.length / 4);
  for (let r = 0; r < high; r++) for (let c = 0; c < wide; c++) { const h = v[(r * wide + c) * info.channels]; if (h > -100) up[(N - north + top + r) * wide + c] = h; }
}
/** The bare ground at a spot in meters east and north of the map's center. */
const ground = (x, y) => { const [e, n] = toUtm(LAT + y / METERS, LON + x / KX, 10), v = up[(N - 1 - floor(n)) * wide + floor(e) - W]; return Number.isNaN(v) ? undefined : v; };

// ---------------------------------------------------------------- the road
const at = ([lat, lon]) => [(lon - LON) * KX, (lat - LAT) * METERS], latlon = ([x, y]) => [round((LAT + y / METERS) * 1e6) / 1e6, round((LON + x / KX) * 1e6) / 1e6];
/** The pavement ends at the portals: the survey has the road up to these spots, and the hill right behind them. */
const SOUTH = at([37.79257, -122.469615]), NORTH = at([37.79615, -122.469546]);
const line = (r) => Array.from({ length: (r.length - 1) / 2 }, (_, i) => [r[1 + i * 2] / 2, r[2 + i * 2] / 2]);
/** The map's own carriageways up to a portal, by the spot where each meets it. */
const ends = [[SOUTH, 1], [NORTH, -1]].map(([p, way]) => scene.roads.map((r, i) => Object.assign(line(r), { i })).filter((l) => l.some(([x, y]) => hypot(x - p[0], y - p[1]) < 6) && l.some(([, y]) => (p[1] - y) * way > 60)).map((l) => ({ line: l, end: hypot(l[0][0] - p[0], l[0][1] - p[1]) < 6 ? l[0] : l.at(-1) })).sort((a, b) => a.end[0] - b.end[0]));
if (ends.some((e) => e.length !== 2)) throw new Error("The map no longer has two carriageways at each end of the tunnel.");
const nearest = ([x, y], l) => l.slice(1).map((b, i) => { const a = l[i], dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), p = [a[0] + dx * t, a[1] + dy * t]; return { p, far: hypot(x - p[0], y - p[1]) }; }).reduce((a, b) => (b.far < a.far ? b : a));
/** The road's own height at a spot on it: the middle one of the survey's heights around, so a car or a sign in the scan doesn't count. */
const road = ([x, y]) => { const near = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) near.push(ground(x + i, y + j)); return near.filter((v) => v !== undefined).sort((a, b) => a - b)[floor(near.length / 2)]; };
/** Under a carriageway the ground is as even as the road. The heights are 4 m apart, so the banks begin up to 4 m beyond its edge. */
function even(x, y) {
  // Behind the fronts the hill begins one square later, so its slope never lies on the road.
  if (y > SOUTH[1] + 6.5 && y < NORTH[1] - 6.5) return ground(x, y);
  // Beside a front, the road counts as going straight on into the hill.
  const beyond = y < (SOUTH[1] + NORTH[1]) / 2 ? min(y, SOUTH[1]) : max(y, NORTH[1]);
  const close = ends.flat().map((e) => nearest([x, beyond], e.line)).reduce((a, b) => (b.far < a.far ? b : a));
  return close.far < 8.3 ? road(close.p) : ground(x, y);
}
const SPOTS = [[37.7912, -122.46989, 75], [37.792, -122.46966, 75], [37.79257, -122.46961, 60], [37.79615, -122.46954, 60], [37.7968, -122.46953, 60]];
// Only once: the finer squares also move the corners that they share with the ordinary ones, so a second reading would choose others.
if (!scene.hills.fine) scene.hills = await finerGround(scene.hills, place.center, SPOTS, ([lat, lon]) => { const [x0, y0] = at([lat, lon]); return (x, y) => even(x0 + x, y0 + y); });

// ---------------------------------------------------------------- the tunnel
/** At a portal the survey already climbs a little, so the floor there follows the road outside. Lower than that road, it would show a gap under the asphalt. */
const floorOf = (p, way) => { const [near, far] = [4, 12].map((m) => road([p[0], p[1] - way * m])); return near + (near - far) / 2; }, from = floorOf(SOUTH, 1), to = floorOf(NORTH, -1);
/** Four lanes in one tube. */
const tunnel = { from: [...latlon(SOUTH), round(from * 100) / 100], to: [...latlon(NORTH), round(to * 100) / 100], levels: [0], width: 17, approach: 5 };
const WIDE = 8.5, [south, north] = ends, long = hypot(NORTH[0] - SOUTH[0], NORTH[1] - SOUTH[1]);
for (const side of [0, 1]) {
  // It goes on for 1.5 m over the road outside. If both ended at the same spot, a strip of the ground would show between them.
  const [start, stop] = side ? [south[side].end, north[side].end] : [north[side].end, south[side].end], over = 1.5 / hypot(stop[0] - start[0], stop[1] - start[1]);
  const [a, b] = [[start, stop], [stop, start]].map(([p, q]) => [p[0] + (p[0] - q[0]) * over, p[1] + (p[1] - q[1]) * over]), deck = [WIDE], high = ([, y]) => from + ((to - from) * (y - SOUTH[1])) / (NORTH[1] - SOUTH[1]), parts = round(long / 40);
  for (let i = 0; i <= parts; i++) { const p = [a[0] + ((b[0] - a[0]) * i) / parts, a[1] + ((b[1] - a[1]) * i) / parts]; deck.push(round(p[0] * 2), round(p[1] * 2), round((high(p) + 0.1) * 20) / 10); }
  const near = (d, k) => hypot(d.at(k) - deck.at(k), d.at(k + 1) - deck.at(k + 1)) < 8, old = scene.decks.findIndex((d) => near(d, 1) && near(d, -3));
  if (old >= 0) scene.decks[old] = deck;
  else scene.decks.push(deck);
}
// Two lanes each way, as wide as on the bridges at either end. The map draws every freeway 16 m wide, which would climb both walls of the cutting.
for (const { line: l } of ends.flat()) scene.roads[l.i][0] = WIDE;
// `oneWay` only lists roads of 9 m and wider, which have cars.
scene.oneWay.roads = scene.oneWay.roads.filter((i) => scene.roads[i][0] >= 9);

// ---------------------------------------------------------------- the fronts
/** Plain concrete, up to the ground above. Numbers are meters across, up and into the hill. */
const TALL = 11, boxes = [[-13, -8.3, -1, TALL, 0, 10.5], [8.3, 13, -1, TALL, 0, 10.5], [-8.3, 8.3, 6.7, TALL, 0, 10.5], [-13.3, 13.3, TALL, TALL + 0.5, -0.3, 10.5]];
const SIDES = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7];
const tilt = Math.atan2(NORTH[0] - SOUTH[0], NORTH[1] - SOUTH[1]);
let put = scene;
for (const [id, name, building, spot, way] of [["macarthur-tunnel-south", "South front", "w59766608", SOUTH, 1], ["macarthur-tunnel-north", "North front", "w23874453", NORTH, -1]]) {
  const corners = [], faces = []; let last = [0, 0, 0];
  for (const [w, e, low, high, out, back] of boxes) {
    const first = corners.length / 3;
    for (const h of [low, high]) for (const [x, y] of [[w, out], [e, out], [e, back], [w, back]]) {
      const a = x * way, b = y * way, now = [a * cos(tilt) + b * Math.sin(tilt), h, b * cos(tilt) - a * Math.sin(tilt)].map((v) => round(v * 10));
      corners.push(...now.map((v, i) => v - last[i])); last = now;
    }
    faces.push([high > TALL ? "#b3ada1" : "#c2bcb0", "plain", ...SIDES.map((k) => first + k)]);
  }
  const model = { id, name: `General Douglas MacArthur Tunnel, ${name.toLowerCase()}`, building, by: "andyszy", at: latlon(spot), source: "https://www.usgs.gov/3d-elevation-program", license: "CC0-1.0", open: true, notes: "Where the front stands, how wide the cutting is and how high the ground above it is come from the USGS bare ground of 2023, 1 m apart. The size of the opening, the plain walls and their color are estimated.", corners, faces };
  mkdirSync(`${folder}models`, { recursive: true }); writeFileSync(`${folder}models/${id}.json`, `${JSON.stringify(model)}\n`);
  put = addToScene(put, model, place.center);
}
writeFileSync(`${folder}scene.json`, JSON.stringify(put));
// Both directions are ways of their own on the map, so each front opens the tunnel's page by its own.
const facts = readFileSync(`${folder}facts.json`, "utf8"), named = JSON.parse(facts);
const missing = ["w59766608", "w23874453"].filter((id) => !named[id]).map((id) => `"${id}":{"name":"General Douglas MacArthur Tunnel"}`);
if (missing.length) writeFileSync(`${folder}facts.json`, facts.replace(/\n\}\s*$/, () => `,\n${missing.join(",\n")}\n}\n`));
writeFileSync(`${folder}place.json`, placeText.replace(/ {2}"tunnels": \[\n[^]*?\n {2}\],\n/, "").replace('  "sources": [', () => `  "tunnels": [\n    ${JSON.stringify(tunnel)}\n  ],\n  "sources": [`));
console.log(`The tunnel is ${round(long)} m long and rises from ${from.toFixed(1)} to ${to.toFixed(1)} m. ${scene.hills.fine.squares.length} finer squares.`);
