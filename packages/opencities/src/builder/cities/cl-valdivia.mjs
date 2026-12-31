import { bareGround, GEDTM, townGround } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The north pier of Puente Cau Cau. The computers that find houses in satellite pictures took its raised deck and its control tower for a dozen houses up to 40 m tall. */
const DRAWBRIDGE = [-39.800619, -73.251913];

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3)).filter(({ ring: [[lon, lat]] }) => Math.hypot((lat - DRAWBRIDGE[0]) * METERS, (lon - DRAWBRIDGE[1]) * METERS * Math.cos((lat * Math.PI) / 180)) > 50);
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  // The files count meters from the south, so the zone says so too.
  const at = await openTops({ manifest: "97_EPSG_32718_2023_06_30.json", zone: "18 +south" }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

/** The rivers are tidal and lie at about sea level. The ground heights ripple by a meter or so there, so the lowest are evened out. */
const RIVER = 1.5, calm = (z) => (z < 3 ? Math.max(RIVER, RIVER + (z - 2) * 1.5) : z);
const ground = async (...o) => { const at = await townGround(...o); return (lat, lon) => { const z = at(lat, lon); return z === null ? z : calm(z); }; };

/** The Costanera's promenade stands on a wall beside the river, which the ground heights blur into a slope. Its height over the water is estimated from photos. */
const QUAY = 3.7;
/** The Costanera climbs north from the bridge Pedro de Valdivia. The ground heights slope across it there, so the street gets a level surface of its own: [latitude, longitude, meters above the sea], estimated from photos and from the ground around it. */
const CLIMB = [[-39.811788, -73.247752, 4.7], [-39.811688, -73.247705, 4.7], [-39.811591, -73.247661, 5.2], [-39.811435, -73.247524, 6.2], [-39.81126, -73.247372, 7.0]], HALF = 13, FADE = 12;
/** The street's height at a spot and how much it counts there, from 0 to 1. It fades out toward the upper end, where the ground takes over. */
export function costanera(lat, lon) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), line = CLIMB.map(([a, b, up]) => [(b - lon) * kx, (a - lat) * METERS, up]);
  let best = { off: Infinity }, left = 0;
  for (let i = line.length - 1; i > 0; i--) {
    const [ax, ay, az] = line[i - 1], [bx, by, bz] = line[i], dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy), t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / long ** 2)), off = Math.hypot(ax + dx * t, ay + dy * t);
    if (off < best.off) best = { off, up: az + (bz - az) * t, much: Math.min(1, (left + long * (1 - t)) / FADE) };
    left += long;
  }
  return best.off < HALF ? best : { up: 0, much: 0 };
}
async function promenade([lat, lon], half) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), far = half + 60, at = await bareGround([lat - far / METERS, lon - far / kx, lat + far / METERS, lon + far / kx]);
  return (x, y) => {
    const here = [lat + y / METERS, lon + x / kx], z = at(...here), street = costanera(...here);
    return z === null ? undefined : Math.max(QUAY, z + (street.up - z) * street.much);
  };
}

// Valdivia, a low city between rivers and wetlands. No open laser scan covers it.
export default {
  box: [-39.95, -73.4, -39.7, -73.1], roofs, hilly: true, ground, groundSource: GEDTM,
  finer: { spots: [[-39.817532, -73.249603, 45], [-39.81705, -73.249331, 45], [-39.816526, -73.249189, 45], [-39.816089, -73.249087, 45], [-39.815603, -73.249025, 45], [-39.815163, -73.249076, 45], [-39.814629, -73.248975, 45], [-39.814101, -73.24884, 45], [-39.813572, -73.248704, 45], [-39.813048, -73.248538, 45], [-39.812529, -73.248347, 45], [-39.812011, -73.248157, 45], [-39.811559, -73.247815, 45]], read: promenade,
    // The river market's level floor, then the river beside the promenade, from OpenStreetMap's shore to the middle.
    basins: [{ up: 3.9, corners: [[-39.812492, -73.248118], [-39.813203, -73.248373], [-39.813168, -73.248536], [-39.812458, -73.248282]] }, { up: RIVER, corners: [[-39.818054, -73.249759], [-39.817542, -73.249619], [-39.81747, -73.249502], [-39.816868, -73.249256], [-39.81659, -73.249221], [-39.816104, -73.248976], [-39.816086, -73.249104], [-39.81561, -73.248976], [-39.815583, -73.249151], [-39.815188, -73.249104], [-39.815188, -73.249081], [-39.814631, -73.248976], [-39.81349, -73.248683], [-39.813158, -73.248578], [-39.811757, -73.248064], [-39.811577, -73.24783], [-39.811397, -73.247678], [-39.811182, -73.247514], [-39.811119, -73.247491], [-39.810607, -73.248531], [-39.811505, -73.249233], [-39.812853, -73.249584], [-39.814469, -73.249935], [-39.815997, -73.250286], [-39.818054, -73.25087]] },
      // The Costanera runs level under the first span of the bridge Pedro de Valdivia. Its height is estimated from photos.
      { up: 4.7, corners: [[-39.811762, -73.248068], [-39.811658, -73.247933], [-39.811636, -73.247816], [-39.811681, -73.247705], [-39.811699, -73.247635], [-39.811789, -73.247635], [-39.811878, -73.247641], [-39.812166, -73.247746], [-39.812166, -73.247898], [-39.812013, -73.247956], [-39.811842, -73.247992]] }] },
  // The poplar avenue at the entrance of the Universidad Austral and the street it leads to. The map calls the whole campus's streets service roads.
  serviceStreets: new Set(["Avenida Rector Eduardo Morales Miranda", "Avenida Presidente Carlos Ibáñez del Campo"]),
  // The Plaza de la República, whose benches and bins are part of its model (site/scripts/art/valdivia-plaza.mjs).
  furnished: [[[-39.814591, -73.2462722], [-39.8146029, -73.2462465], [-39.8146166, -73.2461455], [-39.814649, -73.2459543], [-39.8146742, -73.2458052], [-39.8146652, -73.2457672], [-39.8146428, -73.2457378], [-39.814014, -73.2455585], [-39.8138346, -73.2455098], [-39.8137926, -73.2455417], [-39.8137626, -73.2457136], [-39.81373, -73.2459063], [-39.8137155, -73.2459984], [-39.8137434, -73.246048], [-39.8145605, -73.2462854]]],
  // Wetlands, meadows and gardens that nobody has mapped. December 3, 2026 had no clouds over any of it.
  greenery: { day: "S2B_MSIL2A_20261203T143649_R096_T18GXA_20261203T180636", cover: "ESA_WorldCover_10m_2021_v200_S42W075",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
