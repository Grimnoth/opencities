import { EA, EMPTY, englandGround, englandRoofs, englandTrees, heights } from "../england.mjs";
import { METERS } from "../geo.mjs";

/** Named bridges that are closed to cars, by map id, as [lat, lon, meters above the sea]. Their decks are read by hand from the same scan, because they are only 2 to 4 m wide. Each line goes on past the bridge until the map's own ground is as high, so people can walk onto it. The Harbour Walkway is newer than the scan, so its height is a guess: just above the water, or above the bank where the map draws that into the water. */
const FOOTBRIDGES = {
  // Narroways Footbridge
  4852989: [[51.472787, -2.574058, 32.6], [51.472845, -2.57399, 33.6], [51.473101, -2.573687, 36.4]],
  // Wickham Bridge
  15411915: [[51.482431, -2.550396, 12.5], [51.482416, -2.550464, 13.3], [51.482393, -2.550567, 13.4], [51.482371, -2.550666, 13.4], [51.48234, -2.550745, 13.1], [51.482286, -2.550839, 12.5]],
  // Bristol & Bath Railway Path
  15527319: [[51.460364, -2.563985, 21.5], [51.460376, -2.563964, 21.9], [51.460549, -2.563679, 22.3], [51.460722, -2.563395, 22.6], [51.460791, -2.563281, 20.5]],
  16193304: [[51.461311, -2.562398, 22.4], [51.461364, -2.562321, 24], [51.461454, -2.562191, 24], [51.461487, -2.562143, 23]],
  22744099: [[51.468931, -2.550063, 40.6], [51.468973, -2.549988, 41.9], [51.469094, -2.549772, 42], [51.469136, -2.549697, 40.8]],
  // Kings Weston Bridge
  32197427: [[51.492348, -2.657549, 78], [51.492369, -2.65747, 79], [51.492394, -2.657376, 79.2], [51.492419, -2.657282, 79.2], [51.492426, -2.657256, 78.7]],
  // Canada Way
  61189524: [[51.442254, -2.625971, 13.5], [51.442262, -2.625914, 14.2], [51.442289, -2.625713, 14.6], [51.442302, -2.625614, 13.7]],
  // Fairfield Footbridge
  112816309: [[51.470592, -2.582598, 42.3], [51.470566, -2.58259, 42.6], [51.470486, -2.582566, 43], [51.470413, -2.582551, 43], [51.47034, -2.582533, 43], [51.470268, -2.582512, 42.7], [51.470196, -2.582499, 42.2], [51.470163, -2.582495, 42], [51.470118, -2.582489, 41]],
  // Langton Street Bridge
  126353353: [[51.445882, -2.585645, 8.2], [51.445805, -2.585544, 10.4], [51.445737, -2.585454, 11.1], [51.445668, -2.585364, 11.3], [51.4456, -2.585274, 11.1], [51.445531, -2.585184, 10.4], [51.445483, -2.58512, 9.4]],
  // The Accommodation Bridge
  127984858: [[51.448692, -2.625807, 11.5], [51.448644, -2.625893, 12.9], [51.448586, -2.625997, 13.4], [51.448527, -2.626102, 13.6], [51.448479, -2.626188, 12]],
  // Lovers Walk
  145688195: [[51.468294, -2.599697, 45.6], [51.468254, -2.599664, 46.4], [51.468185, -2.599606, 47], [51.468117, -2.599549, 47], [51.468048, -2.599491, 46.8], [51.468008, -2.599458, 45.9]],
  // Peel Street
  171887607: [[51.46214, -2.57786, 10.1], [51.462155, -2.577897, 10.5], [51.462236, -2.578098, 10.3], [51.46226, -2.578159, 9.4]],
  // Bristol & Bath Railway Path
  218735185: [[51.460751, -2.563266, 20.7], [51.460695, -2.563359, 22.4], [51.460524, -2.56364, 22.2], [51.460354, -2.563921, 21.9], [51.460329, -2.563962, 21.1]],
  // Chocolate Path
  1442577083: [[51.44658, -2.611568, 5.9], [51.446556, -2.611766, 8.6], [51.446551, -2.611802, 8.6], [51.446533, -2.61204, 8.5], [51.446538, -2.612068, 8.5], [51.446559, -2.612208, 6.6]],
  // Harbour Walkway, which floats on the harbor
  1451373832: [[51.451128, -2.580117, 8.2], [51.451085, -2.579961, 8.4], [51.451042, -2.579805, 8.6], [51.450998, -2.579649, 8.5], [51.450984, -2.579598, 8.5], [51.450962, -2.579554, 8.5], [51.450938, -2.57951, 8.6], [51.450869, -2.579381, 8.6], [51.450799, -2.579251, 8.5], [51.45073, -2.579122, 8.5], [51.45066, -2.578993, 8.8], [51.450591, -2.578863, 9], [51.450522, -2.578734, 9.2], [51.450452, -2.578604, 9], [51.450383, -2.578475, 8.9], [51.450314, -2.578345, 8.6], [51.450244, -2.578216, 8.4], [51.450175, -2.578086, 8.2], [51.450106, -2.577956, 7.9], [51.450037, -2.577827, 7.7], [51.449945, -2.577741, 7.5], [51.449852, -2.57766, 7.2], [51.449758, -2.57758, 7], [51.449664, -2.5775, 6.9]],
  1559350737: [[51.451258, -2.580715, 8], [51.451299, -2.580672, 7.8]],
  1562546515: [[51.451299, -2.580672, 7.8], [51.451246, -2.580542, 7.6], [51.451206, -2.580401, 7.7], [51.451167, -2.580259, 7.9], [51.451128, -2.580117, 8.2]],
  1562564932: [[51.449664, -2.5775, 6.9], [51.449574, -2.57742, 6.9], [51.449502, -2.577356, 7.1], [51.44938, -2.577325, 7.3], [51.449278, -2.577299, 7.6], [51.449177, -2.577274, 7.8], [51.449075, -2.577248, 8]],
};

/** The height of a measured bridge, by its map id, at a point in meters from the map's center. Undefined for every other road. */
function roadSurvey(p, low) {
  const lines = Object.fromEntries(Object.entries(FOOTBRIDGES).map(([id, l]) => [id, l.map(([lat, lon, up]) => [...p.exact({ lat, lon }).map((v) => v / 2), up - low])]));
  return (id, x, y) => {
    let best;
    for (const [i, [bx, by, b]] of (lines[id] ?? []).entries()) if (i) {
      const [ax, ay, a] = lines[id][i - 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), off = Math.hypot(ax + dx * t - x, ay + dy * t - y);
      if (!(off >= best?.off)) best = { off, up: a + (b - a) * t };
    }
    return best?.up;
  };
}

/** Low road bridges by [latitude, longitude, meters around it]: Old Market Roundabout and Winterstoke Underpass. The scan leaves less room under them than the road below needs on this map, and the street beside one jumped by 2 m, so their heights are worked out. The last three are short paths at the height of the street: Mary-le-Port Street, the Whitchurch Railway Path and the west end of the Chocolate Path. Raised to the scan's height, their ends hung 1 to 2 m over the ground. */
const LOW = [[51.45565, -2.58372, 65], [51.44074, -2.62475, 40], [51.45517, -2.59062, 15], [51.41799, -2.55518, 15], [51.44603, -2.61674, 18]];

/** How high the scan sees a road on a bridge, in meters above the sea: the middle of 25 spots, so a car or a railing doesn't count. Many streets here cross a river or a railway far below them, and sagged into it when their heights were worked out. */
async function bridges([south, west, north, east], say = () => {}) {
  say("Reading the heights of bridges from the Environment Agency's laser scan...");
  const center = [(south + north) / 2, (west + east) / 2], half = Math.ceil(((north - south) * METERS) / 2) + 5, { up, n } = await heights("last", center, half, 1), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return (lat, lon) => {
    if (LOW.some(([a, b, r]) => Math.hypot((lat - a) * METERS, (lon - b) * kx) < r)) return null;
    const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
    if (c < 2 || r < 2 || c > n - 3 || r > n - 3) return null;
    for (let j = r - 2; j <= r + 2; j++) for (let i = c - 2; i <= c + 2; i++) if (up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length > 12 ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : null;
  };
}

// Bristol, whose Avon Gorge falls about 80 m in 100 m, so the ground needs a height every 10 m, and bare rock on its cliffs. The laser scan measures its roofs, bare ground and trees.
export default {
  box: [51.35, -2.75, 51.56, -2.45], ground: englandGround, whole: true, mountains: true, step: 10, roofs: englandRoofs, joins: true, footbridges: FOOTBRIDGES, roadSurvey, bridges,
  source: { ...EA, used: "Bare ground, heights and shapes of roofs, and towers that the map has no sections for" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: englandTrees },
};
