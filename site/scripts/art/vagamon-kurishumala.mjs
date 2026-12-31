// Draws the cross on top of Kurishumala, Vagamon, and saves it as a .glb file for npm run landmark.
// node site/scripts/art/vagamon-kurishumala.mjs cross.glb
// The dark cross stands on a bare black rock, as two openly licensed photos show it: "Kurisumala.JPG" by Visakh wiki and "Vagamon Kurisumala - വാഗമൺ കുരിശുമല 08.jpg" by Shijan Kaakkara.
// Both are from Wikimedia Commons (CC BY-SA), seen as copies in the Google Landmarks Dataset v2.
// Estimated: the figures beside it look life-size, which makes the cross about 4 m tall. Its spot is the peak on the map. The size of the rock and the way the cross faces are estimates too. The figures are left out.
import { writeFileSync } from "node:fs";
import { glb, shape } from "./tools.mjs";

const s = shape(), CROSS = "concrete #48443f", ROCK = "stone #4f4d49", TOP = 1.9;
// An uneven dome, longer than it is wide. Its foot reaches into the slope.
const ring = (size, y) => Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * 2 * Math.PI, r = size * (1 + 0.13 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 5 + size));
  return [r * 5.2 * Math.cos(a), y + (y > 0 ? 0.12 * Math.sin(a * 4 + size * 3) : 0), -r * 3.6 * Math.sin(a)];
});
s.skin(ROCK, [ring(1.15, -1.5), ring(1, 0.2), ring(0.8, 0.9), ring(0.5, 1.5), ring(0.2, TOP)]);
s.box(CROSS, 0, 0, 0.38, 0.32, TOP - 0.4, TOP + 4);
for (const side of [-1, 1]) s.box(CROSS, side * 0.69, 0, 1, 0.3, TOP + 2.75, TOP + 3.12);
// Toward the town, in the east.
s.turn(90);
writeFileSync(process.argv[2], glb(s));
