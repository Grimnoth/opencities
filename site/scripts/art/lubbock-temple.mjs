// The Lubbock Texas Temple as a plain shape on purpose: the main steps, the covered entrance, the tower and a plain cap,
// at the footprint and heights of the public USGS 3DEP laser scan (2018). The building was dedicated in 2002, so it has no detail.
//   node site/scripts/art/lubbock-temple.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/lubbock-temple.mjs OUT.glb");
const k = kit(), WALL = "ashlar #e4e0d8", ROOF = "paint #cfcdc8";

/** A plain flat-roofed block, from x0 to x1 and y0 to y1. */
function block(x0, x1, y0, y1, top, from = -4) {
  const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  k.prism(WALL, ring, from, top, { cap: false, base: from > 0 });
  k.quad(ROOF, [x0, y0, top], [x1, y0, top], [x1, y1, top], [x0, y1, top]);
}

block(-16.5, 14.5, -27.6, 15.6, 6.4); // the wings
block(-5.7, 3.7, -27.5, 15.6, 9.7, 6); // the high middle
block(-7, 5, -31, -26.4, 10); // the south end
block(-9.2, 7.2, 14.6, 25, 10.8); // the north end, in two steps
block(-8, 6, 25, 29.6, 10.8);
block(-15, -9.2, 15.6, 22.4, 4.2); block(7.2, 13, 15.6, 22.4, 4.2); // low corners
// The covered entrance, on four posts.
for (const y of [-16.7, -9.3]) for (const x of [21.35, 15.2]) k.box(WALL, x, y, 1.35, 1.35, -1, 3.8);
block(14.5, 22.3, -17.75, -8.25, 5.5, 3.75);
// The tower's steps, and a plain cap.
const TX = -1.5, TY = -13.4, step = (w, d, low, high) => { k.prism(WALL, rect(TX, TY, w, d), low, high, { cap: false }); k.flat(ROOF, rect(TX, TY, w, d), high); };
step(9.6, 8, 6, 14.2);
step(7.2, 7.2, 14.2, 17.4);
step(5.4, 5.4, 17.4, 25.6);
step(3.0, 3.0, 25.6, 29.7);
k.skin(WALL, [[rect(TX, TY, 2.2, 2.2), 29.7], [rect(TX, TY, 0.7, 0.7), 31.4]]);

k.save(out);
