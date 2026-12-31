// The bus station in Albi, on the Place Jean-Jaurès: a platform with a sawtooth edge, its slanted bays, two shelters and two coaches.
//   BY=your-github-username node site/scripts/art/albi-bus-station.mjs FOLDER
// Everything is placed from IGN's aerial photo, and heights come from IGN's laser scan, LiDAR HD (both Licence Ouverte 2.0). The coaches stand where that photo shows them.
// No open photo from the street was found, so the signs, and the sides of the shelters and coaches, are estimated.
import fs from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { masonry, sides } from "./masonry.mjs";

const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the model, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/albi", import.meta.url).pathname, json = (f) => JSON.parse(fs.readFileSync(`${PLACE}/${f}.json`, "utf8")), { center } = json("place"), K = 111320, kx = K * Math.cos((center[0] * Math.PI) / 180);
const AT = [43.92486, 2.14722], ground = groundFrom(json("scene").hills), map = (x, y) => ground([((AT[1] - center[1]) * kx + x) * 2, ((AT[0] - center[0]) * K + y) * 2]), FOOT = map(0, 0), g = (x, y) => map(x, y) - FOOT;
const k = masonry(), { s } = k, ASPHALT = "dull #55585c", PAVE = "stone #b8b1a4", KERB = "stone #cfcac0", LINE = "paint #ebe9e2", STEEL = "metal #6f767c", GLASS = "glass #7d95a3", BLUE = "paint #3f6fa5", GREY = "metal #7e8c96", SIGN = "paint #2f5f9c", TIRE = "dull #1f2022";
/** Spots are read as pixels of a photo that shows 110 m in 1000 pixels, around AT. */
const spot = ([px, py]) => [(px - 500) / 9.09, (500 - py) / 9.09];
/** A flat shape laid over the map's ground, cut into small squares so it follows the slope. */
function lay(m, pixels, up) {
  const cut = (p, axis, at, keep) => p.flatMap((a, i) => { const b = p[(i + 1) % p.length], x = (a[axis] - at) * keep, y = (b[axis] - at) * keep, t = x / (x - y), out = x >= 0 ? [a] : []; if (x * y < 0) out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); return out; });
  const plan = pixels.map(spot), flat = plan.map((p) => new Vector2(...p)), D = 3;
  for (const t of ShapeUtils.triangulateShape(flat, [])) {
    const tri = t.map((i) => plan[i]), lo = [0, 1].map((a) => Math.floor(Math.min(...tri.map((p) => p[a])) / D)), hi = [0, 1].map((a) => Math.ceil(Math.max(...tri.map((p) => p[a])) / D));
    for (let i = lo[0]; i < hi[0]; i++) for (let j = lo[1]; j < hi[1]; j++) {
      const c = cut(cut(cut(cut(tri, 0, i * D, 1), 0, (i + 1) * D, -1), 1, j * D, 1), 1, (j + 1) * D, -1);
      for (let n = 1; n + 1 < c.length; n++) { const q = [c[0], c[n], c[n + 1]], area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (Math.abs(area) < 1e-4) continue; s.tri(m, ...(area > 0 ? q : [q[0], q[2], q[1]]).map(([x, y]) => [x, g(x, y) + up, -y])); }
    }
  }
}
const strip = (m, a, b, wide, up) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * wide * 4.545, ((b[0] - a[0]) / l) * wide * 4.545]; lay(m, [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], up); };
const TIPS = [[445, 632], [462, 594], [480, 556], [497, 517], [513, 476], [530, 438], [548, 405], [572, 362]], TEETH = TIPS.flatMap(([x, y]) => [[x + 4, y + 29], [x, y]]), NORTH = [[598, 352], [598, 306], [568, 305], [530, 240]];
const EDGE = [[395, 690], ...TEETH, ...NORTH], PLATFORM = [...EDGE, [612, 235], [612, 780], [600, 790], [475, 842], [370, 830], [345, 780], [350, 705]];
lay(ASPHALT, [[335, 700], ...EDGE, [510, 240]], 0.07); lay(PAVE, PLATFORM, 0.2);
PLATFORM.forEach((a, i) => { const b = PLATFORM[(i + 1) % PLATFORM.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 27); strip(KERB, a, b, 0.3, 0.21); for (let j = 0; j < n; j++) { const [p, q] = [j, j + 1].map((t) => spot([a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n])), v = [[...p, -0.5], [...q, -0.5], [...q, 0.21], [...p, 0.21]].map(([x, y, z]) => [x, g(x, y) + z, -y]); s.quad(KERB, ...v); s.quad(KERB, ...v.reverse()); } });
for (const [x, y] of TIPS) {
  strip(LINE, [x, y], [x - 98, y + 23], 0.14, 0.1);
  const [e, n] = spot([x + 12, y + 8]), b = g(e, n) + 0.2; k.square(STEEL, e, n, [[0.05, b], [0.05, b + 2.8]]); const f = sides([[e - 0.3, n - 0.04], [e + 0.3, n - 0.04], [e + 0.3, n + 0.04], [e - 0.3, n + 0.04]]); k.block(SIGN, f[0], -0.32, 0.32, b + 2.1, b + 2.75, -0.08, 0.02); k.block(LINE, f[0], -0.24, 0.24, b + 1.1, b + 1.8, -0.07, 0.01);
}
// The shelters, 2.6 m high in the scan
for (const [m, x0, y0, x1, y1] of [[BLUE, 621, 528, 651, 592], [GREY, 616, 625, 655, 690]]) {
  const [a, c] = [spot([x0, y1]), spot([x1, y0])], plan = [[a[0], a[1]], [c[0], a[1]], [c[0], c[1]], [a[0], c[1]]], b = g((a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
  k.ledge(m, plan, [[-0.05, b + 2.5], [0, b + 2.5], [0, b + 2.68]]); k.lid(m, plan, b + 2.68); k.lid(STEEL, plan, b + 2.5, true); const f = sides(plan);
  for (const i of [1]) { k.row(STEEL, f[i], -f[i].long / 2, f[i].long / 2, 1.75, 0.08, b - 0.5, b + 2.5, -0.35, -0.27); k.block(GLASS, f[i], -f[i].long / 2 + 0.2, f[i].long / 2 - 0.2, b + 0.35, b + 2.2, -0.33, -0.3); k.block("wood #9c7b57", f[i], -f[i].long / 2 + 0.6, f[i].long / 2 - 0.6, b + 0.45, b + 0.52, -1, -0.5); k.row(STEEL, f[i], -f[i].long / 2 + 0.6, f[i].long / 2 - 0.6, 1.6, 0.06, b, b + 0.45, -0.8, -0.7); }
  k.row(STEEL, f[3], -f[3].long / 2 + 0.2, f[3].long / 2 - 0.2, 3, 0.1, b - 0.5, b + 2.5, -0.3, -0.2);
}
// Two coaches, nose to the platform
for (const [paint, back, nose] of [["paint #c8322d", [472, 402], [583, 369]], ["paint #e2ded4", [483, 356], [594, 324]]]) {
  const a = spot(back), b = spot(nose), l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1], t[0]], w = 1.27, at = (u, v) => [a[0] + t[0] * u + n[0] * v, a[1] + t[1] * u + n[1] * v], y = g(...at(l / 2, 0)) + 0.08, f = sides([at(0, -w), at(l, -w), at(l, w), at(0, w)]), plan = [at(0, -w), at(l, -w), at(l, w), at(0, w)];
  for (const [i, q] of f.entries()) { const h = q.long / 2; k.pane(paint, q, -h, h, y + 0.35, y + 3.1, 0); if (i % 2) k.block("glass #20272c", q, -h + 0.12, h - 0.12, y + (i === 1 ? 1.1 : 1.6), y + 2.75, 0, 0.03); else { k.block("glass #20272c", q, -h + 0.5, h - 0.4, y + 1.55, y + 2.6, 0, 0.02); for (const u of [i ? h - 2.6 : -h + 2.6, i ? -h + 2.8 : h - 2.8]) k.slab(TIRE, q, Array.from({ length: 14 }, (_, j) => [u + 0.5 * Math.cos((j / 7) * Math.PI), y + 0.5 + 0.5 * Math.sin((j / 7) * Math.PI)]), -0.25, 0.03); } }
  k.lid(paint, plan, y + 3.1); k.lid(TIRE, plan, y + 0.35, true); const mid = at(l * 0.45, 0); k.square("paint #d8d6cf", ...mid, [[0.8, y + 3.1], [0.7, y + 3.32]], (Math.atan2(t[1], t[0]) * 180) / Math.PI);
}
fs.mkdirSync(folder, { recursive: true }); const file = `${folder}/albi-bus-station.glb`; fs.writeFileSync(file, k.save());
await addLandmark(PLACE, file, { building: "w1005417626", name: "Gare routière", by: BY, at: AT, open: true, terrainFit: true, source: "https://www.openstreetmap.org/way/1005417626", license: "ODbL-1.0", credit: "OpenStreetMap contributors",
  notes: "Drawn in code by site/scripts/art/albi-bus-station.mjs. The platform, the bays, the two shelters and the two coaches are placed from the aerial photo of IGN, and the height of the shelters is measured in its laser scan, LiDAR HD (Licence Ouverte 2.0). The signs, and the sides of the shelters and coaches, are estimated." }, console.log);
