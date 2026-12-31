import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** A roof that a satellite saw in the water of a dock, where the map has no building. */
const afloat = (p) => p.ring?.some(([lon, lat]) => Math.hypot((lat + 34.86472) * 111320, (lon + 57.89141) * 91330) < 8);

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "95_EPSG_32721_2023_06_30.json", zone: 21, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces.filter((p) => !afloat(p)), at) };
}

/**
 * Wide roofs that the world's heights took for ground, which put false hills under them, by their way on OpenStreetMap. Each is a box: its middle, the angle of its long side in degrees from the east, its length and width, how far around it the
 * ground is level, and where the land's own height begins again, all in meters.
 */
const WIDE_ROOFS = [
  [-34.9138575, -57.989049, 0, 0, 0, 145, 210], // 119937010, the football stadium. Its hill was over 30 m high.
  [-34.90721, -57.998753, 48, 253, 240, 25, 90], // 119936997, a supermarket
  [-34.905442, -57.997395, 72, 210, 158, 25, 90], // 119937015, a supermarket
  [-34.854331, -57.9409, 92, 499, 133, 25, 90], // 359373272, a hall in Ensenada
  [-34.944579, -57.977389, 138, 105, 308, 25, 90], // 738376462, a hall
];

/** Lays the ground under those roofs level with the land around it, at the middle height of 32 spots just past each false hill. */
export function leveled(ground) {
  return WIDE_ROOFS.reduce((under, [lat0, lon0, angle, long, wide, flat, edge]) => {
    const ky = 111320, kx = ky * Math.cos((lat0 * Math.PI) / 180), c = Math.cos((angle * Math.PI) / 180), s = Math.sin((angle * Math.PI) / 180);
    const around = Array.from({ length: 32 }, (_, i) => (i * Math.PI) / 16).map((a) => {
      const u = Math.sign(Math.cos(a)) * (long / 2) + edge * Math.cos(a), v = Math.sign(Math.sin(a)) * (wide / 2) + edge * Math.sin(a);
      return under(lat0 + (u * s + v * c) / ky, lon0 + (u * c - v * s) / kx);
    }).filter((z) => z !== null).sort((a, b) => a - b);
    if (!around.length) return under;
    const level = around[around.length >> 1];
    return (lat, lon) => {
      const z = under(lat, lon), x = (lon - lon0) * kx, y = (lat - lat0) * ky;
      const far = Math.hypot(Math.max(0, Math.abs(x * c + y * s) - long / 2), Math.max(0, Math.abs(y * c - x * s) - wide / 2));
      if (z === null || far >= edge) return z;
      const t = Math.min(1, (edge - far) / (edge - flat));
      return z + (level - z) * t * t * (3 - 2 * t);
    };
  }, ground);
}

// La Plata lies on flat land between the Río de la Plata and farmland, 50 km from Buenos Aires. No open laser scan covers it.
export default {
  box: [-35.04, -58.095, -34.8, -57.81], roofs, lighter: { stray: 6, least: 40 }, step: 50,
  ground: async (box, say, ways, options) => leveled(await townGround(box, say, ways, options)), groundSource: { ...GEDTM, used: "Ground heights, with the football stadium and four big halls laid level with the land around it" },
  // Street trees, gardens and groves that nobody has mapped. November 25, 2026 had no clouds, late in spring.
  // The size of the plots is typical, not measured.
  greenery: { plot: [150, 90], tile: 15, day: "S2B_MSIL2A_20261125T133839_R124_T21HVB_20261125T184549", cover: "ESA_WorldCover_10m_2021_v200_S36W060",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
