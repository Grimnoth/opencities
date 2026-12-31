// Fort Louis on its hill above Marigot: finer ground for its terraces, its stone walls, the gate, and the ruins at the top.
// The lines are traced from IGN's aerial photos of 2018 and 2024 (BD ORTHO), and the ground and most of the tops are IGN's own heights (RGE ALTI and MNS). All of them are open, under the Licence Ouverte 2.0.
// A wall this thin is lost in those heights where it stands alone. So how the ruins' tops step up and down is from two openly licensed photos: https://commons.wikimedia.org/wiki/File:Fort_Louis_(16119330997).jpg and https://commons.wikimedia.org/wiki/File:Saint_Martin_Fort_Louis_2010.jpg
//   node site/scripts/art/saint-martin-fort-louis.mjs places/mf/saint-martin
// Run it again after the place is built again, because a build leaves out the finer ground.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const { cos, hypot, min, max, round, PI } = Math, folder = process.argv[2];
if (!folder) throw new Error("Say which place: node site/scripts/art/saint-martin-fort-louis.mjs places/mf/saint-martin");

/** The middle of the powder house, from which everything here is measured in meters east and north. */
const AT = [18.0707839, -63.0852264], KX = METERS * cos((AT[0] * PI) / 180), REACH = 75;
/** Each wall's outer face from left to right as seen from inside, with the height of its top above the sea. Heights in the survey are evened out over about a meter, so 0.3 m is added to them. In the northwest the wall has fallen, and between the last two is the way in. */
const WALLS = [
  [[-52.3, -7.5, 53.5], [-52, -4.3, 53.5], [-49.5, -2, 53.8], [-47, 0.3, 55], [-48.6, 4.5, 57.1], [-49.4, 8.5, 57], [-48.4, 11.8, 57], [-45.7, 14.1, 56.9], [-42, 15.1, 56.9], [-39.5, 15.3, 56.6], [-37, 15.5, 56.5]],
  [[-23.7, 25.8, 54.9], [-20.3, 24.1, 54.9], [-16.8, 22.4, 54.9], [-13.4, 20.7, 54.6], [-10.7, 19.6, 54.3], [-8, 18.5, 53.8], [-4.7, 17.1, 53.8], [-1.4, 15.8, 54], [0.6, 14.2, 55.1], [2.6, 12.5, 56], [4.6, 9.8, 58.4]],
  [[4.6, 9.8, 58.9], [6.6, 11.8, 58.9], [8.6, 13.8, 58.8], [11.6, 10.7, 58.7], [14.6, 7.5, 58.6], [17.3, 5, 58.2], [19.9, 2.5, 57.8], [21.2, -1.5, 57.7], [20.9, -5.5, 57.7], [19.6, -7.2, 58], [17.1, -7.8, 58.7], [14.6, -8.5, 59], [11.6, -9.8, 59.1], [8.6, -11.2, 59.3], [5.6, -12.8, 59.4], [2.6, -14.5, 59.4], [-0.3, -15.7, 59.3], [-3.1, -16.9, 59.2], [-3.3, -20.5, 58.8], [-6.7, -21.7, 58.8], [-10, -23, 58.8], [-13.4, -24.2, 59], [-15.7, -21.9, 58.8]],
  [[-16, -27.9, 54.9], [-18.9, -26.2, 55], [-21.8, -24.6, 55.1], [-24.7, -22.9, 55.1], [-28.4, -21, 55], [-32, -19.2, 55], [-34.7, -21.9, 55]],
];
/** The wall and the low battery on the southwest side, and the end of the wall beside the gate. Each goes on from one of the walls above. The ground runs up to them as it is. */
const MORE = [
  [[-34.7, -21.9, 55], [-36.7, -20.5, 55.3], [-39.2, -16.4, 55.5], [-40.5, -14.3, 55.5], [-41.8, -12.2, 55.2]],
  [[-49.2, -11.9, 53.5], [-51.2, -10, 53.7], [-52.3, -7.5, 53.5]],
  [[-15.7, -21.9, 58.8], [-18, -20.1, 58.7], [-20, -18.7, 58.3]],
];
/** All of them as they are drawn, in one piece where two meet. */
const DRAWN = [[...MORE[1], ...WALLS[0].slice(1)], WALLS[1], [...WALLS[2], ...MORE[2].slice(1)], [...WALLS[3], ...MORE[0].slice(1)]];
/** The same walls on the map, which people on foot would see a second time. After a change here, run npm run fences. */
const MAPPED = ["w308280898", "w308280900", "w308280901", "w308280905", "w688837632"];
/** What still stands of the house at the top: one wall with a tall end, and past the old doorway a corner that is the highest spot of the fort. A step in the top is two spots close together. */
const RUINS = [
  [[-4, -3.4, 62.8], [-4.6, -2.6, 62.8], [-4.7, -2.5, 62.2], [-5.1, -2, 61.8], [-5.7, -1.2, 61.6], [-6.3, -0.4, 61.4], [-6.8, 0.2, 61.5], [-7.3, 0.9, 61], [-7.6, 1.3, 60.5], [-7.9, 1.7, 59.9]],
  [[-9.6, -11.8, 60.6], [-10.1, -11.2, 61.2], [-10.6, -10.6, 61.7], [-11.1, -10, 62.2], [-11.4, -9.6, 62.4], [-11.45, -9.55, 63.1], [-12, -8.9, 63.1], [-11.2, -8.2, 63.1], [-11.15, -8.15, 62.4], [-9.4, -6.7, 62.3], [-9.35, -6.65, 62.9], [-7, -4.7, 62.9], [-6.7, -4.4, 62.6]],
];
/** The square stone pillars: two at the gate, and one at the end of the southwest wall. East, north, half a side, and the top above the sea, which is estimated from the photos and the shadows. */
const PILLARS = [[-24, -22.4, 0.5, 57.2], [-20.9, -18.2, 0.5, 57.2], [-41.9, -12.1, 0.7, 56]];
/** The ground stays low for this far behind each outer face, so it can't stick out through the stones. */
const BEHIND = 2.2, THICK = 1, STONE = "stone #a3967e", TOP = "stone #b3a78f";

/** Bare ground at 1 m around a spot, by meters east and north of it. */
async function read([lat, lon], half) {
  const kx = METERS * cos((lat * PI) / 180), n = Math.ceil(half) * 2, dy = n / 2 / METERS, dx = n / 2 / kx;
  const r = await fetch(`https://data.geopf.fr/wms-r/wms?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES", STYLES: "", CRS: "EPSG:4326", BBOX: [lat - dy, lon - dx, lat + dy, lon + dx].join(","), WIDTH: n, HEIGHT: n, FORMAT: "image/x-bil;bits=32" })}`);
  const b = Buffer.from(await r.arrayBuffer());
  if (b.length !== n * n * 4) throw new Error(`IGN's heights couldn't be read: ${r.status}`);
  const up = (c, d) => (c < 0 || d < 0 || c >= n || d >= n ? undefined : b.readFloatLE((d * n + c) * 4)), plain = (x, y) => { const v = up(Math.floor(x + n / 2), Math.floor(n / 2 - y)); return v > -50 && v < 500 ? v : undefined; };
  const east = (lon - AT[1]) * KX, north = (lat - AT[0]) * METERS;
  // The ground keeps the outer height until it is under the wall, so the slope between two heights can't cover the stones.
  return (x, y) => { const w = nearest(x + east, y + north); return w && w.out > -BEHIND && w.out < 1.2 ? plain(w.at[0] + w.normal[0] * 1.6 - east, w.at[1] + w.normal[1] * 1.6 - north) : plain(x, y); };
}
/** The closest spot on a wall's outer face, and how far outside of it a point lies. Undefined past a wall's ends. */
function nearest(e, n) {
  let best;
  for (const w of WALLS) for (let i = 1; i < w.length; i++) {
    const [a, b] = [w[i - 1], w[i]], l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = (e - a[0]) * u[0] + (n - a[1]) * u[1];
    if (t < 0 || t > l) continue;
    const normal = [-u[1], u[0]], out = (e - a[0]) * normal[0] + (n - a[1]) * normal[1];
    if (!best || Math.abs(out) < Math.abs(best.out)) best = { out, normal, at: [a[0] + u[0] * t, a[1] + u[1] * t] };
  }
  return best;
}

const json = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = json("place.json"), scene = json("scene.json");
// The ground first, and the walls on it. The map counts in half meters.
if (!scene.hills.fine) {
  scene.hills = await finerGround(scene.hills, center, [[AT[0] + 1 / METERS, AT[1] - 16 / KX, REACH]], read);
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  console.log(`${scene.hills.fine?.squares.length ?? 0} squares of finer ground`);
}
const kx = METERS * cos((center[0] * PI) / 180), all = groundFrom(scene.hills), ground = (e, n) => all([(AT[1] + e / KX - center[1]) * kx * 2, (AT[0] + n / METERS - center[0]) * METERS * 2]), zero = ground(0, 0), k = shape();
for (const w of [...DRAWN, ...RUINS]) {
  // The inner face, a wall's thickness behind the outer one, with even corners.
  const inner = w.map((p, i) => { const side = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, a = side(w[max(0, i - 1)], w[max(1, i)]), b = side(w[min(w.length - 2, i)], w[min(w.length - 1, i + 1)]), s = [a[0] + b[0], a[1] + b[1]], f = (THICK * 2) / max(1.2, s[0] ** 2 + s[1] ** 2); return [p[0] + s[0] * f, p[1] + s[1] * f]; });
  const at = ([e, n], up) => [e, up - zero, -n], low = (p, q) => min(ground(...p), ground(...q)) - 1.2;
  for (let i = 1; i < w.length; i++) {
    const [a, b, c, d] = [w[i - 1], w[i], inner[i], inner[i - 1]], fa = low(a, d), fb = low(b, c);
    k.quad(STONE, at(b, fb), at(a, fa), at(a, a[2]), at(b, b[2]));
    k.quad(STONE, at(d, fa), at(c, fb), at(c, b[2]), at(d, a[2]));
    k.quad(TOP, at(a, a[2]), at(d, a[2]), at(c, b[2]), at(b, b[2]));
  }
  for (const [i, turn] of [[0, 1], [w.length - 1, 0]]) { const a = w[i], d = inner[i], f = low(a, d), q = [at(a, f), at(d, f), at(d, a[2]), at(a, a[2])]; k.quad(STONE, ...(turn ? q : q.reverse())); }
}
for (const [e, n, half, top] of PILLARS) {
  const at = (x, y, up) => [e + x * half, up - zero, -(n + y * half)], foot = min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ground(e + x * half, n + y * half))) - 1.2, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corners.forEach((a, i) => { const b = corners[(i + 1) % 4]; k.quad(STONE, at(...a, foot), at(...b, foot), at(...b, top), at(...a, top)); });
  k.quad(TOP, ...corners.map((c) => at(...c, top)));
}
const dir = mkdtempSync(join(tmpdir(), "fort-")), path = join(dir, "fort.glb");
writeFileSync(path, glb(k));
await addLandmark(folder, path, {
  building: "n542412470", name: "Fort Louis", by: "demetree", at: AT, open: true, terrainFit: true, source: "https://geoservices.ign.fr/bdortho", license: "ODbL-1.0", credit: "IGN, BD ORTHO 2018 and 2024, edited by OpenCities",
  notes: "The stone walls, the pillars of the gate, and what still stands of the house at the top. Their lines were traced from IGN's open aerial photos of 2018 and 2024. The tops of the outer walls were read from IGN's surface heights, raised by an estimated 0.3 m, because those are evened out. How the ruins' tops step up and down is from openly licensed photos, and the pillars' heights are estimated from the photos and their shadows. The walls' thickness of 1 m and their color are estimated too. The flag, its base and the cannons aren't drawn. In the northwest the wall has fallen.",
}, console.log);
saveModel(folder, { ...json("models/fort-louis.json"), fences: MAPPED });
rmSync(dir, { recursive: true });
