import { GEDTM, townGround } from "../gedtm.mjs";
import { area, inside, METERS } from "../geo.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The width of a square as large as an outline of [longitude, latitude] corners, in meters. */
const wide = (ring) => { const [x0, y0] = ring[0], k = Math.cos((y0 * Math.PI) / 180); return Math.sqrt(Math.abs(area(ring.map(([x, y]) => [(x - x0) * k * METERS * 2, (y - y0) * METERS * 2])))); };

/** The satellite sees about 4 m, so a shed beside a hotel reads the hotel's height, and one under a palm reads the palm's. Nothing it measured may be taller than twice its width, or 8 m. */
const most = (ring) => Math.round(Math.max(8, wide(ring) * 2) * 10) / 10;
const slender = (q) => (q.m > most(q.ring) ? { ...q, m: most(q.ring) } : q);

/** The Careenage and the canal behind it, as [latitude, longitude] corners, from https://www.openstreetmap.org/way/25606092. */
const CAREENAGE = [[13.09602, -59.61306], [13.09585, -59.61341], [13.09602, -59.61561], [13.09532, -59.61551], [13.09534, -59.61745], [13.09521, -59.61776], [13.0953, -59.61808], [13.09592, -59.61747], [13.0963, -59.6165], [13.09656, -59.6154], [13.09622, -59.61387], [13.09648, -59.61287], [13.09717, -59.61071], [13.09614, -59.60851], [13.09616, -59.60769], [13.09669, -59.60748], [13.09799, -59.60779], [13.09917, -59.60769], [13.10012, -59.60753], [13.1018, -59.60742], [13.10189, -59.60724], [13.09955, -59.60743], [13.09697, -59.60726], [13.09591, -59.60786], [13.09684, -59.6102], [13.09687, -59.61165]];

/** The world's ground heights left the Careenage 2 to 4 m above the sea it opens to, and a hill of 8 m between it and the beach, from the roofs there. The inlet lies at sea level, and the canal behind it is taken to rise by about 3 m. The quays start 1.8 m above the water, which is an estimate. */
async function ground(box, say, ways, options) {
  const was = await townGround(box, say, ways, options), lat0 = CAREENAGE[0][0], kx = METERS * Math.cos((lat0 * Math.PI) / 180), to = (lat, lon) => [(lon - CAREENAGE[0][1]) * kx, (lat - lat0) * METERS], ring = CAREENAGE.map((q) => to(...q)), REACH = 150;
  const away = (x, y) => ring.reduce((least, [ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.min(least, Math.hypot(x - ax - t * dx, y - ay - t * dy)); }, Infinity);
  return (lat, lon) => {
    const z = was(lat, lon), [x, y] = to(lat, lon);
    if (z === null || x < -REACH - 700 || x > REACH + 700 || y < -REACH - 100 || y > REACH + 700) return z;
    const water = Math.min(1, Math.max(0, x / 450)) * 2 + Math.min(1, Math.max(0, y / 550)), wet = inside([x, y], ring), d = wet ? 0 : away(x, y);
    return wet ? Math.min(z, water) : d > REACH ? z : Math.min(z, water + 1.8 + d * 0.05);
  };
}

/** OpenStreetMap has most houses and few heights, so those come from Google's satellite heights of 2023, and the houses it lacks from Overture. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "8d_EPSG_32621_2023_06_30.json", zone: 21 }, box);
  const added = addTops(buildings, at);
  // `rough` marks a height from the satellite, so what the map says stays.
  for (const b of buildings) if (b.middle === "rough") { const ring = lineOf(b), limit = most(ring); if (parseFloat(b.tags.height) > limit) b.tags = { ...b.tags, height: String(limit) }; }
  return { added, houses: withTops(pieces, at).map(slender) };
}

// Bridgetown, on a low coral coast around the Careenage and Carlisle Bay, climbing in terraces inland.
export default {
  box: [13.05, -59.67, 13.145, -59.565], ground, groundSource: GEDTM, hilly: true, step: 20, roofs, joins: true, square: true,
  // January 12, 2025, the one day in two years without a cloud over the town. `dry`: the shallow water is bright, and nothing grows on it.
  greenery: { day: "S2B_MSIL2A_20250112T143739_R096_T21PTQ_20250112T181344", cover: "ESA_WorldCover_10m_2021_v200_N12W060", dry: true, source: { name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
