import { masts, plateau, plateauGround } from "../plateau.mjs";

/** The survey of the bare ground stops at the city's border. A gap means water to the builder, and Sapporo has no sea, so the world's heights stay there. */
const filled = (known) => (lat, lon) => known(lat, lon) ?? undefined;

const { clay, wrong, doubt } = masts(), shaded = new WeakMap(), GROVE = [43.0545, 141.3085];
/** Around Hokkaido Shrine the survey measured the treetops over halls and storehouses, so a shrine office stood 16 m tall and sheds over 20 m. This is the tallest that a building there can be, in meters, by how far it stands from the main hall. The streets of apartments begin beyond. */
const under = ([lon, lat]) => { const away = Math.hypot((lon - GROVE[1]) * 111320 * Math.cos((lat * Math.PI) / 180), (lat - GROVE[0]) * 111320); return away < 230 ? 7 : away < 280 ? 13 : Infinity; };

// Sapporo, on the plain below Mount Moiwa and Mount Maruyama. The outlines come with heights measured from the air, but the map doesn't record their numbers. Mappers drew nearly every house, so `joins` turns the small ones into blocks.
export default {
  box: [42.98, 141.24, 43.145, 141.47], outlines: plateau, ground: async (box, say) => filled(await plateauGround(box, say)), mountains: true, joins: true,
  clay(tags, line, id) { if (line.length > 3 && !(parseFloat(tags["building:levels"]) > 2)) shaded.set(tags, under(line[0])); return clay(tags, line, id); }, wrong, doubt: (tags, m) => m > (shaded.get(tags) ?? Infinity) || doubt(tags, m),
  source: { name: "Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities", license: "CC BY 4.0, also usable under the ODbL", url: "https://www.mlit.go.jp/plateau/", used: "Ground heights, shapes of some landmarks, and heights of buildings that the map has no height for" },
  // September 8, 2024, had no cloud over the city.
  greenery: { day: "S2A_MSIL2A_20240908T012701_R074_T54TWN_20240908T043648", cover: "ESA_WorldCover_10m_2021_v200_N42E141",
    // Trees stand close around these: Odori Park, the grounds of the Former Hokkaido Government Office, the botanic garden, the university, Maruyama Park with Hokkaido Shrine, and Nakajima Park. [latitude, longitude, meters]
    groves: [[43.0598, 141.3475, 420], [43.0638, 141.3477, 110], [43.0642, 141.3424, 220], [43.0745, 141.341, 600], [43.0545, 141.3105, 600], [43.0445, 141.3545, 330]],
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
