import { above, canada, heights, HRDEM } from "../canada.mjs";
import { decksIn } from "../england.mjs";
import { area, METERS } from "../geo.mjs";
import { remeasured, trusted, withoutTrees } from "../lidarbc.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { EMPTY } from "../scotland.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";
import { newer } from "./ca-london-ontario.mjs";
import { plainTanks, withoutGone } from "./ca-saint-john.mjs";

// Halifax and downtown Dartmouth, on both sides of the harbor.
// `MOVED` was measured on 32,381 walls of 18,611 buildings: OpenStreetMap lies 0.05 m west and 0.66 m north of the scan. By neighborhood it runs from 1 m west to 0.8 m east and from 0 to 2.4 m north.
const BOX = [44.55, -63.72, 44.75, -63.45], MOVED = [0, 0.6], scan = canada({ moved: MOVED }), WEST = METERS * Math.cos((44.65 * Math.PI) / 180);
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean);

/** OpenStreetMap numbers its outlines in order. One past this number was drawn after the survey, so the building may be newer than the scan. */
const DRAWN_SINCE = 640_000_000;

/**
 * The roads of the two suspension bridges, read off the scan along the middle of each: one spot every 20 m, in meters above the sea, from `from` meters before the first tower. The cables and railings beside the road stand up to 45 m higher, so the scan can't be read there without knowing which is which.
 * `line` is the two towers.
 */
const HUNG = [
  { line: [[44.661180, -63.586945], [44.664532, -63.583914]], from: -360, up: [35.8, 35.8, 35.8, 36.8, 37.4, 38.1, 39.6, 40.1, 41.5, 42, 42.7, 43.6, 44.7, 45.8, 46.2, 47.4, 48.2, 48.7, 49.5, 50.3, 51.7, 52.1, 52.6, 53.1, 53.5, 54.1, 54.3, 54.5, 54.7, 54.7, 54.7, 54.6, 54.3, 54.1, 53.6, 53.1, 52.6, 51.9, 51.4, 50.7, 49.8, 48.9, 48.4, 47.4, 46.6, 45.7, 45.2, 44, 43.1, 42.1, 41.1, 40.1, 39.5, 38.3, 37.8, 36.2, 35.2, 34.8] },
  { line: [[44.675715, -63.613755], [44.678972, -63.610907]], from: -280, up: [41, 41.5, 42, 43, 43.8, 44.4, 45.2, 46.2, 46.9, 47.7, 48.5, 49.4, 50.2, 50.9, 51.3, 51.8, 52.2, 52.5, 52.9, 53.2, 53.3, 53.4, 53.6, 53.7, 53.7, 53.8, 53.7, 53.7, 53.6, 53.5, 53.2, 53, 52.8, 52.6, 52.1, 51.5, 50.9, 50.4, 49.8, 48.6, 47.8, 47.3, 46.5, 46, 45, 44.2, 43.3, 42.4, 41.8, 40.8, 40.2, 39.4, 38.3, 37.5, 36.7, 36.3, 35.3, 34.4, 33.7, 32.9, 32.2] },
];
/** The road's height at a spot on one of them, or undefined beside it. */
export function hung(lat, lon, wide = 11) {
  for (const { line: [a, b], from, up } of HUNG) {
    const u = (b[1] - a[1]) * WEST, v = (b[0] - a[0]) * METERS, long = Math.hypot(u, v), x = (lon - a[1]) * WEST, y = (lat - a[0]) * METERS, k = ((x * u + y * v) / long - from) / 20;
    if (Math.abs(x * v - y * u) / long > wide || k < 0 || k > up.length - 1) continue;
    const i = Math.min(up.length - 2, Math.floor(k));
    return up[i] + (up[i + 1] - up[i]) * (k - i);
  }
  return undefined;
}
/** The walkway and the bike lane beside the road of the Macdonald Bridge, by map id. The map ends each in the middle of the bridge, 54 m above the water, and the builder takes no measured height for a footbridge that starts so high. So their heights are given here. */
const BESIDE = new Set([506704169, 631166194, 535913597, 631166195]);
export function roadSurvey(p, low) {
  return (id, x, y) => { if (!BESIDE.has(id)) return undefined; const { lat, lon } = p.from([x * 2, y * 2]), up = hung(lat, lon); return up === undefined ? undefined : up - low; };
}
/** How high raised roads stand, read from the scan at the spot where the map has a bridge. */
async function bridges(box) {
  const center = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], half = Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40, kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  const at = decksIn(await heights("ground", center, half, MOVED), await heights("top", center, half, MOVED), { half, low: 0, tallest: 25 });
  return (lat, lon, expected) => hung(lat, lon) ?? at((lon - center[1]) * kx, (lat - center[0]) * METERS, expected);
}

/** Bare ground around one spot, a height every meter, for the ditch and ramparts of the Citadel and of Fort Charlotte on Georges Island. */
async function fine(center, half) {
  const wide = Math.ceil(half) + 2, { up, n } = await heights("ground", center, wide, MOVED);
  return (x, y) => { const c = Math.floor(x + wide), r = Math.floor(wide - y), v = c >= 0 && r >= 0 && c < n && r < n ? up[r * n + c] : EMPTY; return v === EMPTY ? undefined : Math.max(0, v / 10); };
}

/** The middle of the map, from which the spots below are counted in meters east and north. */
const MIDDLE = [44.65, -63.585], spot = (lat, lon) => [(lon - MIDDLE[1]) * WEST, (lat - MIDDLE[0]) * METERS];
/** Transmission lines, from OpenStreetMap. The scan sees their wires, which hang in the air like rows of tall trees. */
const WIRES = [
  [[5073,3544],[5052,3561],[4760,3978],[4703,4125],[4557,4321],[4382,4577],[4262,4933],[4157,5064],[3899,5538],[2891,6403],[2836,6465],[2554,6668],[2301,6864],[2338,6968],[2351,7101],[2152,7161],[1988,7297],[1884,7175],[1603,7380],[704,6292],[-93,5339],[-188,5314],[-307,5166],[-328,5059],[-590,4740],[-759,4582],[-802,4559],[-799,4535]],
  [[1299,-1714],[1247,-1891],[1212,-2095],[1139,-2195],[1018,-2316],[844,-2373],[483,-2451],[369,-2464],[187,-2455],[36,-2395],[-696,-1950],[-810,-1873],[-1090,-1508],[-1382,-1283],[-1646,-1096],[-1737,-1063],[-2059,-1028]],
  [[-669,4157],[-836,4547],[-320,5183],[-142,5390],[-2156,6957]],
  [[1559,7309],[871,6455],[468,5980],[-735,4527],[-762,4531]],
  [[4748,593],[4682,815],[5316,1261],[5123,1868],[5131,2095],[4856,2565],[4768,3031],[4993,3417],[5064,3527],[5075,3533]],
  [[-4628,-981],[-4558,-1068],[-4544,-1364],[-4485,-1744],[-3713,-2262],[-3575,-2425],[-3408,-2981],[-2921,-3427]],
  [[-762,4531],[-817,4615],[-514,4976],[-440,5085],[-295,5244],[-180,5387],[-1706,6573]],
  [[-2907,1943],[-2909,2309],[-2751,2541],[-2581,2692],[-2323,2695],[-1785,3198],[-1393,3129],[-720,3112]],
  [[-6140,1391],[-5839,922],[-5769,830],[-5674,676],[-5463,359],[-5254,29],[-5146,-158],[-5057,-291],[-5009,-382],[-4992,-435],[-4881,-604],[-4834,-692],[-4685,-932],[-4628,-981]],
  [[-3723,150],[-3895,56],[-4373,-235],[-4606,-381],[-5198,-770],[-5923,-1125]],
  [[-799,4535],[-635,4155],[-788,3982],[-1093,3613],[-1040,3305],[-913,3201],[-730,3074]],
  [[1435,2431],[1274,2227],[1066,2399],[930,2533],[766,2667],[452,2953],[124,3221]],
  [[4748,593],[4497,299],[4445,195],[4096,-226],[4017,-314],[3756,-634]],
  [[-1717,984],[-1737,965],[-1987,1189],[-2112,1333],[-2308,1516],[-2907,1943]],
  [[4719,508],[4111,-230],[4047,-298],[3877,-516],[3761,-634]],
  [[-751,3070],[-1060,3275],[-1127,3620],[-669,4157]],
  [[3246,2397],[3184,2468],[3065,2587],[3109,2637],[3126,2676],[2612,3103],[2535,3201]],
  [[-2798,-752],[-2877,-669],[-2927,-567],[-2971,-403],[-3120,286]],
  [[-3120,286],[-3193,649],[-3253,848],[-3302,1159],[-3353,1357]],
  [[-2921,-3427],[-2944,-3504],[-2889,-3730],[-2884,-3780],[-2887,-3841],[-2900,-3880],[-2993,-4004],[-2960,-4050],[-2864,-4145],[-2715,-4312],[-2707,-4333]],
  [[2535,3201],[2224,3117],[2191,3086],[2077,2896],[2013,2802],[1936,2705]],
  [[4187,1482],[4160,1569],[3991,1652],[3964,1660],[3868,1643],[3839,1647],[3719,1701],[3550,1766]],
  [[4547,960],[4386,1177],[4250,1260],[4206,1442],[4187,1482]],
  [[-3120,286],[-3306,250],[-3580,165],[-3723,150]],
  [[1439,-1157],[1488,-1294],[1420,-1466],[1350,-1583],[1299,-1714]],
  [[-620,4192],[-394,3646]],
  [[4547,960],[4645,841],[4693,837],[4771,570],[4719,508]],
  [[-378,2966],[-342,2979],[-42,3321],[3,3358]],
  [[-382,2973],[-373,2976],[-304,3124],[-57,3409]],
  [[410,3716],[562,3913],[611,3960],[648,3981],[698,3995],[834,4018]],
  [[-57,3409],[-23,3411],[292,3811]],
  [[1435,2431],[1233,2597],[1169,2515],[1148,2514],[1036,2612]],
  [[3550,1766],[3605,1906],[3634,1913],[3660,1933],[3549,2068],[3519,2068],[3483,2086],[3444,2147]],
  [[-3389,1509],[-3229,1520],[-3113,1629],[-2968,1736]],
  [[4038,2362],[4071,2379],[4129,2448],[4196,2512],[4370,2606],[4399,2630],[4418,2659]],
  [[3764,-636],[3805,-596],[3872,-627],[4084,-791],[4127,-855]],
  [[4045,2299],[4051,2329],[3949,2581],[3933,2607],[3827,2688]],
  [[-394,3646],[-57,3409],[-61,3436]],
  [[-61,3436],[-179,3309],[-321,3136]],
  [[-2207,-1015],[-2381,-960],[-2551,-885]],
  [[-620,4192],[-762,4531]],
  [[3436,2164],[3385,2239],[3246,2397]],
  [[-2551,-885],[-2722,-811],[-2798,-752]],
  [[1610,2651],[1580,2622],[1435,2431]],
  [[-720,3112],[-506,2933]],
  [[1894,2740],[1778,2839],[1717,2812],[1675,2772]],
  [[1584,2267],[1596,2285],[1435,2431]],
  [[1390,-934],[1439,-1157]],
  [[-2968,1736],[-2907,1943]],
  [[-738,2932],[-702,2895],[-575,2792]],
  [[-4992,-445],[-4969,-432],[-4945,-483],[-4895,-557],[-4878,-554],[-4871,-558]],
  [[-321,3136],[-370,3038],[-359,3009],[-370,2973],[-380,2968]],
  [[-321,3136],[-389,2990]],
  [[4161,2325],[4085,2332],[4005,2325]],
  [[-3353,1357],[-3389,1509]],
  [[-575,2792],[-480,2909]],
  [[292,3811],[410,3716]],
  [[-2059,-1028],[-2207,-1015]],
  [[-506,2933],[-394,2961]],
  [[-720,3112],[-778,3018]],
  [[-506,2933],[-405,2973]],
  [[1659,2744],[1615,2681],[1610,2651]],
  [[-506,2933],[-413,2985]],
  [[-480,2909],[-387,2944]],
  [[-759,4582],[-709,4533],[-735,4527]],
  [[1036,2612],[978,2539]],
  [[965,2625],[905,2555]],
  [[79,3311],[3,3358]],
  [[3,3358],[-57,3409]],
  [[-696,3049],[-720,3112]],
  [[124,3221],[74,3263]],
];
/** Container terminals, the shipyard and the dockyard, where what stands tall is a crane, a stack of containers or a ship. */
const YARDS = [
  [[-3010, 2420], [-3290, 2560], [-3700, 1500], [-3300, 1480], [-2920, 1660], [-2900, 1990], [-3080, 2060]],
  [[-1200, 2420], [-1090, 2480], [-420, 1500], [220, 960], [760, 460], [720, 330], [560, 330], [120, 700], [-260, 1080], [-480, 1290], [-900, 1900]],
  [[1080, -800], [1300, -760], [1720, -1480], [1900, -1700], [2000, -2720], [1760, -2680], [1600, -2460], [1380, -2400], [1380, -2160], [1050, -2100], [1150, -1500], [1380, -1250]],
];
const within = (ring, x, y) => ring.reduce((c, [a, b], i) => { const [p, q] = ring[(i || ring.length) - 1]; return b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a ? !c : c; }, false);
/** Whether a spot lies within `far` meters of a line. */
const beside = (line, x, y, far) => line.some(([a, b], i) => { if (!i) return false; const [p, q] = line[i - 1], u = a - p, v = b - q, k = Math.max(0, Math.min(1, ((x - p) * u + (y - q) * v) / (u * u + v * v || 1))); return Math.hypot(x - p - k * u, y - q - k * v) < far; });
/** The Citadel's outer wall, counted from its middle. The edges of its walls look like low bushes in the scan. */
const FORT = [44.6475, -63.5802], WALL = [[150.9, -48.1], [68.7, -3.3], [68, 3.4], [62.4, 61.5], [58.9, 66.7], [51.1, 68.9], [-14.5, 57], [-83.4, 121.2], [-101.8, 81.8], [-151, 85.2], [-156.8, 79], [-136.8, 25.1], [-163.2, -5.6], [-150.1, -16], [-96, -43.8], [-71.9, -56.2], [-74.7, -102.1], [-69.6, -107.6], [-64.8, -107], [-25.4, -91], [28.9, -150.1], [45.5, -163.5], [71.5, -127.9], [123.5, -137.9], [129.7, -131.5], [116.2, -76.8], [150.9, -48.1]];
/** The Town Clock, whose tower looks like a tree 20 m tall. */
const CLOCK = [205.5, -7];
/** The mast on Georges Island, which looks like a tree 14 m tall. */
const MAST = spot(44.6405773, -63.5587515);
/** Whether a treetop in the scan can be a tree. Few trees here pass 25 m, and the scan's tallest spots beside houses are masts and the arms of cranes. */
export function canGrow({ lat, lon, tall }) {
  const [x, y] = spot(lat, lon), [e, n] = spot(...FORT), a = x - e, b = y - n;
  if (within(WALL, a, b) || beside(WALL, a, b, 6) || Math.hypot(a - CLOCK[0], b - CLOCK[1]) < 11 || Math.hypot(x - MAST[0], y - MAST[1]) < 7) return false;
  return tall < 25.5 && !(tall > 11 && WIRES.some((l) => beside(l, x, y, 15))) && !YARDS.some((r) => within(r, x, y)) && hung(lat, lon, 20) === undefined;
}
/** Takes the two bridges and the wires out of the scan, because the dockyard's halls under the Macdonald Bridge came out as high as its cables. A hall that the bridge covers whole has no measured height. */
const freed = new WeakSet();
function withoutSpans(grid) {
  const { up, n, half, center } = grid;
  if (freed.has(up)) return grid;
  freed.add(up);
  const each = (a, b, far, test) => {
    const at = ([x, y]) => [x + (MIDDLE[1] - center[1]) * WEST, y + (MIDDLE[0] - center[0]) * METERS], [p, q] = [at(a), at(b)], long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], seen = new Set();
    for (let t = -far; t <= long + far; t += 0.7) for (let d = -far; d <= far; d += 0.7) {
      const c = Math.floor(p[0] + u[0] * t - u[1] * d + half), r = Math.floor(half - p[1] - u[1] * t - u[0] * d), k = r * n + c;
      if (c >= 0 && r >= 0 && c < n && r < n && !seen.has(k)) { seen.add(k); if (test(up[k])) up[k] = EMPTY; }
    }
  };
  for (const { line: [a, b], from, up: heights } of HUNG) {
    const p = spot(...a), q = spot(...b), long = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (m) => [p[0] + ((q[0] - p[0]) * m) / long, p[1] + ((q[1] - p[1]) * m) / long];
    each(at(from), at(from + (heights.length - 1) * 20), 13, () => true);
  }
  for (const l of WIRES) l.slice(1).forEach((q, i) => each(l[i], q, 8, (v) => v > 110));
  return grid;
}
/** Along the streets of the peninsula and downtown Dartmouth a tree counts three times, because the woods around hold more trees than the map has room for. */
const worth = (lat, lon) => { const [x, y] = spot(lat, lon); return Math.hypot(x + 300, y + 300) < 2700 || Math.hypot(x - 1500, y - 1900) < 1300 ? 3 : 1; };

/** Towers finished after the scan, by map id, with their heights in meters. SOURCES.md has every page. The files in `buildings/` give most of them their shape. */
const NEWER = new Map([[1320465305, 111], [1238611296, 103.3], [1238611295, 32], [1238611297, 41.8], [1510394020, 88], [1300400770, 82.5], [1203844838, 78], [996722480, 72.7], [1238611321, 64], [876622709, 63], [1194725392, 55.4]]);
/** Where the map's height can't be right. The scan has 20 m for a building of seven floors that the map makes 63 m, and another of seven floors is listed with 74 m. The third is a mast. */
const WRONG = new Set([363169373, 1460182363, 863990416]);

/** Roofs for the map's buildings, and for those that Microsoft found in aerial photos and the map lacks. Where the laser saw nothing stand, there is no building. A shed is left out. */
async function roofs(buildings, box, options) {
  const { center, drawn = [], say = () => {} } = options, grid = withoutSpans({ ...(await above(center, Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40, MOVED)), center });
  for (const b of buildings) {
    if (WRONG.has(b.id)) delete b.tags.height;
    // The map has this residence twice: as a site with its name and as the two shapes that make it up.
    if (b.type !== "relation" || b.id !== 8376707) continue;
    const shape = buildings.find((o) => o.type === "way" && o.id === 358580305);
    if (shape) { shape.tags = { ...b.tags, type: "", "building:levels": "" }; b.tags = { building: "no" }; }
  }
  say(`${withoutGone(buildings, grid, DRAWN_SINCE)} buildings on the map were gone when the scan was made.`);
  // `area` takes half meters and gives square meters.
  const size = (ring) => Math.abs(area(ring.map(([lon, lat]) => [lon * WEST * 2, lat * METERS * 2]))), taken = buildings.map((b) => lineOf(b).map((q) => [q.lon, q.lat])).filter((l) => l.length > 3);
  const pieces = unmapped(await scan.settled(await overturePieces(box, say), box, center), taken).filter((q) => size(q.ring) >= 45);
  const houses = pieces.map(({ ring }, i) => ({ type: "way", id: i + 1, tags: { building: "house" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) }));
  remeasured(drawn, grid);
  const back = trusted(buildings, grid), fitted = await scan.roofs([...buildings, ...houses], box, options), own = new Set(buildings.map((b) => b.id));
  back(fitted.sections);
  newer(buildings, drawn, NEWER, fitted.sections);
  const tanks = plainTanks(buildings, grid);
  return {
    ...fitted, sections: withoutTrees(fitted.sections.filter((s) => own.has(Math.floor(s.id / 100)) && !tanks.has(Math.floor(s.id / 100))), buildings, grid),
    houses: pieces.flatMap((q, i) => (houses[i].official?.rise || Number(houses[i].tags.height) >= 2.2 ? [{ ring: q.ring, m: Number(houses[i].tags.height) || undefined, official: houses[i].official }] : [])),
  };
}

/** Meters between two ground heights. With 16, the ground and the finer squares of the forts are a list of triangles of 12 MB, and sending that to the graphics chip froze the page for 0.3 s. With 20 it is about 8 MB. `settle` puts the seabed at 0, because the lowest ground is the map's zero. */
const STEP = 20;

export default {
  box: BOX, mostTrees: 60000, ground: scan.ground, whole: true, step: STEP, hilly: true, joins: true, roofs, bridges, roadSurvey, settle: (up) => up.map((v) => Math.max(v, 0)),
  finer: { spots: [[44.6474, -63.5804, 230], [44.6412, -63.56, 200]], read: fine },
  groundSource: { ...HRDEM, used: "Bare ground, bridges, and heights and shapes of roofs" },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Buildings that OpenStreetMap doesn't have" },
  trees: { source: { ...HRDEM, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 66000, worth })(box)).filter(canGrow).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < 0.3 ? CONE : ROUND })), every: true },
};
