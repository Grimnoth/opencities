import { inside, METERS, middle } from "../geo.mjs";
import { tiers, tooTall } from "../lazio.mjs";
import { unmapped } from "../rio.mjs";
import { beyondTown, flownIn, footOf, groundFrom, ISLAND, islandSea, islandSpots, oldGrid, roofIn, TOWNS, townLines, townSpots, townVolumes } from "../sicily.mjs";

/** Italy's old grid is this far from UTM zone 33 here, in meters. It holds a correction of 0.9 m west and 1.5 m north, found by laying the corners of the region's buildings over OpenStreetMap's. */
const turn = oldGrid([2020001.85, -0.9]);
/** The old towns of Taormina and Castelmola, drawn roughly by hand, as [longitude, latitude]. */
const OLD_TOWNS = [
  [[15.2800, 37.8495], [15.2830, 37.8480], [15.2870, 37.8495], [15.2905, 37.8515], [15.2925, 37.8535], [15.2895, 37.8555], [15.2860, 37.8540], [15.2825, 37.8525]],
  [[15.2750, 37.8570], [15.2790, 37.8565], [15.2795, 37.8590], [15.2760, 37.8600]],
];
const roof = roofIn(OLD_TOWNS, "canal");

/** Two squares held up by walls above the slope. The survey has only a height or two on each, and contour lines of the drop below pull the rest down. `up` is how high the west and east ends are, from those heights and the foot of the buildings around. */
const TERRACES = [
  { up: [206.4, 204.2], corners: [[37.85159, 15.28531], [37.85147, 15.28536], [37.85142, 15.28552], [37.85143, 15.28609], [37.85162, 15.28597], [37.85172, 15.28611], [37.85178, 15.28602], [37.85156, 15.28548]] },
  { up: [208.9, 207.5], corners: [[37.85114, 15.28251], [37.85095, 15.28254], [37.85091, 15.28286], [37.85095, 15.28325], [37.85108, 15.28325], [37.85118, 15.28286]] },
];
const terraces = TERRACES.flatMap(({ up: [west, east], corners }) => {
  const ring = corners.map(([lat, lon]) => [lon, lat]), lons = ring.map((q) => q[0]), lats = ring.map((q) => q[1]), [w, e, s, n] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)], out = [];
  for (let lat = s; lat <= n; lat += 0.00002) for (let lon = w; lon <= e; lon += 0.000025) if (inside([lon, lat], ring)) out.push([lon, lat, west + ((east - west) * (lon - w)) / (e - w)]);
  return out;
});

const reads = new Map();
/** The towns' map measures the ground at the foot of every building too. The island's map fills in the slopes between, and says where the sea begins. */
const ground = (box, say) => {
  const key = String(box);
  if (!reads.has(key)) reads.set(key, Promise.all([islandSea(box), townSpots(box, turn), townVolumes(box, turn, say).then(footOf), townLines(box, turn), islandSpots(box)]).then(([sea, ...lists]) => { const land = groundFrom([...lists.flat(), ...sea.line, ...terraces]); return (lat, lon) => (sea.wet(lat, lon) ? 0 : land(lat, lon)); }));
  return reads.get(key);
};
/** The same ground around one spot, for `finer`: from meters east and north of it. */
const close = async ([lat, lon], half) => {
  const dy = half / METERS, kx = METERS * Math.cos((lat * Math.PI) / 180), at = await ground([lat - dy, lon - half / kx, lat + dy, lon + half / kx]);
  return (x, y) => at(lat + y / METERS, lon + x / kx);
};
/** The level floor inside the walls of Castelmola's castle, on a crag that falls 40 m on its north side. */
const CASTLE = [[37.859445, 15.277129], [37.859463, 15.277176], [37.859476, 15.277268], [37.859476, 15.277348], [37.85944, 15.277348], [37.859404, 15.277444], [37.859413, 15.277498], [37.859393, 15.277582], [37.859298, 15.277575], [37.85924, 15.277489], [37.859278, 15.277359], [37.859352, 15.277199], [37.859338, 15.277154], [37.859377, 15.277095]];

/** The road up to Castelmola winds around the crag below the castle on a ledge. The survey blurs the ledge into the rock, and the road then climbed 24 m up the cliff and down again. It rises evenly here instead, between the surveyed heights at both ends of each piece. `wide` is how far the ledge reaches to each side, in meters. */
export const LEDGES = [
  { up: [479, 486.4], wide: 6, line: [[37.86003, 15.27722], [37.85993, 15.27719], [37.85989, 15.27716], [37.85973, 15.27699], [37.8597, 15.27697], [37.85966, 15.27696], [37.85963, 15.27697], [37.8596, 15.27698], [37.85958, 15.27701], [37.85956, 15.27708], [37.85957, 15.27713], [37.85969, 15.27729]] },
  { up: [489.1, 495.4], wide: 6, line: [[37.85969, 15.27746], [37.85959, 15.27745], [37.85953, 15.27746], [37.85948, 15.27749], [37.85943, 15.27755], [37.85941, 15.27762], [37.85936, 15.27771], [37.85932, 15.2778], [37.85925, 15.27787], [37.85915, 15.27795]] },
];
/** A row of small level floors, each a little higher than the last. */
export function ledge({ up: [from, to], wide, line }, step = 1.5) {
  const kx = METERS * Math.cos((line[0][0] * Math.PI) / 180), at = line.map(([lat, lon]) => [lon * kx, lat * METERS]), long = at.slice(1).map(([x, y], i) => Math.hypot(x - at[i][0], y - at[i][1])), whole = long.reduce((a, b) => a + b, 0), out = [];
  let gone = 0;
  long.forEach((length, i) => {
    const [a, b] = [at[i], at[i + 1]], [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length], n = Math.ceil(length / step);
    for (let k = 0; k < n; k++) {
      // Each floor overlaps the next, so a bend leaves no gap on its outside.
      const spot = (along, side) => [(a[1] + uy * along - ux * side) / METERS, (a[0] + ux * along + uy * side) / kx], [s, e] = [(length * k) / n - step, (length * (k + 1)) / n + step];
      out.push({ corners: [spot(s, -wide), spot(e, -wide), spot(e, wide), spot(s, wide)], up: from + ((to - from) * (gone + (length * (k + 0.5)) / n)) / whole });
    }
    gone += length;
  });
  return out;
}

/** The towns' map counts a whole block from its lowest foot, and the island's counts from the ground in the middle of a roof. The viewer counts from the average ground at the corners of each house (`footing` in `engine/hills.ts`), so that is where its height has to start, and its roof then comes out where the survey has it. Otherwise a house higher up in a block came out up to 15 m too tall. Every roof is at least 3 m above the ground in the middle and 1 m above the highest corner, so none sinks into its slope. */
export const uphill = (q, at) => {
  const up = ([lon, lat]) => at(lat, lon), corners = q.ring.map(up), mid = up(middle(q.ring)), zero = corners.reduce((a, b) => a + b, 0) / corners.length, roof = (q.island ? mid : q.ground) + q.m;
  return Number.isFinite(zero + mid) ? { ...q, m: Math.round((Math.max(roof, mid + 3, Math.max(...corners) + 1) - zero) * 10) / 10 } : q;
};
/** The towns' own map, and from the island's map the buildings that it leaves out. */
const outlines = async (box, say) => { const town = await townVolumes(box, turn, say), at = await ground(box, say); return [...town, ...(await beyondTown(town, box, at))].map((q) => uphill(q, at)); };

/** Three houses in the towns' map that OpenStreetMap draws already, a little to one side, as [latitude, longitude, meters around]. */
const LEFT_OUT = [[37.81974, 15.254628, 5], [37.819351, 15.253362, 5], [37.848963, 15.286501, 5]];
export const stays = ({ ring }) => { const [lon, lat] = middle(ring), k = Math.cos((lat * Math.PI) / 180); return !LEFT_OUT.some(([y, x, m]) => Math.hypot((lon - x) * k, lat - y) * METERS < m); };

/** OpenStreetMap leaves out about half the buildings here, most of them in the middle of Taormina. They come from the towns' map. The island's map draws whole blocks as one shape, so it adds none. */
const houses = (pieces, taken) => unmapped(pieces.filter((q) => !q.island && q.m >= 2.5).map((q) => ({ ...q, main: true })), taken).map((q) => ({ ...q, official: roof({}, q.ring, q.m) })).filter(stays);

// Taormina with Castelmola, Giardini Naxos and Letojanni. The heights stop at the gutter, so `roof` puts a typical one on top, and the panel never shows the total.
export default {
  box: [37.80, 15.23, 37.905, 15.345], outlines, sections: (pieces, ...rest) => tiers(pieces.filter((q) => !q.island), ...rest), houses, doubt: flownIn(2003), wrong: tooTall, towers: true, roof,
  // Etna's summit is 28 km away, past where the country around a map usually ends.
  mountains: true, far: 36_000,
  greenery: {
    day: "S2C_MSIL2A_20260428T094031_R036_T33SWB_20260428T131913", cover: "ESA_WorldCover_10m_2021_v200_N36E015", dry: true,
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland and where wild trees stand, and the colors of Etna and the country around the map" },
  },
  ground,
  // Isola Bella, the castle, and the level squares in front of the cathedral and at the clock tower, on a slope too steep for the usual heights.
  finer: { spots: [[37.8502, 15.3006, 110], [37.85932, 15.27735, 75], [37.85100, 15.28290, 50], [37.85145, 15.28545, 50]], read: close, basins: [{ corners: CASTLE, up: 528.6 }, ...LEDGES.flatMap((l) => ledge(l))] },
  source: { ...TOWNS, used: "Ground heights, buildings that OpenStreetMap leaves out, and heights of buildings that the map has no height for, up to the gutter" },
  groundSource: { ...ISLAND, used: "Ground heights between the towns' own, and heights of the buildings that the towns' map leaves out" },
};
