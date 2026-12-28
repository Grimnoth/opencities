// The Rexburg Idaho Temple as a simple shape on purpose: the main steps, the tower and the spire, in plain colors, at the footprint and heights of the public 2018 laser scan.
// It was dedicated in 2008, so it has no windows, ribs, canopies, words or figure. The spire ends in a plain tip.
//   node site/scripts/art/rexburg-temple.mjs OUT.glb
import { existsSync } from "node:fs";
import { lift } from "./rexburg.mjs";
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/rexburg-temple.mjs OUT.glb");
const k = kit(), WALL = "paint #eceae4", ROOF = "stone #d2cfc7", LIT = "lamp #eceae4", LOW = -5;
/** The walk at the east doors, in the scan's heights. */
const FLOOR = 4.22, box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A plain block with a flat roof that lies a little lower than its walls. */
function block(x0, y0, x1, y1, top, { from = LOW, wall = WALL, edge = 0.4 } = {}) {
  const ring = box(x0, y0, x1, y1), inner = k.inset(ring, edge);
  k.skin(wall, [[ring, from], [ring, top], [inner, top], [inner, top - 0.4]], { cap: false });
  k.quad(ROOF, ...inner.map((p) => [...p, top - 0.4]));
}

block(-22.2, -13.9, 10.3, 13.9, 9.6); // the low base
block(-23.1, -12.1, 10.9, 12.1, 21.95, { from: 9 }); // the long hall
block(-25.1, -13, -16.9, 13, 20.4); block(5.2, -13, 13.1, 13, 20.4); // its two ends
for (const s of [-1, 1]) { // the tall corners
  const [a, b] = s < 0 ? [-10.4, -2.4] : [2.4, 10.4]; block(-27.9, a, -18.4, b, 24.05);
  const [c, d] = s < 0 ? [-10.4, -3] : [3, 10.4]; block(5.9, c, 15.95, d, 24.05, { from: 9 });
}
block(-25.2, -7.1, 14, 7.1, 25.85, { from: 19 }); // the long roof
block(-30.1, -5.15, -25, 5.15, 20.45); block(-30.3, -4.15, -25, 4.15, 22); // the west front
block(13, -11.9, 24.4, 11.9, 9.75); block(17, -5.6, 30.25, 5.6, 10.45); // the entrance to the east
k.prism("stone #d9d6cd", box(23.4, -17.4, 30.1, 17.4), FLOOR - 1.6, FLOOR); // the paving on both sides of it

// The tower's steps.
block(9.9, -5, 17.8, 5, 28, { from: 9 });
block(11, -4.05, 19.95, 4.05, 30.1, { from: 9 });
block(12, -3.92, 19, 3.92, 31.75, { from: 28 });
const T = 15.6, square = (h, z) => [box(T - h, -h, T + h, h), z];
k.skin(LIT, [square(2.55, 31.3), square(2.55, 34.72)]);
k.skin(LIT, [square(1.75, 34.6), square(1.75, 36.4)]);
// The spire, and a plain gold tip up to the height of the whole temple.
k.skin(LIT, [square(1.3, 36.3), square(0.15, 51.35)]);
k.skin("gold #e8b63e", [square(0.15, 51.35), square(0.02, 55.6)]);

// The scan's zero isn't the map's, so the whole shape moves by the same amount as its grounds.
const up = existsSync(new URL("../../../places/us/rexburg/scene.json", import.meta.url)) ? lift() : 0;
for (const p of k.s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] += up;
k.save(out);
