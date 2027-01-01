// The Bountiful Utah Temple as a simple shape on purpose: its lower corners, the crossing halls, the steps of the tower and the spire as plain blocks, at the footprint and heights of the public domain USGS 3DEP laser scan of 2013.
// The building is from 1995, so windows, doors, carving, words and the figure are left out. The spire tapers to a plain tip at the published height of the whole temple.
//   node site/scripts/art/bountiful-temple.mjs OUT.glb   after bountiful-ground.mjs
import { AT } from "./bountiful.mjs";
import { park } from "./bountiful-parts.mjs";
// The smooth white walls: this material looks like #e9e7e1 by day and stands in white light after dark. bountiful-far.mjs gives the light shape for far away the same white.
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/bountiful-temple.mjs OUT.glb");
const k = kit(), Z = park(AT).level, WALL = "neon #bebcb6", ROOF = "dull #d9d8d3", LOW = -9;
/** A plain block with a flat roof a little under the top of its walls. Heights count from the paving before the doors. */
const block = (x0, x1, y0, y1, from, top, down = 0.7) => { const r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], i = k.inset(r, 0.5); k.skin(WALL, [[r, Z(from)], [r, Z(top)], [i, Z(top)], [i, Z(top - down)]], { cap: false }); k.quad(ROOF, ...i.map((p) => [...p, Z(top - down)])); };

block(-23.4, 22.8, -31.2, 31.2, LOW, 13.6);
block(-6.6, 6.4, -33.2, 33.2, LOW, 18.4, 1.1); block(-25, 24.4, -13.1, 13.1, LOW, 18.4, 1.1); block(-24.3, 23.9, -3.7, 3.7, LOW, 20.7, 1);
// The tower in plain steps, and the spire.
block(-6.2, 6, -6.2, 6.2, 17, 22.7); block(-5.3, 5.3, -5.3, 5.3, 22, 25.2, 0.2); block(-4.1, 4.1, -4.1, 4.1, 24.8, 30.2, 0.2); block(-2.7, 2.7, -2.7, 2.7, 29.8, 40.1, 0.2);
k.skin(WALL, [[rect(0, 0, 3.4, 3.4), Z(39.8)], [rect(0, 0, 0.12, 0.12), Z(53.6)]]);
// The low hall between the temple and its doors, with a room on each side.
block(-5.9, 5.9, 33, 41.2, LOW, 5.4); block(-13.3, 13.3, 34.4, 39.6, LOW, 5.2);
k.save(out);
