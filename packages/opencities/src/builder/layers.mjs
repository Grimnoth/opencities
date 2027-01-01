// Every layer that a command adds to a finished map, such as its stairs or solar panels, in one list.
// `npm run new` makes them all in this order, `npm run layers` makes those that a place still lacks, and `npm run check` names them. So a layer that isn't in this list is missing in every city that comes later.
//
// `layers.json` in a place's folder notes which version of each layer was made. It is the only trace of a layer that found nothing: a town without stairs has no stairs.json. 0 is a layer that failed.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { postOf } from "../engine/postbox-kinds.mjs";
import { yearsIn } from "./records.mjs";
import { signPlace, signStyle } from "./signs.mjs";
import { systemsIn } from "./stations.mjs";
import { woodsOf } from "./woods.mjs";

/**
 * @typedef {{ extract?: string, ways?: object[], quick?: boolean }} Options `extract` is a downloaded map. `ways` are the streets that `npm run new` has just read. `quick` asks a busy service only once.
 * @typedef {{ id: string, version?: number, file?: string, unnoted?: "made" | "due", fits?: (place: any, folder: string) => unknown, trees?: boolean, inNew?: boolean, run: (folder: string, say: Function, options: Options) => unknown }} Layer
 * `id` is also its command. Raise `version` when every place should be made again, and never for one place.
 * `file` is what it writes. A place from before the notes has the first version if the file is there. A layer without a file says in `unnoted` what such a place has.
 * `fits` says which places can have it. The others are never due, and are again once it says otherwise.
 * `trees` is for a layer that names or plants trees. Once one of them ran, the ones after it run too, because each works on what the last one left. `inNew` means that the map itself has it when `npm run new` gets here.
 */
const city = (place) => place.kind === "city";
/** @type {Layer[]} */
export const LAYERS = [
  { id: "sites", file: "sites.json", run: async (folder, say, { extract }) => (await import("./sites.mjs")).refreshSites(folder, say, extract) },
  { id: "border", file: "border.json", fits: city, run: async (folder, say) => (await import("./border.mjs")).addBorder(folder, say) },
  { id: "street", file: "street.json", run: async (folder, say, o) => (await import("./street.mjs")).addStreet(folder, say, o) },
  { id: "postboxes", file: "postboxes.json", fits: (place) => postOf(place.id), run: async (folder, say, o) => (await import("./postboxes.mjs")).addPostboxes(folder, say, o) },
  { id: "gardens", file: "gardens.json", run: async (folder, say, o) => (await import("./gardens.mjs")).addGardens(folder, say, o) },
  { id: "pools", file: "pools.json", run: async (folder, say, o) => (await import("./pools.mjs")).addPools(folder, say, o) },
  { id: "solar", file: "solar.json", run: async (folder, say, o) => (await import("./solar.mjs")).addSolar(folder, say, o) },
  { id: "stairs", file: "stairs.json", run: async (folder, say) => (await import("./stairs.mjs")).addStairs(folder, say) },
  { id: "fences", file: "fences.json", run: async (folder, say, o) => (await import("./fences.mjs")).addFences(folder, say, o) },
  { id: "power", file: "power.json", run: async (folder, say, o) => (await import("./power.mjs")).addPower(folder, say, o) },
  { id: "footpaths", file: "footpaths.json", fits: city, run: async (folder, say) => (await import("./footpaths.mjs")).addFootpaths(folder, say) },
  { id: "piers", file: "piers.json", run: async (folder, say, o) => (await import("./piers.mjs")).addPiers(folder, say, o) },
  { id: "ports", file: "ports.json", run: async (folder, say, o) => (await import("./ports.mjs")).addPorts(folder, say, o) },
  { id: "road-facts", file: "road-facts.json", fits: city, run: async (folder, say, o) => (await import("./road-facts.mjs")).addRoadFacts(folder, say, o) },
  { id: "lifts", file: "lifts.json", run: async (folder, say, o) => (await import("./lifts.mjs")).addLifts(folder, say, o) },
  { id: "trains", file: "rails.json", run: async (folder, say, o) => (await import("./trains.mjs")).addTrains(folder, say, o) },
  { id: "airports", file: "airports.json", fits: city, run: async (folder, say, o) => (await import("./airports.mjs")).airports(folder, say, o) },
  { id: "furniture", file: "furniture.json", fits: city, run: async (folder, say, { quick }) => (await import("./furniture.mjs")).addFurniture(folder, say, quick) },
  { id: "signs", file: "signs.json", fits: (place, folder) => signStyle(signPlace(folder, place)) || systemsIn(place.id).length, run: async (folder, say, { quick }) => (await import("./signs.mjs")).addSigns(folder, say, quick) },
  { id: "years", file: "years.json", fits: (place) => yearsIn(place.center), run: async (folder, say) => (await import("./years.mjs")).addYears(folder, say) },
  { id: "about", file: "about.json", run: async (folder, say, o) => (await import("./about.mjs")).addAbout(folder, say, o) },
  { id: "sights", file: "sights.json", fits: (place) => place.kind === "park", run: async (folder, say) => (await import("./sights.mjs")).addSights(folder, say) },
  // Trees last. What a survey, the city or the map says comes first, then the trees that a page says a place is known for, and then the plants of its woods or its region.
  { id: "tree-shapes", unnoted: "made", trees: true, inNew: true, run: async (folder, say) => (await import("./tree-shapes.mjs")).addTreeShapes(folder, say) },
  { id: "famous-trees", unnoted: "made", trees: true, fits: (place) => place.famousTrees?.length, run: async (folder, say) => (await import("./famous.mjs")).addFamousTrees(folder, say) },
  { id: "woods", version: 2, unnoted: "made", trees: true, fits: (place) => woodsOf(place), run: async (folder, say) => (await import("./woods.mjs")).plantWoods(folder, say, { needed: false }) },
];

export const NOTED = "layers.json";
const json = (file) => JSON.parse(readFileSync(file, "utf8")), latest = (l) => l.version ?? 1;
const notesOf = (folder) => (existsSync(join(folder, NOTED)) ? json(join(folder, NOTED)) : {});

/** Notes that a place has the newest version of these layers. Kept in the order of the list, one to a line, so two pull requests seldom touch the same line. */
export function noteLayers(folder, ids, layers = LAYERS) {
  const notes = { ...notesOf(folder), ...Object.fromEntries(layers.filter((l) => ids.includes(l.id)).map((l) => [l.id, latest(l)])) }, at = (id) => { const i = layers.findIndex((l) => l.id === id); return i < 0 ? layers.length : i; };
  writeFileSync(join(folder, NOTED), `{\n${Object.keys(notes).sort((a, b) => at(a) - at(b)).map((id) => `  ${JSON.stringify(id)}: ${notes[id]}`).join(",\n")}\n}\n`);
}

/** The layers that `npm run new` would give a place today and that it lacks, or has in an older version. */
export function dueLayers(folder, layers = LAYERS) {
  const place = json(join(folder, "place.json")), notes = notesOf(folder);
  const has = (l) => notes[l.id] ?? ((l.file ? existsSync(join(folder, l.file)) : l.unnoted === "made") ? 1 : 0);
  return layers.filter((l) => has(l) < latest(l) && (!l.fits || l.fits(place, folder)));
}

/** Makes these layers one after another and notes each that worked, also when the map has none of it. One that fails stays due and stops nothing else. Gives the ids that failed. */
export async function makeLayers(folder, wanted, say, options = {}, layers = LAYERS) {
  const place = json(join(folder, "place.json")), failed = [];
  let planted = false;
  for (const l of layers) {
    if (l.fits && !l.fits(place, folder)) continue;
    if (!wanted.includes(l) && !(planted && l.trees)) continue;
    try { await l.run(folder, say, options); noteLayers(folder, [l.id], layers); planted ||= !!l.trees; }
    catch (e) { failed.push(l.id); say(`${l.id} couldn't be made (${String(e.message ?? e).replace(/\s+/g, " ")}). The rest of the map still works. To try again: npm run ${l.id} -- ${folder}`); }
  }
  return failed;
}

/** Notes a layer that somebody made with its own command, such as `npm run stairs`. */
export function noteCommand(folder, id, layers = LAYERS) {
  const l = layers.find((x) => x.id === id);
  if (l && (!l.fits || l.fits(json(join(folder, "place.json")), folder))) noteLayers(folder, [id], layers);
}

/** Everything a new map gets after its buildings, streets, ground and trees are saved. */
export async function layersOfNew(folder, say, options = {}, layers = LAYERS) {
  // A file from the last time says nothing about the map that has just been made, so each layer starts as not made.
  const place = json(join(folder, "place.json")), mine = layers.filter((l) => !l.fits || l.fits(place, folder));
  writeFileSync(join(folder, NOTED), JSON.stringify(Object.fromEntries(mine.map((l) => [l.id, l.inNew ? latest(l) : 0]))));
  return makeLayers(folder, layers.filter((l) => !l.inNew), say, { ...options, quick: true }, layers);
}

/** `npm run layers`: gives places the layers they lack. `only` names some of them, and `list` only says what is due. Gives whether all of it worked. */
export async function fillLayers(folders, say, { only, list, ...options } = {}, layers = LAYERS) {
  const names = only?.split(",").map((s) => s.trim()).filter(Boolean), wrong = names?.filter((n) => !layers.some((l) => l.id === n));
  if (wrong?.length) throw new Error(`There is no layer called ${wrong.join(", ")}. These are: ${layers.map((l) => l.id).join(", ")}`);
  let ok = true;
  for (const folder of folders) {
    const due = dueLayers(folder, layers).filter((l) => !names || names.includes(l.id));
    say(due.length ? `${folder} ${list ? "lacks" : "gets"} ${due.map((l) => l.id).join(", ")}.` : `${folder} has every layer${names ? " you asked for" : ""}.`);
    if (list || !due.length) continue;
    const failed = await makeLayers(folder, due, say, options, layers);
    if (failed.length) ok = false;
  }
  return ok;
}

/** What is wrong with a place's notes. */
export function checkLayers(notes, layers = LAYERS) {
  if (!notes || typeof notes !== "object" || Array.isArray(notes)) return ["must name layers and their versions. Run \"npm run layers\" again"];
  return Object.entries(notes).filter(([id, n]) => { const l = layers.find((x) => x.id === id); return !Number.isInteger(n) || n < 0 || (l && n > latest(l)); }).map(([id]) => `"${id}" has a version that doesn't exist. This file is made by a command, so take the line out and run "npm run layers"`);
}
