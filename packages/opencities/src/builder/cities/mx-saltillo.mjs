import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "87_EPSG_32614_2023_06_30.json", zone: 14 }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

// Saltillo lies in a high, dry valley at about 1,600 m, with the Sierra de Zapalinamé behind it. No open laser scan covers it.
export default {
  box: [25.35, -101.08, 25.5, -100.92], roofs, joins: true, mountains: true, ground: townGround, groundSource: GEDTM,
  // Gardens, street trees and the wooded slopes that nobody has mapped. October 12, 2026 had almost no clouds, at the end of the rains.
  greenery: { day: "S2A_MSIL2A_20261012T171711_R112_T14RKP_20261012T234748", cover: "ESA_WorldCover_10m_2021_v200_N24W102",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
