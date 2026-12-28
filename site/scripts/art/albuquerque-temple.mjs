// The Albuquerque New Mexico Temple as a few plain sections: the hall, the front steps, the tower and the spire at their measured heights, in plain colors.
// It was dedicated in 2000, so its windows, doors, carving, lettering and entrance canopy are left out, and so is the figure on the spire.
//   node site/scripts/art/albuquerque-temple.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";
import { ALBUQUERQUE, AXIS, BEFORE_DOORS, HALL, HALL_TOP, SPIRE, STAGES, TIERS } from "./albuquerque.mjs";
import { floorOf } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/albuquerque-temple.mjs OUT.glb");
const UP = floorOf(...ALBUQUERQUE, BEFORE_DOORS), k = kit();
const WALL = "paint #d9cfc1", BASE = "paint #bdbbae", ROOF = "dull #b4a893", LOW = -4;
const block = (ring, top, m = WALL) => { k.prism(m, ring, UP + LOW, UP + top, { cap: false }); k.flat(ROOF, ring, UP + top); };

block(HALL, HALL_TOP);
for (const [ring, top] of TIERS) block(ring, top);
// The darker stone at the foot of the front.
for (const [x, y, w, d] of [[-20.2, AXIS, 0.9, 7.6], [-19.3, 5.6, 0.6, 6.8], [-19.3, -7.8, 0.6, 4.6], [-15.6, 11.5, 0.6, 4.9], [-15.6, -12.5, 0.6, 4.9]]) k.box(BASE, x, y, w, d, UP + LOW, UP + 4);
// The tower at the east end, in two steps.
block(rect(17, AXIS + 0.3, 7, 6.2), 17);
for (const side of [-1, 1]) { block(rect(20, SPIRE[1] + side * 3.2, 2.4, 2), 14.7); block(rect(19.6, SPIRE[1] + side * 2.5, 2.4, 1.8), 17); }
for (const [w, low, top] of STAGES) k.box(WALL, ...SPIRE, w, w, UP + low, UP + top);
k.skin(WALL, [[rect(...SPIRE, 1.15, 1.15), UP + 31.4], [rect(...SPIRE, 0.3, 0.3), UP + 32.1]]);

k.save(out);
