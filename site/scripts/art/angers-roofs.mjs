// node site/scripts/art/angers-roofs.mjs places/fr/angers .cache/pdl.osm.pbf
// Replace plain blocks and typical mansard roofs only where the two slopes
// of one gable can be measured. Keep the existing map outlines and materials.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { area, inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { axes, size, survey } from "./angers-lidar.mjs";
import { withoutBuildings } from "../../../packages/opencities/src/engine/data.ts";

const { abs, min, max, round } = Math;
const ranked = (list, q = 0.5) => list.sort((a, b) => a - b)[Math.floor(list.length * q)];

// The two planes meet over the middle of the house. Sample both from
// near the gutters to the ridge. A median along each strip rejects chimneys.
function fit(samples, direction, width, ground) {
  const strips = Array.from({ length: 11 }, () => []);
  for (const p of samples) strips[p[direction] + 5].push(p.z);
  if (strips.some((s) => s.length < 6)) return;
  const levels = strips.map((s) => ranked(s));
  const edge = (levels[0] + levels[10]) / 2;
  if (levels[5] < edge + 0.9 || abs(levels[0] - levels[10]) > 1.2) return;
  // Fit z = ridge - rise * distance from the middle, in half spans.
  const mean = levels.reduce((a, b) => a + b) / 11, mid = 30 / 11;
  let sum = 0, square = 0;
  levels.forEach((v, i) => {
    const d = abs(i - 5) - mid;
    sum += d * (mean - v);
    square += d * d;
  });
  const rise = sum / square * 6, ridge = mean + rise * mid / 6, eaves = ridge - rise - ground;
  if (rise < 1.4 || rise > 8 || rise > width * 0.8 || eaves < 2.4 || eaves > 30) return;
  const residual = (z, i) => abs(z - ridge + rise * abs(i) / 6);
  if (levels.some((v, i) => residual(v, i - 5) > 0.65)) return;
  const errors = samples.map((p) => residual(p.z, p[direction]));
  const error = ranked(errors, 0.85);
  if (error > 0.65 || ranked(errors) > 0.32) return;
  return { top: round((ridge - ground) * 2), slope: round(rise * 2), error };
}

const [folder = "places/fr/angers", extract = ".cache/pdl.osm.pbf"] = process.argv.slice(2);
const read = (file) => JSON.parse(readFileSync(join(folder, file), "utf8"));
const scene = read("scene.json"), { center } = read("place.json"), { from } = project(center);
const [ways] = readExtract(extract, [['way["building"]']], [47.440, -0.603, 47.502, -0.512]);
const available = new Set(ways.filter(({ tags: t }) =>
  /^(yes|apartments|residential|detached|house|terrace|semidetached_house)$/.test(t.building) &&
  !t.name && !t.religion && !t.amenity && !t.height && !t["building:part"] && !Object.keys(t).some((k) => k.startsWith("roof:"))
).map((w) => "w" + w.id));
if (scene.models === undefined) throw Error("Import the Angers landmarks before measuring the nearby houses");
for (const file of readdirSync(join(folder, "buildings"))) available.delete(file.split(".")[0]);
for (const m of scene.models) available.delete(m.id);
const counts = new Map(), tiles = new Map(), changed = new Set(), extra = [];
const plain = scene.buildings.map(([id, top, ...xy]) => [top, 0, 0, 0, 0, 4, "", "", null, id, ...xy]);
const rows = [...scene.parts, ...plain];
for (const row of rows) counts.set(row[9], (counts.get(row[9]) ?? 0) + 1);
const grid = ([x, y]) => { const p = from([x, y]); return lambert93(p.lat, p.lon); };
for (const row of rows) {
  const [, base, shape, , , , , , group, id, ...xy] = row;
  if (!available.has(id) || counts.get(id) !== 1 || base || (group !== null && shape !== 5)) continue;
  const ring = Array.from({ length: xy.length / 2 }, (_, i) => xy.slice(2 * i, 2 * i + 2));
  if (ring.length < 4 || ring.length > 18 || area(ring) < 40) continue;
  const [a, b] = axes(ring);
  if (a.span > 100 || b.span < 11 || area(ring) < 0.88 * a.span * b.span / 4) continue;
  const [e, n] = grid(ring[0]), i = Math.floor((e - 429400) / size), j = Math.floor((n - 6710900) / size);
  // Leave out the sparsely built corners towards Lac de Maine and the northern floodplain.
  if (min(i, j) < 0 || max(i, j) > 4 || (i === 0 && j < 2) || (i >= 3 && j === 4)) continue;
  const key = i * 5 + j;
  if (!tiles.has(key)) tiles.set(key, []);
  tiles.get(key).push({ a, b, row, ring });
}

let group = 1 + scene.parts.reduce((n, p) => max(n, p[8]), 0);
for (const [key, list] of tiles) {
  const x = 429400 + Math.floor(key / 5) * size, y = 6710900 + key % 5 * size;
  const surface = await survey(x, y, "MNS"), ground = await survey(x, y, "MNT");
  for (const { a, b, row, ring } of list) {
    const samples = [];
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
      const u = a.mid + a.span * i / 12, v = b.mid + b.span * j / 12;
      const p = [a.dx * u + b.dx * v, a.dy * u + b.dy * v];
      if (!inside(p, ring)) continue;
      const [e, n] = grid(p);
      if (e < x || n < y || e >= x + size || n >= y + size) continue;
      const z = surface(e, n), g = ground(e, n);
      if (g > 0 && g < 100 && z > g + 2 && z < 140) samples.push({ i, j, z, g });
    }
    if (samples.length < 103) continue;
    const floor = ranked(samples.map((q) => q.g));
    const across = fit(samples, "j", b.span / 2, floor), along = fit(samples, "i", a.span / 2, floor);
    if (Boolean(across) === Boolean(along)) continue;
    const { top, slope } = across ?? along;
    if (abs(top - slope - (row[0] - row[3])) > 5) continue;
    if (row[8] === null) {
      extra.push(row);
      row[8] = group++;
      row[7] = "#565e6b"; // Typical slate where no material was recorded.
    }
    row.splice(0, 5, top, 0, 3, slope, along ? 1 : 0);
    changed.add(row[9]);
  }
}
// Removing a plain block normally changes the random facade of every house
// after it. Remember its old index just as the viewer does for edited houses.
const result = withoutBuildings(scene, new Set(extra.map((p) => p[9])));
result.parts.push(...extra);
writeFileSync(join(folder, "scene.json"), JSON.stringify(result));
console.log(changed.size, "measured gables,", extra.length, "on plain blocks.");
