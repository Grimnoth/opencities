import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Lagos, on islands and flat land around a lagoon. The map has most houses on the mainland and few on Victoria Island and Ikoyi, so Overture's outlines fill those in.
export default {
  box: [6.35, 3.28, 6.6, 3.55], outlines: overturePieces, houses: unmapped, flat: true, lawns: true,
  // May 5, 2023, after the first rains. In the dry season, dust from the Sahara makes even woods look half as green.
  greenery: { day: "S2B_MSIL2A_20230505T100029_R122_T31NEH_20240809T164143", cover: "ESA_WorldCover_10m_2021_v200_N06E003", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
