import { bareGround, GEDTM } from "../gedtm.mjs";
import { insideOf, METERS, project } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { landFrom } from "../shapes.mjs";

const unit = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const t = unit(v); return t * t * (3 - 2 * t); };

async function coastalGround(box, say) {
  say("Reading bare ground from GEDTM30...");
  // `townGround` would cut real hillsides here, by up to 20 m, to make the lanes on them less steep. The town has few towers that could leave false hills.
  const ground = await bareGround(box);
  const [s, w, n, e] = box, projection = project([(s + n) / 2, (w + e) / 2]);
  const edge = Math.round((n - s) * METERS) + 400;
  const bounds = [s - 0.003, w - 0.003, n + 0.003, e + 0.003].map((v) => v.toFixed(5));
  const coast = await overpass(`[out:json][timeout:30];way["natural"="coastline"](${bounds.join(",")});out geom;`, { rounds: 2 })
    .catch((error) => (say(`Thalassery's shoreline could not be read: ${error.message}`), []));
  const lines = coast.map((way) => (way.geometry ?? []).filter(Boolean).map(projection.to));
  const land = (landFrom(lines, edge) ?? []).map((ring) => insideOf(ring));
  const segments = lines.flatMap((line) => line.slice(1).flatMap(([x, y], i) => {
    const [a, b] = line[i], dx = x - a, dy = y - b, length2 = dx * dx + dy * dy;
    return length2 ? [[a, b, dx, dy, length2]] : [];
  }));
  return (lat, lon) => {
    const q = projection.to({ lat, lon }), [x, y] = q;
    if (land.length && !land.some((on) => on(q))) return null;
    const height = ground(lat, lon);
    if (height === null) return null;
    // The 30 m heights blur the shore, so the ground rises from the sea there. Rocks and the walls of the old seafront may still climb steeply.
    let nearest = 128 ** 2;
    for (const [a, b, dx, dy, length2] of segments) {
      if (x < Math.min(a, a + dx) - 128 || x > Math.max(a, a + dx) + 128 ||
          y < Math.min(b, b + dy) - 128 || y > Math.max(b, b + dy) + 128) continue;
      const t = unit(((x - a) * dx + (y - b) * dy) / length2);
      nearest = Math.min(nearest, (x - a - t * dx) ** 2 + (y - b - t * dy) ** 2);
    }
    const distance = Math.sqrt(nearest);
    const shore = Math.min(height, 0.2 * distance);
    return height + (shore - height) * smooth((128 - distance) / 32);
  };
}

// Thalassery: an old port on a rocky shore, with low laterite hills and river mouths behind it. The map lacks most of the houses among the palms.
export default {
  box: [11.70, 75.43, 11.81, 75.55],
  ground: coastalGround,
  groundSource: { ...GEDTM, used: "Bare ground, adjusted along the OpenStreetMap shoreline" },
  outlines: overturePieces,
  houses: unmapped,
  // The world's heights have false pits in the sea, up to 2.7 m deep here. Heights count from the lowest spot, so those pits would lift the whole shore above the water.
  fromSea: true,
  settle: (up) => up.map((v) => Math.max(v, 0)),
  hilly: true,
  calm: true,
  joins: true,
  square: true,
  // Coconut palms stand in most gardens. The share of the typical trees is an estimate, because no open survey counts them here.
  palms: () => 0.5,
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  // December 11, 2025 was almost cloud-free (0.001%) over tile 43PEP, which covers the whole map.
  greenery: {
    day: "S2C_MSIL2A_20251211T052231_R062_T43PEP_20251211T084011",
    cover: "ESA_WorldCover_10m_2021_v200_N09E075",
    source: {
      name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
