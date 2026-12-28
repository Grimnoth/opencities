import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** How many trees are palms: most in the Palmeraie, few in the olive and orange groves of the Agdal and the Menara, and some along the streets and in the gardens. Nobody counted them: the shares are rough guesses, and openly licensed photos show palms with a few olive trees in the Palmeraie. */
const palms = (lat, lon) => (lat > 31.645 && lon > -8 ? 0.8 : (lat < 31.612 && lon > -7.99) || (lat < 31.62 && lon < -8.012) ? 0.04 : 0.35);

// Marrakech, on a plain below the High Atlas. The map has most houses, but few heights, and leaves gaps in the old town that Overture's outlines fill in.
export default {
  box: [31.55, -8.09, 31.7, -7.9], outlines: overturePieces, houses: unmapped, palms,
  // March 16, 2026, after the winter rains and without a cloud. In summer the palm groves and orchards look as dry as the plain.
  greenery: { day: "S2C_MSIL2A_20260316T110821_R137_T29SNR_20260316T143717", cover: "ESA_WorldCover_10m_2021_v200_N30W009", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
