import { GEDTM, townGround } from "../gedtm.mjs";
import { insideOf, METERS, project } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { landFrom } from "../shapes.mjs";

const unit = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const t = unit(v); return t * t * (3 - 2 * t); };

async function coastalGround(box, say, ways) {
  const ground = await townGround(box, say, ways);
  const [s, w, n, e] = box, projection = project([(s + n) / 2, (w + e) / 2]);
  const edge = Math.round((n - s) * METERS) + 400;
  const bounds = [s - 0.003, w - 0.003, n + 0.003, e + 0.003].map((v) => v.toFixed(5));
  const coast = await overpass(`[out:json][timeout:30];way["natural"="coastline"](${bounds.join(",")});out geom;`, { rounds: 2 })
    .catch((error) => (say(`Kozhikode's shoreline could not be read: ${error.message}`), []));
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
    // Taper the shore gently into the first two inland terrain cells so Kozhikode Beach meets the Arabian Sea without a step.
    let nearest = 128 ** 2;
    for (const [a, b, dx, dy, length2] of segments) {
      if (x < Math.min(a, a + dx) - 128 || x > Math.max(a, a + dx) + 128 ||
          y < Math.min(b, b + dy) - 128 || y > Math.max(b, b + dy) + 128) continue;
      const t = unit(((x - a) * dx + (y - b) * dy) / length2);
      nearest = Math.min(nearest, (x - a - t * dx) ** 2 + (y - b - t * dy) ** 2);
    }
    const distance = Math.sqrt(nearest);
    const shore = Math.min(height, 0.04 * distance);
    return height + (shore - height) * smooth((128 - distance) / 32);
  };
}

// Kozhikode (Calicut), Kerala: historic Malabar Coast port stretching from Kozhikode Beach, Kuttichira, Mananchira, and Kallayi River across low laterite hills inland.
// OpenStreetMap has fewer than 7,000 buildings across the 12 km map, so Overture Maps fills in the unmapped neighborhoods.
export default {
  box: [11.18, 75.70, 11.34, 75.86],
  ground: coastalGround,
  groundSource: { ...GEDTM, used: "Bare ground, adjusted along the OpenStreetMap shoreline" },
  outlines: overturePieces,
  houses: unmapped,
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
  // December 1, 2026 was virtually cloud-free (0.005%) over tile 43PEN covering all of Kozhikode.
  greenery: {
    day: "S2B_MSIL2A_20261201T052159_R062_T43PEN_20261201T090052",
    cover: "ESA_WorldCover_10m_2021_v200_N09E075",
    source: {
      name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
