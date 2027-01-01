// node --experimental-strip-types site/scripts/art/rouen-ground.mjs
// After rebuilding Rouen, do this before npm run roads and rouen-rails.mjs.
// The two roads beside the Seine can be less than one ordinary grid cell apart.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { quays } from "./rouen-wall-profiles.mjs";
import { roadFactsOf } from "../../../packages/opencities/src/engine/road-facts.ts";

const folder = new URL("../../../places/fr/rouen/", import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, folder), "utf8"));
const { center } = read("place.json"), scene = read("scene.json"), { hills } = scene;
const facts = roadFactsOf(read("road-facts.json"), scene);
if (!facts) throw Error("Run npm run roads -- places/fr/rouen before refining the quays");
// A 1.6 m step leaves room for a slope between the lower lanes and
// the parallel upper roads at Quai du Havre, less than 8 m apart.
const { half, across, low } = hills, cell = 2 * half / (across - 1), N = 10;
const { round, floor, ceil, hypot, min, max } = Math, map = project(center);

// One metre pixels of bare ground. The surface scan also sees the trees and
// the bridge decks, which would block the voie sur berge beneath them.
const [east, north] = lambert93(...center);
const west = floor(east - 2470), south = floor(north - 1260), width = 3660, height = 2000;
const query = new URLSearchParams({
  SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap",
  LAYERS: "IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93",
  STYLES: "", CRS: "EPSG:2154", BBOX: [west, south, west + width, south + height].join(","),
  WIDTH: width, HEIGHT: height, FORMAT: "image/x-bil;bits=32",
});
const tile = await getBytes("https://data.geopf.fr/wms-r?" + query, { timeout: 100_000 });
if (tile.length !== width * height * 4) throw Error("Incomplete IGN elevation grid");
const pairs = (r) => Array.from({ length: r.length / 2 }, (_, k) => [r[2 * k] / 2, r[2 * k + 1] / 2]);
const seine = pairs(scene.water.reduce((a, b) => a.length > b.length ? a : b));

const up = [];
hills.steps.reduce((sum, step, k) => up[k] = sum + step, 0);

// Keep the level of the navigable channel, including beneath moored boats.
// The tide in the laser survey and that of the levelled river differ.
const water = up[round((half + 300) / cell) * across + round((half - 350) / cell)];
// The scan follows the Martainville rail tunnel through the junction with
// Avenue Aristide Briand. Continue the road grade between the two lips of
// the cutting, from the IGN surface profile. Keep the low quays either side.
const crossing = [[437, -459], [444, -469], [477, -475], [496, -462], [490, -448], [459, -450]];
const survey = (x, y) => {
  if (inside([x, y], seine)) return water;
  const { lat, lon } = map.from([x * 2, y * 2]), [e, n] = lambert93(lat, lon);
  const c = floor(e - west), r = floor(south + height - n);
  if (c < 0 || c >= width || r < 0 || r >= height) throw Error("Quay outside IGN grid");
  const z = tile.readFloatLE(4 * (r * width + c));
  if (!(z > 0 && z < 200)) throw Error("Missing IGN height at " + [lat, lon]);
  const road = inside([x, y], crossing) ? 10.6 + (x - 437) * 0.02 : 0;
  return max(water, round((max(road, z) - low) * 10));
};

// Only visit the banks. This includes the upper intersections and the ramps
// serving the lower quays, but leaves the rest of the city on its 16 m grid.
const near = new Set(), reach = 80;
for (let k = 0; k < seine.length; k++) {
  const [a, b] = seine[k], [c, d] = seine[(k + 1) % seine.length];
  const count = ceil(hypot(c - a, d - b) / 5) || 1;
  for (let t = 0; t <= count; t++) {
    const x = a + (c - a) * t / count, y = b + (d - b) * t / count;
    if (x < -1810 || x > 795 || y < -1110 || y > 570) continue;
    for (let j = floor((half - y - reach) / cell); j <= (half - y + reach) / cell; j++) {
      for (let i = floor((half + x - reach) / cell); i <= (half + x + reach) / cell; i++) {
        if (hypot((i + 0.5) * cell - half - x, half - (j + 0.5) * cell - y) < reach) near.add(j * across + i);
      }
    }
  }
}

// Keep both lanes on the same level. On a narrow quay the outside lane
// would otherwise climb the interpolated slope of the retaining wall.
// Sample the closest mapped road along its centre, never across a bridge.
const streets = new Map();
for (const [index, [w, ...points]] of scene.roads.entries()) {
  const name = facts.road(index)?.name;
  if (w < 9 || !/^(Quai (du Havre|de la Bourse|Pierre Corneille|de Paris|Jacques Anquetil)|Voie sur Berge Rive Droite|Tunnel de Boieldieu)$/.test(name)) continue;
  const line = pairs(points);
  for (let k = 1; k < line.length; k++) {
    const [x, y] = line[k - 1], [a, b] = line[k], dx = a - x, dy = b - y;
    const length = dx * dx + dy * dy;
    if (!length) continue;
    const segment = { x, y, dx, dy, length };
    for (let j = floor((half - max(y, b) - 6) / cell); j <= (half - min(y, b) + 6) / cell; j++) {
      for (let i = floor((half + min(x, a) - 6) / cell); i <= (half + max(x, a) + 6) / cell; i++) {
        const key = j * across + i;
        if (!streets.has(key)) streets.set(key, []);
        streets.get(key).push(segment);
      }
    }
  }
}
// A triangle that straddles the wall would stick out of its face, leaving a
// jagged edge at the foot of the wall. Put the slope inside the masonry.
// Leave room for traffic on the upper road where the two levels pinch.
const walls = quays.flatMap(([, , , side, lines]) => lines.flatMap((line) =>
  line.slice(1).map(([a, b, v], i) => {
    const [x, y, h] = line[i];
    return { x, y, h, a, b, v, side };
  })));
// The unnamed D 6015 cuttings run between the upper carriageways. The
// bare-earth grid includes short strips of the level above, across both
// lanes. Follow the open parts of each cutting through those gaps. Each
// row gives the half-width then east, north and metres above map zero
// along the centre. The last flag blends the edges at Quai du Havre.
// The two approaches at Corneille each span a pair of single-lane
// ways, so their profiles follow the divider.
const cuttings = [
  [5, [[-724,-26.4,5], [-681,-46.3,3.2], [-668,-52.3,2.8]], true],
  [5, [[-640,-63.3,3], [-610,-75.3,3.2], [-590,-83.4,3.5], [-570,-91.4,4.5],
       [-553,-98.3,4.9], [-543,-102.3,4.8], [-520,-111.5,4.1], [-511,-115.2,4]], true],
  [5.1, [[-9,-302,9.3], [7,-307,9.2], [21,-311.4,8.6], [36,-316.1,7.7], [58,-323.1,6]]],
  [5.1, [[104,-337.8,6], [114,-341,6.5], [130,-346.1,7.8], [145,-350.7,8.7], [161,-355.9,9.2], [176,-360.8,9.3]]],
];
function at(k, i, j) {
  const x = (k % across + i / N) * cell - half, y = half - (floor(k / across) + j / N) * cell;
  let gap = 5.7, e = x, n = y;
  for (const s of streets.get(k) ?? []) {
    const t = max(0, min(1, ((x - s.x) * s.dx + (y - s.y) * s.dy) / s.length));
    const a = s.x + t * s.dx, b = s.y + t * s.dy, distance = hypot(x - a, y - b);
    if (distance < gap) { gap = distance; e = a; n = b; }
  }
  const level = survey(e, n);
  for (const [radius, line, blend] of cuttings) {
    if (x <= line[0][0] || x > line.at(-1)[0]) continue;
    const end = line.findIndex(([a]) => a >= x);
    const [a, b, h] = line[end - 1], [c, d, v] = line[end], t = (x - a) / (c - a);
    const distance = Math.abs(y - (b + (d - b) * t));
    if (distance >= radius) continue;
    const lower = (h + (v - h) * t) * 10;
    if (!blend) return round(lower);
    // At Quai du Havre the upper streets converge on the cutting. Blend
    // over a metre midway between the nearest upper and lower axes.
    // Compare perpendicular distances, since both streets run diagonally.
    const offset = distance / hypot(1, (d - b) / (c - a));
    const weight = max(0, min(1, (1 + gap - offset) / 2));
    return round(level + weight * (lower - level));
  }
  for (const w of walls) {
    if (x < w.x || x > w.a) continue;
    const t = (x - w.x) / (w.a - w.x), face = w.y + (w.b - w.y) * t - w.side * 0.8;
    const depth = (y - face) * w.side;
    if (depth < -4 || depth > 5) continue;
    const lip = w.h + (w.v - w.h) * t;
    if (depth < 2.3 && !(gap < 5.5 && level > (lip - 1) * 10)) {
      return min(level, survey(x, face - w.side * 5));
    }
    return min(level, round(lip * 10) - 3);
  }
  return level;
}
const chosen = new Set();
for (const k of near) {
  const corners = [k, k + 1, k + across, k + across + 1];
  const [a, b, c, d] = corners.map((s) => up[s] = at(s, 0, 0));
  // On gentle slopes the two ordinary triangles already follow the scan.
  // When the error exceeds 60 cm, split the cell as well as any neighbour
  // with which it shares a steep edge, so that edge can bend too.
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const u = i / N, v = j / N;
    const h = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
    if (Math.abs(h - at(k, i, j)) > 6) chosen.add(k);
  }
}
const squares = [], steps = [];
let last = 0, before = 0;
for (const k of [...chosen].sort((a, b) => a - b)) {
  squares.push(k - last);
  last = k;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = at(k, i, j);
    steps.push(v - before);
    before = v;
  }
}
hills.steps = up.map((v, k) => v - (up[k - 1] ?? 0));
hills.fine = { across: N, squares, steps };
// Read the packed triangles the way the viewer does. Check both banks
// and the street over the railway before replacing the previous map.
const elevation = groundFrom(hills, true);
for (const [x, n, ngf] of [
  [-350, -187.4, 11.2], [-350, -207.4, 5.3], // Bourse and Voie sur Berge
  [-350, -465, 11.8], [-350, -394.4, 5.3], // Jean Moulin and Béthencourt
  [-686, -44, 4.5], [-550.1, -100.2, 6], // D 6015 at Quai du Havre
  [45.6, -317.3, 8.1], [44.4, -321.1, 8.1], // west of Pont Corneille
  [122, -346, 8.2], [123, -341.7, 8.3], // east of Pont Corneille
  [-550, -90.8, 9.2], [45, -328.2, 11.6], [122, -352, 11.4], // upper roads beside them
  [-236, -249.3, 5.4], [76, -351, 5.2], // beneath Boieldieu and Corneille
  [452, -465, 11.0], // Avenue Aristide Briand
]) {
  if (Math.abs(elevation([x * 2, n * 2]) + low - ngf) > 0.5) throw Error("Check quay height at " + [x, n]);
}
// A clear centre can still hide a ridge in either lane. Check the packed
// triangles at 2 m on both sides along the mapped roads at Quai du Havre.
for (const [x, y, a, b] of [
  [-721.5, -27.5, -670.5, -51], [-638, -64, -514, -114], // lower road
  [-641, -55, -484.5, -116.5], [-641, -75.5, -502.5, -126.5], // upper roads
  [-703.5, -28, -655, -49], [-685.5, -59, -648, -73], // west of the tunnel
]) {
  const dx = a - x, dy = b - y, length = hypot(dx, dy), count = ceil(length * 10);
  for (let i = 0; i <= count; i++) {
    const e = x + dx * i / count, n = y + dy * i / count;
    const middle = elevation([2 * e, 2 * n]);
    for (const side of [-2, 2]) {
      const edge = elevation([2 * (e - side * dy / length), 2 * (n + side * dx / length)]);
      if (Math.abs(edge - middle) > 0.5) throw Error("Check lane at " + [e, n, side]);
    }
  }
}
const models = readdirSync(new URL("models/", folder)).filter((f) => f.endsWith(".json"));
const placed = models.reduce((s, f) => addToScene(s, read("models/" + f), center), scene);
writeFileSync(new URL("scene.json", folder), JSON.stringify(placed));
console.log(squares.length + " finer squares on the Seine, water at " + water / 10 + " m above map zero.");
