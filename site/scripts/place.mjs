// Makes one place's files for the site, from its own folder and what `prepare.mjs` hands in, and nothing else.
// `kept.mjs` relies on that: it reuses a place's files until one of these changes. So never read anything else here, such as another place, the clock or the environment.
// Every file that this imports is a part of every place: a change to one makes all of them again, which takes a build about 16 minutes. So never import the site's words or pages. `kept.test.mjs` checks that.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { piecesOf } from "../../packages/opencities/src/builder/about.mjs";
import { clearRaised } from "../../packages/opencities/src/builder/blocked.mjs";
import { boatsOf } from "../../packages/opencities/src/builder/boats.mjs";
import { clearTrees } from "../../packages/opencities/src/builder/curbs.mjs";
import { airportPaving } from "../../packages/opencities/src/builder/pavement.mjs";
import { seamOf } from "../../packages/opencities/src/builder/meet.mjs";
import { yardsOf } from "../../packages/opencities/src/builder/yards.mjs";
import { smoothPlace } from "../../packages/opencities/src/builder/smooth.mjs";
import { addSites } from "../../packages/opencities/src/builder/sites.mjs";
import { settleWater } from "../../packages/opencities/src/builder/water.mjs";
import { withoutWindows } from "../../packages/opencities/src/builder/windowless.mjs";
import { placeLandmarks } from "../../packages/opencities/src/builder/tour.mjs";
import { clearGreenStreet } from "../../packages/opencities/src/engine/chicago-crossings.ts";
import { applyEdits, flatten, howKnown, useOf, withoutBuildings } from "../../packages/opencities/src/engine/data.ts";
import { walksOf } from "../../packages/opencities/src/engine/freeways.ts";
import { smallOnes } from "../../packages/opencities/src/engine/heavy.ts";
import { groundOf } from "../../packages/opencities/src/engine/hills.ts";
import { tilesOf } from "../../packages/opencities/src/engine/house-roofs.ts";
import { planLights } from "../../packages/opencities/src/engine/open-plan.ts";
import { floorSteps, pack, packRows } from "../../packages/opencities/src/engine/pack.ts";
import { roadFactsOf } from "../../packages/opencities/src/engine/road-facts.ts";
import { zeroOf } from "../../packages/opencities/src/engine/sea.mjs";
import { planSolar } from "../../packages/opencities/src/engine/solar-plan.ts";
import { cut } from "../../packages/opencities/src/engine/squares.ts";
import { lookOf } from "../../packages/opencities/src/engine/styles.ts";
import { wholeOf } from "../../packages/opencities/src/engine/whole.ts";
import { housesOf } from "../../packages/opencities/src/houses.mjs";
import { withLook } from "../../packages/opencities/src/look.mjs";
import { shareOf } from "../../packages/opencities/src/solar-shares.mjs";
import { STREAMED } from "../../packages/opencities/src/streamed.mjs";
import { sizeOf } from "../../packages/opencities/src/weight.mjs";
import { shopList } from "../src/lib/shops.ts";
import { merryOf, spotsOf } from "./parts.mjs";
import { shareDecks } from "./shared-decks.mjs";

const json = (f) => JSON.parse(readFileSync(f, "utf8"));
const integrity = (data) => `sha256-${createHash("sha256").update(data).digest("base64")}`;

/** The water of a map lies level before anything is placed by it. `ships` are the models that float, by name. */
const calmed = (data, place, ships) => { const away = flatten(place.center); return settleWater(data, (name) => ships.includes(name), place.hillsInWater?.map(({ at, radius }) => [...away(at).map((v) => v / 2), radius])); };
/** The ground of a map beside the one that is made, as that map has it near the line between them, from what its `scene.json` holds. `beside` is what `prepare.mjs` says about it. */
function groundBeside(data, { center, hillsInWater, elevation, ships }) {
  calmed(data, { center, hillsInWater }, ships);
  return { hills: data.hills, zero: zeroOf(data.hills, { elevation }) };
}

/** The outlines of a map's buildings, with the sections of one building together. */
const outlinesOf = ({ buildings, parts = [] }) => {
  const groups = new Map();
  for (const p of parts) { const g = groups.get(p[8]); if (g) g.push(p.slice(10)); else groups.set(p[8], [p.slice(10)]); }
  return [...buildings.map((b) => [b.slice(2)]), ...groups.values()];
};

/** The files that a place adds to its own folder, by name, and what the other places and lists need to know about it.
 *  `near` are the contributed buildings of the maps it touches, `spans` the decks it shares, and `touches` says whether another map is close, and `shared` whether its city has two maps.
 *  `beside` are the maps it touches, with where each one is drawn, and `scenes` says where the `scene.json` of each is. */
export async function makePlace({ id, folder, shared: whole, near, spans, touches, area, beside = [], scenes, preview, sharp, makeScenery }) {
  const files = new Map(), place = withLook(folder, json(join(folder, "place.json")));
  const read = (kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json")).map((f) => json(join(folder, kind, f))) : []);
  const edits = { buildings: Object.fromEntries(read("buildings").map((b) => [b.id, b])), businesses: read("businesses") };
  let raw = readFileSync(join(folder, "scene.json"));
  const facts = existsSync(join(folder, "facts.json")) ? json(join(folder, "facts.json")) : {};
  // The older Market Street map drew underground station halls across the sidewalks.
  const buried = id === "us/san-francisco" ? json(join(folder, "street.json")).buried.filter((key) => facts[key]?.use === "train_station") : [];
  const original = JSON.parse(raw.toString("utf8")), above = buried.length ? withoutBuildings(original, new Set(buried)) : original;
  // Tanks, bridge piers and the like get plain walls.
  const blank = existsSync(join(folder, "windowless.json")) ? json(join(folder, "windowless.json")) : [], data = blank.length ? withoutWindows(above, blank) : above;
  // A park can have distant terrain without aerial imagery. Keep the relief
  // but skip the missing texture in both the squares and the full scene.
  if (data.beyond && !data.beyond.bare && !existsSync(join(folder, "beyond.webp"))) {
    data.beyond.bare = true;
    raw = Buffer.from(JSON.stringify(data));
    files.set("scene.json", raw);
  }
  // The water lies level before anything is placed by it.
  const calm = calmed(data, place, read("models").filter((m) => m.afloat).map((m) => m.id));
  // The few freeways with a sidewalk, from what the map says about its streets.
  const said = existsSync(join(folder, "road-facts.json")) ? roadFactsOf(json(join(folder, "road-facts.json")), data) : null, walks = said ? walksOf(data.roads, said.road) : [];
  if (walks.length) data.walks = walks;
  // Draw and drive on the same road in both the squares and the whole-map fallback.
  const shared = shareDecks(id, data, flatten(place.center), spans, zeroOf(data.hills, place));
  // The files keep the heights that were measured or worked out. What people see and drive on has no lumps.
  const others = beside.map((o) => (o.scene ? json(scenes[o.area.id]) : null));
  const seam = beside.length && data.hills ? seamOf({ ...area, zero: zeroOf(data.hills, place) }, beside.map((o, i) => ({ ...o.area, ...(others[i] && groundBeside(others[i], o)) }))) : undefined;
  // A house on the line between two maps that only one of them has is drawn whole.
  const onLine = beside.length ? wholeOf([area, ...beside.map((o) => o.area)], [data, ...others].map((s) => (s ? outlinesOf(s) : []))) : {};
  if (Object.keys(onLine).length) files.set("whole.json", JSON.stringify(onLine));
  const smoothed = smoothPlace(data, place, { groundOf, rails: existsSync(join(folder, "rails.json")) && json(join(folder, "rails.json")), models: read("models"), bridges: read("bridges"), spans, seam });
  // No house stands up through a raised road, wherever the two heights come from.
  const cleared = clearRaised(data, new Set(Object.values(edits.buildings).map((b) => b.id)));
  if (id === "us/chicago") clearGreenStreet(data, place.center);
  // The folder keeps the spots that a list or a scan gave. What people see has no tree in a lane or on the stairs.
  const forest = existsSync(join(folder, "trees.bin")) ? readFileSync(join(folder, "trees.bin")) : null;
  // Paving needs the original mapped-tree prefix, before road clearance can drop rows.
  let unpaved = forest;
  if (!data.airfield && existsSync(join(folder, "airports.json"))) {
    const airports = json(join(folder, "airports.json"));
    const { layers, trees } = airportPaving(airports, place, groundOf(data.hills).folds, forest);
    data.airfield = layers;
    if (trees) unpaved = trees;
    if (airports.runways.some((r) => r.record)) place.sources.push({ name: "OurAirports", license: "Public domain", url: "https://ourairports.com/data/", used: "Runway ends, dimensions, designators and displaced thresholds" });
  }
  const trees = unpaved && clearTrees(unpaved, data, place, { stairs: existsSync(join(folder, "stairs.json")) && json(join(folder, "stairs.json")), ground: groundOf(data.hills) });
  if (trees && !trees.equals(forest)) files.set("trees.bin", trees);
  if (unpaved !== forest) place.counts.trees = trees.length / 6;
  const sites = addSites(folder, place, data, groundOf);
  const scene = shared || smoothed || cleared || sites || calm || walks.length || buried.length || blank.length || data.airfield ? JSON.stringify(data) : raw;
  if (scene !== raw) files.set("scene.json", scene);
  if (near.length) {
    const here = new Set([...data.buildings.map((b) => b[0]), ...(data.parts ?? []).map((p) => p[9])]);
    for (const b of near) if (here.has(b.id)) edits.buildings[b.id] ??= b;
  }
  files.set("edits.json", JSON.stringify(edits));
  // The map already has their shapes in its squares, so it loads the facts alone.
  files.set("edits-light.json", JSON.stringify({ ...edits, buildings: Object.fromEntries(Object.entries(edits.buildings).map(([k, { sections, ...b }]) => [k, b])) }));
  // A road through a hill, or a square below the street: latitude, longitude and meters above the sea at each corner.
  if ((place.tunnels || place.pits) && !preview) {
    const [lat, lon] = place.center, low = zeroOf(data.hills, place), spot = ([a, b, up]) => [(b - lon) * 111320 * Math.cos(lat * Math.PI / 180), (lat - a) * 111320, ...(up === undefined ? [] : [up - low])].map((v) => Math.round(v * 1000) / 1000);
    if (place.pits) data.hills.pits = place.pits.map(({ edge, floor }) => ({ edge: edge.map(spot), floor: floor.map((f) => f.map(spot)) }));
    // The map's own file has them now, so the first file stays small.
    delete place.pits;
    if (place.tunnels) data.hills.tunnels = place.tunnels.map(({ from, to, ...rest }) => ({ from: spot(from), to: spot(to), ...rest }));
  }
  // The map in squares, so the first view opens before the rest arrives.
  const stream = preview || STREAMED.has(place.id);
  const drawn = applyEdits(data, edits, place.center);
  const { base, spots, rows, details } = cut(drawn, place.center, tilesOf(lookOf(place)), (id) => howKnown(id, facts, edits), stream, housesOf(folder, place), (id) => useOf(facts[id]));
  // Solar panels lie on the roofs as they are drawn, so they are laid here, before the squares are taken apart.
  const sunny = existsSync(join(folder, "solar.json")) ? json(join(folder, "solar.json")) : { panels: [] }, share = shareOf(place)?.share;
  let solar = false;
  if (!preview && (sunny.panels.length || share)) {
    const { file } = planSolar({ map: sunny, center: place.center, spots, rows, details, ground: groundOf(data.hills), look: lookOf(place), facts, landmarks: (place.landmarks ?? []).flatMap((l) => [l.id, ...(l.also ?? [])]), share, models: drawn.models });
    solar = Object.keys(file.squares).length > 0;
    if (solar) files.set("solar.json", JSON.stringify(file));
  }
  // The smallest pieces of detailed houses wait until the first view is up.
  const later = [];
  if (!stream) for (const [key, own] of rows) {
    const { big, small } = smallOnes(own.p, new Set((own.x ?? []).map(([group]) => group)));
    if (small.length) { Object.assign(own, { p: big, s: true }); later.push([`${key}-small`, JSON.stringify({ b: [], p: small, t: [] })]); }
  }
  const baseText = JSON.stringify(base), hash = createHash("sha256");
  // Keep both older formats for pages already open. Only write another copy for a substantial saving.
  const older = !stream && pack(base), packed = older && JSON.stringify(older);
  const steps = older && base.floors && floorSteps(base.floors);
  const smaller = steps && JSON.stringify({ ...older, floors: steps, floorSteps: true });
  const packedWalks = smaller && smaller.length < packed.length - 40_000;
  const parts = [["base", baseText], ...(packed ? [["base-packed", packed]] : []), ...(packedWalks ? [["base-steps", smaller]] : []), ...spots.flatMap((spot) => {
    const text = JSON.stringify(rows.get(spot.key));
    if (stream) { spot.integrity = integrity(text); return [[spot.key, text]]; }
    // Pages still open from before a new version read the first file. The second is kept only where it is clearly smaller.
    const less = JSON.stringify(packRows(rows.get(spot.key)));
    if (less.length > text.length - 4000) return [[spot.key, text]];
    spot.steps = true;
    return [[spot.key, text], [`${spot.key}-steps`, less]];
  // Every section of a very detailed building, for people who come close.
  }), ...[...details].map(([id, own]) => [id, JSON.stringify(own)]), ...later];
  for (const [name, text] of parts) hash.update(name).update(text);
  // The folder is named after what is in it, so browsers can keep the files for good.
  const made = hash.digest("hex").slice(0, 12);
  for (const [name, text] of parts) files.set(`squares/${made}/${name}.json`, text);
  const merry = merryOf(folder);
  // Tiny photos to look at while the real ones load.
  if (place.photos) for (const n of ["near", "mid", "far"]) files.set(`${n}-first.webp`, await sharp(join(folder, `${n}-small.webp`)).resize(512).webp({ quality: 60 }).toBuffer());
  // The map needs only the names and heights of a park's sights.
  if (existsSync(join(folder, "sights.json"))) files.set("sights.json", JSON.stringify({ sights: Object.fromEntries(Object.entries(json(join(folder, "sights.json")).sights).map(([k, { kind, name, at, height, elevation, names }]) => [k, { kind, name, at, height, elevation, names }])) }));
  // Which shops light the streets after dark, and when. Only the hours and a spot on the wall, so it is a small part of street.json.
  const street = existsSync(join(folder, "street.json")) ? json(join(folder, "street.json")) : null, lights = street && planLights(drawn, street, place.center);
  if (lights) files.set("hours.json", JSON.stringify(lights));
  // On the site, trees and photos still load whole. By tiles, Philadelphia lost its distant woods and sharp ground.
  const scenery = await makeScenery?.(trees);
  // The viewer draws as much of its neighbors as fits into its memory limit, so it has to know how large they and their squares are before it loads them.
  const mb = new Map(), size = touches && await sizeOf(drawn, place.center, lookOf(place), stream, housesOf(folder, place), (key, bytes) => mb.set(key, Math.round(bytes / 1e5) / 10));
  for (const spot of spots) if (mb.has(spot.key)) spot.mb = mb.get(spot.key);
  const squares = { made, spots, ...(!stream && { packed: true }), ...(packedWalks && { floorSteps: true }), ...(stream && { stream, baseIntegrity: integrity(baseText), sceneIntegrity: integrity(scene), scenery }) };
  const landmarks = placeLandmarks(place, drawn, existsSync(join(folder, "sights.json")) ? json(join(folder, "sights.json")).sights : {});
  // Only what the search needs: roaming still reads the whole street.json.
  if (existsSync(join(folder, "street.json"))) files.set("shops.json", JSON.stringify(shopList(json(join(folder, "street.json")).shops)));
  // The docks are on the map, and which boats lie there is made up here, so a better guess never changes a place.
  const boats = existsSync(join(folder, "piers.json")) ? boatsOf(json(join(folder, "piers.json")), drawn, place) : [];
  if (boats.length) files.set("boats.json", JSON.stringify({ boats }));
  // The same holds for a container port: its terminals are on the map, and what stands there today is made up.
  const yards = existsSync(join(folder, "ports.json")) ? yardsOf(json(join(folder, "ports.json")), drawn, place) : null, port = Boolean(yards && yards.cranes.length + yards.stacks.length);
  if (port) files.set("yards.json", JSON.stringify(yards));
  files.set("place.json", JSON.stringify({ ...place, private: undefined, ...(existsSync(join(folder, "lights.json")) && { lit: true }), ...(merry && { merry }), ...(existsSync(join(folder, "interiors")) && { interiors: read("interiors").map(({ id, name, door, reach }) => ({ id, name, door, reach })) }), landmarks, squares, ...(Object.keys(onLine).length && { whole: true }), ...(existsSync(join(folder, "rails.json")) && { rails: true }), ...(existsSync(join(folder, "lifts.json")) && { lifts: true }), ...(existsSync(join(folder, "postboxes.json")) && { postboxes: true }), ...(existsSync(join(folder, "gardens.json")) && { gardens: true }), ...(existsSync(join(folder, "pools.json")) && { pools: true }), ...(existsSync(join(folder, "stairs.json")) && { stairs: true }), ...(solar && { solar: true }), ...(existsSync(join(folder, "power.json")) && { power: true }), ...(existsSync(join(folder, "fences.json")) && { fences: true }), ...(existsSync(join(folder, "footpaths.json")) && { footpaths: true }), ...(existsSync(join(folder, "piers.json")) && { piers: true }), ...(boats.length && { boats: true }), ...(port && { ports: true }), ...(existsSync(join(folder, "furniture.json")) && { furniture: true }), ...(existsSync(join(folder, "signs.json")) && { signs: true }), ...(lights && { clock: lights.zone }) }));
  // The building panel downloads one small piece of what is known, and never the whole file.
  piecesOf(folder).forEach((p, i) => files.set(`about/${i}.json`, JSON.stringify(p)));
  return { files, facts: { landmarks, spots: spots.length, ...(whole && { where: spotsOf(original, place.center, facts) }), ...(touches && { size }) } };
}
