// The real ground of Washington, DC, which the map drew flat until January 2027: Capitol Hill, the heights north of Florida Avenue, Anacostia and Rock Creek's valley.
// Run with: node site/scripts/art/washington-ground.mjs .cache/WashingtonDC.osm.pbf, then npm run trains -- places/us/washington with the same --extract. The file is BBBike's extract of the city.
// It changes the ground, and what stands at a height of its own: the roads and bridges, the 3D models and the floors people stand on. Buildings and trees count from the street under them, so they stay as they were measured.
// Heights are the USGS laser scan of 2014, and the survey's own ground where the scan has gaps, as around the Capitol.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { hillsFor, stepsOf } from "../../../packages/opencities/src/builder/ground.mjs";
import { liftDecks } from "../../../packages/opencities/src/builder/measure.mjs";
import { placeModel } from "../../../packages/opencities/src/builder/models.mjs";
import { heightsOf, refreshRoads } from "../../../packages/opencities/src/builder/refresh.mjs";
import { EMPTY, readScan, scansFor } from "../../../packages/opencities/src/builder/scan.mjs";
import { roadsIn } from "../../../packages/opencities/src/builder/streets.mjs";

const { hypot, max, min, round } = Math, extract = process.argv[2], folder = "places/us/washington", at = (f) => join(folder, f), open = (f) => JSON.parse(readFileSync(at(f), "utf8"));
if (!extract) throw new Error("Name the map file to read the roads from, such as .cache/WashingtonDC.osm.pbf.");
const place = open("place.json"), scene = open("scene.json"), { center, reach } = place, half = round(reach * 1.05), STEP = 32, p = project(center);

// The ground between the corners of a grid 32 m wide, as on every other hilly map.
const { hills: base } = await hillsFor(center, half, STEP, { survey: true, keep: true, say: console.log }), { across, low } = base, cell = (2 * half) / (across - 1);
const [found] = await scansFor(center, half, console.log), scan = await readScan(found, center, half, { say: console.log });
let sum = 0;
const up = base.steps.map((s) => max(0, (sum += s) / 10 + low)), middle = (l) => l.sort((a, b) => a - b)[l.length >> 1];
let scanned = 0;
/** The scan's bare ground around a spot in meters from the center, or null in a gap. */
const ground = (x, y, reaches = [8, 20]) => {
  const c = round(x + scan.half), r = round(scan.half - y);
  for (const far of reaches) {
    const seen = [];
    for (let j = max(0, r - far); j <= min(scan.n - 1, r + far); j += 2) for (let i = max(0, c - far); i <= min(scan.n - 1, c + far); i += 2) { const v = scan.ground[j * scan.n + i]; if (v !== EMPTY) seen.push(v); }
    if (seen.length >= 12) return middle(seen) / 10;
  }
  return null;
};
const spot = (k) => [(k % across) * cell - half, half - Math.floor(k / across) * cell];
for (let k = 0; k < up.length; k++) { const v = ground(...spot(k)); if (v !== null) { up[k] = max(0, v); scanned++; } }

// The White House, its West Wing and its grounds are flat models that bring their own slope, so the land under them is one level: the lawn's at the south door.
const models = readdirSync(at("models")).sort().map((f) => open(join("models", f))), lawn = models.find((m) => m.id === "white-house-grounds"), [hx, hy] = p.to({ lat: lawn.at[0], lon: lawn.at[1] }).map((v) => v / 2);
const level = ground(hx, hy - 30), drawn = placeModel(lawn, center, () => 0), box = [Infinity, Infinity, -Infinity, -Infinity];
for (let i = 0, x = 0, y = 0; i < drawn.corners.length; i += 3) { x += drawn.corners[i]; y += drawn.corners[i + 2]; box[0] = min(box[0], x / 10); box[1] = min(box[1], y / 10); box[2] = max(box[2], x / 10); box[3] = max(box[3], y / 10); }
/** One square past the fence is level too, so every triangle under the grounds is flat. The real land comes back over the next 130 m. */
const LEVEL = cell * 1.5, BACK = 130;
for (let k = 0; k < up.length; k++) {
  const [x, y] = spot(k), away = hypot(max(box[0] - x, 0, x - box[2]), max(box[1] - y, 0, y - box[3])), t = max(0, 1 - max(0, away - LEVEL) / BACK);
  if (t) up[k] += (level - up[k]) * t * t * (3 - 2 * t);
}
scene.hills = { half, across, low: 0, steps: stepsOf(up, 0) };
// A hilly map paints its streets and parks on its land, which a flat map doesn't list. No sea reaches this one, so all of it is land.
const edge = scene.hills.half * 2;
scene.land = [[-edge, -edge, edge, -edge, edge, edge, -edge, edge]];
scene.inland = true;
const stands = groundFrom(scene.hills);

// Everything with a height of its own moves with the ground under it.
// Most of the models are the city's own 3D buildings, which have no file in models/. Each stands on the middle height of the ground under it, and its walls go down to the lowest.
const own = new Map(models.map((m) => [m.id, m]));
scene.models = scene.models.map((m) => {
  if (m.name) return placeModel(own.get(m.name), center, stands);
  if (m.foot) throw new Error(`The model of ${m.id} already stands on real ground. Start from the flat map.`);
  const all = [], sunk = [0, 0, 0], last = [0, 0, 0];
  for (let i = 0; i < m.corners.length; i += 3) all.push(m.corners.slice(i, i + 3).map((v, j) => (sunk[j] += v)));
  const under = all.map(([x, , y]) => stands([x / 5, y / 5]) * 10), foot = round(under.reduce((a, b) => a + b, 0) / under.length), least = round(under.reduce((a, b) => min(a, b))) - 3;
  return { ...m, foot, corners: all.flatMap(([x, z, y]) => [x, z <= 3 ? min(foot + z, least) : foot + z, y].map((v, j) => { const d = v - last[j]; last[j] = v; return d; })) };
});
const foot = (x, y) => stands([x, y]) * 2;
if (place.elevation !== undefined) for (const f of scene.floors ?? []) for (let i = 1; i < f.length; i += 3) f[i + 2] = round((f[i + 2] + foot(f[i], f[i + 1])) * 100) / 100;
// The old bridges counted from the street beside them, so they are worked out again. Cables keep their color.
scene.decks = (scene.decks ?? []).filter(([wide], i) => { if (wide >= 2) return false; throw new Error(`The cable ${i} would need a height too.`); });
scene.deckColors = [];
writeFileSync(at("scene.json"), JSON.stringify(scene));
delete place.elevation;
writeFileSync(at("place.json"), readFileSync(at("place.json"), "utf8").replace(/\n {2}"elevation": [\d.]+,/, ""));
await refreshRoads(folder, console.log, roadsIn(extract));

// The scan saw most bridges, and their posts move with them.
const made = open("scene.json"), lifted = liftDecks(scan, made.decks, groundFrom(made.hills, true)), deck = heightsOf(made.decks);
for (const q of made.posts ?? []) q[2] = round((deck(q[0] / 2, q[1] / 2, q[2] / 2) ?? q[2] / 2) * 20) / 10;
writeFileSync(at("scene.json"), JSON.stringify(made));
console.log(`Ground: ${scanned} of ${up.length} corners from the ${found.name} scan, from ${up.reduce((a, b) => min(a, b)).toFixed(1)} to ${up.reduce((a, b) => max(a, b), 0).toFixed(1)} m. The White House stands at ${level.toFixed(1)} m. ${lifted} of ${made.decks.length} raised roads measured.`);
