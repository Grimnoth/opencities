import { smoked } from "../kyoto.mjs";
import { masts, plateau, plateauGround } from "../plateau.mjs";

/** The city's survey of the bare ground stops at the border, and the town of Fuchu lies inside the city like an island. A gap means water to the builder, so where the world's heights say there is land, they stay. The bay and the rivers are lower. */
const filled = (known) => (lat, lon, world) => known(lat, lon) ?? (world > 3 ? undefined : null);

// Hiroshima, on the flat delta of the Ota River, with wooded hills on three sides and the bay in the south. The outlines come with heights measured from the air, but the map doesn't record their numbers. Mappers drew nearly every house, so `joins` turns the small ones into blocks.
export default {
  box: [34.3, 132.34, 34.49, 132.57], outlines: plateau, ground: async (box, say) => filled(await plateauGround(box, say)), mountains: true, joins: true, ...masts(smoked),
  source: { name: "Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities", license: "CC BY 4.0, also usable under the ODbL", url: "https://www.mlit.go.jp/plateau/", used: "Ground heights, shapes of some landmarks, and heights of buildings that the map has no height for" },
  // May 10, 2024, had no cloud over the city.
  greenery: { day: "S2A_MSIL2A_20240510T015651_R060_T53SKU_20240510T051405", cover: "ESA_WorldCover_10m_2021_v200_N33E132", dry: true,
    // Trees stand close around these: Peace Memorial Park, Hiroshima Castle, Shukkeien and Hijiyama. [latitude, longitude, meters]
    groves: [[34.3932, 132.4522, 330], [34.4015, 132.4595, 330], [34.4003, 132.4677, 130], [34.3865, 132.4722, 400]],
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
