import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "95_EPSG_32721_2023_06_30.json", zone: 21, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

// Mar del Plata lies on low hills that end at the Atlantic in rocky points and beaches. No open laser scan covers it.
export default {
  box: [-38.125, -57.735, -37.885, -57.435], roofs, lighter: { stray: 6, least: 40 }, step: 50, ground: townGround, groundSource: GEDTM,
  // Street trees, gardens and groves that nobody has mapped. November 25, 2026 had no clouds, late in spring. Two of the satellite's squares meet over the airport.
  // The size of the plots is typical, not measured.
  greenery: { plot: [150, 90], tile: 15, day: ["S2B_MSIL2A_20261125T133839_R124_T21HVT_20261125T184549", "S2B_MSIL2A_20261125T133839_R124_T21HVU_20261125T184549"], cover: "ESA_WorldCover_10m_2021_v200_S39W060",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
