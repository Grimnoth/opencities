import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Where each building with facts stands, as [lat, lon], from the corners in `scene.json`. A 3D model stands in for its building, which is then in no other list. */
export function spotsOf(scene, [lat, lon], facts) {
  const spots = {}, wide = 111320 * Math.cos((lat * Math.PI) / 180), round = (n) => Math.round(n * 1e5) / 1e5;
  for (const [id, line] of [...scene.buildings.map((b) => [b[0], b.slice(2)]), ...(scene.parts ?? []).map((p) => [p[9], p.slice(10)])]) {
    if (!facts[id] || spots[id] || line.length < 6) continue;
    const mid = (k) => { const all = line.filter((_, i) => i % 2 === k); return (Math.min(...all) + Math.max(...all)) / 2; };
    // The corners are in half meters from the center.
    spots[id] = [round(lat + mid(1) / 2 / 111320), round(lon + mid(0) / 2 / wide)];
  }
  for (const { id, corners } of scene.models ?? []) {
    if (!facts[id] || spots[id]) continue;
    // Each corner is [east, up, north] in decimeters, as the difference from the one before.
    const mid = (k) => { let at = 0, low = Infinity, high = -Infinity; for (let i = k; i < corners.length; i += 3) { at += corners[i]; low = Math.min(low, at); high = Math.max(high, at); } return (low + high) / 2; };
    spots[id] = [round(lat + mid(2) / 10 / 111320), round(lon + mid(0) / 10 / wide)];
  }
  return spots;
}

/** The facts of one map of a city together with those of its other map. A building that stands only on the other one says where, so a search or a link leads there. */
export function withOther(own, other, spots) {
  const all = { ...own };
  for (const [id, fact] of Object.entries(other)) if (!all[id] && spots[id]) all[id] = { ...fact, at: spots[id] };
  return all;
}

/** `facts.json` as the viewer reads it, one building on each line. */
export const factsText = (facts) => `{\n${Object.entries(facts).map(([id, f]) => `${JSON.stringify(id)}:${JSON.stringify(f)}`).join(",\n")}\n}\n`;

/** The outline that the rest of a city draws and holds people in: its whole square, up to 60 m from the edge. The city's border would otherwise take over at its first map's edge, while people stay on the second one until 300 m further, and would walk there without streets. */
export function wholeSquare({ center: [lat, lon], reach }) {
  const up = (reach - 60) / 111320, over = up / Math.cos((lat * Math.PI) / 180), round = (n) => Math.round(n * 1e6) / 1e6;
  return [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => [round(lat + a * up), round(lon + b * over)]);
}

/** When a place's Christmas lights are on, and around which spots, from its `christmas.json`. */
export function merryOf(folder) {
  const f = join(folder, "christmas.json");
  if (!existsSync(f)) return undefined;
  const { from, to, center, trees = [], strings = [] } = JSON.parse(readFileSync(f, "utf8"));
  // Strings that hang close together count as one spot.
  const hung = new Map(strings.map(({ line: [[lat, lon]] }) => [`${lat.toFixed(3)},${lon.toFixed(3)}`, [lat, lon, 60]]));
  const spots = [...(center ? [[...center.at, center.within]] : []), ...trees.map((t) => [...t.at, 60]), ...hung.values()];
  return { from, to, ...(spots.length && { spots }) };
}
