import { above, canada, heights, HRDEM } from "../canada.mjs";
import { decksIn } from "../england.mjs";
import { area, METERS, project, tidy } from "../geo.mjs";
import { remeasured, trusted, withoutTrees } from "../lidarbc.mjs";
import { cells } from "../measure.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { EMPTY } from "../scotland.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// Saint John, New Brunswick. The national mosaic uses the survey of 2025 here, so new port cranes and buildings are in it.
// `moved` was measured on the walls of 5,153 buildings spread over the map. By neighborhood it runs from 0.25 m west to 0.5 m east and from 0.25 to 0.75 m north.
const BOX = [45.2, -66.2, 45.35, -65.93], MOVED = [0.17, 0.5], scan = canada({ moved: MOVED }), WEST = METERS * Math.cos((45.274 * Math.PI) / 180);
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean);

/** OpenStreetMap numbers its outlines in order. One past this number was drawn after the survey, so the building may be newer than the scan. */
const DRAWN_SINCE = 1_430_000_000;
/** Leaves out the buildings where the scan of 2025 saw bare ground: hundreds that were torn down, such as an old mall and oil tanks. A corner of a tree over the plot doesn't save them. */
export function withoutGone(buildings, { up, n, half, center }, since = DRAWN_SINCE) {
  const { to } = project(center);
  let gone = 0;
  for (const b of buildings) {
    if (!b.tags || b.id > since) continue;
    const ring = tidy(lineOf(b).map(to)), seen = [];
    if (ring) cells(ring, half, n, (k) => { if (up[k] !== EMPTY) seen.push(up[k]); });
    if (seen.length < 15 || seen.sort((x, y) => x - y)[Math.floor(seen.length * 0.8)] >= 15) continue;
    b.tags.building = "no";
    gone++;
  }
  return gone;
}

/** Buildings that neither OpenStreetMap nor Microsoft has, such as the port's biggest shed and some new apartment houses. Their corners are read off the scan, as [longitude, latitude]. */
const SEEN = [
  [[-66.064405,45.255914],[-66.063071,45.257116],[-66.063897,45.25757],[-66.06523,45.256369]],
  [[-66.088033,45.284967],[-66.087788,45.285067],[-66.088251,45.285631],[-66.088496,45.285532]],
  [[-66.110521,45.292002],[-66.110359,45.292649],[-66.110669,45.292687],[-66.110831,45.292041]],
  [[-66.032756,45.302915],[-66.032477,45.303255],[-66.032914,45.303433],[-66.033194,45.303092]],
  [[-66.105563,45.248148],[-66.105362,45.248276],[-66.105844,45.248652],[-66.106045,45.248524]],
  [[-66.023744,45.304639],[-66.023624,45.304798],[-66.024096,45.304974],[-66.024216,45.304816]],
  [[-66.015731,45.27506],[-66.015079,45.27506],[-66.015079,45.275249],[-66.015731,45.275249]],
  [[-66.105331,45.264516],[-66.104769,45.264692],[-66.104884,45.264872],[-66.105445,45.264696]],
  [[-66.061546,45.274722],[-66.061275,45.274763],[-66.061381,45.275115],[-66.061652,45.275075]],
  [[-66.069225,45.272534],[-66.068946,45.272737],[-66.069197,45.272908],[-66.069475,45.272705]],
  [[-66.078378,45.275225],[-66.078158,45.275236],[-66.078196,45.27561],[-66.078415,45.275599]],
  [[-66.065793,45.253875],[-66.065545,45.254099],[-66.06571,45.25419],[-66.065958,45.253966]],
  [[-66.081193,45.286318],[-66.081025,45.286522],[-66.081263,45.286618],[-66.08143,45.286414]],
];

/** Colors and kinds of windows of the best-known towers, estimated from the openly licensed photos in SOURCES.md. `concrete;glass` gives windows in long strips. */
const LOOKS = {
  w159919326: ["#aca08e", "concrete;glass"], // Brunswick Square
  r9808176: ["#cbc3b7", "concrete;glass"], // The hotel over its shops
  w705299878: ["#d3cec2", "concrete"], // City Hall
  w159765199: ["#a1978a", "concrete;glass"], // Brunswick House
  w150578855: ["#b6a78c", "concrete;glass"], // J.D. Irving
  w611886447: ["#c8b99e", "stone"], // Irving Oil
  w160050291: ["#7d3a33", "brick"], // Hilton
  w134529564: ["#8a5648", "brick"], // Admiral Beatty
  w1500638053: ["#50565b", "concrete;glass"], // The first building of Fundy Quay
  w159765135: ["#8f8b84", "stone"], // Trinity Church
};
export function looked(buildings, sections = [], looks = LOOKS) {
  const found = new Map();
  for (const b of buildings) { const look = looks[`${(b.type ?? "way")[0]}${b.id}`]; if (look && b.tags) { [b.tags["building:colour"], b.tags["building:material"]] = look; found.set(b.id, look); } }
  // The parts that the scan found have numbers of their own: the building's, times 100, and up.
  for (const s of sections) { const look = found.get(Math.floor(s.id / 100)); if (look && s.tags) [s.tags["building:colour"], s.tags["building:material"]] = look; }
}

/** Storage tanks are plain steel, one height all the way across, with no windows. Returns their numbers. */
export function plainTanks(buildings, { up, n, half, center }) {
  const { to } = project(center), tanks = new Set();
  for (const b of buildings) {
    if (b.tags?.man_made !== "storage_tank" || !b.tags.building || b.tags.building === "no") continue;
    const ring = tidy(lineOf(b).map(to)), seen = [];
    if (ring) cells(ring, half, n, (k) => { if (up[k] !== EMPTY) seen.push(up[k]); });
    if (seen.length < 5) continue;
    b.tags.height = (seen.sort((x, y) => x - y)[Math.floor(seen.length * 0.6)] / 10).toFixed(1);
    b.tags["building:material"] ??= "metal";
    b.tags["building:colour"] ??= "#dcdcd6";
    delete b.tags["building:levels"]; delete b.official;
    tanks.add(b.id);
  }
  return tanks;
}

/**
 * Where the scan's tall, uneven spots are cranes, containers, fences and the edges of the Harbour Bridge, and not trees. In meters east and north of the middle of the map.
 * `YARDS` are the port on both sides of the harbor and the wharf at Fort La Tour. `SPANS` are the middle lines of the bridge and its ramps, and of the road and the railway over the Reversing Falls.
 * The shelter around Carleton Martello Tower during its repairs isn't a ring of trees either.
 */
const MIDDLE = [45.274, -66.066];
const YARDS = [
  [[-760, -1100], [-640, -1290], [-540, -1400], [-280, -1580], [20, -1590], [100, -1700], [40, -1950], [-60, -2080], [20, -2250], [500, -2250], [480, -1600], [330, -1400], [-50, -800], [-330, -640], [-640, -640]],
  [[30, -200], [110, -350], [200, -380], [300, -720], [420, -960], [640, -1180], [700, -1260], [900, -1260], [900, -850], [470, -830], [400, -760], [290, -500], [260, -360], [240, -200]],
  [[-400, -20], [-420, -330], [-350, -345], [-150, -130], [-195, -20]],
];
const SPANS = [
  [[-730, -300], [-700, -400], [-625, -1100], [-640, -1200]], [[-730, -300], [-690, -200], [-620, -100], [-500, -10], [-300, 90]],
  [[-700, -300], [-620, -200], [-590, -110], [-620, -20], [-700, -20]], [[-700, -20], [-670, -60], [-710, -250]],
  [[-1712, -1659], [-1534, -1566]], [[-1865, -1710], [-1533, -1512]], [[-807, -2449], [-805, -2444]],
];
const within = (ring, x, y) => ring.reduce((c, [a, b], i) => { const [p, q] = ring[(i || ring.length) - 1]; return b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a ? !c : c; }, false);
const beside = (line, x, y) => Math.min(...line.slice(1).map(([a, b], i) => { const [p, q] = line[i], k = Math.max(0, Math.min(1, ((x - p) * (a - p) + (y - q) * (b - q)) / ((a - p) ** 2 + (b - q) ** 2))); return Math.hypot(x - p - k * (a - p), y - q - k * (b - q)); }));
/** Whether a treetop in the scan can be a tree. */
export function canGrow({ lat, lon }) {
  const x = (lon - MIDDLE[1]) * WEST, y = (lat - MIDDLE[0]) * METERS;
  return !YARDS.some((r) => within(r, x, y)) && !SPANS.some((l) => beside(l, x, y) < 20);
}
/** Woods hold far more trees than the map has room for, so those along the streets count four times: uptown with its squares, the North End, the West Side, the East Side and Millidgeville. Each is a spot and how far it goes, in meters. */
const STREETS = [[45.2715, -66.056, 950], [45.279, -66.056, 700], [45.281, -66.08, 1100], [45.254, -66.083, 1500], [45.246, -66.105, 1100], [45.281, -66.03, 900], [45.302, -66.09, 900]];
const worth = (lat, lon) => (STREETS.some(([a, b, far]) => Math.hypot((lon - b) * WEST, (lat - a) * METERS) < far) ? 4 : 1);

/** Roofs for the map's buildings, and for those that Microsoft found in aerial photos and the map lacks. Where the laser saw nothing stand, there is no building. A shed is left out. */
async function roofs(buildings, box, options) {
  const { center, drawn = [], say = () => {} } = options, grid = { ...(await above(center, Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40, MOVED)), center };
  say(`${withoutGone(buildings, grid)} buildings on the map were gone when the scan was made.`);
  // `area` takes half meters and gives square meters.
  const size = (ring) => Math.abs(area(ring.map(([lon, lat]) => [lon * WEST * 2, lat * METERS * 2]))), taken = buildings.map((b) => lineOf(b).map((q) => [q.lon, q.lat])).filter((l) => l.length > 3);
  const pieces = unmapped([...SEEN.map((ring) => ({ ring, main: true })), ...await scan.settled(await overturePieces(box, say), box, center)], taken).filter((q) => size(q.ring) >= 45);
  const houses = pieces.map(({ ring }, i) => ({ type: "way", id: i + 1, tags: { building: "house" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) }));
  remeasured(drawn, grid);
  const back = trusted(buildings, grid), fitted = await scan.roofs([...buildings, ...houses], box, options), own = new Set(buildings.map((b) => b.id));
  back(fitted.sections);
  const tanks = plainTanks(buildings, grid);
  looked(buildings, fitted.sections);
  return {
    ...fitted, sections: withoutTrees(fitted.sections.filter((s) => own.has(Math.floor(s.id / 100)) && !tanks.has(Math.floor(s.id / 100))), buildings, grid),
    houses: pieces.flatMap((q, i) => (houses[i].official?.rise || Number(houses[i].tags.height) >= 2.2 ? [{ ring: q.ring, m: Number(houses[i].tags.height) || undefined, official: houses[i].official }] : [])),
  };
}

/** How high raised roads stand, read from the scan at the spot where the map has a bridge. Estimated heights left the Harbour Bridge up to 9 m and the bridge over the Reversing Falls 12 m too low. */
async function bridges(box) {
  const center = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], half = Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40, kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  const at = decksIn(await heights("ground", center, half, MOVED), await heights("top", center, half, MOVED), { half, low: 0, tallest: 45 });
  return (lat, lon, expected) => at((lon - center[1]) * kx, (lat - center[0]) * METERS, expected);
}

export default {
  box: BOX, mostTrees: 60000, ground: scan.ground, whole: true, step: 16, hilly: true, joins: true, roofs, bridges,
  groundSource: { ...HRDEM, used: "Bare ground, and heights and shapes of roofs, from the survey of 2025" },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Buildings that OpenStreetMap doesn't have" },
  trees: { source: { ...HRDEM, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 60000, worth })(box)).filter(canGrow).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < 0.35 ? CONE : ROUND })), every: true },
};
