import { EA, englandGround, englandRoofs, englandTrees } from "../england.mjs";

/** The middles of the pitches at the Etihad Stadium and Old Trafford. The laser took the see-through edges of their roofs for trees. */
const PITCHES = [[53.48318, -2.2004], [53.46307, -2.29135]];
/** Whether a spot is on the raised floor of Piccadilly station, where the masts over the tracks looked like trees too. */
const onTracks = ({ lat, lon }) => { const x = (lon + 2.230654) * 66250, y = (lat - 53.47747) * 111320, a = 0.9324 * x - 0.3614 * y, b = 0.3614 * x + 0.9324 * y; return a > -3 && a < 365 && b > -78 && b < 36; };
const trees = async (box) => (await englandTrees(box)).filter((t) => !onTracks(t) && !PITCHES.some(([lat, lon]) => Math.hypot((t.lat - lat) * 111320, (t.lon - lon) * 66250) < 85));

// Manchester, with the parts of Salford and Trafford across the Irwell. The scan is from early 2020, so towers finished since keep the map's heights.
export default {
  box: [53.36, -2.42, 53.6, -2.08], ground: englandGround, whole: true, joins: true, rails: true, roofs: englandRoofs,
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  // Co-op Live, the velodrome and the BMX arena.
  roofed: ["w1216848400", "w167790342", "w167790343"],
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: trees },
};
