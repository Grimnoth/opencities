import { heights } from "../canada.mjs";
import { EMPTY } from "../scotland.mjs";
import { valley } from "../valley.mjs";

// Squamish, British Columbia, at the head of Howe Sound under the Stawamus Chief. The national mosaic joins surveys of 2016 to 2020 here, and has gaps on the upper slopes, where the world's heights fill in.
// `moved` was measured on the walls of 5,141 buildings: the map lies this far east and north of the same roofs in the scan. By neighborhood it runs from 0 to 1.75 m west.
// The scan leaves out the Garibaldi Highlands, about 1,100 houses on the slope northeast of town, whose heights are estimates.
const MOVED = [-0.9, 0.4];
/** Both ends of each bridge, where a height every 20 m is too coarse to meet the road. */
const BRIDGES = [[49.72927,-123.14092], [49.70177,-123.14451], [49.70204,-123.14451], [49.72893,-123.14212], [49.69272,-123.16147], [49.73368,-123.11444], [49.73371,-123.11389], [49.70524,-123.11453], [49.69396,-123.16043], [49.73054,-123.14552], [49.73121,-123.14504], [49.66056,-123.17592], [49.66049,-123.17625], [49.70124,-123.14465], [49.70508,-123.11479], [49.67157,-123.16144], [49.67132,-123.16164], [49.66069,-123.1751], [49.68942,-123.1469], [49.68987,-123.14672], [49.67132,-123.16127], [49.72951,-123.14062], [49.67171,-123.16121], [49.66068,-123.17544], [49.72882,-123.14241], [49.6952,-123.14571], [49.69523,-123.14609], [49.69171,-123.16263], [49.66014,-123.17726], [49.6708,-123.13141], [49.67048,-123.13039], [49.7573,-123.13664], [49.7573,-123.13606], [49.67532,-123.13245]];
/** Bare ground around one spot, a height every meter, in meters above the sea. */
async function fine(center, half) {
  const wide = Math.ceil(half) + 2, { up, n } = await heights("ground", center, wide, MOVED);
  return (x, y) => { const c = Math.floor(x + wide), r = Math.floor(wide - y), v = c >= 0 && r >= 0 && c < n && r < n ? up[r * n + c] : EMPTY; return v === EMPTY ? undefined : v / 10; };
}

// With a height every 15 m, the ground of these mountains was one piece of 17 MB, and handing it to the graphics chip froze the page. With 20 m it is under 10.3 MB.
export default { ...valley({
  box: [49.63, -123.28, 49.8, -123.01], moved: MOVED, step: 20, since: 420_000_000, tallest: 20, flown: "from surveys of 2016 to 2020",
  streets: [[49.7, -123.155, 1100], [49.702, -123.13, 900], [49.735, -123.13, 1500], [49.745, -123.115, 1200], [49.765, -123.15, 1300], [49.79, -123.15, 900]],
  day: ["S2C_MSIL2A_20250812T190931_R056_T10UDA_20250813T002416", "S2C_MSIL2A_20250812T190931_R056_T10UEA_20250813T002416"], conifers: [0.6, 0.9],
}), finer: { spots: BRIDGES.map((q) => [...q, 30]), read: fine, rough: 0.2 } };
