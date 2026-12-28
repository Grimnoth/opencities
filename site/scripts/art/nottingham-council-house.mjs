// Nottingham's Council House on the Old Market Square, with its lead dome.
// Its architect, T. C. Howitt, died in 1968, so the design is protected until the end of 2038 and this is a simple shape: plain walls, roofs and dome, without windows, columns, clocks or sculpture.
// The outline comes from OpenStreetMap, the height of the roofs from the Environment Agency's laser scan, and the 61 m of the dome from the published height.
// Run with: node site/scripts/art/nottingham-council-house.mjs places/gb/nottingham
import { grow, lift } from "./masonry.mjs";
import { kit, put, ringOf } from "./nottingham-kit.mjs";

const { PI, cos, sin } = Math, k = kit(), [folder] = process.argv.slice(2);
const W = "ashlar #c2bba9", LEAD = "lead #7b8085";
const PLAN = [[-52.2, -22.5], [33.1, -20.9], [32.5, -6], [27.5, -6.1], [26.2, 20.4], [-20, 18.2], [-53.5, 15.7]], EAVES = 17.8, TOP = 21.2;
/** A block over an outline, from one height to another, with a flat roof. */
const block = (plan, low, high) => { k.s.skin(W, [lift(plan, low), lift(plan, high)], { cap: false }); k.lid(LEAD, plan, high); };
block(PLAN, -2, EAVES);
{ const inner = grow(PLAN, -1.6); inner[5] = [-20, 16.6]; inner[6] = [-49, 14.4]; inner[0] = [-48.4, -20.8]; block(inner, EAVES, TOP); }
// The tower: a square with cut corners, a round drum and the dome.
{
  const C = [-9.5, -0.6], H = 8.6, cut = 3;
  block([[-H + cut, -H], [H - cut, -H], [H, -H + cut], [H, H - cut], [H - cut, H], [-H + cut, H], [-H, H - cut], [-H, -H + cut]].map(([x, y]) => [x + C[0], y + C[1]]), TOP - 0.5, 34.3);
  const ring = (r, y, n = 40) => ringOf(r, n).map(([a, b]) => [C[0] + a, y, -(C[1] + b)]);
  k.s.skin(W, [ring(7.9, 34.2), ring(7.9, 47)]);
  k.s.skin(LEAD, Array.from({ length: 10 }, (_, i) => { const a = (i / 9) * 0.45 * PI; return ring(7.4 * cos(a), 47 + 6.4 * sin(a)); }));
  k.turned(LEAD, ...C, [[1.7, 53.2], [1.7, 56.4], [0.02, 61]], 16);
}
console.log(Math.round(k.count()), "triangles");
await put(folder, k.save(), {
  id: "council-house", name: "Council House", building: "w67187268", at: [52.95344, -1.14842], source: "https://www.openstreetmap.org/way/67187268", credit: "OpenStreetMap contributors, with heights from the Environment Agency's LIDAR Composite",
  notes: "A simple shape, because the architect, T. C. Howitt, died in 1968 and his design is protected until the end of 2038. The outline is OpenStreetMap's, the height of the roof is the laser scan's, and the 61 m of the dome is the published height. The colors and the width of the tower are estimated from openly licensed photos. Windows, columns, clocks, sculpture and the lions are left out.",
});
