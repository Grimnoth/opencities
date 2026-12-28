import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The houses that the map lacks come from Overture. Few buildings have a height, so those come from Google's satellite heights of 2023. The files of zone 35 reach across the whole city, although it lies just inside zone 36. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "19_EPSG_32735_2023_06_30.json", zone: 35, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

// Kigali, on ridges between green valleys.
export default {
  box: [-2.03, 30.02, -1.87, 30.17], roofs, joins: true, lawns: true,
  // The map gives the first, a house of one floor, a height of 50 m. The others got 12 to 18 floors in April 2026, but the map had shown the first two of them with one floor for years, the third covers only 178 square meters, and the satellite finds nothing above 8 m on any.
  // The last three are towers. The satellite reads Peace Plaza and RURA about a third too high, and the map gives Grand Pension Plaza 10 floors. Their floors are from https://africadiplomacy.net/?p=926 and https://www.houseinrwanda.com/news/new-building-kigali-new-rura-headquarters-under-construction-crje (December 28, 2026).
  trueFloors: { w1138404158: 1, w372884427: 1, w124721329: 1, w1495015016: 2, w1597870689: 15, w1167192550: 14, w173308785: 18 },
  // BK Arena has a roof, but the map calls it a stadium where tennis is played too, so it would be drawn as an open bowl.
  roofed: ["w715821982"],
  // July 25, 2026, without a cloud. It is the dry season, so the grass on the hills has turned and the trees and the wet valleys still stand out.
  greenery: { day: "S2B_MSIL2A_20260725T080609_R078_T35MRT_20260725T120900", cover: "ESA_WorldCover_10m_2021_v200_S03E030", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
