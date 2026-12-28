import { smoked } from "../kyoto.mjs";
import { plateau, plateauGround } from "../plateau.mjs";

// Osaka, on the river plain west of the castle's ridge. The outlines come with heights measured from the air, but the map doesn't record their numbers. Mappers drew nearly every house, so `joins` turns the small ones into blocks.
export default {
  // `hilly`: the ridge from the castle to Shitenno-ji is only about 20 m high, which would count as flat.
  box: [34.58, 135.36, 34.78, 135.6], outlines: plateau, ground: plateauGround, hilly: true, joins: true, clay: smoked,
  source: { name: "Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities", license: "CC BY 4.0, also usable under the ODbL", url: "https://www.mlit.go.jp/plateau/", used: "Ground heights, shapes of some landmarks, and heights of buildings that the map has no height for" },
  // May 4, 2024, had no cloud over the city.
  greenery: { day: "S2A_MSIL2A_20240504T013651_R117_T53SNU_20240504T055007", cover: "ESA_WorldCover_10m_2021_v200_N33E135",
    // Trees stand close around these: Osaka Castle, Tennoji Park and Shitenno-ji. [latitude, longitude, meters]
    groves: [[34.6865, 135.527, 700], [34.6512, 135.5105, 300], [34.6538, 135.5165, 200]],
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
