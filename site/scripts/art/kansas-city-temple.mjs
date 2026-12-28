// The Kansas City Missouri Temple as a few plain shapes, on purpose: its main steps, both towers and spires at the heights in the public
// 2020 laser scan, in plain colors. The building is newer than December 1990, so windows, carving and figures are left out.
//   node site/scripts/art/kansas-city-temple.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";
import { TOP, TOWERS, HALF, HALL, MIDDLE, LOW } from "./kansas-city-temple-shape.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/kansas-city-temple.mjs OUT.glb");
const k = kit(), WALL = "paint #d6d3c9", ROOF = "stone #bdbab1", SPIRE = "paint #bcb8ad";
/** A plain block with a flat roof. */
const block = ([x0, y0, x1, y1], low, top) => { const r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; k.prism(WALL, r, low, top, { cap: false }); k.quad(ROOF, ...r.map((p) => [...p, top])); };

block(HALL, LOW, TOP.side);
block(MIDDLE, TOP.side - 0.2, TOP.middle);
block([-21.8, -6.4, HALL[0], 5.1], LOW, 12.6);
for (const { x } of TOWERS) {
  const step = (h, low, top) => block([x - h, -h, x + h, h], low, top);
  step(HALF.shaft, LOW, TOP.shaft); step(HALF.lower, TOP.shaft, TOP.lower); step(HALF.upper, TOP.lower, TOP.upper);
  k.skin(SPIRE, [[rect(x, 0, HALF.spire * 2, HALF.spire * 2), TOP.upper], [rect(x, 0, 0.5, 0.5), TOP.spire]]);
  // A plain round cap ends each spire.
  k.lathe(SPIRE, x, 0, [[0.25, TOP.spire], [0.36, TOP.spire + 0.3], [0.02, TOP.spire + 0.7]], 10);
}
k.save(out);
