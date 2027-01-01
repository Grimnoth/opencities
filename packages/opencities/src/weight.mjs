// How much graphics memory a place's shapes take. It builds them the way the viewer does, so it needs no browser.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildCity, buildingGeometry } from "./engine/build.ts";
import { compact } from "./engine/corners.ts";
import { applyEdits } from "./engine/data.ts";
import { decksOf, groundOf } from "./engine/hills.ts";
import { modelGeometry } from "./engine/models.ts";
import { partGeometry } from "./engine/parts.ts";
import { tilesOf } from "./engine/house-roofs.ts";
import { cut } from "./engine/squares.ts";
import { lookOf } from "./engine/styles.ts";
import { housesOf } from "./houses.mjs";
import { withLook } from "./look.mjs";
import { STREAMED } from "./streamed.mjs";
import { addSites } from "./builder/sites.mjs";
import { airportPaving } from "./builder/pavement.mjs";
import { airfieldGeometry } from "./engine/airfield.ts";

/** The most a place's shapes may take. Phones have little to spare, and Safari reloads a page that takes too much. */
export const MOST = 250e6;

/** The bytes that one map's buildings, landmarks and raised roads take. `each` hears what every square takes. */
export function weightOf(data, center, look, stream = false, houses = undefined, each = () => {}) {
  const ground = groundOf(data.hills), known = () => 0, { base, spots, rows } = cut(data, center, tilesOf(look), known, stream, houses);
  let bytes = 0;
  const add = (g) => { compact(g); for (const a of [g.index, ...Object.values(g.attributes)]) bytes += a.array.byteLength; };
  const roads = decksOf(base.decks ?? [], look.road, base.deckColors, { ground, banks: base.banks ?? (base.posts && []), posts: base.posts, paths: base.deckPaths });
  for (const { key, d = [], o = [] } of spots) {
    const { b, p, t, m = [] } = rows.get(key), before = bytes;
    if (b.length) add(buildingGeometry({ ...base, stadiums: [], buildings: b.map(([, ...row]) => row) }, ground, known, look, b.map(([n]) => n), stream));
    if (p.length + t.length) add(partGeometry([...p, ...t], known, ground, look));
    if (d.length + o.length) add(roads(d, o));
    for (const [n, model] of m) add(modelGeometry([model], known, [n]));
    each(key, bytes - before);
  }
  return bytes;
}

/** All shapes of one map in megabytes, with its ground, water and streets. The viewer needs it before it loads a neighbor. */
export async function sizeOf(data, center, look, stream = false, houses = undefined, each = undefined, rails = undefined) {
  // The viewer asks for the screen, and here there is none.
  const screen = { matchMedia: () => ({ matches: false }), innerWidth: 390, innerHeight: 844, devicePixelRatio: 2 }, missing = Object.keys(screen).filter((k) => !(k in globalThis));
  for (const k of missing) globalThis[k] = screen[k];
  try {
    const city = await buildCity(cut(data, center, tilesOf(look), () => 0, stream).base, look, { base: "", photos: null, first: true }, async () => {}), counted = new Set();
    if (rails) await city.addRails(...rails, center, async () => {}, async () => {});
    let bytes = weightOf(data, center, look, stream, houses, each);
    city.scene.traverse(({ geometry: g }) => { for (const a of g ? [g.index, ...Object.values(g.attributes)] : []) { const array = a?.array ?? a?.data?.array; if (array && !counted.has(array)) { counted.add(array); bytes += array.byteLength; } } });
    city.dispose();
    return Math.ceil(bytes / 1e6);
  } finally { for (const k of missing) delete globalThis[k]; }
}

/** What `weightOf` and `sizeOf` ask for, from the files of a place, or as it would be with this `scene`. */
function drawnOf(folder, scene) {
  const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = withLook(folder, read("place.json")), own = existsSync(join(folder, "buildings")) ? readdirSync(join(folder, "buildings")).filter((f) => f.endsWith(".json")).map((f) => read(`buildings/${f}`)) : [];
  scene = scene ? { ...scene, models: [...(scene.models ?? [])] } : read("scene.json");
  addSites(folder, place, scene, groundOf);
  if (!scene.airfield && existsSync(join(folder, "airports.json"))) scene.airfield = airportPaving(read("airports.json"), place, groundOf(scene.hills).folds).layers;
  return [applyEdits(scene, { buildings: Object.fromEntries(own.map((b) => [b.id, b])), businesses: [] }, place.center), place.center, lookOf(place), STREAMED.has(place.id), housesOf(folder, place)];
}
/** The place check counts airport pavement too. In sizeOf, buildCity already draws it. */
export function weightOfPlace(folder) {
  const drawn = drawnOf(folder), [scene] = drawn;
  let bytes = weightOf(...drawn);
  if (scene.airfield?.length) {
    const g = airfieldGeometry(scene.airfield, groundOf(scene.hills));
    for (const a of [g.index, ...Object.values(g.attributes)]) bytes += a.array.byteLength;
  }
  return bytes;
}
/** All shapes of a place in megabytes with its tracks and trains, or what they would take with this `scene`. */
export const sizeOfPlace = (folder, scene) => {
  const read = (f) => (existsSync(join(folder, f)) ? JSON.parse(readFileSync(join(folder, f), "utf8")) : null), rails = [read("rails.json"), read("lifts.json")];
  return sizeOf(...drawnOf(folder, scene), undefined, rails.some(Boolean) ? rails : undefined);
};
