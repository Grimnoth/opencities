// Gathers the Christmas lights of a place into its christmas.json, from the strings that its landmark scripts wrote.
//   node site/scripts/art/christmas.mjs places/us/salt-lake-city plan.json
// plan.json holds { by, sources, notes, center, trees, hang: [{ at: [lat, lon], file: "OUT.glb.strings.json" }] }.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [folder, plan] = process.argv.slice(2);
if (!plan) throw new Error("Say which place and which plan: node site/scripts/art/christmas.mjs places/us/salt-lake-city plan.json");
const { hang = [], ...rest } = JSON.parse(readFileSync(plan, "utf8")), strings = hang.flatMap(({ at: [lat, lon], file }) => JSON.parse(readFileSync(file, "utf8")).map(({ points, kind, every }) => ({ kind, every, line: points.map(([x, y, up]) => [+(lat + y / 111320).toFixed(6), +(lon + x / (111320 * Math.cos((lat * Math.PI) / 180))).toFixed(6), +Math.max(0, up).toFixed(2)]) })));
const text = JSON.stringify({ ...rest, strings });
writeFileSync(join(folder, "christmas.json"), text.replaceAll('{"kind"', '\n{"kind"') + "\n");
console.log(`${folder}/christmas.json: ${strings.length} strings and ${(rest.trees ?? []).length} tall trees, ${Math.round(text.length / 1024)} KB.`);
