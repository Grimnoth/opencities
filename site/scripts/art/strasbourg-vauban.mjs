// The Barrage Vauban in Strasbourg, the fortified lock across the Ill, which OpenStreetMap has as a bridge, so the map drew nothing there.
//   node site/scripts/art/strasbourg-vauban.mjs barrage-vauban.glb
//   npm run landmark -- places/fr/strasbourg barrage-vauban.glb --building w40217747 --name "Barrage Vauban" --at "48.5796, 7.738" --turn 45.4 --by ThomasBuu --license ODbL-1.0 --source "https://www.openstreetmap.org/copyright"
// Its outline is OpenStreetMap's. Its heights come from IGN's laser scan (LiDAR HD, Licence Ouverte 2.0): eaves 11.4 m, terrace 12.5 m and parapet 13.4 m above the Ill. The 13 arches, three of them raised, come from the city's page.
// The size of the arches and windows and the colors are estimated from an open photo of one side: https://commons.wikimedia.org/wiki/File:14-02-02-straszburg-RalfR-207.jpg. The other side is drawn the same.
import { writeFileSync } from "node:fs";
import { cross, dot, glb, shape, sub } from "./tools.mjs";

const { abs, max, sqrt } = Math, s = shape(), LONG = 126, HALF = 7, BAYS = 13, BAY = LONG / BAYS, FLOOR = 4.1, EAVES = 11.4, RIM = 13.4, TERRACE = 12.5;
const STONE = "ashlar #8f877e", DARK = "stone #57524c", PLASTER = "paint #e4dfd4", PANE = "paint #35332f", ROOF = "slate #4b4f47", DECK = "stone #98968b";
/** A flat piece with four corners that faces `out`. */
const face = (m, out, ...q) => s.quad(m, ...(dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), out) > 0 ? q : q.reverse()));
/** An upright piece of the front on one side, from x0 to x1 and y0 to y1, `by` meters before the wall. */
const front = (m, side, x0, x1, y0, y1, by = 0) => { const z = side * (HALF + by); face(m, [0, 0, side], [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); };

for (let n = 0; n < BAYS; n++) {
  const mid = (n + 0.5) * BAY - LONG / 2, left = mid - BAY / 2, right = mid + BAY / 2, raised = abs(n - (BAYS - 1) / 2) <= 1, wide = 3, spring = raised ? 2.6 : 0.9, rise = raised ? 2.6 : 2, top = raised ? 5.8 : FLOOR, N = 12;
  const arch = (i) => { const u = (i / N) * 2 - 1; return [mid + u * wide, spring + rise * sqrt(max(0, 1 - u * u))]; };
  for (const side of [1, -1]) {
    front(STONE, side, left, mid - wide, -2, top); front(STONE, side, mid + wide, right, -2, top);
    for (let i = 0; i < N; i++) { const [[a, h], [b, k]] = [arch(i), arch(i + 1)], z = side * HALF; face(STONE, [0, 0, side], [a, h, z], [b, k, z], [b, top, z], [a, top, z]); }
    front(PLASTER, side, left, right, top, EAVES);
    // A stone pier between two bays, and a pair of windows on each floor.
    front(STONE, side, left, left + 0.8, FLOOR, EAVES, 0.05); front(STONE, side, right - 0.8, right, FLOOR, EAVES, 0.05);
    for (const y of raised ? [8.4] : [5.2, 8.4]) for (const x of [-0.75, 0.75]) { front(STONE, side, mid + x - 0.75, mid + x + 0.75, y - 0.2, y + 2.2, 0.06); front(PANE, side, mid + x - 0.48, mid + x + 0.48, y, y + 1.9, 0.1); }
  }
  // The vault that the river runs through.
  for (let i = 0; i < N; i++) { const [[a, h], [b, k]] = [arch(i), arch(i + 1)]; face(DARK, [mid - (a + b) / 2, spring - (h + k) / 2 - 0.01, 0], [a, h, HALF], [b, k, HALF], [b, k, -HALF], [a, h, -HALF]); }
  for (const e of [-1, 1]) face(DARK, [-e, 0, 0], [mid + e * wide, -2, HALF], [mid + e * wide, spring, HALF], [mid + e * wide, spring, -HALF], [mid + e * wide, -2, -HALF]);
}
for (const e of [-1, 1]) {
  const x = (e * LONG) / 2;
  face(STONE, [e, 0, 0], [x, -2, HALF], [x, FLOOR, HALF], [x, FLOOR, -HALF], [x, -2, -HALF]);
  face(PLASTER, [e, 0, 0], [x, FLOOR, HALF], [x, EAVES, HALF], [x, EAVES, -HALF], [x, FLOOR, -HALF]);
  // Sloping edges of the roof on both long sides, with the terrace sunk between them.
  const z = (v) => e * v, end = LONG / 2;
  face(ROOF, [0, 1, e], [-end, EAVES, z(HALF + 0.3)], [end, EAVES, z(HALF + 0.3)], [end, RIM, z(4.4)], [-end, RIM, z(4.4)]);
  face(STONE, [0, 0, -e], [-end, TERRACE, z(4.4)], [end, TERRACE, z(4.4)], [end, RIM, z(4.4)], [-end, RIM, z(4.4)]);
  for (const f of [-1, 1]) { const X = (f * LONG) / 2; face(STONE, [f, 0, 0], [X, EAVES, z(HALF)], [X, RIM, z(4.4)], [X, TERRACE, z(4.4)], [X, EAVES, z(4.4)]); face(STONE, [f, 0, 0], [X, EAVES, 0], [X, TERRACE, 0], [X, TERRACE, z(4.4)], [X, EAVES, z(4.4)]); }
}
face(DECK, [0, 1, 0], [-LONG / 2, TERRACE, 4.4], [LONG / 2, TERRACE, 4.4], [LONG / 2, TERRACE, -4.4], [-LONG / 2, TERRACE, -4.4]);
writeFileSync(process.argv[2], glb(s));
