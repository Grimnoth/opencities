// The mountain birches of Abisko, from an open map of tree heights. The builder fills the mapped woods with trees of 12 to 24 m, but most birches here are 3 to 8 m tall, and the woods thin out toward the bare fell.
// Run with: node site/scripts/art/abisko-trees.mjs. It changes only trees.bin, and the number of trees and their source in place.json. Trees whose kind is on OpenStreetMap stay.
// It takes every tree with a kind for a mapped one, so run it on the trees that the builder wrote, not on its own.
import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { freeCrowns } from "../../../packages/opencities/src/builder/crowns.mjs";
import { boxOf, EARTH, insideOf, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";
import { levelsOf } from "../../../packages/opencities/src/builder/newzealand.mjs";
import { TREELINE } from "../../../packages/opencities/src/builder/sections.mjs";
import { SHAPES, shapeIn, tallOf, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const BASE = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm", FILES = ["1022330102", "1022330103", "1022330112", "1022330120", "1022330121", "1022330122", "1022330123", "1022330130", "1022330132"];
/** The most trees on the map, how wide a square holds one of them in half meters, and the lowest one drawn in meters. Lower birches are the photo's green. */
const MOST = 130000, APART = 12, LOWEST = 3;
/** Where people look from, as [lat, lon]: the tourist station, the village, the canyon, the chairlift's top station and Björkliden. The woods are full there and along the roads, and thin out from there. */
const EYES = [[68.3586, 18.7834], [68.35, 18.83], [68.3554, 18.7667], [68.3617, 18.7234], [68.405, 18.685]];
const folder = fileURLToPath(new URL("../../../places/se/abisko/", import.meta.url)), json = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const scene = json("scene.json"), place = json("place.json"), { to, from } = project(place.center), h = place.reach * 2, up = groundFrom(scene.hills), R = Math.PI / 180;
const pairs = (f, step = 2) => Array.from({ length: f.length / step }, (_, i) => [f[i * step], f[i * step + 1]]);
const within = (rings) => { const l = rings.map((r) => pairs(r)).map((r) => [boxOf(r), insideOf(r)]); return (q) => l.some(([b, on]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && on(q)); };
const water = within(scene.water), isle = within(scene.islands), wetAt = (q) => water(q) && !isle(q);
const file = readFileSync(`${folder}trees.bin`), old = Array.from({ length: file.length / 6 }, (_, i) => [0, 2, 4].map((k) => file.readInt16LE(i * 6 + k)));
const known = old.filter((t) => shapeIn(t[2])).map(([x, y, t]) => Object.assign([x, y, tallOf(t) / 10], { shape: shapeIn(t) }));

/** The survey at a pixel of about 2 m, which is enough for a wood and a small part of the download. */
const layers = await Promise.all(FILES.map(async (name) => {
  const read = (at, length) => getBytes(`${BASE}/${name}.tif`, { range: [at, length], timeout: 75_000, whole: (b) => b.length === length }), layer = (await levelsOf(await read(0, 131072), read)).find((l) => l.width === 8192), tiles = new Map();
  if (layer.packing !== 8) throw new Error("The canopy grid came in another format.");
  return { ...layer, async at(i, j) { const k = i + j * (layer.width / layer.tile); if (!tiles.has(k)) tiles.set(k, layer.sizes[k] ? inflateSync(await read(layer.starts[k], layer.sizes[k])) : null); return tiles.get(k); } };
}));
/** How tall the trees are at a spot, in meters. */
async function tall(q) {
  const { lat, lon } = from(q), e = lon * R * EARTH, n = Math.asinh(Math.tan(lat * R)) * EARTH;
  for (const l of layers) {
    const x = Math.floor((e - l.west) / l.cell), y = Math.floor((l.north - n) / l.cell);
    if (x < 0 || y < 0 || x >= l.width || y >= l.height) continue;
    const v = (await l.at(Math.floor(x / l.tile), Math.floor(y / l.tile)))?.[(y % l.tile) * l.tile + (x % l.tile)] ?? 0;
    return v < 40 ? v : 0;
  }
  return 0;
}
const roll = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
// How far a spot is from where people look, on a coarse grid. A road counts as a little farther away than a sight.
const CELL = 200, side = Math.ceil((2 * h) / CELL), eyes = EYES.map(([lat, lon]) => [...to({ lat, lon }), 0]), roads = scene.roads.flatMap(([, ...l]) => pairs(l).map((q) => [...q, 600]));
const cells = [...new Map(roads.map((q) => [`${Math.round(q[0] / 100)},${Math.round(q[1] / 100)}`, q])).values(), ...eyes];
const away = Float32Array.from({ length: side * side }, (_, k) => { const x = -h + ((k % side) + 0.5) * CELL, y = -h + (Math.floor(k / side) + 0.5) * CELL; let least = Infinity; for (const [a, b, more] of cells) least = Math.min(least, Math.hypot(a - x, b - y) + more); return least / 2; });
const found = [];
let seen = 0;
for (let j = Math.floor(-h / APART); j < h / APART; j++) for (let i = Math.floor(-h / APART); i < h / APART; i++) {
  const n = i * 7919 + j, q = [Math.round((i + 0.1 + 0.8 * roll(n, 3)) * APART), Math.round((j + 0.1 + 0.8 * roll(n, 4)) * APART)];
  if (Math.max(Math.abs(q[0]), Math.abs(q[1])) >= h) continue;
  const m = await tall(q);
  if (m < LOWEST || up(q) + scene.hills.low > TREELINE["se/abisko"]) continue;
  seen++;
  const far = away[Math.min(side - 1, Math.floor((q[1] + h) / CELL)) * side + Math.min(side - 1, Math.floor((q[0] + h) / CELL))], key = -Math.log(1 - roll(n, 7)) * (0.04 + (far / 900) ** 2);
  found.push([key, q, m]);
}
const near = found.sort((a, b) => a[0] - b[0]).slice(0, MOST * 1.3).filter(([, q]) => !wetAt(q));
const tracks = json("rails.json").tracks.flatMap(([, x, y, z, ...steps]) => {
  const lines = [];
  for (let i = 0; i < steps.length; i += 3) {
    const [u, v, w] = [x + steps[i], y + steps[i + 1], z + steps[i + 2]], p = [x / 5, y / 5], q = [u / 5, v / 5];
    // Those in a tunnel lie under the trees.
    if (z / 10 > up(p) - 2 || w / 10 > up(q) - 2) lines.push([5, ...p, ...q]);
    [x, y, z] = [u, v, w];
  }
  return lines;
});
const buildings = [...scene.buildings.map((r) => r.slice(2)), ...scene.parts.map((p) => p.slice(10))].map((r) => ({ ring: pairs(r) })), order = new Map(near.map(([key, q]) => [q.join(), key]));
const { spots, standing } = freeCrowns(near.map(([, q, m]) => ({ ...from(q), tall: m, q })), { to: (t) => t.q, h, wetAt: () => false, buildings, roads: [...scene.roads, ...tracks], decks: scene.decks, trees: known });
const stay = [...spots.values()].sort((a, b) => order.get(a.slice(0, 2).join()) - order.get(b.slice(0, 2).join())).slice(0, MOST - standing.length);
/** Mountain birch is low and broad, often with several stems. The survey has only heights, so the mix of crowns is an estimate. */
const kind = ([x, y]) => { const r = roll(x * 3 + y, 9); return SHAPES.indexOf(r < 0.35 ? "round" : r < 0.65 ? "oval" : r < 0.85 ? "spreading" : "slender"); };
const all = [...standing.map((t) => [t[0], t[1], withShape(Math.round(t[2] * 10), t.shape)]), ...stay.map((q) => [q[0], q[1], withShape(Math.round(q[2] * 10), kind(q))])], out = Buffer.alloc(all.length * 6);
all.forEach((t, i) => t.forEach((v, k) => out.writeInt16LE(v, i * 6 + k * 2)));
writeFileSync(`${folder}trees.bin`, out);
const now = json("place.json"), SOURCE = { name: "Meta and World Resources Institute, Canopy Height Maps v2 (2026), source imagery © 2016 Vantor", license: "CC BY 4.0", url: "https://registry.opendata.aws/dataforgood-fb-forestsv2/", used: "Tree positions and heights derived from filtered canopy data; a subset of trees is shown, with estimated crown shapes" };
now.counts.trees = all.length; now.sources = [...now.sources.filter((q) => q.url !== SOURCE.url), SOURCE]; writeFileSync(`${folder}place.json`, `${JSON.stringify(now, null, 2)}\n`);
const by = stay.map((q) => q[2]).sort((a, b) => a - b);
console.log(`${old.length} trees became ${all.length}, of ${seen} squares with trees in the survey. Half of them are ${by[by.length >> 1]} m or lower, and the tallest ${by.at(-1)} m.`);
