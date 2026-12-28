// The Red Cliffs Utah Temple in St. George, Utah, as plain blocks: four lower corners, the four arms of a cross between them, the roof over it, a stepped tower and a slender spire.
// The design is from after 1990, so windows, carving, porches, words and the figure on top are left out, and the spire ends in a plain cap.
// The place, the turn and the widths of the blocks follow OpenStreetMap's outline and the public domain aerial photo of June 2024 (USDA NAIP). The corners are 18.9 m and the spire 66.1 m high, as published.
// The heights and widths of the steps between them were measured in two openly licensed photos by Robert Boyd on Wikimedia Commons, by working out where each camera stood:
//   https://commons.wikimedia.org/wiki/File:Red_Cliffs_DXY0316_1280px.jpg and https://commons.wikimedia.org/wiki/File:Red_Cliffs_DSC6409_1280px.jpg (CC BY-SA 4.0)
//   node site/scripts/art/red-cliffs-temple.mjs OUT.glb
import { AT, F, TURN } from "./red-cliffs.mjs";
import { blocks } from "./plain-blocks.mjs";
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { cos, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/red-cliffs-temple.mjs OUT.glb");
const k = kit(), SPIRE = "metal #8b8068", square = (half) => rect(0, 0, 2 * half, 2 * half), box = (x, y, top) => [-x, -y, x, y, top];

blocks(k, { wall: "paint #ebccb5", roof: "stone #dfc7b1", low: -4 - F }, [
  // The four corners, the two arms of the cross between them, and the roof over the cross.
  box(22.1, 19.2, 18.9), box(12.9, 22.4, 21), box(24.9, 11.5, 21), box(9.2, 20.9, 22.5), box(23.2, 8.6, 22.5),
  // The tower, step by step.
  ...[[9.5, 25.8], [6.4, 28.4], [4.8, 39.3], [3.6, 42.4], [3, 43.8], [1.95, 50.7], [1.44, 52.7], [0.97, 54.9]].map(([half, top]) => box(half, half, top)),
  // The low service wing to the east.
  [21.9, -15.7, 31.9, -10.9, 2.8],
]);

// The spire and its cap.
k.skin(SPIRE, [[square(0.62), 54.9], [square(0.2), 65.5]]); k.skin(SPIRE, [[square(0.27), 65.5], [square(0.27), 65.95], [square(0.12), 66.1]]);

// Turn it onto its place.
{ const a = (TURN * PI) / 180, c = cos(a), s = sin(a); for (const p of k.s.sets.values()) for (let i = 0; i < p.length; i += 3) { const x = p[i], y = -p[i + 2]; p[i] = x * c - y * s + AT[0]; p[i + 2] = -(x * s + y * c + AT[1]); p[i + 1] += F; } }
k.save(out);
