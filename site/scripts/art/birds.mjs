// Packs the bird that every species is made from, for engine/explore/bird-shape.ts, and the measurements of each species.
// The bird is from "3D Bird Reconstruction" (Badger and others, 2020), MIT: https://github.com/marcbadger/avian-mesh
// The measurements are AVONET's (Tobias and others, 2022), CC BY 4.0: https://doi.org/10.6084/m9.figshare.16586228
// node site/scripts/art/birds.mjs /path/to/avian-mesh /path/to/AVONET1_BirdLife.csv
import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier as M } from "meshoptimizer";
import { NAMES } from "../../../packages/opencities/src/engine/explore/bird-names.ts";

/** AVONET counts these as another species, or measured only a close relative. */
const LIKE = { "hooded-crow": ["Corvus corone"], "oriental-magpie": ["Pica pica"], "japanese-tit": ["Parus cinereus", "Parus major"], "red-billed-gull": ["Larus novaehollandiae"] };

const [mesh, table] = process.argv.slice(2);
if (!table) throw new Error("Give the folder of avian-mesh and AVONET's table.");
const engine = new URL("../../../packages/opencities/src/engine/explore/", import.meta.url);
const rest = JSON.parse(readFileSync(`${mesh}/models/bird_eccv.json`, "utf8")), open = JSON.parse(readFileSync(`${mesh}/models/bird_fly_eccv.json`, "utf8"));

// Its joints, by number: 2 the tail, 6 to 8 and 22 to 24 the legs, 10 to 12 and 18 to 20 the wings, 14 to 16 the head.
const PART = { 2: 2, 6: 0, 7: 4, 8: 5, 22: 0, 23: 4, 24: 5, 10: 1, 11: 1, 12: 1, 18: 1, 19: 1, 20: 1, 14: 3, 15: 3, 16: 3 };
const feather = new Set(rest.feather), joint = rest.weights.map((w) => w.indexOf(Math.max(...w)));
// In the air the bird leans forward and lies elsewhere. Bring it back over the standing one, so only its wings and tail differ.
const lean = 0.1842, [cos, sin] = [Math.cos(lean), Math.sin(lean)], spread = open.V.map(([x, y, z]) => { const v = y + 6.68657, w = z - 3.327; return [x, cos * v - sin * w - 4.6893, sin * v + cos * w + 0.43766]; });
// The skin at the shoulder belongs to the body, and so does the skin of the tail.
const part = joint.map((j, i) => (PART[j] === 1 && !feather.has(i) && Math.abs(spread[i][0]) < 3.9 ? 0 : PART[j] === 2 && !feather.has(i) ? 0 : (PART[j] ?? 0)));

await M.ready;
function lighter(faces, share, error) {
  const n = rest.V.length, at = new Float32Array(n * 3), more = new Float32Array(n * 4);
  rest.V.forEach((v, i) => { at.set(v, i * 3); more.set([...spread[i], part[i] * 4], i * 4); });
  const target = Math.round((faces.length / 3) * share) * 3;
  const [kept, off] = M.simplifyWithAttributes(faces, at, 3, more, 4, [0.6, 0.6, 0.6, 0.5], null, target, error, ["Prune"]);
  console.log(`${faces.length / 3} triangles to ${kept.length / 3}, off by ${off.toFixed(4)}`);
  return kept;
}
const all = Uint32Array.from(rest.F.flat());
const pack = (faces) => {
  const ids = [...new Set(faces)], to = new Map(ids.map((v, i) => [v, i]));
  const at = Int16Array.from(ids.flatMap((v) => [...rest.V[v], ...spread[v]].map((c) => Math.round(c * 1000)))), parts = Uint8Array.from(ids.map((v) => part[v])), index = Uint16Array.from(faces, (v) => to.get(v));
  return `{ at: "${Buffer.from(at.buffer).toString("base64")}", parts: "${Buffer.from(parts).toString("base64")}", index: "${Buffer.from(index.buffer).toString("base64")}" }`;
};
const near = lighter(all, 0.3, 0.06), far = lighter(all, 0.06, 0.5);
writeFileSync(new URL("bird-mesh.ts", engine), `// Made by site/scripts/art/birds.mjs from "3D Bird Reconstruction", MIT, (c) 2020 Marc Badger and others (see DATA-LICENSE.md). Never edit it by hand.
/** Thousandths, east, forward and up: each corner with folded and with open wings. Parts: 0 body, 1 wings, 2 tail, 3 head, 4 shins and 5 feet. */
export const NEAR = ${pack(near)};
export const FAR = ${pack(far)};
`);

const [head, ...lines] = readFileSync(table, "utf8").replace(/^﻿/, "").trim().split(/\r?\n/).map((l) => l.split(","));
const columns = ["Beak.Length_Culmen", "Beak.Width", "Beak.Depth", "Tarsus.Length", "Wing.Length", "Kipps.Distance", "Secondary1", "Tail.Length", "Mass"].map((c) => head.indexOf(c)), name = head.indexOf("Species1");
if (columns.includes(-1)) throw new Error("AVONET's columns have changed.");
const bySpecies = new Map(lines.map((l) => [l[name], columns.map((c) => Number(l[c]))])), sizes = {};
for (const [id, names] of Object.entries({ cowbird: ["Molothrus ater"], ...NAMES })) {
  const found = [...names, ...(LIKE[id] ?? [])].map((n) => bySpecies.get(n)).find(Boolean);
  if (!found || found.some((n) => !(n > 0))) { console.log(`AVONET has no full row for ${id} (${names[0]})`); continue; }
  sizes[id] = found;
}
writeFileSync(new URL("bird-sizes.json", engine), `{\n${Object.entries(sizes).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
console.log(`${Object.keys(sizes).length} species measured`);
