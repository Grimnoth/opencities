// The Rama VIII Bridge in Bangkok, drawn in code. It has one tower, and a bridge in `bridges/` needs two.
// The tower's height, the main span, the deck's width and the number of cables are published (see `notes`). Its line comes from OpenStreetMap. Everything else is estimated from openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/rama-viii.mjs places/th/bangkok GITHUB_USERNAME, then: npm run roads -- places/th/bangkok
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { cos, hypot, max, min, PI } = Math, KY = 111320;
// The middle of the bridge between its two roads: the end of the main span on the east bank, and the last cable on the west.
const EAST = [13.7683302, 100.4983699], WEST = [13.770021, 100.4951372], KX = KY * cos((EAST[0] * PI) / 180);
const SPAN = 300, TOP = 160, ROAD = 12.5, WIDE = 29.2, CABLES = 28;
const go = [(WEST[1] - EAST[1]) * KX, (WEST[0] - EAST[0]) * KY], long = hypot(...go), [e, n] = go.map((v) => v / long);
const spot = (s) => [EAST[0] + (n * s) / KY, EAST[1] + (e * s) / KX].map((v) => Math.round(v * 1e6) / 1e6);
const gray = "concrete #bdb8ad", pale = "concrete #d2cec3", gold = "gold #d0a43c", cable = "paint #d8b24c";

const g = shape();
/** `s` meters from the tower toward the west, `m` across, `h` above the map's zero. The model's zero is the road. */
const p = (s, m, h) => [e * s - n * m, h - ROAD, -(n * s + e * m)];
const ring = (h, m, along, across) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => p((a * along) / 2, m + (b * across) / 2, h));
const JOIN = 74, FOOT = 19.5;
const leg = (h) => FOOT * max(0, 1 - h / JOIN) + 2 * min(1, h / JOIN);
for (const side of [-1, 1]) {
  // The feet are wider, like an elephant's.
  g.skin(gray, [ring(-2, side * leg(0), 11, 9), ring(5, side * leg(5), 10, 8), ring(7, side * leg(7), 8, 5.6)]);
  g.skin(gray, [7, 20, 40, 60, JOIN].map((h) => ring(h, side * leg(h), mix(8, 7, h / JOIN), mix(5.2, 4.2, h / JOIN))));
  g.skin(gold, [40, 44].map((h) => ring(h, side * leg(h), 8.2, 5.4)), { base: true });
}
g.skin(gray, [ring(66, 0, 7.1, 9.4), ring(82, 0, 6.8, 7.4), ring(110, 0, 6.4, 6), ring(149, 0, 6, 5.4)], { base: true });
g.skin(gold, [ring(149, 0, 7.2, 6.6), ring(150.5, 0, 7.2, 6.6)], { base: true });
// The lotus bud.
g.skin(gold, [[150.5, 3], [152.5, 4.6], [154, 4.2], [157, 2], [TOP, 0.2]].map(([h, w]) => ring(h, 0, w, w)));
// The deck's girder hangs under the road.
const from = -SPAN, to = long - SPAN;
const deck = (s) => [p(s, -WIDE / 2, ROAD - 0.35), p(s, WIDE / 2, ROAD - 0.35), p(s, WIDE / 2 - 5, ROAD - 2.6), p(s, -WIDE / 2 + 5, ROAD - 2.6)];
const [a, b] = [deck(from), deck(to)];
for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; g.quad(pale, a[k], b[k], b[j], a[j]); g.quad(pale, a[j], b[j], b[k], a[k]); }
g.quad(pale, ...a); g.quad(pale, ...b.toReversed());
for (const side of [-1, 1]) g.bar(pale, p(from, side * (WIDE / 2 - 0.2), ROAD + 0.5), p(to, side * (WIDE / 2 - 0.2), ROAD + 0.5), 0.3, 1);
// Two planes of cables over the river, and one along the middle on land.
for (let k = 1; k <= CABLES; k++) {
  const t = k / CABLES, high = mix(84, 145, t);
  for (const side of [-1, 1]) g.bar(cable, p(-mix(14, SPAN - 8, t), side * (WIDE / 2 - 1.2), ROAD), p(-2, side * 1.6, high), 0.3);
  g.bar(cable, p(mix(30, to - 2, t), 0, ROAD), p(2, 0, high), 0.34);
}

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const out = mkdtempSync(join(tmpdir(), "rama-viii-")), file = join(out, "bridge.glb");
try {
  writeFileSync(file, glb(g));
  await addLandmark(folder, file, {
    id: "rama-viii-bridge", name: "Rama VIII Bridge", building: "w965040447", at: spot(SPAN), by, credit: "OpenStreetMap contributors", source: "https://www.openstreetmap.org/way/965040447", license: "ODbL-1.0",
    road: { height: ROAD, width: 24, ends: [spot(0), spot(long)] },
    notes: "Drawn in code by site/scripts/art/rama-viii.mjs. The 160 m tower, 300 m main span and 29.2 m deck are from https://www.roadsbridges.com/bridges/article/10583098/soaring-on-the-feet-of-an-elephant, the 28 pairs of cables over the river and 28 single ones on land from Wikipedia, and the line from OpenStreetMap. The road's height, the legs, the lotus bud, the cables' spots and the colors are estimated from openly licensed photos.",
  }, console.log);
} finally { rmSync(out, { recursive: true }); }
