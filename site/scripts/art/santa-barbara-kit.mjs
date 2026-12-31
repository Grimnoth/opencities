// What the drawings of the waterfront and the Arlington Theatre in Santa Barbara share: a frame in meters, halls cut from a roof's profile, and a way to put a model on the map.
// Heights are in meters above the sea (NAVD 88), as in the USGS laser scan of 2018.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { drawing } from "./santa-cruz-kit.mjs";
import { glb } from "./tools.mjs";

export { drawing, frame } from "./santa-cruz-kit.mjs";
export const folder = fileURLToPath(new URL("../../../places/us/santa-barbara/", import.meta.url)), KY = 111320;
export const json = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8"));

/** Meters east and north of a spot, and back. */
export function around(home) {
  const kx = KY * Math.cos((home[0] * Math.PI) / 180), round = (v) => Math.round(v * 1e6) / 1e6;
  return { latlon: ([e, n]) => [round(home[0] + n / KY), round(home[1] + e / kx)], halves: ([e, n]) => project(json("place.json").center).to({ lat: home[0] + n / KY, lon: home[1] + e / kx }) };
}
/** The map's own zero, in meters above the sea. */
export const low = () => json("scene.json").hills?.low ?? 0;
/** The map's ground at a spot, in meters above the sea. */
export const groundAt = ([lat, lon]) => groundFrom(json("scene.json").hills)(project(json("place.json").center).to({ lat, lon })) + low();

/** A building with one roof profile all along u: [v, height] points from its right side to its left one. The roof reaches a little over the walls. */
export function hall(d, f, u0, u1, line, z0, { wall, roof, trim = roof, over = 0.35, gable = wall }) {
  const p = (u, [v, z]) => [...f(u, v), z], [first, last] = [line[0], line.at(-1)];
  d.quad(wall, p(u0, [first[0], z0]), p(u1, [first[0], z0]), p(u1, first), p(u0, first));
  d.quad(wall, p(u1, [last[0], z0]), p(u0, [last[0], z0]), p(u0, last), p(u1, last));
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    d.quad(gable, p(u1, [a[0], z0]), p(u1, [b[0], z0]), p(u1, b), p(u1, a));
    d.quad(gable, p(u0, [b[0], z0]), p(u0, [a[0], z0]), p(u0, a), p(u0, b));
  }
  const out = (a, b) => { const k = over / Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] - (b[0] - a[0]) * k, a[1] - (b[1] - a[1]) * k]; };
  const top = [out(line[0], line[1]), ...line.slice(1, -1), out(line.at(-1), line.at(-2))].map(([v, z]) => [v, z + 0.06]);
  for (let i = 0; i + 1 < top.length; i++) {
    const [a, b] = [top[i], top[i + 1]];
    d.sheet(roof, p(u0 - over, a), p(u1 + over, a), p(u1 + over, b), p(u0 - over, b), trim);
    if (over) for (const u of [u0 - over, u1 + over]) d.rod(trim, p(u, [a[0], a[1] - 0.08]), p(u, [b[0], b[1] - 0.08]), 0.1, 0.2);
  }
  if (over) for (const e of [top[0], top.at(-1)]) d.rod(trim, p(u0 - over, [e[0], e[1] - 0.08]), p(u1 + over, [e[0], e[1] - 0.08]), 0.1, 0.2);
}

/** Puts a model on the map from three drawings: `make("near")`, `"phone"` and `"far"`. `spot` is its place in meters from `home`, and `zero` the height above the sea that stands on the map's ground. With GLB=folder it only saves the drawings there, to look at them. */
export async function put(id, { home, spot, zero, make, ...o }) {
  const save = (how) => glb({ sets: new Map([...make(how).s.sets].map(([m, l]) => [m, l.map((v, i) => v - [spot[0], zero, -spot[1]][i % 3])])) });
  if (process.env.GLB) { for (const how of ["near", "phone", "far"]) { const file = save(how); writeFileSync(join(process.env.GLB, `${id}-${how}.glb`), file); console.log(id, how, `${Math.round(file.length / 1024)} KB, ${make(how).count()} triangles`); } return; }
  const tmp = mkdtempSync(join(tmpdir(), "santa-barbara-"));
  try {
    const file = (how) => { const f = join(tmp, `${how}.glb`); writeFileSync(f, save(how)); return f; };
    await addLandmark(folder, file("near"), { id, at: around(home).latlon(spot), by: "gdilla", license: "ODbL-1.0", credit: "© OpenStreetMap contributors", plain: file("far"), ...o }, console.log);
    const { soup, ...pictures } = await readGlb(readFileSync(file("phone"))), { small } = await packNear(soup, pictures);
    writeFileSync(`${folder}near/${id}-small.bin`, small);
    console.log(`On a phone it is ${Math.round(small.length / 1024)} KB.`);
  } finally { rmSync(tmp, { recursive: true }); }
}
