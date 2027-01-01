import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Two houses that a satellite saw on open water, one in the west and one in the north. */
const FALSE = [[-31.35417, -64.26295], [-31.34952, -64.17194]];
const real = ({ ring }) => !FALSE.some(([lat, lon]) => ring.some(([x, y]) => Math.hypot((x - lon) * 95000, (y - lat) * 111320) < 25));

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "95_EPSG_32720_2023_06_30.json", zone: 20, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces.filter(real), at) };
}

// Córdoba lies in the valley of the Suquía, and the Sierras Chicas rise west of it. No open laser scan covers it.
// Its 652,000 joined houses stand further apart than those of a denser city, so they make many small blocks. `lighter` and ground heights 50 m apart keep the whole city within the memory limit.
export default {
  box: [-31.56, -64.35, -31.27, -64.02], roofs, lighter: { stray: 8, least: 50 }, step: 50, mountains: true, ground: townGround, groundSource: GEDTM,
  // Gardens, street trees and groves that nobody has mapped. April 16, 2026 had no clouds, at the end of the rainy season. By September the grass is dry and brown.
  // The fields around the city are large. 150 by 90 m is typical, not measured. Squares of green of 300 m instead of 100 need far fewer outlines for the same land.
  greenery: { plot: [300, 180], tile: 15, day: "S2C_MSIL2A_20260416T142031_R010_T20JLL_20260416T192908", cover: "ESA_WorldCover_10m_2021_v200_S33W066",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
