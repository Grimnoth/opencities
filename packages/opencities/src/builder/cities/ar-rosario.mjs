import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "95_EPSG_32720_2023_06_30.json", zone: 20, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

// Rosario lies on the high west bank of the Paraná, with the low islands of the river across the water. No open laser scan covers it.
export default {
  box: [-33.08, -60.79, -32.81, -60.47], roofs, lighter: { stray: 6, least: 40 }, step: 50, ground: townGround, groundSource: GEDTM,
  // Gardens, street trees and groves that nobody has mapped. November 28, 2026 had no clouds, late in spring.
  // The fields around the city are large. 150 by 90 m is typical, not measured.
  greenery: { plot: [300, 180], tile: 15, day: "S2A_MSIL2A_20261128T140101_R067_T20HQJ_20261128T201706", cover: ["ESA_WorldCover_10m_2021_v200_S33W063", "ESA_WorldCover_10m_2021_v200_S36W063"],
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
