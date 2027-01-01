// The San Antonio Texas Temple as a few plain sections: the wide block, the long middle, the north block, the entrance and the stepped tower.
// The plan and every height come from the public laser scan that was published in 2019. A simple shape on purpose, because the building is from 2005: no windows, carving, words or figure.
//   node site/scripts/art/san-antonio-temple.mjs OUT.glb
import { lift, turn } from "./san-antonio.mjs";
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/san-antonio-temple.mjs OUT.glb");
const k = kit(), WALL = "paint #d8d3cb", ROOF = "dull #a5a29b", LOW = -3, Y = -12.2;
/** A plain block with a flat roof, from one height to another. */
const block = (ring, low, top) => { k.prism(WALL, ring, low, top, { cap: false }); k.flat(ROOF, ring, top); };
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], step = (half, low, top) => block(rect(0, Y, 2 * half, 2 * half), low, top);

block([[-14.8, -25.9], [14.8, -25.9], [14.8, 14.2], [13.4, 14.2], [13.4, 17.7], [-14.8, 17.7]], LOW, 9.2);
block(box(-4.05, -29.2, 4.05, 16.6), LOW, 12.8);
block(box(-9.7, -27.9, 9.7, -25.7), LOW, 11.65);
block(box(-6.95, 16.5, 6.95, 29.9), LOW, 14.1);
block(box(14.6, -16.75, 22.3, -7.45), LOW, 8.4);
// The tower's steps, and a plain cap.
step(4.3, 9, 15.6); step(3.8, 15.6, 17.7); step(3.3, 17.7, 22.45); step(2.5, 22.45, 28.8); step(1.3, 28.8, 32.4);
k.skin(WALL, [[rect(0, Y, 1.6, 1.6), 32.4], [rect(0, Y, 0.3, 0.3), 33.2]]);

// Turned to where it stands, and set on the map's land.
const up = lift();
for (const p of k.s.sets.values()) for (let i = 0; i < p.length; i += 3) { const [x, y] = turn([p[i], -p[i + 2]]); p[i] = x; p[i + 1] += up; p[i + 2] = -y; }
k.save(out);
