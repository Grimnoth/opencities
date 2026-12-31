import { GEDTM, townGround } from "../gedtm.mjs";
import { area, METERS } from "../geo.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Outlines that are left out, as [latitude, longitude, meters around]: at least nine tenths of each stands in water of this map, or it is a building that is drawn already. A computer read these from pictures, and the map has water, a landmark or the same house there. Make the list again when the water or the outlines change. */
const LEFT_OUT = [
  [15.45768, 73.80938, 8], [15.539224, 73.896715, 3], [15.534722, 73.877141, 3], [15.556454, 73.868549, 3],
];
export const stays = ({ ring }) => { const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n, k = Math.cos((y * Math.PI) / 180); return !LEFT_OUT.some(([lat, lon, m]) => Math.hypot((x - lon) * k, y - lat) * METERS < m); };

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The satellite sees about 4 m, so a small piece beside a tall building reads its neighbor's height. No piece may be taller than three times its width. */
export const slender = (q) => {
  if (!(q.m > 12)) return q;
  const [x0, y0] = q.ring[0], k = Math.cos((y0 * Math.PI) / 180), wide = Math.sqrt(Math.abs(area(q.ring.map(([x, y]) => [(x - x0) * k * METERS * 2, (y - y0) * METERS * 2]))));
  return q.m > wide * 3 ? { ...q, m: Math.round(Math.max(12, wide * 3) * 10) / 10 } : q;
};

/** Lattice masts for phones, as [latitude, longitude, meters around]. The satellite gave the low building at the foot of one 56 m, so it gets the usual height for its size instead. */
const MASTS = [[15.4870788, 73.8276261, 30]];
export const noMast = (q) => { const [x, y] = q.ring[0]; if (!MASTS.some(([lat, lon, r]) => Math.hypot((x - lon) * Math.cos((lat * Math.PI) / 180), y - lat) * METERS < r)) return q; const { m, own, ...rest } = q; return rest; };

/** Paving in front of Se Cathedral's doors, as [latitude, longitude, meters around]. The map has a path there, and the satellite took it for two houses. */
const PAVED = [[15.503945, 73.912721, 14]];
export const onPaving = ({ ring }) => { const n = ring.length, x = ring.reduce((t, q) => t + q[0], 0) / n, y = ring.reduce((t, q) => t + q[1], 0) / n; return PAVED.some(([lat, lon, r]) => Math.hypot((x - lon) * Math.cos((lat * Math.PI) / 180), y - lat) * METERS < r); };

/** Floors that a builder publishes for flats that the satellite reads too tall, by map id. It gave this one 42 m. */
const FLOORS = {
  1534805429: 8, // Bento Miguel Square: https://houssed.com/goa/classic-squares/classic-bento-miguel-square-133158
};

/** Where the world's ground heights hold a false hill, because the satellite saw a big building itself, as [latitude, longitude, meters around]. */
const HILLS = [
  [15.50062, 73.91128, 78], // Basilica of Bom Jesus, 7 m
  [15.5036, 73.91185, 100], // Se Cathedral and the church of St Francis beside it, 10 m
  [15.505623, 73.915207, 62], // St Cajetan, 4 m
  [15.45951, 73.83022, 75], // the university's library, 6 m
  [15.46288, 73.85684, 75], // the medical college's Medicine Block, 8 m
];
/** Ground heights without the false hills in `list`. */
export function flatten(was, list) {
  const spots = list.map(([lat, lon, r]) => {
    const e = METERS * Math.cos((lat * Math.PI) / 180), ring = Array.from({ length: 24 }, (_, i) => { const a = (i / 12) * Math.PI, x = r * Math.cos(a), y = r * Math.sin(a); return [x, y, was(lat + y / METERS, lon + x / e)]; }).filter(([, , z]) => z !== null);
    // Inside, the height comes from the ground all around, the nearest most.
    return (la, lo) => { const x = (lo - lon) * e, y = (la - lat) * METERS; if (!ring.length || Math.hypot(x, y) >= r) return null; let z = 0, n = 0; for (const [a, b, c] of ring) { const w = 1 / ((x - a) ** 2 + (y - b) ** 2 + 1); z += c * w; n += w; } return z / n; };
  });
  return (lat, lon) => { for (const flat of spots) { const z = flat(lat, lon); if (z !== null) return z; } return was(lat, lon); };
}

const ground = async (...ask) => flatten(await townGround(...ask), HILLS);

/** The satellite reads tall flats too high: all four buildings that read 33 m or more and have known floors have six to nine, so 21 to 31 m. No building here with known floors reaches higher than ten floors, so nothing without a source is drawn above nine, in meters. The hospital tower is the one exception, because its floors are higher. */
const MOST = 31, HOSPITAL = 727155564;
export const capped = (q) => (q.m > MOST ? { ...q, m: MOST } : q);

/** OpenStreetMap has about one in twelve of the houses here, so the rest come from Overture. Few have a height or floors, so the others get Google's satellite heights of 2023, which came within 3 m on average of what the mapped floors say, for buildings of up to five. */
async function roofs(buildings, box, { say }) {
  // The map calls St Augustine's Tower ruins, which are not drawn. It still stands, and it is a landmark.
  for (const b of buildings) if (b.type === "way" && b.id === 1349501088 && b.tags?.building === "ruins") b.tags = { ...b.tags, building: "tower" };
  for (const b of buildings) if (b.type === "way" && FLOORS[b.id] && !b.tags?.height && !b.tags?.["building:levels"]) b.tags = { ...b.tags, "building:levels": String(FLOORS[b.id]) };
  // The casinos on the Mandovi are ships, so they get no tiled roofs. Their white is a guess.
  for (const b of buildings) if (b.tags?.building === "ship") b.tags = { "roof:shape": "flat", "roof:colour": "#cfcfc9", "building:colour": "#e9e7e0", ...b.tags };
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3)).filter((q) => !onPaving(q));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "3b_EPSG_32643_2023_06_30.json", zone: 43 }, box);
  const added = addTops(buildings, at);
  for (const b of buildings) if (b.middle === "rough" && b.id !== HOSPITAL && +b.tags.height > MOST) b.tags = { ...b.tags, height: String(MOST) };
  return { added, houses: withTops(pieces, at).map(noMast).map(capped).map(slender).filter(stays) };
}

// Panaji, Porvorim, Reis Magos and Old Goa, on low laterite hills around the mouth of the Mandovi.
// `hilly` keeps those hills, `calm` levels the wide river, and `fromSea` brings the cliffs down to the water.
export default {
  box: [15.425, 73.79, 15.567, 73.936], ground, groundSource: GEDTM, hilly: true, calm: true, fromSea: true, roofs, joins: true, square: true,
  // Coconut palms stand in many gardens and along the river. The share of the typical trees is a guess, because no open survey counts them here.
  palms: () => 0.4,
  // November 24, 2026, after the monsoon and without a cloud.
  greenery: { day: "S2B_MSIL2A_20261124T053149_R105_T43PCT_20261124T073301", cover: "ESA_WorldCover_10m_2021_v200_N15E072", dry: true, source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
