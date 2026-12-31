// The Draper Utah Temple as a simple shape on purpose: its steps, its tower and its porch as plain blocks, at the footprint and heights of the public domain USGS 3DEP laser scans of 2013 and 2023.
// The building is from 2009, so windows, fins, ribs, doors, words and the figure are left out. The spire tapers to a plain tip at the published height of the whole temple.
//   node site/scripts/art/draper-temple.mjs OUT.glb   after draper-ground.mjs
import { box, park } from "./draper.mjs";
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-temple.mjs OUT.glb");
const k = kit(), Z = park().level, WALL = "flood #dcdcd8", ROOF = "dull #cfcdc6", GOLD = "gold #e8b63e", LOW = -9;
/** A plain block with a flat roof a little under the top of its walls. */
const block = (x0, x1, y0, y1, from, top, down = 0.6) => { const r = box(x0, x1, y0, y1), i = k.inset(r, 0.55); k.skin(WALL, [[r, Z(from)], [r, Z(top)], [i, Z(top)], [i, Z(top - down)]], { cap: false }); k.quad(ROOF, ...i.map((p) => [...p, Z(top - down)])); };

block(-27, 0, -13.7, 13.7, LOW, 6.8); block(-22.5, 22.5, -16.4, 16.4, LOW, 12.9); block(-14.9, 14.9, -20.5, 20.5, LOW, 15.6);
block(-11.3, 11.3, -11.3, 11.3, 14, 19.6); block(-6.9, 6.9, -6.7, 6.7, 18, 24.8);
// The porch to the east, and the low entrance on the north side at the foot of the hill.
block(20, 32, -13.6, 13.6, LOW, 8.7); block(-6.9, 6.9, 20, 24.6, LOW, -0.35, 0.3);
// The tower in three plain steps, and the spire.
block(-3.3, 3.3, -3.3, 3.3, 24, 34.4, 0.1); block(-2.4, 2.4, -2.4, 2.4, 34, 39.1, 0.1); block(-1.24, 1.24, -1.24, 1.24, 38.8, 43.1, 0.05);
k.skin(GOLD, [[rect(0, 0, 0.9, 0.9), Z(43)], [rect(0, 0, 0.06, 0.06), Z(51.4)]]);
k.save(out);
