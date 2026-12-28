// Draws Elven's landmarks and its chapels as 3D models, with stone blocks and slate, from the sections and openings in elven.json.
//   node site/scripts/art/elven.mjs FOLDER        saves a .glb file for each, and a list of what npm run landmark needs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { applyEdits, flatten } from "../../../packages/opencities/src/engine/data.ts";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { partGeometry } from "../../../packages/opencities/src/engine/parts.ts";
import { glb, shape } from "./tools.mjs";

const folder = process.argv[2];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
mkdirSync(folder, { recursive: true });
const { place, buildings } = JSON.parse(readFileSync(new URL("elven.json", import.meta.url), "utf8"));
const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/${place}/${f}.json`, import.meta.url), "utf8")), { center } = read("place"), { hills } = read("scene"), ground = groundOf(hills);
/** The surface of each color. Everything else is stone blocks. */
const SURFACE = Object.fromEntries(Object.entries({ slate: "#565c64", glass: "#2f3438 #7f949f #5d6c78", concrete: "#85878a #d5d4cc", paint: "#2a2d32 #1f2226 #34373c #17191c #4a4e54 #d9dad6 #e4e6e6 #e9ebea #f0f2f1 #f1f2f2 #a9adb0 #8b9094 #8f2f2c #5a3a28 #4a433c #34332f", metal: "#5b5136 #6f7274 #b9bcbe #c9ccce #9a9da0", stone: "#c9c4b7 #cfcabd #ded9cc #c2bdb0 #c2b8a4 #7b6a5e" }).flatMap(([k, l]) => l.split(" ").map((c) => [c, k])));
const skin = (c) => `${SURFACE[c] ?? "ashlar"} ${c}`, list = [];
for (const { id, name, at, sections, loose, replaces = [], level, notes, sources } of buildings) {
  const { parts } = applyEdits({ buildings: [], parts: [] }, { buildings: { [id]: { id, name, sections } }, businesses: [] }, center), [east, north] = flatten(center)(at), foot = groundFrom(hills)([east, north]), m = shape();
  let lift = null, top = 0;
  parts.forEach((part, k) => {
    const { wall, roofColor = wall, roof, top: high } = sections[k], g = partGeometry([part], () => 0, ground, undefined, parts), { position: p, normal } = g.attributes;
    let most = -1e9;
    for (let i = 0; i < g.index.count; i += 3) {
      const t = [0, 1, 2].map((j) => g.index.getX(i + j)), q = t.map((v) => [p.getX(v) - east / 2, p.getY(v) - foot, p.getZ(v) + north / 2]);
      most = Math.max(most, ...q.map((v) => v[1]));
      m.tri(skin(normal.getY(t[0]) > 0.05 ? roofColor : wall), ...q);
    }
    if (lift === null && !roof) lift = most - high;
    top = Math.max(top, most);
  });
  const spot = ([x, y, z]) => [x, z + (lift ?? 0), -y];
  for (const [c, pts, to] of loose) {
    const [a, b, d] = pts, u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const ring = n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 ? [...pts].reverse() : pts;
    for (let i = 1; i + 1 < ring.length; i++) m.tri(skin(c), spot(ring[0]), spot(ring[i]), spot(ring[i + 1]));
  }
  // Heights measured from the street, not from the average ground: the whole model comes down, and its walls go into the slope.
  if (level) for (const v of m.sets.values()) for (let i = 1; i < v.length; i += 3) { v[i] -= lift; if (v[i] < 0.02 && v[i] > -lift - 0.5) v[i] = -2; }
  const file = `${name.toLowerCase().normalize("NFD").replace(/œ/g, "oe").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.glb`;
  writeFileSync(`${folder}/${file}`, glb(m));
  let n = 0; for (const v of m.sets.values()) n += v.length / 9;
  list.push({ file, id, name, at: at.join(", "), replaces, notes, sources });
  console.log(`${file}: ${n} triangles, ${top.toFixed(1)} m, lift ${(lift ?? 0).toFixed(2)}`);
}
writeFileSync(`${folder}/list.json`, JSON.stringify(list, null, 1));
