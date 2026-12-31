import { heights } from "../canada.mjs";
import { EMPTY } from "../scotland.mjs";
import { valley } from "../valley.mjs";

// Fernie, British Columbia, in the Elk Valley among the Lizard Range and the Three Sisters. The national mosaic joins surveys of 2016, 2017 and 2023 here, and has gaps on the upper slopes, where the world's heights fill in.
// `moved` was measured on the walls of 1,589 buildings: the map lies this far east and north of the same roofs in the scan.
const MOVED = [0.25, 1.75];
/** Both ends of each bridge, where a height every 20 m is too coarse to meet the road. */
const BRIDGES = [[49.50432,-115.06958], [49.50445,-115.06934], [49.50372,-115.07066], [49.51969,-115.06143], [49.5187,-115.06157], [49.47047,-115.07578], [49.49595,-115.06393], [49.49574,-115.06785], [49.49543,-115.06811], [49.49557,-115.06407], [49.53221,-115.04637], [49.53221,-115.04604], [49.52251,-115.05937], [49.52234,-115.05961], [49.49678,-115.03812], [49.49646,-115.03835], [49.49711,-115.03792], [49.49654,-115.05526], [49.49676,-115.05499], [49.47085,-115.07572], [49.51757,-115.06134], [49.52206,-115.05998], [49.47105,-115.07565], [49.5036,-115.07089], [49.50031,-115.03879], [49.50014,-115.03853], [49.49624,-115.05183], [49.4761,-115.06449], [49.48931,-115.06643], [49.48957,-115.06632], [49.52723,-115.06916], [49.53136,-115.07469]];
/** Bare ground around one spot, a height every meter, in meters above the sea. */
async function fine(center, half) {
  const wide = Math.ceil(half) + 2, { up, n } = await heights("ground", center, wide, MOVED);
  return (x, y) => { const c = Math.floor(x + wide), r = Math.floor(wide - y), v = c >= 0 && r >= 0 && c < n && r < n ? up[r * n + c] : EMPTY; return v === EMPTY ? undefined : v / 10; };
}

// With a height every 15 m, the ground of these mountains was one piece of 17 MB, and handing it to the graphics chip froze the page. With 20 m it is under 10 MB.
export default { ...valley({
  box: [49.4, -115.2, 49.58, -114.94], moved: MOVED, step: 20, since: 420_000_000, tallest: 22, flown: "from surveys of 2016 to 2023",
  streets: [[49.504, -115.063, 1500], [49.515, -115.052, 1000], [49.488, -115.07, 900], [49.463, -115.087, 900]],
  day: ["S2C_MSIL2A_20250823T183941_R070_T11UPQ_20250824T000120", "S2C_MSIL2A_20250823T183941_R070_T11UPR_20250824T000120"], conifers: [0.5, 0.88],
}), finer: { spots: BRIDGES.map((q) => [...q, 30]), read: fine, rough: 0.2 } };
