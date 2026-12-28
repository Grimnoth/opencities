// The Lekki-Ikoyi Link Bridge in Lagos, drawn in code as a simple shape on purpose, because its design may still be protected by copyright. It has one tower, and a bridge in `bridges/` needs two.
// The tower's height and the number of cables are published (see `notes`). Its line comes from OpenStreetMap. The tower is the project's own plain shape, not the bridge's real one.
// Run with: node site/scripts/art/lagos.mjs places/ng/lagos GITHUB_USERNAME, then: npm run roads -- places/ng/lagos
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const { cos, hypot, PI } = Math, KY = 111320;
// The middle of the straight part, between its two roads, and the tower's distance from its west end, measured on Sentinel-2 images.
const WEST = [6.4496815, 3.4496315], EAST = [6.4502165, 3.455409], KX = KY * cos((WEST[0] * PI) / 180), TOWER = 325;
const TOP = 90, ROAD = 12, WIDE = 20, HALF = 125;
const go = [(EAST[1] - WEST[1]) * KX, (EAST[0] - WEST[0]) * KY], long = hypot(...go), [e, n] = go.map((v) => v / long);
const spot = (s) => [WEST[0] + (n * (TOWER + s)) / KY, WEST[1] + (e * (TOWER + s)) / KX].map((v) => Math.round(v * 1e6) / 1e6);
const gray = "concrete #b3a996", cable = "paint #e4e2dc";

const g = shape();
/** `s` meters from the tower toward the east, `m` across, `h` above the map's zero. The model's zero is the road. */
const p = (s, m, h) => [e * s - n * m, h - ROAD, -(n * s + e * m)];
// The same plain tower and straight cables that `shapeStayed` in builder/bridges.mjs draws for every bridge of the type `stayed`, with one tower instead of two.
const half = WIDE / 2, foot = half + 5, meet = ROAD + (TOP - ROAD) * 0.72, leg = (h) => Math.max(0, (foot * (meet - h)) / (meet - ROAD));
for (const m of [-1, 1]) { g.bar(gray, p(0, m * (foot - 3), -2), p(0, m * foot, ROAD), 3.4); g.bar(gray, p(0, m * foot, ROAD), p(0, 0, meet), 3.4); }
g.bar(gray, p(0, 0, meet - 2), p(0, 0, TOP), 3.8);
g.bar(gray, p(0, -foot, ROAD - 3), p(0, foot, ROAD - 3), 2.4);
// Seven cables on each side of the tower, in two planes: 28 in all.
for (let k = 1; k <= 7; k++) {
  const away = HALF * (0.12 + (0.88 * k) / 7), high = ROAD + (TOP - ROAD) * (0.3 + (0.55 * k) / 7);
  for (const s of [-1, 1]) for (const m of [-1, 1]) g.bar(cable, p(s * away, m * half, ROAD), p(0, m * leg(high), high), 0.32);
}

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const out = mkdtempSync(join(tmpdir(), "lekki-ikoyi-")), file = join(out, "bridge.glb");
try {
  writeFileSync(file, glb(g));
  const model = await addLandmark(folder, file, {
    id: "lekki-ikoyi-link-bridge", name: "Lekki-Ikoyi Link Bridge", building: "w499678924", at: spot(0), by, credit: "OpenStreetMap contributors", source: "https://www.openstreetmap.org/way/499678924", license: "ODbL-1.0",
    road: { height: ROAD, width: 19, ends: [spot(-HALF), spot(HALF)], along: [[-312, 2.5], [-260, 5.5], [-200, 8.8], [-160, 10.8], [-HALF, ROAD], [0, ROAD], [HALF, ROAD], [200, ROAD]].map(([s, h]) => [...spot(s), h]) },
    notes: "A simple shape on purpose, drawn in code by site/scripts/art/lagos.mjs. The 90 m tower and the 28 cables are from https://www.as-p.com/projects/lekki-ikoyi-link-bridge-291, and the line from OpenStreetMap. The tower's spot was measured on Sentinel-2 images. The tower's shape and the cables' spots are the project's own for any cable-stayed bridge, not the real ones. The deck's width, the road's height and the colors are estimated.",
  }, console.log);
  // A shape this simple needs no version for up close.
  delete model.near;
  saveModel(folder, model);
  const at = join(folder, "scene.json");
  writeFileSync(at, JSON.stringify(addToScene(JSON.parse(readFileSync(at, "utf8")), model, JSON.parse(readFileSync(join(folder, "place.json"), "utf8")).center)));
  for (const f of ["", "-small"]) rmSync(join(folder, "near", `${model.id}${f}.bin`));
} finally { rmSync(out, { recursive: true }); }
