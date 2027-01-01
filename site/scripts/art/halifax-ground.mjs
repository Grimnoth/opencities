// The ground of the Halifax Citadel and of Fort Charlotte on Georges Island, fine enough for their ditches and ramparts.
// The bare ground of the national laser scan has the ditches but leaves out the ramparts, because they stand on vaults and count as buildings. So inside the forts this reads the scan's top layer, and keeps the ground low behind each wall.
//   node site/scripts/art/halifax-ground.mjs places/ca/halifax
// Run it again after "npm run new", and then halifax-citadel.mjs halifax-landmarks.mjs, which stand on it, and halifax-paths.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import city from "../../../packages/opencities/src/builder/cities/ca-halifax.mjs";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { inside, METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { CHARLOTTE, CITADEL, folder, fort, hutAt } from "./halifax-kit.mjs";

const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = json("place.json"), scene = json("scene.json");
const small = (2 * scene.hills.half) / (scene.hills.across - 1) / 8, behind = small * 1.45;
if (small > 2.6) throw new Error(`The finer ground would only have a height every ${small.toFixed(1)} m here. The walls need 2.5 m, so build the place with step: 20 or less.`);
/** Which ground belongs to the ramparts, in meters from each fort's spot. Buildings that stand there are left out: the ground under them is the bare one. */
const BODY = {
  citadel: { at: CITADEL, ring: [[165, -48], [128, -76], [140, -145], [72, -140], [46, -176], [-25, -105], [-80, -118], [-84, -66], [-160, -26], [-176, -6], [-149, 25], [-168, 95], [-108, 92], [-84, 133], [-12, 69], [64, 80], [79, 5]],
    built: [[[-65, 2], [-49, 22], [10, -21], [-8, -44]], [[-73.9, 9.4], [-90.1, -3.2], [-100.5, 10.2], [-84.4, 22.8]], [[43.6, -104], [23, -90], [35.8, -73], [57, -90]]] },
  charlotte: { at: CHARLOTTE, ring: [[2, -80.8], [23, -96], [37, -106], [66.5, -106], [106, -92], [127, -55], [124, -21], [105, 12], [79, 35], [50, 49], [2, 58], [-20, 48], [-45, 20], [-45, 0], [-17, -57.8]],
    built: [[[33, 4], [39, 10], [48, 1], [42, -5]], [[37, -2], [43, -9], [32, -20], [25, -13]], [[0, -11], [5, -6], [11, -15], [6, -19]], [[82, -64], [89, -58], [94, -65], [88, -70]]] },
};
const forts = [];
for (const [id, b] of Object.entries(BODY)) forts.push({ ...b, f: await fort(id) });
/** Two lists of finer squares as one, in the order of the map. Both hold differences from one number to the next. */
export function together(...lists) {
  const sum = (l) => { let s = 0; return l.map((v) => (s += v)); }, change = (l) => l.map((v, i) => v - (i ? l[i - 1] : 0)), across = lists[0].across, all = new Map();
  for (const f of lists) { const up = sum(f.steps); sum(f.squares).forEach((k, i) => all.set(k, up.slice(i * across ** 2, (i + 1) * across ** 2))); }
  const squares = [...all.keys()].sort((a, b) => a - b);
  return { across, squares: change(squares), steps: change(squares.flatMap((k) => all.get(k))) };
}
const kxOf = (lat) => METERS * Math.cos((lat * Math.PI) / 180);
/** Bare ground everywhere else, as when the place was built. */
async function read([lat, lon], half) {
  const plain = await city.finer.read([lat, lon], half);
  return (x, y) => {
    for (const { at, ring, built, f } of forts) {
      const p = [x + (lon - at[1]) * kxOf(at[0]), y + (lat - at[0]) * METERS];
      if (!inside(p, ring)) continue;
      const own = f.walled(p[0], p[1]);
      if (own !== undefined) return own;
      const hut = at === CITADEL ? hutAt(...p) : undefined;
      if (hut !== undefined) return hut;
      if (built.some((r) => inside(p, r))) return under(f, p);
      return f.open(...p);
    }
    return plain(x, y);
  };
}
/** Under a building the scan sees the roof, so there the lower of the two counts. */
const under = (f, p) => Math.min(f.bare(...p), f.top(...p));
for (const q of forts) q.f.walled = q.f.ground(behind);
// The whole hill and the whole island are fine. Fine squares beside ordinary ones looked like facets on the bare slope.
const HILLS = [[...CITADEL, 290], city.finer.spots[1]];
/** The railway's cutting through the South End and the west side, in meters from the middle of the map. It is deep and narrow, so ordinary squares stretch from rim to rim and the tracks rode up to 12 m too high. */
const CUTTING = [[-3222,898],[-2929,-509],[-2900,-591],[-2861,-657],[-2816,-709],[-2764,-754],[-2709,-790],[-2317,-970],[-2214,-991],[-1748,-1045],[-1692,-1060],[-1620,-1095],[-1059,-1512],[-1012,-1566],[-840,-1811],[-749,-1897],[34,-2375],[146,-2430],[263,-2454],[354,-2450],[660,-2373],[826,-2345],[1149,-2261]];
const along = CUTTING.slice(1).flatMap((b, i) => { const a = CUTTING[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40); return Array.from({ length: n }, (_, k) => [center[0] + (a[1] + ((b[1] - a[1]) * k) / n) / METERS, center[1] + (a[0] + ((b[0] - a[0]) * k) / n) / kxOf(center[0]), 38]); });
const { fine, ...plain } = scene.hills;
// Each call starts from the ordinary squares, and the two touch nowhere, so their finer squares simply go together.
const hills = await finerGround(plain, center, HILLS, read, { rough: 0 }), { fine: high, ...rest } = hills, { fine: low, ...both } = await finerGround(rest, center, along, read, { rough: 1.2 });
scene.hills = { ...both, fine: together(high, low) };
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
console.log(`${scene.hills.fine?.squares.length ?? 0} squares of finer ground (before: ${fine?.squares.length ?? 0}), a height every ${small.toFixed(2)} m, low for ${behind.toFixed(1)} m behind each wall. Run halifax-citadel.mjs and halifax-landmarks.mjs next.`);
