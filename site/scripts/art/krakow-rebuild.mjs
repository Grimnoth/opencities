// Builds Kraków again from the open map, then puts back what the builder doesn't keep: the ground cut open below Wawel, on Kurlandzki Boulevard and on two mounds, light lawns, and the names and heights of houses that stand in one model.
// The middle lies 2.4 km east of the Main Square, so the map reaches Nowa Huta. "photoSpots" in place.json keep every house round the old city and on plac Centralny.
//   node site/scripts/art/krakow-rebuild.mjs .cache/Cracow.osm.pbf
// After a change of the middle or the ground heights, also run krakow-models.mjs, and then this once more.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const W = "places/pl/krakow/", run = (...args) => execFileSync("node", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1e8 }).trim();
const read = (f) => JSON.parse(readFileSync(`${W}${f}`, "utf8")), before = read("facts.json"), { pits } = read("place.json");
console.log(run("packages/opencities/bin/opencities.mjs", "new", "Kraków", "--at", "50.06195, 19.96997", "--reach", "7492", ...(process.argv[2] ? ["--extract", process.argv[2]] : [])));
const text = readFileSync(`${W}place.json`, "utf8");
writeFileSync(`${W}place.json`, text.replace(/ {2}"sources": \[/, `  "pits": ${JSON.stringify(pits)},\n  "sources": [`));
console.log(run("site/scripts/art/kosciuszko-mound.mjs", "--ground"));
console.log(run("site/scripts/art/wanda-mound.mjs", "--ground"));
console.log(run("site/scripts/art/krakus-mound.mjs", "--ground"));
console.log(run("site/scripts/art/kurlandzki-ground.mjs"));
console.log(run("site/scripts/art/krakow-light.mjs"));
if (process.argv[2]) console.log(run("site/scripts/art/krakow-green.mjs", process.argv[2]));

const facts = read("facts.json"), rows = new Set(readdirSync(`${W}models`).map((f) => read(`models/${f}`)).filter((m) => m.houses).map((m) => m.building));
for (const [id, old] of Object.entries(before)) {
  if (!facts[id]) continue;
  if (rows.has(id) && old.name) facts[id].name = old.name;
  if (old.height && !facts[id].height) facts[id].height = old.height;
}
writeFileSync(`${W}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
