// The avenue of poplars at the entrance of the Universidad Austral de Chile in Valdivia, on Avenida Rector Eduardo Morales Miranda.
// node site/scripts/art/valdivia-alameda.mjs places/cl/valdivia
// OpenStreetMap has every tree but calls them only Populus nigra, which the map draws round. Photos show narrow Lombardy poplars, the kind that is planted in rows.
// It also clears the trees that the builder made up beside the avenue, because photos show open lawn there and OpenStreetMap has each real tree.
// Run it again after `npm run new` or anything else that makes trees.bin again. Running it twice changes nothing.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { COLUMN, shapeIn, USUAL, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const folder = process.argv[2];
if (!folder) throw new Error("Usage: node site/scripts/art/valdivia-alameda.mjs places/cl/valdivia");
/** In meters. OpenStreetMap records it for 63 of the 77, and the others stand in the same two rows. */
const TALL = 17;
/** Where each tree stands, from OpenStreetMap, read on December 28, 2026. */
const TREES = [
  [-39.808020, -73.251230], [-39.808156, -73.251282], [-39.808076, -73.251258], [-39.808214, -73.251301], [-39.808279, -73.251329], [-39.808325, -73.251358],
  [-39.808369, -73.251380], [-39.808425, -73.251401], [-39.808473, -73.251430], [-39.808523, -73.251445], [-39.808566, -73.251466], [-39.808612, -73.251491],
  [-39.808664, -73.251517], [-39.808730, -73.251543], [-39.808781, -73.251558], [-39.808836, -73.251582], [-39.808890, -73.251610], [-39.808934, -73.251628],
  [-39.808988, -73.251647], [-39.809031, -73.251674], [-39.809088, -73.251698], [-39.809129, -73.251724], [-39.809194, -73.251745], [-39.809248, -73.251769],
  [-39.809306, -73.251797], [-39.809353, -73.251823], [-39.809410, -73.251838], [-39.809476, -73.251867], [-39.809528, -73.251895], [-39.809592, -73.251924],
  [-39.809635, -73.251950], [-39.809676, -73.251976], [-39.809809, -73.251855], [-39.809759, -73.251835], [-39.809699, -73.251811], [-39.809639, -73.251787],
  [-39.809555, -73.251754], [-39.809486, -73.251726], [-39.809418, -73.251699], [-39.809340, -73.251668], [-39.809269, -73.251639], [-39.809206, -73.251614],
  [-39.809142, -73.251588], [-39.809085, -73.251566], [-39.809004, -73.251533], [-39.808941, -73.251508], [-39.808875, -73.251482], [-39.808805, -73.251454],
  [-39.808734, -73.251426], [-39.808678, -73.251403], [-39.808609, -73.251375], [-39.808549, -73.251351], [-39.808490, -73.251328], [-39.808407, -73.251295],
  [-39.808342, -73.251269], [-39.808272, -73.251241], [-39.808195, -73.251210], [-39.808129, -73.251184], [-39.808060, -73.251156], [-39.807913, -73.251199],
  [-39.807945, -73.251110], [-39.808000, -73.251132], [-39.807952, -73.251204], [-39.807408, -73.250896], [-39.807431, -73.250905], [-39.807454, -73.250914],
  [-39.807477, -73.250923], [-39.807525, -73.250942], [-39.807556, -73.250955], [-39.807582, -73.250965], [-39.807620, -73.250981], [-39.807647, -73.250991],
  [-39.807878, -73.251083], [-39.807838, -73.251068], [-39.807792, -73.251049], [-39.807747, -73.251031], [-39.807697, -73.251011],
];

/** Trees near the avenue that OpenStreetMap has without a kind. They look like the made-up ones, so they are named here to stay. */
const MAPPED = [
  [-39.807236, -73.250764], [-39.806958, -73.250515], [-39.806624, -73.250294], [-39.806106, -73.249378], [-39.809592, -73.251924], [-39.809681, -73.252192],
  [-39.808734, -73.251426], [-39.808566, -73.251466], [-39.809129, -73.251724], [-39.806082, -73.249331],
];
/** How far from the avenue the made-up trees are cleared, in half meters: 30 m. */
const OPEN = 60;

const json = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
const file = join(folder, "trees.bin"), bytes = readFileSync(file), rows = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const p = project(json("place.json").center), { roads } = json("scene.json"), { names, roads: { name } } = json("road-facts.json");

/** The campus streets that the map draws, in half meters, and how far from their middle a trunk stands: 3 m of road and a curb. */
const STREETS = ["Avenida Rector Eduardo Morales Miranda", "Avenida Presidente Carlos Ibáñez del Campo"], CURB = 7.2;
const lines = roads.filter((_, i) => STREETS.includes(names[name[i]]));
if (!lines.length) throw new Error("The avenue isn't on the map. Run `npm run roads -- places/cl/valdivia` first.");
/** The closest spot on those streets, and how far away it is. */
function closest(x, y, among = lines) {
  let best = { away: Infinity, x: 0, y: 0 };
  for (const l of among) for (let i = 1; i + 3 < l.length; i += 2) {
    const [ax, ay, bx, by] = l.slice(i, i + 4), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const q = { x: ax + dx * t, y: ay + dy * t }, away = Math.hypot(q.x - x, q.y - y);
    if (away < best.away) best = { away, ...q };
  }
  return best;
}
/** Moves a spot on the road straight out to the curb. Near a crossing the other street may push it on. */
function curbed(x, y) {
  for (let i = 0; i < 20; i++) {
    const q = closest(x, y);
    if (q.away >= CURB) break;
    const k = (CURB + 0.8) / (q.away || 1);
    [x, y] = [Math.round(q.x + (q.away ? x - q.x : 1) * k), Math.round(q.y + (y - q.y) * k)];
  }
  return [x, y];
}

const before = rows.slice(), poplars = new Set();
for (const [lat, lon] of TREES) {
  const [x, y] = p.to({ lat, lon });
  let at = -1, least = 5; // Half meters, so only the tree itself counts. They stand at least 4 m apart.
  for (let i = 0; i < rows.length; i += 3) { const away = Math.hypot(rows[i] - x, rows[i + 1] - y); if (away < least && !poplars.has(i)) { least = away; at = i; } }
  if (at < 0) throw new Error(`No tree at ${lat}, ${lon}`);
  poplars.add(at);
  rows.set([...curbed(x, y), withShape(TALL * 10, COLUMN)], at);
}
for (let i = 0; i < rows.length; i += 3) if (closest(rows[i], rows[i + 1]).away < CURB) rows.set(curbed(rows[i], rows[i + 1]), i);
const avenue = roads.filter((_, i) => names[name[i]] === STREETS[0]), mapped = MAPPED.map(([lat, lon]) => p.to({ lat, lon })), kept = [];
let changed = 0, others = 0;
for (let i = 0; i < rows.length; i += 3) {
  const [x, y, kind] = rows.subarray(i, i + 3);
  if (shapeIn(kind) === USUAL && closest(x, y, avenue).away < OPEN && !mapped.some(([a, b]) => Math.hypot(a - x, b - y) < 8)) continue;
  kept.push(x, y, kind);
  if (x !== before[i] || y !== before[i + 1] || kind !== before[i + 2]) poplars.has(i) ? changed++ : others++;
}
writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer));
const about = join(folder, "place.json"), text = readFileSync(about, "utf8");
writeFileSync(about, text.replace(/("trees": )\d+/, `$1${kept.length / 3}`));
console.log(`${changed} of ${TREES.length} poplars changed, ${others} other trees moved off the campus streets, and ${(rows.length - kept.length) / 3} made-up trees cleared beside the avenue.`);
