import { bareGround, GEDTM } from "../gedtm.mjs";
import { inside, insideOf, METERS, middle, project } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { landFrom } from "../shapes.mjs";

/** How steeply the ground may rise from the sea. Gentle enough for the long beaches, steep enough to keep the headland under Bekal Fort. The limit fades out between 100 and 200 m inland, so the hills keep their own heights. */
const SLOPE = 0.25, NEAR = 200, FADE = 100;
const smooth = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };

/** Bare ground that meets the sea along OpenStreetMap's shoreline. The world's heights come every 30 m, so without this a beach ends in a step. The heights are used as they are: `townGround` takes false hills under towers away, but here it would cut up to 21 m off real hillsides. */
async function shoreGround(box, say) {
  say("Reading bare ground from GEDTM30...");
  const ground = await bareGround(box), [s, w, n, e] = box, { to } = project([(s + n) / 2, (w + e) / 2]);
  const bounds = [s - 0.003, w - 0.003, n + 0.003, e + 0.003].map((v) => v.toFixed(5));
  const coast = await overpass(`[out:json][timeout:30];way["natural"="coastline"](${bounds.join(",")});out geom;`);
  const lines = coast.map((way) => (way.geometry ?? []).filter(Boolean).map(to)), land = (landFrom(lines, Math.round((n - s) * METERS) + 400) ?? []).map((ring) => insideOf(ring));
  const pieces = lines.flatMap((line) => line.slice(1).map((b, i) => [line[i], [b[0] - line[i][0], b[1] - line[i][1]]]));
  return (lat, lon) => {
    const p = to({ lat, lon });
    // The sea is level. Without a height here, the world's heights would put up to 2 m of ground under the water's edge.
    if (land.length && !land.some((on) => on(p))) return 0;
    const height = ground(lat, lon);
    if (height === null) return null;
    if (height < 0) return 0;
    // Positions are in half meters.
    let nearest = NEAR * 2;
    for (const [[x, y], [dx, dy]] of pieces) {
      if (p[0] < Math.min(x, x + dx) - nearest || p[0] > Math.max(x, x + dx) + nearest || p[1] < Math.min(y, y + dy) - nearest || p[1] > Math.max(y, y + dy) + nearest) continue;
      const t = Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1)));
      nearest = Math.min(nearest, Math.hypot(p[0] - x - t * dx, p[1] - y - t * dy));
    }
    const shore = Math.min(height, (nearest / 2) * SLOPE);
    return height + (shore - height) * smooth((NEAR - nearest / 2) / FADE);
  };
}

// The insides of the two forts.
const BEKAL = [[12.3945, 75.0308], [12.3942, 75.0328], [12.3937, 75.0336], [12.3935, 75.0343], [12.3918, 75.0344], [12.3908, 75.0342], [12.3904, 75.0332], [12.3909, 75.0325], [12.3915, 75.0317], [12.3925, 75.0312], [12.3932, 75.031]];
const CHANDRAGIRI = [[12.46882, 75.00230], [12.46891, 75.00368], [12.46903, 75.00384], [12.46968, 75.00391], [12.47013, 75.00385], [12.47085, 75.00376], [12.47096, 75.00360], [12.47090, 75.00335], [12.47062, 75.00312], [12.47037, 75.00299], [12.46934, 75.00233], [12.46909, 75.00216]];
// Bekal Fort with its walls and the dry moat before its gate. Microsoft and Google took pieces of the walls for houses.
const FORT = [[12.3930, 75.0308], [12.3934, 75.0308], [12.3934, 75.0314], [12.3939, 75.0325], [12.3939, 75.0327], [12.3944, 75.0327], [12.3944, 75.0334], [12.3938, 75.0334], [12.3936, 75.0344], [12.3928, 75.0347], [12.3922, 75.0347], [12.3913, 75.0348], [12.3907, 75.0342], [12.3904, 75.0333], [12.3910, 75.0319], [12.3924, 75.0311]].map(([lat, lon]) => [lon, lat]);
// The grass inside Chandragiri Fort, and around the shrine of Madhur Temple. Photos show both, and their edges are estimated.
const LAWNS = [[[12.46911, 75.00256], [12.46915, 75.00357], [12.46933, 75.00368], [12.46981, 75.00370], [12.47026, 75.00365], [12.47066, 75.00357], [12.47069, 75.00339], [12.47044, 75.00322], [12.47017, 75.00308], [12.46945, 75.00265]], [[12.55324, 75.00956], [12.55330, 75.01011], [12.55364, 75.01005], [12.55359, 75.00953]]];

// Kasaragod, on the Malabar coast: the town on its hill beside the Chandragiri River, the beaches to the south, and Bekal Fort on its headland 12 km away.
export default {
  box: [12.36, 74.88, 12.58, 75.11],
  ground: shoreGround,
  groundSource: { ...GEDTM, used: "Bare ground, adjusted along the OpenStreetMap shoreline" },
  outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter((q) => !inside(middle(q.ring), FORT)), taken),
  // Coconut palms stand in most gardens and along the beaches. Their share of the typical trees is a guess.
  palms: () => 0.5,
  // The world's heights have pits of up to 2.6 m in the sea and the rivers. They would lift all the land above the water, so nothing is lower than the sea.
  settle: (up) => up.map((v) => Math.max(v, 0)),
  hilly: true,
  calm: true,
  joins: true,
  square: true,
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  // December 13, 2025 was free of clouds over the whole map. The land cover comes in two squares, which meet at 75° east.
  greenery: {
    day: "S2A_MSIL2A_20251213T052241_R062_T43PDP_20251213T083109",
    cover: ["ESA_WorldCover_10m_2021_v200_N12E072", "ESA_WorldCover_10m_2021_v200_N12E075"],
    // This wide coast has fifteen times the trees that can be drawn, so they stay full around the sights: Bekal Fort, Chandragiri Fort, Malik Deenar Mosque, Madhur Temple, the lighthouse and the station.
    groves: [[12.3925, 75.034, 800], [12.4699, 75.0033, 600], [12.4844, 74.9893, 500], [12.5534, 75.01, 600], [12.5054, 74.9731, 400], [12.4913, 74.9876, 400]],
    // Inside both forts the map keeps its own green, and photos show few trees. It is one outline, with a line there and back between them.
    mapped: [...BEKAL, BEKAL[0], ...CHANDRAGIRI, CHANDRAGIRI[0]],
    lawns: LAWNS,
    source: {
      name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
