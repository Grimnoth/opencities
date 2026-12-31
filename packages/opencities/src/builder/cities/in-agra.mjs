import { GEDTM, townGround } from "../gedtm.mjs";
import { area, METERS } from "../geo.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Outlines that are left out, as [latitude, longitude, meters around]: at least nine tenths of each stands in water of this map, or it is a building that is drawn already. A computer read these from pictures, and the map has water, a landmark or the same house there. Make the list again when the water or the outlines change. */
const LEFT_OUT = [
  [27.181275, 78.018576, 10], [27.234026, 77.998922, 8], [27.205273, 77.964958, 7], [27.236431, 77.998917, 3],
];
const stays = ({ ring }) => { const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n, k = Math.cos((y * Math.PI) / 180); return !LEFT_OUT.some(([lat, lon, m]) => Math.hypot((x - lon) * k, y - lat) * METERS < m); };

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Paved ground of the monuments, as [latitude, longitude, meters to the east and west, meters to the north and south]. The satellite took terraces and kiosks for houses there. */
const GROUNDS = [
  [27.17359, 78.042193, 150, 213], // the Taj Mahal's garden and river terrace
  [27.192868, 78.030995, 27, 27], // the terrace of Itimad-ud-Daulah's tomb
  [27.220419, 77.950372, 62, 62], // the arcades around Akbar's tomb
];
const paved = GROUNDS.map(([lat, lon, e, n]) => { const x = e / (METERS * Math.cos((lat * Math.PI) / 180)), y = n / METERS; return [[lon - x, lat - y], [lon + x, lat - y], [lon + x, lat + y], [lon - x, lat + y]]; });

/** Where the world's ground heights hold a false hill, because the satellite saw the monument itself, as [latitude, longitude, meters around]: 15 m under Akbar's tomb and 3 m under its south gate. The gardens there are flat. */
const HILLS = [[27.220419, 77.950372, 95], [27.21743, 77.95033, 55]];
async function ground(...ask) {
  const was = await townGround(...ask), spots = HILLS.map(([lat, lon, r]) => {
    const e = METERS * Math.cos((lat * Math.PI) / 180), ring = Array.from({ length: 24 }, (_, i) => { const a = (i / 12) * Math.PI, x = r * Math.cos(a), y = r * Math.sin(a); return [x, y, was(lat + y / METERS, lon + x / e)]; }).filter(([, , z]) => z !== null);
    // Inside, the height comes from the ground all around, the nearest most.
    return (la, lo) => { const x = (lo - lon) * e, y = (la - lat) * METERS; if (Math.hypot(x, y) >= r) return null; let z = 0, n = 0; for (const [a, b, c] of ring) { const w = 1 / ((x - a) ** 2 + (y - b) ** 2 + 1); z += c * w; n += w; } return z / n; };
  });
  return (lat, lon) => { for (const flat of spots) { const z = flat(lat, lon); if (z !== null) return z; } return was(lat, lon); };
}

/** Blocks of flats whose floors are published, as [latitude, longitude, meters around, floors]. The satellite reads them too tall: 64 to 68 m for 14 and 15 floors. */
const FLATS = [
  [27.1506, 78.0498, 60, 15], // Shanker Greens: https://www1.housing.com/in/buy/projects/page/236247-swami-nirman-shanker-greens-phase-1-by-swami-nirman-pvt-ltd-in-shamsabad
];
/** Meters in a floor of flats, with a little for the roof. */
const FLOOR = 3.2;
const counted = (q) => { const [x, y] = q.ring[0], flat = FLATS.find(([lat, lon, r]) => Math.hypot((x - lon) * Math.cos((lat * Math.PI) / 180), y - lat) * METERS < r); return flat && q.m > flat[3] * FLOOR ? { ...q, m: flat[3] * FLOOR } : q; };

/** The satellite sees about 4 m, so a small piece beside a tower reads the tower's height: 34 square meters came out 40 m tall. No piece may be taller than three times its width. */
const slender = (q) => {
  if (!(q.m > 12)) return q;
  const [x0, y0] = q.ring[0], k = Math.cos((y0 * Math.PI) / 180), wide = Math.sqrt(Math.abs(area(q.ring.map(([x, y]) => [(x - x0) * k * METERS * 2, (y - y0) * METERS * 2]))));
  return q.m > wide * 3 ? { ...q, m: Math.round(Math.max(12, wide * 3) * 10) / 10 } : q;
};

/** OpenStreetMap has about 2,000 of the city's houses, so the rest come from Overture. Almost none has a height, so those come from Google's satellite heights of 2023. They flatten domes, so the monuments have models of their own. */
async function roofs(buildings, box, { say }) {
  // Limra Square: the map gives it 5 m and four floors, and the satellite reads 18 m, so only its floors count.
  for (const b of buildings) if (b.type === "way" && b.id === 682380462 && b.tags?.height === "5") { const { height, ...rest } = b.tags; b.tags = rest; }
  const pieces = unmapped(await overturePieces(box, say), [...buildings.map(lineOf).filter((l) => l.length > 3), ...paved]);
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "39_EPSG_32644_2023_06_30.json", zone: 44 }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at).map(counted).map(slender).filter(stays) };
}

// Agra, flat land on both banks of the Yamuna. `hilly`: without it the riverbank below the Taj Mahal and the fort counts as flat.
export default {
  box: [27.128, 77.93, 27.258, 78.076], ground, groundSource: GEDTM, hilly: true, calm: true, roofs, joins: true, square: true,
  // October 20, 2026, after the monsoon and without a cloud.
  greenery: { day: "S2C_MSIL2A_20261020T052841_R105_T43RGL_20261020T101804", cover: ["ESA_WorldCover_10m_2021_v200_N27E078", "ESA_WorldCover_10m_2021_v200_N27E075"], source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
