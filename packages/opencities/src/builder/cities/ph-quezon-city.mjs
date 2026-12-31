import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The houses that the map lacks come from Overture. Few buildings have a height, so those come from Google's satellite heights of 2023. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "33_EPSG_32651_2023_06_30.json", zone: 51 }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

// Quezon City, on a low plateau of tuff that falls away to the Marikina valley in the east. The usual heights hold the tops of its towers, so the bare ground comes from GEDTM30.
export default {
  box: [14.58, 121.003, 14.675, 121.101], ground: townGround, groundSource: GEDTM, hilly: true, roofs, joins: true, lawns: true,
  // How many of the typical trees are palms. Nobody counted them: the share is a guess.
  palms: () => 0.2,
  // Araneta Coliseum is a dome, but the map calls it a stadium, so it would be drawn as an open bowl.
  roofed: ["w4935803"],
  // November 17, 2026, almost without a cloud and just after the rains.
  greenery: { day: "S2B_MSIL2A_20261117T021949_R003_T51PTS_20261117T043244", cover: "ESA_WorldCover_10m_2021_v200_N12E120", source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
