// The Bern Switzerland Temple as a few plain shapes: the low wing, the hall, the stepped tower, the porch and the spire, in plain colors.
// Outlines and heights: swissSURFACE3D Raster (2023) and swissALTI3D, Bundesamt für Landestopografie swisstopo.
//   node site/scripts/art/bern-temple.mjs OUT.glb
import { FLOOR, L, paving } from "./bern-temple-plan.mjs";
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/bern-temple.mjs OUT.glb");
const k = kit(), PAVED = paving(), WALL = "flood #e6e4dd", EDGE = "paint #f4f3ef", SPIRE = "neon #efede4", ROOF = "dull #96948f", DOOR = "paint #56534e";
const ring = (u, s, n, by = 0) => [L(-u - by, s - by), L(u + by, s - by), L(u + by, n + by), L(-u - by, n + by)];
/** A block with a flat roof and a pale edge around it. */
function block(u, s, n, low, high) {
  k.prism(WALL, ring(u, s, n), PAVED + low, PAVED + high - 0.25, { cap: false }); k.prism(EDGE, ring(u, s, n, 0.06), PAVED + high - 0.25, PAVED + high, { base: true, cap: false });
  k.flat(EDGE, ring(u, s, n, 0.06), PAVED + high - 0.01); k.flat(ROOF, ring(u, s, n, -0.45), PAVED + high);
}
block(13.2, -24.3, 24.3, -3, 5.2);
block(3.15, -26.05, -24.2, -1, 4.8);
block(7.5, -17.35, 18.4, 4, 16.3);
block(2.75, -17.85, -12.35, 4, 24.6);
block(1.65, -16.75, -13.45, 24, 30.2);
k.prism(DOOR, ring(1, -26.1, -26), PAVED + FLOOR, PAVED + FLOOR + 2.55);
// The spire, ending in a plain cap.
const square = (r, z) => [ring(r, -15.1 - r, -15.1 + r), PAVED + z];
k.skin(SPIRE, [square(0.66, 30.1), square(0.42, 37.1), square(0.02, 37.4)]);
k.save(out);
