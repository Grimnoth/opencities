// After measuring and building tracks: node --experimental-strip-types site/scripts/art/caltrain-ground.mjs [stanford|redwood-city]
import { readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { worldHeights } from "../../../packages/opencities/src/builder/ground.mjs";
import { lineOf } from "../../../packages/opencities/src/engine/rails.ts";

// The two clusters where the coarse grid smears the creek-side slopes into buildings.
const spots = [[37.4491, -122.17442, 115], [37.45042, -122.17643, 105]];
const surveyed = async (center, half) => {
  const across = Math.ceil(half * 2) + 1, cell = 2 * half / (across - 1);
  const up = await worldHeights(center, half, across, { us: true });
  return (x, y) => {
    const c = (x + half) / cell, r = (half - y) / cell, i = Math.floor(c), j = Math.floor(r);
    if (i < 0 || j < 0 || i + 1 >= across || j + 1 >= across) return;
    const k = j * across + i, u = c - i, v = r - j;
    return (up[k] * (1 - u) + up[k + 1] * u) * (1 - v) + (up[k + across] * (1 - u) + up[k + across + 1] * u) * v;
  };
};

function keepRailBed(center, hills, tracks) {
  const { exact } = project(center), old = groundFrom(hills, true);
  const segments = tracks.filter(([kind]) => kind < 2).flatMap(track => {
    const points = lineOf(track, 1);
    return points.slice(1).map((b, i) => [points[i], b]);
  });
  return async (at, half) => {
    const read = await surveyed(at, half), [ox, oy] = exact({ lat: at[0], lon: at[1] }).map(v => v / 2);
    const nearby = segments.filter(([a, b]) => Math.min(a.x, b.x) < ox + half && Math.max(a.x, b.x) > ox - half
      && Math.min(a.z, b.z) < -oy + half && Math.max(a.z, b.z) > -oy - half);
    return (x, y) => {
      const next = read(x, y);
      if (next === undefined) return;
      const east = x + ox, north = y + oy;
      // Caltrain's separately graded tracks stay above the terrain. Blend the surrounding survey back to the old bed.
      let distance = 16;
      for (const [a, b] of nearby) {
        const dx = b.x - a.x, dz = b.z - a.z, px = east - a.x, pz = -north - a.z;
        const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz || 1)));
        distance = Math.min(distance, Math.hypot(px - dx * t, pz - dz * t));
      }
      if (distance >= 16) return next;
      const before = old([east * 2, north * 2]), share = Math.max(0, (distance - 7) / 9);
      return before + (next - before) * share;
    };
  };
}

const maps = ["stanford", "redwood-city"], [only, ...rest] = process.argv.slice(2);
if (rest.length || (only && !maps.includes(only))) throw new Error("Choose stanford or redwood-city, or omit the name to patch both.");
const results = [];
for (const name of only ? [only] : maps) {
  const folder = new URL(`../../../places/us/${name}/`, import.meta.url);
  const file = new URL("scene.json", folder), scene = JSON.parse(readFileSync(file, "utf8"));
  const { center } = JSON.parse(readFileSync(new URL("place.json", folder), "utf8"));
  const { tracks } = JSON.parse(readFileSync(new URL("rails.json", folder), "utf8"));
  if (scene.hills.fine) throw new Error(`${name} already has fine ground. Start from the measured scene before running this script.`);
  const hills = await finerGround(scene.hills, center, spots, keepRailBed(center, scene.hills, tracks));
  if (!hills.fine) throw new Error(`No fine ground found for ${name}.`);
  results.push([file, JSON.stringify({ ...scene, hills })]);
  console.log(`${name}: refined ${hills.fine.squares.length} ground squares`);
}
for (const [file, next] of results) writeFileSync(file, next);
