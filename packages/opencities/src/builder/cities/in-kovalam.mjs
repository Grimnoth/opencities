import { readFileSync } from "node:fs";
import { bareGround, GEDTM } from "../gedtm.mjs";
import { insideOf, METERS, project } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { landFrom } from "../shapes.mjs";

/** How steeply the ground may rise from the sea: gently behind a beach, and like a cliff on the rocky headlands, where the lighthouse stands. NEAR is how far inland that reaches, in meters. Hills farther in keep their full height. */
const SAND = 0.08, ROCK = 0.7, NEAR = 200;
/** The seaport's outline on OpenStreetMap (way 1126744103). It was built on the sea after the world's heights were measured, so they are at sea level there. QUAY is how high its ground is: an estimate, typical of a container port. */
const PORT = [[8.37268, 76.9939], [8.36606, 76.99929], [8.36689, 77.00042], [8.36613, 77.00343], [8.36523, 77.00433], [8.36475, 77.00513], [8.36626, 77.00616], [8.36702, 77.00538], [8.36792, 77.00431], [8.36806, 77.00359], [8.37015, 77.00237], [8.37127, 77.00133], [8.37272, 76.99987], [8.37393, 76.99889], [8.37601, 76.99619], [8.37483, 76.99547], [8.37273, 76.99396]], QUAY = 4.5;
/** Coconut palms cover the lighthouse's headland and stand behind the beaches in every photo. Elsewhere, 60% of the typical trees is a guess. */
const COAST = [[8.4, 76.9715], [8.3932, 76.9715], [8.3905, 76.9732], [8.3868, 76.9768], [8.3829, 76.9797], [8.3815, 76.9835], [8.376, 76.987]], PALMS_NEAR = 220;

/** Bare ground that meets the sea along OpenStreetMap's shoreline. The world's heights come every 30 m, so without this a beach ends in a step. */
async function shoreGround(box) {
  const ground = await bareGround(box), [s, w, n, e] = box, { to } = project([(s + n) / 2, (w + e) / 2]);
  const bounds = [s - 0.003, w - 0.003, n + 0.003, e + 0.003].map((v) => v.toFixed(5));
  const found = await overpass(`[out:json][timeout:30];way["natural"~"^(coastline|beach)$"](${bounds.join(",")});out tags geom;`);
  const linesOf = (kind) => found.filter((way) => way.tags?.natural === kind).map((way) => (way.geometry ?? []).filter(Boolean).map(to));
  const coast = linesOf("coastline"), land = (landFrom(coast, Math.round((n - s) * METERS) + 400) ?? []).map((ring) => insideOf(ring));
  const onPort = insideOf(PORT.map(([lat, lon]) => to({ lat, lon })));
  const piecesOf = (lines) => lines.flatMap((line) => line.slice(1).map((b, i) => [line[i], [b[0] - line[i][0], b[1] - line[i][1]]]));
  const shore = piecesOf(coast), beaches = linesOf("beach"), sand = piecesOf(beaches), onSand = beaches.map((ring) => insideOf(ring));
  /** Meters to the nearest of some pieces. Positions are in half meters. */
  const nearest = (pieces, p, far) => {
    let least = far * 2;
    for (const [[x, y], [dx, dy]] of pieces) {
      if (p[0] < Math.min(x, x + dx) - least || p[0] > Math.max(x, x + dx) + least || p[1] < Math.min(y, y + dy) - least || p[1] > Math.max(y, y + dy) + least) continue;
      const t = Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1)));
      least = Math.min(least, Math.hypot(p[0] - x - t * dx, p[1] - y - t * dy));
    }
    return least / 2;
  };
  return (lat, lon) => {
    const p = to({ lat, lon });
    if (land.length && !land.some((on) => on(p))) return null;
    const height = ground(lat, lon);
    if (height === null) return null;
    const inland = nearest(shore, p, NEAR), off = onSand.some((on) => on(p)) ? 0 : nearest(sand, p, NEAR);
    // A beach keeps its gentle slope, and the ground behind it climbs from there.
    const slope = Math.min(Math.max(0, height), inland < NEAR || off < NEAR ? inland * SAND + off * (ROCK - SAND) : Infinity);
    return onPort(p) ? Math.max(slope, QUAY) : slope;
  };
}

/** Overture's outlines, without cranes, stacks of containers, boats and stones. Those are the small ones in the seaport, and all of them on its yard, on its quay and on the breakwaters. SMALL is in square meters. */
const SMALL = 150, YARD = [[8.3758, 76.9945], [8.3738, 76.9966], [8.3726, 76.9978], [8.3691, 77.0009], [8.3672, 77.0004], [8.3655, 76.9994], [8.3646, 76.9985], [8.3715, 76.993]], WALLS = [[[8.3759, 76.9868], [8.3764, 76.9874], [8.3745, 76.9897], [8.3735, 76.9907], [8.373, 76.9896]], [[8.3725, 76.9935], [8.369, 76.9905], [8.366, 76.9893], [8.355, 77.0005], [8.354, 76.999], [8.366, 76.985], [8.372, 76.991]], [[8.377, 76.9929], [8.3752, 76.9915], [8.3749, 76.9908], [8.3757, 76.9907], [8.3773, 76.9922]]];
async function ashore(box, say) {
  // Outlines with their middle, or more than a third of them, on a road or in water of this map. Listed as [latitude, longitude] of their middle.
  const misplaced = new Set(JSON.parse(readFileSync(new URL("./data/in-kovalam-misplaced.json", import.meta.url), "utf8")).map((q) => q.map((v) => v.toFixed(6)).join()));
  const flat = ([lat, lon]) => [lon * METERS * Math.cos((box[0] * Math.PI) / 180), lat * METERS], [yard, port, ...walls] = [YARD, PORT, ...WALLS].map((ring) => insideOf(ring.map(flat)));
  return (await overturePieces(box, say)).filter(({ ring }) => {
    if (misplaced.has([1, 0].map((k) => (ring.reduce((t, q) => t + q[k], 0) / ring.length).toFixed(6)).join())) return false;
    const q = ring.map(([lon, lat]) => flat([lat, lon])), middle = [0, 1].map((k) => q.reduce((t, v) => t + v[k], 0) / q.length), size = Math.abs(q.reduce((t, [x, y], i) => { const [a, b] = q[(i + 1) % q.length]; return t + x * b - a * y; }, 0)) / 2;
    return !yard(middle) && !walls.some((on) => on(middle)) && !(port(middle) && size < SMALL);
  });
}

// Kovalam, south of Trivandrum: beaches between rocky headlands, the lighthouse on one of them, and the harbor and seaport of Vizhinjam.
export default {
  box: [8.34, 76.94, 8.4199, 77.03],
  ground: shoreGround,
  groundSource: { ...GEDTM, used: "Bare ground, adjusted along the OpenStreetMap shoreline and its beaches" },
  // The world's heights have pits of 5 m in the sea beside the shore. They would lift the whole land above the water, so nothing is lower than the sea.
  mountains: true, fromSea: true, settle: (up) => up.map((v) => Math.max(v, 0)), step: 10, calm: true,
  outlines: ashore, houses: unmapped, joins: true, square: true,
  palms: (lat, lon) => (COAST.some(([a, b]) => Math.hypot((lat - a) * METERS, (lon - b) * METERS) < PALMS_NEAR) ? 0.95 : 0.6),
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  // February 11, 2025, was clear over nearly the whole coast.
  greenery: {
    day: "S2C_MSIL2A_20250211T051001_R019_T43PGK_20250211T102211",
    cover: "ESA_WorldCover_10m_2021_v200_N06E075",
    source: {
      name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
