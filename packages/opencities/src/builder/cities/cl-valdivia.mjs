import { bareGround, GEDTM, townGround } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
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
async function promenade([lat, lon], half) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), far = half + 60, at = await bareGround([lat - far / METERS, lon - far / kx, lat + far / METERS, lon + far / kx]);
  return (x, y) => { const z = at(lat + y / METERS, lon + x / kx); return z === null ? undefined : Math.max(QUAY, z); };
}

// Valdivia, a low city between rivers and wetlands. No open laser scan covers it.
export default {
  box: [-39.95, -73.4, -39.7, -73.1], roofs, hilly: true, ground, groundSource: GEDTM,
  finer: { spots: [[-39.817532, -73.249603, 45], [-39.81705, -73.249331, 45], [-39.816526, -73.249189, 45], [-39.816089, -73.249087, 45], [-39.815603, -73.249025, 45], [-39.815163, -73.249076, 45], [-39.814629, -73.248975, 45], [-39.814101, -73.24884, 45], [-39.813572, -73.248704, 45], [-39.813048, -73.248538, 45], [-39.812529, -73.248347, 45], [-39.812011, -73.248157, 45], [-39.811559, -73.247815, 45]], read: promenade,
    // The river market's level floor, then the river beside the promenade, from OpenStreetMap's shore to the middle.
    basins: [{ up: 3.9, corners: [[-39.812492, -73.248118], [-39.813203, -73.248373], [-39.813168, -73.248536], [-39.812458, -73.248282]] }, { up: RIVER, corners: [[-39.818054, -73.249759], [-39.817542, -73.249619], [-39.81747, -73.249502], [-39.816868, -73.249256], [-39.81659, -73.249221], [-39.816104, -73.248976], [-39.816086, -73.249104], [-39.81561, -73.248976], [-39.815583, -73.249151], [-39.815188, -73.249104], [-39.815188, -73.249081], [-39.814631, -73.248976], [-39.81349, -73.248683], [-39.813158, -73.248578], [-39.811757, -73.248064], [-39.811577, -73.24783], [-39.811397, -73.247678], [-39.811182, -73.247514], [-39.811119, -73.247491], [-39.810607, -73.248531], [-39.811505, -73.249233], [-39.812853, -73.249584], [-39.814469, -73.249935], [-39.815997, -73.250286], [-39.818054, -73.25087]] }] },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
