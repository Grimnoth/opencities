import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The outlines of three landmarks in site/scripts/art/bueng-kan.mjs, which draws them itself. Each box is [south, west, north, east], and the first corner of an outline decides.
const DRAWN = [[18.33852, 103.69266, 18.33856, 103.69271], [18.3676, 103.65477, 18.36763, 103.65481], [18.36562, 103.65299, 18.36566, 103.65302]];

// Bueng Kan lies along the Mekong, and its map takes in Paksan on the far bank and the Fifth Thai–Lao Friendship Bridge. The map lacks most of its houses.
export default {
  box: [18.29, 103.55, 18.455, 103.715], ground: townGround, groundSource: GEDTM, outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  // November 15, 2026, was clear, and the fields were still green after the rains.
  greenery: { day: "S2A_MSIL2A_20261115T033151_R018_T48QUF_20261115T071208", cover: "ESA_WorldCover_10m_2021_v200_N18E102", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
