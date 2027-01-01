import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The outlines of two landmarks in site/scripts/art/nong-bua-lamphu.mjs, which draws them itself. Each box is [south, west, north, east], and the first corner of an outline decides.
const DRAWN = [[17.20514, 102.44246, 17.20518, 102.4425], [17.21296, 102.44124, 17.213, 102.44128]];

// Nong Bua Lamphu lies at the foot of the Phu Phan hills, around the pond that it is named after. The map lacks most of its houses.
export default {
  box: [17.125, 102.355, 17.285, 102.525], ground: townGround, groundSource: GEDTM, outlines: overturePieces,
  houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  // December 1, 2025, was clear. The rice had just been cut, and every greener day had clouds over the town.
  greenery: { day: "S2C_MSIL2A_20251201T034131_R061_T48QTE_20251201T063318", cover: "ESA_WorldCover_10m_2021_v200_N15E102", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
