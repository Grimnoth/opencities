// Finds which shape each tree on a place's map has, and changes nothing else.
// The species says it, from the city's own list of trees, or else from OpenStreetMap, where volunteers have recorded the species or the kind of leaves.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { shapeFrom, shapeIn, tallOf, SHAPES, withShape } from "../engine/tree-shapes.mjs";
import { project } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";
import { cityTrees } from "./records.mjs";

/** How far a tree on the map may stand from the same one in the list, in half meters. A laser scan finds the top of a crown, not the trunk. */
const APART = 6;

/** The same trees with the shape of the nearest known one. A tree with none close by keeps what it had. `known` holds [east, north, shape] in half meters. */
export function shapeTrees(rows, known) {
  const out = Int16Array.from(rows), grid = new Map(), cell = (n) => Math.floor(n / APART), key = (i, j) => `${i},${j}`;
  for (const t of known) { const k = key(cell(t[0]), cell(t[1])), l = grid.get(k); if (l) l.push(t); else grid.set(k, [t]); }
  for (let i = 0; i < rows.length; i += 3) {
    let best = null, least = APART + 0.01;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of grid.get(key(cell(rows[i]) + a, cell(rows[i + 1]) + b)) ?? []) {
      const away = Math.hypot(t[0] - rows[i], t[1] - rows[i + 1]);
      if (away < least) { least = away; best = t; }
    }
    if (best) out[i + 2] = withShape(tallOf(rows[i + 2]), best[2]);
  }
  return out;
}

export async function addTreeShapes(folder, say = () => {}) {
  const file = join(folder, "place.json"), text = readFileSync(file, "utf8"), place = JSON.parse(text), bytes = readFileSync(join(folder, "trees.bin"));
  const rows = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), p = project(place.center);
  let far = 0;
  for (let i = 0; i < rows.length; i++) if (i % 3 < 2) far = Math.max(far, Math.abs(rows[i]));
  const a = p.from([-far, -far]), b = p.from([far, far]), box = [a.lat, a.lon, b.lat, b.lon].map((n) => Number(n.toFixed(5)));
  const own = await cityTrees(place.center, box);
  const list = own?.list ?? (await overpass(`[out:json][timeout:180];(${["species", "genus", "taxon", "leaf_type"].map((k) => `node["natural"="tree"]["${k}"](${box.join(",")});`).join("")});out body;`, { maxAge: RECENT })).map((e) => ({ lat: e.lat, lon: e.lon, shape: shapeFrom(e.tags) }));
  const named = shapeTrees(rows, list.map((t) => [...p.to(t), t.shape ?? 0])), counts = {};
  for (let i = 2; i < named.length; i += 3) { const k = SHAPES[shapeIn(named[i])]; counts[k] = (counts[k] ?? 0) + 1; }
  writeFileSync(join(folder, "trees.bin"), Buffer.from(named.buffer));
  const credit = place.sources?.find((s) => s.url === own?.source.url);
  if (credit && credit.used !== own.source.used) writeFileSync(file, text.replace(JSON.stringify(credit.used), JSON.stringify(own.source.used)));
  say(`Shapes of trees: ${Object.entries(counts).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${n} ${k}`).join(", ")}.`);
  return counts;
}
