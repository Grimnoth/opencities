import { GEDTM, townGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The terrace of the city pillar shrine and the hilltop shrine of Wat Phra Phutthachai are drawn as models here, as [south, west, north, east], so the outlines in it stay away.
const DRAWN = [[14.52873, 100.90887, 14.52902, 100.90918], [14.4611, 100.94945, 14.46125, 100.9497]];

// Saraburi, a railway town on the Pa Sak River, with the wooded hills of Khao Phra Phutthachai in the south. Most of its houses are missing from OpenStreetMap.
export default {
  box: [14.446, 100.876, 14.551, 100.984], ground: townGround, groundSource: GEDTM, outlines: overturePieces, houses: (pieces, taken) => unmapped(pieces.filter(({ ring: [[x, y]] }) => !DRAWN.some(([s, w, n, e]) => y > s && y < n && x > w && x < e)), taken),
  // December 1, 2025, had no clouds. The hill of the temple is thickly wooded in open photos.
  greenery: { groves: [[14.4607, 100.9495, 420]], day: "S2C_MSIL2A_20251201T034131_R061_T47PQS_20251201T063318", cover: "ESA_WorldCover_10m_2021_v200_N12E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
