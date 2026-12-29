import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The terrace of the Cristo Bendicente above San Javier. The satellites took the statue for a house of 15 m. */
const CRISTO = [[-65.36115, -26.79647], [-65.36075, -26.79647], [-65.36075, -26.79611], [-65.36115, -26.79611]];

/** Huts that a satellite saw in the middle of a big swimming pool, where the map has no building. */
export const afloat = ({ ring }) => {
  const mean = (i) => ring.reduce((sum, p) => sum + p[i], 0) / ring.length;
  return Math.hypot((mean(1) + 26.80274) * 111320, (mean(0) + 65.22173) * 99340) < 30;
};

/** A satellite outline of more than 4,000 square meters where the heights of 2023 found nothing. The ones on these maps are citrus groves and sports pitches. A smaller one may be a newer roof. */
export const bare = ({ ring, m }) => {
  const twice = ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + (x - ring[0][0]) * (b - ring[0][1]) - (a - ring[0][0]) * (y - ring[0][1]); }, 0);
  return !m && (Math.abs(twice) / 2) * 111320 * 99340 > 4000;
};

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), [...buildings.map(lineOf).filter((l) => l.length > 3), CRISTO]);
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "95_EPSG_32720_2023_06_30.json", zone: 20, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces.filter((p) => !afloat(p)), at).filter((p) => !bare(p)) };
}

/**
 * Wide roofs that the world's heights took for ground, which put false hills of 6 to 12 m under them. Each is a box: its middle, the angle of its long side in degrees from the east, and its length and width in meters.
 * The names are ways and relations of OpenStreetMap. Those without one come from satellites.
 */
const WIDE_ROOFS = [
  [-26.88306, -65.2085, 74, 283, 126], // w93153627
  [-26.8352, -65.25296, 76, 170, 149], // w93808874
  [-26.83695, -65.2537, 76, 212, 114], // w93809836
  [-26.86397, -65.20125, 71, 145, 146], // w95207334
  [-26.79498, -65.20749, 77, 137, 232], // w95810906
  [-26.77831, -65.2136, 81, 100, 205], // w97811671
  [-26.81767, -65.20276, 78, 142, 52], // w485371368
  [-26.79556, -65.19884, 9, 108, 190], // w790614310
  [-26.83602, -65.26375, 84, 241, 217], // w1409360794
  [-26.80094, -65.20488, 78, 238, 107], // r17075340
  [-26.83046, -65.2489, 77, 96, 144],
  [-26.83917, -65.15511, 78, 118, 109],
  [-26.83761, -65.15482, 78, 164, 100],
  [-26.83148, -65.25499, 78, 157, 90],
  [-26.79037, -65.25797, 49, 93, 103],
  [-26.82227, -65.26778, 80, 175, 278], // w96019008
  [-26.7362, -65.2537, 77, 430, 214], // w96551034
  [-26.74808, -65.25442, 80, 94, 144], // w1349127540
  [-26.84481, -65.14418, 0, 80, 100],
];

/** The plane closest to some spots of [x, y, height], as a function of x and y. */
function plane(spots) {
  const rows = [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => spots.reduce((sum, [x, y, z]) => sum + [1, x, y][i] * [1, x, y, z][j], 0)));
  for (let i = 0; i < 3; i++) {
    const by = rows[i][i];
    rows[i] = rows[i].map((v) => v / by);
    for (let k = 0; k < 3; k++) if (k !== i) { const f = rows[k][i]; rows[k] = rows[k].map((v, j) => v - f * rows[i][j]); }
  }
  return (x, y) => rows[0][3] + rows[1][3] * x + rows[2][3] * y;
}

const FLAT = 25, EDGE = 90;

/** Lays the ground under those roofs, and 25 m around them, on the slope of the land 90 m away. In between it blends into the land's own height. */
export function leveled(ground) {
  return WIDE_ROOFS.reduce((under, [lat0, lon0, angle, long, wide]) => {
    const ky = 111320, kx = ky * Math.cos((lat0 * Math.PI) / 180), c = Math.cos((angle * Math.PI) / 180), s = Math.sin((angle * Math.PI) / 180);
    const around = Array.from({ length: 32 }, (_, i) => (i * Math.PI) / 16).map((a) => {
      const u = Math.sign(Math.cos(a)) * (long / 2) + EDGE * Math.cos(a), v = Math.sign(Math.sin(a)) * (wide / 2) + EDGE * Math.sin(a), x = u * c - v * s, y = u * s + v * c;
      return [x, y, under(lat0 + y / ky, lon0 + x / kx)];
    }).filter(([, , z]) => z !== null);
    if (around.length < 32) return under;
    const level = plane(around);
    return (lat, lon) => {
      const z = under(lat, lon), x = (lon - lon0) * kx, y = (lat - lat0) * ky;
      const far = Math.hypot(Math.max(0, Math.abs(x * c + y * s) - long / 2), Math.max(0, Math.abs(y * c - x * s) - wide / 2));
      if (z === null || far >= EDGE) return z;
      const t = Math.min(1, (EDGE - far) / (EDGE - FLAT));
      return z + (level(x, y) - z) * t * t * (3 - 2 * t);
    };
  }, ground);
}

// San Miguel de Tucumán lies on a plain at about 430 m, and the Sierra de San Javier rises behind Yerba Buena, west of it. No open laser scan covers them. The box holds both cities, because their maps overlap.
export default {
  box: [-26.95, -65.5, -26.7, -65.08], roofs, mountains: true,
  ground: async (box, say, ways, options) => leveled(await townGround(box, say, ways, options)), groundSource: { ...GEDTM, used: "Ground heights, with the land under the widest roofs laid on the slope around it" },
  // Gardens, street trees and groves that nobody has mapped. May 1, 2026 had no clouds, at the end of the rainy season. By September the grass is dry and brown.
  greenery: { day: "S2B_MSIL2A_20260501T141709_R010_T20JKR_20260501T175603", cover: "ESA_WorldCover_10m_2021_v200_S27W066",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
