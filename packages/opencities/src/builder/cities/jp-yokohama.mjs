import { smoked } from "../kyoto.mjs";
import { plateau, plateauGround } from "../plateau.mjs";
import { DAY, YOKOHAMA } from "../yokohama.mjs";

// Yokohama, a harbor with hills right behind it. The outlines come with heights measured from the air, but the map doesn't record their numbers. Mappers drew nearly every house, so `joins` turns the small ones into blocks.
export default {
  // `hilly`: the harbor and the bay are flat, so the hills of 40 to 60 m around them could count as flat too.
  box: YOKOHAMA, outlines: plateau, ground: plateauGround, hilly: true, joins: true, clay: smoked,
  source: { name: "Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities", license: "CC BY 4.0, also usable under the ODbL", url: "https://www.mlit.go.jp/plateau/", used: "Ground heights, shapes of some landmarks, and heights of buildings that the map has no height for" },
  greenery: { day: DAY, cover: "ESA_WorldCover_10m_2021_v200_N33E138",
    // Trees stand close around these: Sankeien, Negishi Forest Park, Nogeyama Park and Yamate. [latitude, longitude, meters]
    groves: [[35.4168, 139.6590, 280], [35.4262, 139.6360, 350], [35.4485, 139.6238, 200], [35.4390, 139.6535, 150]],
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
