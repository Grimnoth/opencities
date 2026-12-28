import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The map has about 21,000 buildings here, and Overture 345,000 more. Few of either have a height, so those come from Google's satellite heights of 2023. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "17_EPSG_32637_2023_06_30.json", zone: 37 }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

// Addis Ababa, on slopes that climb 470 m from the Akaki rivers toward Entoto.
export default {
  box: [8.94, 38.69, 9.08, 38.83], roofs, joins: true, lawns: true,
  // The map gives Sterling, a block of 7 floors, a height of 300 m.
  trueFloors: { w1121691480: 7 },
  // November 23, 2025, without a cloud. The rains end in September, so by then the grass has dried and the trees still stand out. The land cover is cut at 9 degrees north, which runs through the city.
  greenery: { day: "S2C_MSIL2A_20251123T075541_R092_T37PDL_20251123T110315", cover: ["ESA_WorldCover_10m_2021_v200_N09E036", "ESA_WorldCover_10m_2021_v200_N06E036"], source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
