// Finds which shape each tree on a place's map has, and changes nothing else.
// The species says it, from a survey, the city's own list of trees, or OpenStreetMap.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { shapeIn, tallOf, SHAPES, withShape } from "../engine/tree-shapes.mjs";
import { addFamousTrees } from "./famous.mjs";
import { plantWoods } from "./woods.mjs";
import { project } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";
import { shapeFrom } from "./plants.mjs";
import { cityTrees, treeSurveyIn } from "./records.mjs";
import { applyUsTreeShapes } from "./us-trees.mjs";

/** How far a tree on the map may stand from the same one in the list, in half meters. A laser scan finds the top of a crown, not the trunk. */
const APART = 6;

/** `known` holds [east, north, shape] in half meters. A survey adds a fourth number, the height in meters. */
export function shapeTrees(rows, known, survey = false) {
  const apart = survey ? 16 : APART, out = Int16Array.from(rows), grid = new Map(), cell = (n) => Math.floor(n / apart), key = (i, j) => `${i},${j}`;
  const nearest = new Map(), pairs = [];
  for (const t of known) { const k = key(cell(t[0]), cell(t[1])), l = grid.get(k); if (l) l.push(t); else grid.set(k, [t]); }
  for (let i = 0; i < rows.length; i += 3) {
    let best = null, least = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of grid.get(key(cell(rows[i]) + a, cell(rows[i + 1]) + b)) ?? []) {
      const away = Math.hypot(t[0] - rows[i], t[1] - rows[i + 1]);
      if (away > apart) continue;
      if (survey) {
        const other = nearest.get(t);
        if (!other || away < other.away) nearest.set(t, { i, away });
        else if (away === other.away) other.i = -1;
        if (away === least) best = null;
      }
      if (away < least) { least = away; best = t; }
    }
    if (!best) continue;
    if (!survey) out[i + 2] = withShape(tallOf(rows[i + 2]), best[2]);
    else if (best[2]) pairs.push([i, best]);
  }
  // Test the height only after finding the nearest tree in both directions. Don't try a more distant one if it fails.
  for (const [i, t] of pairs) {
    const { i: other, away } = nearest.get(t), tall = tallOf(rows[i + 2]);
    if (other === i && (away <= APART || Math.abs(tall / 10 - t[3]) <= 0.35 * t[3])) out[i + 2] = withShape(tall, t[2]);
  }
  return out;
}

export async function addTreeShapes(folder, say = () => {}) {
  const file = join(folder, "place.json"), text = readFileSync(file, "utf8"), place = JSON.parse(text), bytes = readFileSync(join(folder, "trees.bin"));
  const rows = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), p = project(place.center);
  let far = 0;
  for (let i = 0; i < rows.length; i++) if (i % 3 < 2) far = Math.max(far, Math.abs(rows[i]));
  const a = p.from([-far, -far]), b = p.from([far, far]), box = [a.lat, a.lon, b.lat, b.lon].map((n) => Number(n.toFixed(5)));
  const own = await cityTrees(place.center, box, true), survey = treeSurveyIn(place.center);
  const list = own?.list ?? (await overpass(`[out:json][timeout:180];(${["species", "taxon", "genus", "leaf_type"].map((k) => `node["natural"="tree"]["${k}"](${box.join(",")});`).join("")});out body;`, { maxAge: RECENT })).map(({ lat, lon, tags }) => ({ lat, lon, shape: shapeFrom(tags) }));
  const mapped = shapeTrees(rows, list.map((t) => [...p.to(t), t.shape ?? 0])), counts = {};
  const surveyed = survey ? shapeTrees(mapped, (await survey.read()).map((t) => [...p.exact(t), t.shape, t.tall]), true) : mapped;
  const dryad = await applyUsTreeShapes(place, surveyed, say), named = dryad?.rows ?? surveyed;
  for (let i = 2; i < named.length; i += 3) { const k = SHAPES[shapeIn(named[i])]; counts[k] = (counts[k] ?? 0) + 1; }
  writeFileSync(join(folder, "trees.bin"), Buffer.from(named.buffer));
  const source = survey?.source ?? own?.source ?? (dryad?.changed ? dryad.source : null), credit = source && place.sources.find((s) => s.url === source.url);
  if (source && !credit) {
    const sources = (list) => JSON.stringify(list, null, 2).replaceAll("\n", "\n  ");
    const more = [...place.sources, own?.shapeSource ? { ...source, used: own.shapeSource } : source];
    const updated = text.replace(sources(place.sources), sources(more));
    writeFileSync(file, updated === text ? JSON.stringify({ ...place, sources: more }, null, 2) + "\n" : updated);
  } else if (credit && credit.used !== source.used && credit.used !== own?.shapeSource) writeFileSync(file, text.replace(JSON.stringify(credit.used), JSON.stringify(source.used)));
  const total = rows.length / 3;
  say(`Shapes of trees: ${total - (counts.usual ?? 0)} of ${total} named. ${Object.entries(counts).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${n} ${k}`).join(", ")}.`);
  await addFamousTrees(folder, say, own?.list ?? []);
  // What no list names gets the usual trees of its woods or its region, last, so every list and survey comes first.
  await plantWoods(folder, say, { needed: false });
  return counts;
}
