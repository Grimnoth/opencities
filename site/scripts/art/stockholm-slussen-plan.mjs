// The plan of Slussen, for the script that lays its ground and the one that draws it. Outlines are from OpenStreetMap, in meters east and north of the map's center, and heights are above the sea.
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";

const { hypot, max, min } = Math;
export { inside };
/** How far a spot is from a line. */
export const away = (line, [x, y], closed = true) => { let least = Infinity; for (let i = 0; i + (closed ? 0 : 1) < line.length; i++) { const [a, b] = line[i], [c, d] = line[(i + 1) % line.length], t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); least = min(least, hypot(x - a - (c - a) * t, y - b - (d - b) * t)); } return least; };

/** Lake Mälaren, and the Baltic on the other side of the lock. */
export const LAKE = 0.86, SEA = 0.1;
/** The ground lies this far below the paving that the model draws. */
export const UNDER = 0.25;
/** The square over the water, and its three openings. */
export const WATER_SQUARE = [[-3, -571.5], [9.5, -577.5], [25, -585], [77.5, -610], [121.5, -633.5], [124, -631.5], [138.5, -601], [146.5, -603.5], [147.5, -601], [141, -596], [146, -585], [153, -587.5], [155, -584.5], [148.5, -580], [163.5, -547.5], [167.5, -547], [176.5, -528], [163.5, -522.5], [137, -511], [46, -470], [36.5, -491], [22.5, -520.5], [16.5, -520], [19, -524.5], [25.5, -528], [20.5, -538.5], [14, -535.5], [8.5, -536.5], [11.5, -541]];
export const BASINS = [[[20.5, -579.5], [33, -553.5], [83.5, -577.5], [71, -603]], [[44.5, -528], [58, -500], [108.5, -524.5], [95, -552]], [[30, -543.5], [35, -532.5], [136, -580], [131, -591]]];
/** Where the square meets the Baltic, which lies lower than the lake. */
export const EAST_SHORE = [[124, -631.5], [138.5, -601], [147, -599], [153, -586], [148.5, -580], [163.5, -547.5], [176.5, -528]];
/** Open water there, where the scan still saw the building site. */
export const EAST_WATER = [...[[124, -631.5], [138.5, -601], [147, -599], [153, -586], [148.5, -580], [163.5, -547.5], [176.5, -528]], [184, -516], [260, -500], [330, -640], [317, -719], [126, -629]];
/** The side of the square that meets the old town, where the ground stays up. */
export const NORTH_SIDE = [[46, -470], [137, -511], [176.5, -528]];
export const WALK = 2.5, QUAY = 2.7;
/** The upper square, from Guldgränd in the west to Katarinavägen in the east. Its north side is the edge of the building below. */
export const EDGE = [[-96.5, -598.5], [-65, -604.5], [-46.5, -590], [-56.5, -577], [-52, -573.5], [-39, -585.5], [-0.5, -603], [1.5, -606.5], [2.5, -613], [16.5, -616], [17, -610], [41, -619], [67, -632], [72, -636.5], [96, -648], [106.5, -653], [98.5, -661.5], [71, -674.5], [93.5, -683.5], [94, -703], [96, -712], [98, -730]];
export const UPPER = [...EDGE, [78, -732], [66, -752], [52, -752], [48, -741], [-1, -753], [-14, -683.5], [-62, -699], [-73, -640], [-86.5, -636.5]];
/** The quay in front of it. */
export const QUAY_SIDE = [[-125, -548], [-85, -556], [-52, -552], [-3, -571.5], [25, -585], [77.5, -610], [121.5, -633.5], [107, -656], [96, -652], [72, -640], [41, -623], [17, -618], [1.5, -613], [-0.5, -607], [-39, -590], [-52, -578], [-58, -582], [-125, -572]];
/** The middle line of the golden bridge, with the height of its road, and half its width. */
export const BRIDGE = { line: [[90, -645.5, 12.7], [104, -615.5, 11.4], [119, -583, 9.6], [133, -553, 7.6], [146, -525, 5.9], [150.5, -515, 5.4], [156, -503, 5]], half: 22.5 };
/** A spot seen from the bridge's north end: how far past the end it lies, and how far out to the east of its middle. */
export const fromEnd = ([x, y]) => { const [[a, b], [c, d]] = BRIDGE.line.slice(-2), l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l; return [(x - c) * u + (y - d) * v, (x - c) * v - (y - d) * u]; };
/** The mouth of the metro's tunnel under the square: its two sides in the wall, and the room behind it, 9 m deep. */
export const MOUTH = [[-65, -604.5], [-46.5, -590]];
export const METRO = [[-65.6, -603.9], [-45.9, -588.5], [-41, -585.5], [-33.5, -596], [-60, -617], [-70, -606.5]];
/** The front of the road tunnel under Mariaberget, from the house in the east to the west side of the ramps. The scan saw a mound over it. */
export const ROAD_MOUTH = [[-150.8, -622.6], [-163, -633.9], [-211, -645.9]];
export const RAMPS = [[-150.8, -619], [-150.8, -622.6], [-147, -634], [-161, -644], [-216, -653], [-218, -636], [-196, -606], [-150.8, -606]];
/** The foot of the house beside it, where the hill under the house pushed out in front of its wall. */
export const HOUSE = [[-88, -613], [-150.8, -619], [-150.8, -622.6], [-149.6, -632], [-89, -626]];
export const ALLEY = [[-147, -634], [-161, -644], [-158, -655], [-144, -655]];
/** Where the bridge lands on the upper square. The road lies on the ground there, and a wall under the bridge hides it. */
export const LANDING = [[70, -636], [73, -634], [108, -650.5], [106.5, -653], [96, -648], [72, -636.5]];
/** The low street and the void beside the upper square, down to the wall below Katarinavägen. */
export const LOWER = [[71, -674.5], [98.5, -661.5], [110, -655], [113, -733], [98, -730], [96, -712], [94, -703], [93.5, -683.5]];
/** Stone quays around Slussen: an outline, the part of it that is the water's edge, and how high it lies at the edge and `far` meters in. */
export const QUAYS = [
  { name: "Stadsgården", edge: [[124, -631.5], [317, -723], [335, -686], [361, -698], [516.5, -770.5], [499.5, -808.5]], ring: [[124, -631.5], [317, -723], [335, -686], [361, -698], [516.5, -770.5], [499.5, -808.5], [484, -812], [476, -798], [438, -782], [410, -770], [352, -744], [322, -733], [285, -714.5], [245, -699], [202, -679], [148, -653], [126, -649], [112, -652]], low: 2.6, high: 2.6, from: 0, far: 1 },
  { name: "Harbor", east: true, edge: [[499.5, -808.5], [520, -817], [662.5, -871.5], [706.5, -883], [1039.5, -945], [1084.5, -954.5], [1121, -965.5], [1180.5, -985.5], [1335, -1045.5]], ring: [[499.5, -808.5], [520, -817], [662.5, -871.5], [706.5, -883], [1039.5, -945], [1084.5, -954.5], [1121, -965.5], [1180.5, -985.5], [1335, -1045.5], [1331.7, -1053.9], [1177.3, -993.9], [1118.3, -974.1], [1082.3, -963.4], [1037.7, -953.8], [704.6, -891.8], [659.8, -880], [516.7, -825.4], [488, -813.5]], low: 2.9, high: 2.9, from: 0, far: 1 },
  { name: "Skeppsbron", edge: [[239, -389], [225, -416], [202, -464], [182, -515], [176.5, -528]], ring: [[176.5, -528], [182, -515], [202, -464], [225, -416], [239, -389], [196, -388], [190, -408], [180, -449], [168, -497], [165, -522]], low: 2.2, high: 4, from: 5, far: 17 },
  { name: "Kornhamn", edge: [[46, -470], [36.5, -491], [29, -486], [15.5, -470], [3.5, -458], [-4.5, -452], [-23, -441.5], [-45.5, -433], [-70, -429.5], [-84, -429.5]], ring: [[46, -470], [36.5, -491], [29, -486], [15.5, -470], [3.5, -458], [-4.5, -452], [-23, -441.5], [-45.5, -433], [-70, -429.5], [-84, -429.5], [-84, -421], [-46, -423], [-22, -430], [2, -442], [24, -455], [38, -466]], low: 2.2, high: 3, from: 6, far: 18 },
];
export const quayHeight = ({ edge, low, high, from, far }, p) => low + (high - low) * max(0, min(1, (away(edge, p, false) - from) / (far - from)));
/** The map's water, a little wider than the open water, so that its soft edge lies below the paving. */
export const WET = [[-14, -577], [-3, -582], [25, -594], [77, -619], [119, -641], [122, -634], [136, -602], [144, -598], [149, -586], [146, -581], [161, -548], [173, -529], [137, -509], [46, -469], [30, -489], [12, -520], [2, -536], [4, -544]];
/** The shore of the Baltic, moved in under the paving, so that the open sea reaches the walls. It takes the place of the map's shore between its two ends. */
export const SHORE_UNDER = [[1335, -1045.5], [1331, -1051], [1178.4, -991.1], [1119.2, -971.2], [1083, -960.4], [1038.3, -950.9], [705.2, -888.9], [660.6, -877.2], [517.9, -822.6], [491.4, -811.7], [508.6, -773.4], [358.4, -703.4], [337.9, -694], [319.3, -731], [121.4, -637], [133, -598], [143, -592], [141, -580], [157, -549], [170, -526], [176, -513], [189, -481], [196.5, -462], [205, -442.5], [219, -414], [233, -386], [239, -389]];
/** The lake west of the square, where the scan still saw the building site. */
export const WEST_WATER = [[-3, -571.5], [11.5, -541], [9, -536], [19, -524.5], [22.5, -520.5], [36.5, -491], [20, -478], [-90, -530], [-125, -540], [-125, -547.5], [-85, -555.5], [-52, -551.5]];
export const WEST_WET = [[-125, -543], [-125, -553], [-85, -561], [-52, -557], [-3, -576], [20, -560], [16, -530], [-20, -510], [-90, -530]];
