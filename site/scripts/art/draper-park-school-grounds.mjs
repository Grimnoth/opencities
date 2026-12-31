// The front of the Draper Park School: the lawn with its walks, two old street lamps, the flagpole, and planting along the walls, with the yard and parking behind it.
// Walks, lawn and paving follow the public domain USDA NAIP aerial photo of 2024. The lamps and the pole follow a photo listed in SOURCES.md. Shrubs, benches and parked cars are typical, not recorded.
//   node site/scripts/art/draper-park-school-grounds.mjs OUT.glb
import { inside, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { floor } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-park-school-grounds.mjs OUT.glb");
const k = grounds("us/draper", [40.52461, -111.86552]), g = k.ground, WALK = "concrete #cfcabd", ASPHALT = "dull #66676a", LAWN = ["lawn #6a8447", "lawn #728b4e"], BARK = "dull #8a6c50", IRON = "metal #22352f", LEAF = ["planting #4b6b39", "planting #5c7a40", "planting #3f5f35"], box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const WALKS = [[[-53.4, 3], [-25.2, 2.6]], [[-24.4, 36], [-24.4, 7.2], [-26.4, 5.4], [-26.6, 2.6]], [[-26.6, 2.6], [-26.4, -0.4], [-24.4, -2.4], [-24.4, -24.6]], [[-5, 38], [-5, 31]]], strips = WALKS.map((w) => { const [l, r] = k.ribbon(w, 1.9); return [...r, ...[...l].reverse()]; }), YARD = [[-25, -20.6], [-12.6, -20.6], [-12.6, -24.4], [-0.6, -24.4], [-0.6, -29.4], [32.4, -29.4], [32.4, -10], [37.6, -4.2], [37.8, 38], [62, 38], [62, -36], [-36, -34.6], [-36, -31.6], [-25, -31.2]];
k.area(ASPHALT, YARD, 0.1); k.curb([...YARD, YARD[0]], { m: "stone #c6c1b5", h: 0.2 });
k.area((x, y) => (strips.some((r) => inside([x, y], r)) ? null : LAWN[(floor((x + 200) / 2.5)) % 2]), box(-53.4, -20.4, -31, 36.4), 0.07, { cell: 1.25 }); k.area(BARK, box(-20.4, 37.4, 26.2, 36.4), 0.07, { cell: 2.5 });
for (const w of WALKS) k.walk(w, 1.9, { m: WALK, h: 0.12, joint: "stone #aca698", every: 1.6 });
// Planting along the walls and in the dry strip on the north side.
const shrub = (x, y, i, big = 1) => k.bush(x + roll(i) * 0.4, y + roll(i * 3) * 0.4, (0.55 + 0.3 * roll(i * 5)) * big, (0.7 + 0.5 * roll(i * 7)) * big, LEAF[i % 3], { sides: 7, rings: 3 });
let i = 0; for (const [a, b] of [[-20.6, -11.8], [-10, -4.4], [9.6, 15.4], [16.8, 25]]) for (let y = a; y < b; y += 1.35) shrub(y > 15.8 ? -20.8 : y < -10.9 ? -21.5 : -19.7, y, ++i); for (let x = -18; x < 37; x += 2.6) if (Math.abs(x + 5) > 4.5) { shrub(x, 28 + 6 * roll(x), ++i, 1.2); shrub(x + 1.2, 28 + 7 * roll(x * 2.3), ++i, 0.8); }
// Two lamps on dark posts beside the walk, and the flagpole. It has no flag.
for (const y of [14.6, -9.6]) { const z = g(-31, y); k.lathe(IRON, -31, y, [[0.24, z - 0.1], [0.24, z + 0.25], [0.15, z + 0.4], [0.12, z + 1], [0.07, z + 1.15], [0.055, z + 3.1], [0.13, z + 3.2], [0.15, z + 3.32]], 10); k.lathe("lamp #fff0d0", -31, y, [[0.13, z + 3.32], [0.25, z + 3.52], [0.27, z + 3.72], [0.16, z + 3.98], [0.05, z + 4.05]], 12); k.lathe(IRON, -31, y, [[0.1, z + 4.02], [0.04, z + 4.1], [0.01, z + 4.28]], 8); }
{ const z = g(-28, -4.8); k.lathe("concrete #c9c4b8", -28, -4.8, [[0.5, z - 0.2], [0.5, z + 0.12], [0.02, z + 0.14]], 16); k.lathe("metal #d9dcdb", -28, -4.8, [[0.09, z + 0.1], [0.05, z + 11]], 10); k.lathe("gold #d8b04a", -28, -4.8, [[0.03, z + 11], [0.12, z + 11.1], [0.12, z + 11.2], [0.02, z + 11.3]], 10); }
for (const y of [16.6, -8]) { k.slab("concrete #cfcabd", -45.6, y, 1.9, 4, -0.1, 0.12); k.bench(-45.6, y, 90); }
// Spaces in the lot behind the school.
k.bays([[50, -28], [50, 34]], 3.2, { full: 0.25, seed: 3, deep: 5 }); k.bays([[50, -28], [50, 34]], -3.2, { full: 0.3, seed: 5, deep: 5 }); for (const y of [-20, 8, 30]) k.mast(38.8, y, 90, { m: "metal #6d7173", tall: 7 });
k.save(out);
