// The streets of a place as the open map gives them. Its roads and what is known about them come from the same question,
// asked in the same words, so whichever command runs second finds the answer already on disk.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { knownBridges } from "./bridges.mjs";
import { copenhagenWays, crossings } from "./copenhagen-streets.mjs";
import { readExtract } from "./extract.mjs";
import { project } from "./geo.mjs";
import { isOpen, roadsOver } from "./models.mjs";
import { overpass, RECENT } from "./net.mjs";
import { ROADS } from "./roads.mjs";
import { asAccess, NAMED, namedStreets } from "./ways.mjs";

/** Reads roads from a downloaded map file instead of asking the free service. */
export const roadsIn = (file) => async (query, filter, box) => readExtract(file, [[filter].flat()], box)[0];

/** The streets that a map draws. A path that stands for a bridge closed to cars isn't one, and is marked as `loose`. */
export const drawnOf = (ways, known, p) => ways.filter((w) => ROADS[w.tags?.highway] && !w.tags.loose && isOpen(w, known, p) && w.tags.area !== "yes");

/** Reads the streets around a place, and gives what else a command needs to work with them. `ask` puts another question about the same area. `found` are ways that were read before, so nothing is asked. */
export async function readStreets(folder, { center, reach, access }, read = (q) => overpass(q, { maxAge: RECENT }), found) {
  const p = project(center), k = reach * 2.2, a = p.from([-k, -k]), b = p.from([k, k]), box = [a.lat, a.lon, b.lat, b.lon];
  const kept = (kind) => { const from = join(folder, kind); return existsSync(from) ? readdirSync(from).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(from, f), "utf8"))) : []; };
  const models = kept("models"), known = knownBridges([...kept("bridges"), ...roadsOver(models)], p);
  const ask = (filter) => read(`[out:json][timeout:180][maxsize:1000000000];(${[filter].flat().map((f) => `${f}(${box.map((n) => n.toFixed(5)).join(",")});`).join("")});out body geom;`, filter, box);
  if (!found) {
    // Read here, because the list of cities itself needs this file.
    const { drawsPaths, measuredPaths, serviceStreetsIn, surfacePassages } = await import("./records.mjs"), paths = drawsPaths(center), filter = `way["highway"~"^(${Object.keys(ROADS).filter((k) => k !== "access").join("|")})$"]`;
    const { bridgesIn, CLOSED } = await import("./scene.mjs"), answer = await ask([filter, ...(paths ? crossings : CLOSED)]);
    // As in a full build, a measured bridge becomes a footpath with a surface of its own. Added afterwards, it would stay out of sight.
    if (paths) measuredPaths(center, answer);
    const streets = paths ? copenhagenWays(answer) : bridgesIn(answer, "city", p);
    surfacePassages(center, streets);
    if (!paths) measuredPaths(center, streets);
    const named = serviceStreetsIn(center);
    if (named && !access) streets.push(...namedStreets(await ask(NAMED), named));
    // The longer private roads of a place that asks for them, such as those of a port or a hospital.
    found = access ? [...streets, ...asAccess(await ask('way["highway"="service"][!"service"][!"tunnel"]'), streets)] : streets;
  }
  // A walking street that `street.json` paves is no street for cars, also among ways that were read before. It stays in the list as `walked`, so the roads that cross it keep their heights. Any other city keeps its list as it is.
  const { pavesWalks, pavedWalkIn } = await import("./records.mjs");
  if (pavesWalks(center)) { const walked = pavedWalkIn(center, known, p), { asWalked } = await import("./paved.mjs"); found = found.map((w) => (walked(w) ? asWalked(w) : w)); }
  return { p, known, models, ask, found };
}
