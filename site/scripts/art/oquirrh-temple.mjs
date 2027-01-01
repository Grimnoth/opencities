// The Oquirrh Mountain Utah Temple as a simple shape on purpose: its ground floor, hall, tower steps and spire as plain blocks, at the footprint and heights of the public domain USGS 3DEP laser scan of 2013.
// The building is from 2009, so windows, doors, carving, words and the figure are left out. The spire tapers to a plain tip at the published height of the whole temple.
//   node site/scripts/art/oquirrh-temple.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { cos, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/oquirrh-temple.mjs OUT.glb");
const k = kit(), WALL = "flood #e0d7c8", ROOF = "dull #d9d8d3", LOW = -5;
// Everything is measured from the middle of the tower: east, then north.
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A plain block with a flat roof a little under the top of its walls. */
const block = (x0, x1, y0, y1, from, top, down = 0.6) => { const r = box(x0, x1, y0, y1), i = k.inset(r, 0.45); k.skin(WALL, [[r, from], [r, top], [i, top], [i, top - down]], { cap: false }); k.quad(ROOF, ...i.map((p) => [...p, top - down])); };
const both = (x0, x1, y0, y1, ...more) => { block(x0, x1, y0, y1, ...more); block(x0, x1, -y1, -y0, ...more); };

// The ground floor, with a room on each side of the eastern court.
block(-46.3, 7.6, -16.8, 16.8, LOW, 5.75); both(6.2, 14.3, 7.7, 16.5, LOW, 5.75);
// The hall: two long sides with a block at each corner, and the higher middle.
both(-38.3, -0.35, 7.5, 13.2, LOW, 18.1); both(-41.6, -38, 8.85, 12.45, LOW, 18); both(-0.6, 3.4, 7, 12.45, LOW, 18);
block(-43.3, -7, -7.9, 7.9, LOW, 20, 1);
// The tower: two broad steps, two shafts and the spire.
block(-7.3, 7.4, -7.5, 7.5, LOW, 22.2); block(-6.2, 5.6, -5.6, 5.6, 21, 24.3); block(-3.3, 3.3, -3.3, 3.3, 23, 33.2); block(-2.25, 2.25, -2.25, 2.25, 32, 37.7); block(-1.5, 1.5, -1.5, 1.5, 37, 39.6, 0.1);
k.skin(WALL, [[rect(0, 0, 2.44, 2.44), 39.4], [rect(0, 0, 0.12, 0.12), 55.6]]);
// The flat roofs of the porches, on plain posts.
const porch = (x0, x1, y0, y1) => k.prism(WALL, box(x0, x1, y0, y1), 3.42, 4.12, { base: true }), post = (x, y) => k.prism(WALL, rect(x, y, 0.64, 0.64), LOW, 3.5);
porch(-50.1, -46.2, -8.6, 8.6); for (const y of [-8, -2.9, 2.9, 8]) post(-49.5, y);
for (const s of [1, -1]) { const p = (x0, x1, y0, y1) => (s > 0 ? porch(x0, x1, y0, y1) : porch(x0, x1, -y1, -y0)); p(14.2, 18.7, 4.1, 23.6); p(7.5, 14.2, 4.1, 7.8); p(11.6, 14.2, 16.4, 23.6); for (const [x, y] of [[12.2, 23], [18.1, 23], [18.1, 18.4], [18.1, 13.8], [18.1, 9.2], [18.1, 4.7], [13.6, 4.7], [9.4, 4.7], [12.2, 17.6]]) post(x, s * y); }

// Into place: from the tower to the middle of the building, turned 1.3 degrees as the scan has it.
{ const a = (1.3 * PI) / 180, c = cos(a), d = sin(a); for (const list of k.s.sets.values()) for (let i = 0; i < list.length; i += 3) { const [x, y] = [list[i], -list[i + 2]]; list[i] = x * c - y * d + 14.8; list[i + 2] = -(x * d + y * c); list[i + 1] += 0.2; } }
k.save(out);
