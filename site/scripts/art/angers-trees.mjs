// Run on a fresh city build after the roads and railways.
// node site/scripts/art/angers-trees.mjs places/fr/angers .cache/pdl.osm.pbf
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { withinAny } from "../../../packages/opencities/src/builder/scene.mjs";
import { join as joinWays } from "../../../packages/opencities/src/builder/shapes.mjs";
import { roadsOf } from "../../../packages/opencities/src/engine/explore/roads.ts";
import { lineOf } from "../../../packages/opencities/src/engine/rails.ts";
import { shapeIn, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { survey, size } from "./angers-lidar.mjs";

const [folder = "places/fr/angers", extract = ".cache/pdl.osm.pbf", output = join(folder, "trees.bin")] = process.argv.slice(2);
const read = (file) => JSON.parse(readFileSync(join(folder, file)));
const place = read("place.json"), { center, reach, counts } = place, scene = read("scene.json");
const { from, to } = project(center), k = reach * 2.2, a = from([-k, -k]), b = from([k, k]);
const [stated, buildings] = readExtract(extract, [['node["natural"="tree"]["height"]'], ['way["building"]', 'relation["building"]']], [a.lat, a.lon, b.lat, b.lon]);
const recorded = new Set(stated.map((node) => to(node).join()));
const data = readFileSync(join(folder, "trees.bin")), trees = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
if (trees.length !== counts.trees * 3 || recorded.size === 0) throw Error("Recheck the Angers tree list and OSM extract");

// Keep the trunk of each inferred tree outside every mapped building, even a
// shed omitted from the 3D view. Test roads and tracks in the viewer's metres.
const ring = (xy) => Array.from({ length: xy.length / 2 }, (_, i) => xy.slice(2 * i, 2 * i + 2));
const line = (e) => (e.geometry ?? []).filter(Boolean).map(to);
const outlines = buildings.flatMap((b) => b.type === "way" ? [line(b)] : joinWays(
  b.members.filter((m) => m.type === "way" && m.role !== "inner").map(line),
));
const built = withinAny([
  ...outlines.filter((r) => r.length >= 3),
  ...scene.buildings.map((row) => ring(row.slice(2))),
  ...scene.parts.filter((p) => p[1] === 0).map((row) => ring(row.slice(10))),
], 64);
const wet = withinAny(scene.water.map(ring)), island = withinAny(scene.islands.map(ring));
const network = roadsOf([
  ...scene.roads,
  ...scene.decks.map(([width, ...xy]) => [width, ...xy.filter((_, i) => i % 3 !== 2)]),
  ...read("rails.json").tracks.map((row) => [5, ...lineOf(row, 1).flatMap(({ x, z }) => [x * 2, -z * 2])]),
]);
const clear = (x, y) => !built([x, y]) && (!wet([x, y]) || island([x, y])) && network.edge(x / 2, -y / 2) > 0.25;

// Each tree keeps its original index in the file. The first entries
// are OSM nodes. The rest were seeded in green areas by the photo builder.
const tiles = new Map(), stats = { recorded: 0, mapped: 0, canopy: 0, moved: 0, failed: 0, kept: 0 };
function grid(x, y) {
  const { lat, lon } = from([x, y]);
  return lambert93(lat, lon);
}
for (let i = 0; i < trees.length; i += 3) {
  const [e, n] = grid(trees[i], trees[i + 1]);
  const key = [429400 + size * Math.floor((e - 429400) / size), 6710900 + size * Math.floor((n - 6710900) / size)].join();
  if (!tiles.has(key)) tiles.set(key, []);
  tiles.get(key).push(i);
}

// Hold on to the mapped trunks, including young ones that postdate the scan.
// A tree seeded in a park must not coincide with a surveyed or mapped one.
const occupied = new Map(), block = (x, y) => Math.floor(x / 8) * 10000 + Math.floor(y / 8);
function take(x, y) {
  const key = block(x, y);
  if (!occupied.has(key)) occupied.set(key, []);
  occupied.get(key).push([x, y]);
}
function room(x, y) {
  for (let dx = -8; dx <= 8; dx += 8) for (let dy = -8; dy <= 8; dy += 8)
    if (occupied.get(block(x + dx, y + dy))?.some(([u, v]) => (x - u) ** 2 + (y - v) ** 2 < 64)) return false;
  return true;
}
for (let i = 0; i < counts.mappedTrees * 3; i += 3) take(trees[i], trees[i + 1]);

// A park seed is not a recorded trunk. Reallocate it to the nearest
// supported patch within its tile, searching every 2 m near the seed and
// every 4 m farther out. Each inferred trunk needs at least 4 m of room.
const offsets = [];
const radius = 600; // half metres
for (let x = -radius; x <= radius; x += 4) for (let y = -radius; y <= radius; y += 4) {
  const d = Math.hypot(x, y);
  if (d && (d <= 28 || (d <= radius && x % 8 === 0 && y % 8 === 0))) offsets.push([x, y, d]);
}
offsets.sort((a, b) => a[2] - b[2]);

for (const [key, list] of tiles) {
  const [east, north] = key.split(",").map(Number);
  const surface = await survey(east, north, "MNS"), ground = await survey(east, north, "MNT"), photo = await survey(east, north, "photo");
  // Sample a 5 by 5 patch. A crown needs both height and evidence of
  // foliage. Shaded leaves may have nearly as much blue as green. The
  // 85th percentile rejects isolated high returns from wires and masts.
  function crown(x, y, mapped) {
    const [e, n] = grid(x, y);
    if (e < east || n < north || e >= east + size || n >= north + size) return;
    if (!mapped && surface(e, n) - ground(e, n) < 2.5) return;
    const heights = [];
    let green = 0;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const u = e + i / 2, v = n + j / 2;
      if (u < east || v < north || u >= east + size || v >= north + size) continue;
      const base = ground(u, v), h = surface(u, v) - base;
      if (base < 0 || base > 100 || !(h >= 2.5 && h <= 38)) continue;
      heights.push(h);
      const [r, g, b] = photo(u, v);
      if (g > 28 && g > r + 5 && g > b - 8 && 2 * g > r + b + 5) green++;
    }
    if (heights.length < 13 || green < (mapped ? 3 : 10)) return;
    heights.sort((a, b) => a - b);
    const top = heights[Math.floor(heights.length * 0.85)];
    if (top < 3 || top - heights[heights.length >> 1] > 4) return;
    return Math.round(top * 10);
  }
  const missed = [];
  for (const i of list) {
    const x = trees[i], y = trees[i + 1], mapped = i < counts.mappedTrees * 3;
    if (mapped && recorded.has([x, y].join())) { stats.recorded++; continue; }
    const height = mapped || (room(x, y) && clear(x, y)) ? crown(x, y, mapped) : null;
    if (height) {
      trees[i + 2] = withShape(height, shapeIn(trees[i + 2]));
      if (mapped) stats.mapped++;
      else { stats.canopy++; take(x, y); }
    } else if (mapped) stats.kept++;
    else missed.push(i);
  }
  for (const i of missed) {
    let found = false;
    for (const [dx, dy] of offsets) {
      const x = trees[i] + dx, y = trees[i + 1] + dy;
      if (!room(x, y) || Math.max(Math.abs(x), Math.abs(y)) > 2.1 * reach) continue;
      const height = crown(x, y, false);
      if (!height || !clear(x, y)) continue;
      take(x, y);
      trees.set([x, y, withShape(height, shapeIn(trees[i + 2]))], i);
      stats.moved++;
      found = true;
      break;
    }
    if (!found) stats.failed++;
  }
}
if (stats.failed) throw Error("Some canopy seeds have no safe replacement. Recheck the survey.");
console.log(tiles.size, "tiles", stats);
// The orthophoto and the height scan both show a roof here. Two mapped
// trunks fall inside it (see SOURCES.md). Keep the original order elsewhere.
const roof = scene.parts.find((p) => p[9] === "w126972793" && p[1] === 0);
const under = withinAny(roof ? [ring(roof.slice(10))] : []);
let end = 0;
for (let i = 0; i < trees.length; i += 3) {
  if (i < counts.mappedTrees * 3 && under([trees[i], trees[i + 1]])) continue;
  if (end !== i) trees.copyWithin(end, i, i + 3);
  end += 3;
}
const removed = (trees.length - end) / 3;
writeFileSync(output, data.subarray(0, end * 2));
if (removed && output === join(folder, "trees.bin")) {
  counts.trees -= removed;
  counts.mappedTrees -= removed;
  writeFileSync(join(folder, "place.json"), JSON.stringify(place, null, 2) + "\n");
}
