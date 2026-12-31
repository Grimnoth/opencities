// Works out how the footbridges of Venice climb, for `footbridges` in packages/opencities/src/builder/cities/it-venice.mjs.
// The paths, and which pieces of them are stairs, come from OpenStreetMap. How high a deck stands comes from the region's survey.
//   node site/scripts/art/venice-bridges.mjs north-east.osm.pbf
import { readFileSync, writeFileSync } from "node:fs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { bridgesIn, venetoBridges, venetoDecks } from "../../../packages/opencities/src/builder/veneto.mjs";

const [, , file] = process.argv, out = new URL("../../../packages/opencities/src/builder/cities/it-venice-bridges.json", import.meta.url);
if (!file) throw new Error("Name the downloaded map file.");
const { center, reach } = JSON.parse(readFileSync(new URL("../../../places/it/venice/place.json", import.meta.url), "utf8")), p = project(center), k = reach * 2, a = p.from([-k, -k]), b = p.from([k, k]), box = [a.lat, a.lon, b.lat, b.lon];
const [ways, areas] = readExtract(file, [['way["highway"~"^(footway|path|pedestrian|cycleway)$"]["bridge"]', 'way["highway"="steps"]'], ['way["man_made"="bridge"]']], box);
// The Rialto Bridge has a model of its own, and its paths are in it-venice.mjs.
const LOT = "LOTTO COMUNE DI VENEZIA", made = bridgesIn(ways.filter((w) => w.tags.name !== "Ponte di Rialto"), areas, await venetoBridges(LOT, box, console.log), p, await venetoDecks(LOT)(box));
writeFileSync(out, `{\n${Object.entries(made.lines).map(([id, l]) => `  ${JSON.stringify(id)}: ${JSON.stringify(l)}`).join(",\n")}\n}\n`);
console.log(`${Object.keys(made.lines).length} paths over ${made.bridges} bridges. The survey has the deck of ${made.measured}. The steepest climbs ${made.steepest.map(([s, id]) => `${s.toFixed(2)} (w${id})`).join(", ")}.`);
