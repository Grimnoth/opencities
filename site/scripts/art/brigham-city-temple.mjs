// The Brigham City Utah Temple as a few plain sections: the hall, its corners, the two towers and spires, in one white. No windows, ribs, carving or statue.
// The plan follows OpenStreetMap. Heights are estimated from openly licensed photos on Wikimedia Commons against the published height of 165 feet.
//   node site/scripts/art/brigham-city-temple.mjs OUT.glb
import { gon, kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(), WALL = "paint #eceae4", ROOF = "paint #d6d4cd", LOW = -3;
const box = (x0, x1, y0, y1, z0, z1, m = WALL) => k.prism(m, rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0), z0, z1, { base: z0 > 0.05 });
box(-12.4, 12.5, -11.3, 11.6, LOW, 19); box(-12.4, 12.5, -9, 9.3, 19, 19.8, ROOF);
for (const s of [-1, 1]) {
  const x = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
  for (const [y0, y1] of [[5.8, 13.4], [-13.2, -5.8]]) box(...x(12.3, 18.6), y0, y1, LOW, 21.6);
  box(...x(10.8, 19.4), -5.8, 5.8, LOW, 27);                 // the tower's foot
  box(...x(19.4, 21.1), -3.7, 3.7, LOW, 22.5);               // the end front
  box(...x(12, 18.4), -3.2, 3.2, 27, 33.6);                  // the belfry
  box(...x(13, 17.4), -2.2, 2.2, 33.6, 35);
  const c = s * 15.2; k.skin(ROOF, [[gon(c, 0, 1.8, 8), 35], [gon(c, 0, 0.14, 8), 47.6]]);
  k.lathe(WALL, c, 0, [[0.14, 47.5], [0.24, 47.8], [0.14, 48.1], [0.01, 48.8]], 8);
}
box(21.1, 24.7, -3.6, 3.2, 3.6, 4.4, ROOF); for (const y of [-3.2, 2.8]) box(24, 24.5, y - 0.25, y + 0.25, LOW, 3.6);
k.save(out);
