// The Ephraim Utah Temple as a few plain steps: the hall, its two ends, and the eight-sided tower with a round cap.
// A simple shape on purpose. The outline of each step follows the public domain aerial photo of July 7, 2024 (USDA NAIP), and the steps' heights come from the shadows in it. The top is the published height, 47.8 m:
//   https://churchofjesuschristtemples.org/ephraim-utah-temple/
// The model's own spot is in the middle of the block, 39.363053, -111.575430. East is +x and north is +y.
//   node --experimental-strip-types site/scripts/art/ephraim-and-manti-temple-ephraim.mjs OUT.glb
import { gon, kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it.");
const k = kit(), WALL = "flood #e9dfc8", ROOF = "stone #d2cdc0", CAP = "neon #aba28e";

/** A plain block from one end to the other, `half` meters to each side of the middle line. */
function block(x0, x1, half, low, high) { const r = [[x0, -half], [x1, -half], [x1, half], [x0, half]]; k.prism(WALL, r, low, high, { cap: false }); k.flat(ROOF, r, high); }
block(-22, 22.8, 16.2, -3, 16.6);
block(-26.5, 25.6, 12.4, -3, 20);
block(20, 28.5, 6.6, -3, 24);
block(-31, -18.5, 6.4, -3, 25);

// The tower: three eight-sided steps, a round cap and a plain tip.
const X = -24.8, step = (r, low, high) => { const o = gon(X, 0, r, 8); k.prism(WALL, o, low, high, { cap: false }); k.flat(ROOF, o, high); };
step(5.4, 25, 30.4); step(4.3, 30.4, 35.4); step(3.2, 35.4, 39.4);
k.lathe(CAP, X, 0, [[2.9, 39.4], [2.8, 40.4], [2.35, 41.6], [1.55, 42.5], [0.6, 43], [0.3, 43.3], [0.2, 45.4], [0.02, 47.8]], 24);
k.save(out);
