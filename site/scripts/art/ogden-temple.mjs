// The Ogden Utah Temple as a simple shape on purpose: its main steps, the tower and the spire as plain blocks, at the footprint and heights of the public domain USGS 3DEP laser scan of 2018.
// Its present outside is from 2014, so windows, doors, carving, words and the figure are left out. The spire ends in a plain tip at the height of the whole temple.
//   node site/scripts/art/ogden-temple.mjs OUT.glb
import { lift, turned } from "./ogden.mjs";
import { gon, kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/ogden-temple.mjs OUT.glb");
const k = kit(), WALL = "flood #e8e0d1", ROOF = "dull #dcd8cf", LOW = -4, UP = lift();
/** A plain block with a flat roof a little under the top of its walls. */
const block = (x0, y0, x1, y1, from, top, roof = top - 0.4) => { const r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], i = k.inset(r, 0.5); k.skin(WALL, [[r, from], [r, top], [i, top], [i, roof]], { cap: false }); k.quad(ROOF, ...i.map((p) => [...p, roof])); };
const both = (x, y, from, top, roof) => block(-x, -y, x, y, from, top, roof);

// The wide low base with its two entrances, and the hall on it.
{ // the base is one outline, with a bay in its east side
  const r = [[-31.4, -29], [31.4, -29], [31.4, -6.6], [23.5, -6.6], [23.5, 6.6], [31.4, 6.6], [31.4, 29], [-31.4, 29]], i = k.inset(r, 0.5); k.skin(WALL, [[r, LOW], [r, 6.95], [i, 6.95], [i, 6.4]], { cap: false }); for (const [x0, y0, x1, y1] of [[-30.9, -28.5, 23, 28.5], [23, -28.5, 30.9, -7.1], [23, 7.1, 30.9, 28.5]]) k.quad(ROOF, ...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => [...p, 6.4]));
}
block(-35.9, -7.9, -30.8, 7.9, LOW, 7.65, 6.4);
for (const x of [-1, 1]) for (const y of [-1, 1]) block(x < 0 ? -21.2 : 3.3, y < 0 ? -16.75 : 6.5, x < 0 ? -3.3 : 21.2, y < 0 ? -6.5 : 16.75, 6, 21.1, 19.05);
for (const y of [-1, 1]) block(-8.8, y < 0 ? -19.9 : 6, 8.8, y < 0 ? -6 : 19.9, 6, 19.4, 19);
block(-23.95, -7, 23.95, 7, LOW, 22.8, 22.35);
// The steps under the tower.
both(9.2, 11.8, 18.5, 22.1, 21.65); both(9.2, 5.6, 21, 25.7, 25); both(4.1, 11.8, 21, 25.7, 25); both(5.9, 7.6, 24.8, 27.8, 27.4); both(5.9, 4.95, 24.8, 30.4, 30);
// The tower: a square, three eight-sided steps and the spire.
both(3.05, 3.05, 29, 36.5, 36.3);
const eight = (h, from, top) => k.prism(WALL, gon(0, 0, h * 1.082, 8), from, top); eight(2.7, 36, 38.4); eight(1.95, 38, 43.4); eight(1.35, 43, 44.8);
k.skin(WALL, [[gon(0, 0, 1.08, 8), 44.7], [gon(0, 0, 0.17, 8), 54.6], [gon(0, 0, 0.1, 8), 58.5]]);

// Turn it as it stands, and lift it from the scan's zero to the map's.
for (const p of k.s.sets.values()) for (let i = 0; i < p.length; i += 3) { const [x, y] = turned([p[i], -p[i + 2]]); p[i] = x; p[i + 1] += UP; p[i + 2] = -y; }
k.save(out);
