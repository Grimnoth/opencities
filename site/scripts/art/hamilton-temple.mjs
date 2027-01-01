// The Hamilton New Zealand Temple as a few plain shapes: the low wing with its porch and rear rooms, the hall, the stepped tower and the spire, in plain colors.
// Outlines and heights: Hamilton LiDAR 1m DSM and DEM (2025) by Hamilton City Council, Woolpert and Toitū Te Whenua LINZ (CC BY 4.0). The height of the tip is from churchofjesuschristtemples.org.
//   node --experimental-strip-types site/scripts/art/hamilton-temple.mjs OUT.glb
import { kit } from "./temple-kit.mjs";
import { land, ring, settle } from "./hamilton-temple-plan.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/hamilton-temple.mjs OUT.glb");
const k = kit(), WALL = "neon #bdb9ad", EDGE = "paint #f3f1ea", ROOF = "dull #c3cbc6", SPIRE = "neon #bdb9ad", DOOR = "paint #6f7672", C = -0.45;
/** A block with a flat roof and a pale edge around it. */
function block(u0, u1, v0, v1, low, high, roof = ROOF) {
  const r = (by) => ring(u0 - by, u1 + by, v0 - by, v1 + by);
  k.prism(WALL, r(0), low, high - 0.22, { cap: false }); k.prism(EDGE, r(0.1), high - 0.22, high, { base: true, cap: false }); k.flat(EDGE, r(0.1), high - 0.01); if (u1 - u0 > 1.2) k.flat(roof, r(-0.35), high + 0.01);
}
block(C - 13.1, C + 13.1, -37.6, 17, -3, 6.9);
block(C - 2.9, C + 2.9, 16.5, 20.5, -1, 7.05);
block(C - 7.95, C + 7.95, -27.6, 9.5, 5, 18.75);
block(C - 2.85, C + 2.85, 5.55, 11.35, 5, 25.75);
block(C - 1.75, C + 1.75, 6.7, 10.2, 25, 31.4);
block(C - 1, C + 1, 7.45, 9.45, 31, 32.5);
k.prism(DOOR, ring(C - 1.05, C + 1.05, 20.5, 20.56), 2.75, 5.1);
// The rear rooms and the yard for the machines, inside plain walls.
block(2.4, 11.1, -50.4, -37.5, -2, 3.45); block(-0.3, 2.5, -45.4, -37.5, -2, 3.3); block(-2.9, 2.5, -50.3, -45.3, -2, 3.55); block(-7.6, 7.6, -59, -50.2, -2, 4);
// The spire: a plain square shaft and a plain needle.
const square = (r) => ring(C - r, C + r, 8.45 - r, 8.45 + r);
k.skin(SPIRE, [[square(0.72), 32.4], [square(0.7), 39.8]]); k.skin("metal #55595a", [[square(0.34), 39.8], [square(0.05), 42.2], [square(0.035), 47.5]]);
settle(k, land().zero);
k.save(out);
