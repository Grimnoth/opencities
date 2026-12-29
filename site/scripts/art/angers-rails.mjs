// node site/scripts/art/angers-rails.mjs places/fr/angers .cache/pdl.osm.pbf
// Run after the roads. Keep the national railway and add the low platforms
// at tram stops. Only the railway has visible tracks and trains.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ASKED, layRails } from "../../../packages/opencities/src/builder/trains.mjs";
import angers from "../../../packages/opencities/src/builder/cities/fr-angers.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { checkRails } from "../../../packages/opencities/src/check.mjs";
import { readSurvey } from "./angers-tram.mjs";

const [folder = "places/fr/angers", extract = ".cache/pdl.osm.pbf"] = process.argv.slice(2);
const read = (file) => JSON.parse(readFileSync(join(folder, file), "utf8"));
const scene = read("scene.json"), place = read("place.json");
const { lines, layers } = readSurvey(extract, place, ASKED);
const { exact } = project(place.center);
// The road builder keeps the surveyed widths. These two decks are shared
// by pedestrians, bicycles and the tram, with no lanes for road traffic.
let corrected = false;
for (const survey of Object.values(angers.footbridges)) {
  const [lat, lon] = survey[0], [x, y] = exact({ lat, lon });
  const i = scene.decks.findIndex(([w, a, b]) => w === survey.width && Math.hypot(a - x, b - y) < 2);
  if (i < 0) throw Error("Run the Angers road builder before the rail survey");
  scene.deckPaths ??= {};
  if (scene.deckPaths[i] !== "shared") {
    scene.deckPaths[i] = "shared";
    corrected = true;
  }
}
// A roof in the 16 m grid raises a single point by 11 m beside line A.
// The street survey at 47.49236, -0.56559 reads 52.7 m including hills.low.
// Only repair the isolated outlier, so a newer survey can supersede it.
function levelStreet({ half, across, steps }) {
  const scale = (across - 1) / (2 * half);
  const i = Math.round((half - 2328) * scale) * across + Math.round((half - 600) * scale);
  if (steps[i] < 80 || steps[i + 1] > -80) return false;
  const change = Math.round((steps[i + 1] - steps[i]) / 2);
  steps[i] += change;
  steps[i + 1] -= change;
  return true;
}
if (levelStreet(scene.hills)) corrected = true;
const rails = layRails(layers, place, scene, console.log);
const ground = groundOf(scene.hills), { hypot, round, max, min, abs } = Math;
const gap = (p, q) => hypot(p.x - q.x, p.y - q.y);
const key = (p) => [round(p.x * 10), round(p.y * 10)].join();
function pack(list) {
  let prev = [0, 0, 0];
  return list.flatMap(({ x, y, up }) => {
    const next = [x, y, up].map((v) => round(v * 10)), delta = next.map((v, i) => v - prev[i]);
    prev = next;
    return delta;
  });
}

// The Angers builder centres both car-free river crossings on the tracks.
// Létanduère over the railway is already part of the ground surface.
const bridges = Object.keys(scene.deckPaths ?? {}).filter((i) => scene.deckPaths[i] === "shared").flatMap((i) => {
  const [width, ...line] = scene.decks[i], segments = [];
  for (let j = 0; j + 5 < line.length; j += 3) segments.push([width, ...line.slice(j, j + 6).map((v) => v / 2)]);
  return segments;
});
function elevation({ x, y }) {
  // At the end of a segment a point can be in reach of the next one too.
  // Read only the nearest projection, or rails jump to the higher endpoint.
  let nearest = Infinity, level = -Infinity;
  for (const [width, a, b, low, c, f, high] of bridges) {
    const u = c - a, v = f - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
    const distance = hypot(a + t * u - x, b + t * v - y);
    if (distance < nearest && distance < width / 2) {
      nearest = distance;
      level = low + (high - low) * t;
    }
  }
  return max(ground(x, -y), level);
}

const stands = new Set();
// A mapped platform line gives the length and side. Estimate the width,
// leaving a clear envelope on both sides of each 2.4 m wide vehicle.
function platform(stop, p) {
  if (!stop.platform || stands.has(key(stop))) return;
  stands.add(key(stop));
  const a = stop.platform[0], b = stop.platform.at(-1), l = gap(a, b), u = (b.x - a.x) / l, v = (b.y - a.y) / l;
  const offset = (a.y - p.y) * u - (a.x - p.x) * v, side = Math.sign(offset);
  const width = min(2.6, max(1.7, 2 * (abs(offset) - 1.45)));
  const corner = (q, w) => {
    const by = (1.45 + w) * side - offset, x = q.x - v * by, y = q.y + u * by;
    return { x, y, up: max(elevation({ x, y }) + 0.25, p.up + 0.29 + elevation(q) - elevation(p)) };
  };
  rails.platforms.push(pack([corner(a, 0), corner(b, 0), corner(b, width), corner(a, width)]));
}

for (const { line, stops } of lines) {
  for (const p of line) p.up = elevation(p) + 0.15;
  // Soften the join from a measured deck to a coarser ground grid.
  for (const pass of [line, [...line].reverse()]) for (let j = 1; j < pass.length; j++) {
    const p = pass[j], q = pass[j - 1];
    p.up = max(p.up, q.up - 0.09 * gap(p, q));
  }
  for (const stop of stops) {
    const p = line.find((v) => gap(stop, v) < 0.1);
    if (!p) throw Error("Missing stop " + stop.name);
    platform(stop, p);
  }
}
const errors = checkRails(rails);
if (errors.length) throw Error(errors.join("\n"));
if (corrected) writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
writeFileSync(join(folder, "rails.json"), JSON.stringify(rails) + "\n");
