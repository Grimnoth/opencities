// Reads where Newcastle's and Gateshead's old buildings stand, for `npm run new` to paint. Usage, from the main folder: node site/scripts/art/newcastle-listed.mjs
// The points and names are Historic England's open list (OGL-UK-3.0). It doesn't say what a building is made of, so the material is estimated: sandstone for churches and for the streets that Grainger, Dobson and their time built in the center, brick for the rest.
import { writeFileSync } from "node:fs";

const SERVICE = "https://services-eu1.arcgis.com/ZOdPfBS3aqqDYPUQ/arcgis/rest/services/National_Heritage_List_for_England_NHLE_v02_VIEW/FeatureServer/0/query", OUT = "packages/opencities/src/builder/cities/gb-newcastle-and-gateshead-listed.json";
const ask = new URLSearchParams({ where: "1=1", geometry: "-1.70,54.905,-1.515,55.012", geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326", outFields: "Name", f: "json", resultRecordCount: "2000" });
const { features } = await (await fetch(`${SERVICE}?${ask}`)).json();
/** What isn't a building. */
const NOT = /\b(tomb|statue|gates?|gateway|piers?|walls?|fountain|markers?|mile(stone|post)|stone in|boundary|bridge|viaduct|monument|kiosk|railings|steps|stairs|bandstand|shelter|war memorial|cross|drops|dike|lamp|bollards?|posts|well|trough|arch|sundial|urn|terrace wall)\b/i;
/** Streets in the center that are brick or plaster, though the streets around them are stone. */
const BRICK = /westgate road|low friar|charlotte square|fenkle|higham place|summerhill|broad chare|clavering|hanover|warehouse|cross street|thomas' (street|crescent|square)|close\b|sandhill|quayside|trinity house|claremont|bessie|holy jesus|keelmen/i;
const STONE = /church|chapel|cathedral|leazes (terrace|crescent)|bank\b|town hall|municipal|moot hall|guildhall|theatre royal|museum/i, CENTER = [54.9675, -1.6225, 54.9768, -1.607];
const buildings = features.flatMap(({ attributes: { Name = "" }, geometry }) => {
  const name = (Name ?? "").trim(), [lon, lat] = geometry.points?.[0] ?? [geometry.x, geometry.y], center = lat > CENTER[0] && lat < CENTER[2] && lon > CENTER[1] && lon < CENTER[3];
  if (NOT.test(name.replace(/\bnew bridge street|high bridge|barras bridge|,? walls?(, | and )?.*$/gi, ""))) return [];
  return [[+lat.toFixed(5), +lon.toFixed(5), STONE.test(name) || (center && !BRICK.test(name)) ? "stone" : "brick"]];
}).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const source = "National Heritage List for England, Historic England, OGL-UK-3.0, read on 27 December 2026. Kinds: stone and brick. Grouped by site/scripts/art/newcastle-listed.mjs from names and places, not from the entries themselves.";
writeFileSync(OUT, `{ "source": ${JSON.stringify(source)},\n"buildings": [\n${buildings.map((b) => JSON.stringify(b)).join(",\n")}\n] }\n`);
console.log(`${buildings.length} buildings, ${buildings.filter((b) => b[2] === "stone").length} of them stone.`);
