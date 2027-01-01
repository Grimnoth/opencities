import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The houses that the map lacks come from Overture. Buildings without a height or floors on the map get one from Google's satellite heights of 2023. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "1f_EPSG_32735_2023_06_30.json", zone: 35, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

// Johannesburg, on the rocky ridges of the Witwatersrand, 1,700 m above the sea and under millions of planted trees.
export default {
  box: [-26.29, 27.94, -26.09, 28.15], roofs, joins: true, lawns: true, step: 24,
  // The usual heights hold part of the towers in Hillbrow and downtown. The whole city lies above 1,600 m, so the ceiling is higher than any street.
  ground: (box, say, ways) => townGround(box, say, ways, { near: 75, ceiling: 2200 }), groundSource: GEDTM,
  // May 10, 2026, without a cloud. The rains are over, so the grass has dried and the trees still have their leaves.
  greenery: { day: "S2B_MSIL2A_20260510T074609_R135_T35JPM_20260510T101558", cover: "ESA_WorldCover_10m_2021_v200_S27E027", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
