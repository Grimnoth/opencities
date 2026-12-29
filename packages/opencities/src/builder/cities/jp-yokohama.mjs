import { smoked } from "../kyoto.mjs";
import { plateau, plateauGround } from "../plateau.mjs";
import { DAY, YOKOHAMA } from "../yokohama.mjs";
import { terraces } from "../yokohama-ground.mjs";

/** Level ground cut into the hills, where heights 32 m apart made a slope that came up through the roof on it. Buildings that step down a slope stay out: finer ground makes them worse. [latitude, longitude, meters] */
const TERRACES = [
  [35.41806, 139.65928, 57], [35.41607, 139.66012, 32], [35.43566, 139.60858, 42], [35.44902, 139.57625, 67],
  [35.41878, 139.63148, 43], [35.41851, 139.63245, 40], [35.42808, 139.60874, 91], [35.50432, 139.66249, 49], [35.50873, 139.64554, 123],
  [35.50696, 139.59844, 63], [35.44086, 139.61110, 42], [35.43678, 139.64392, 47], [35.42721, 139.66178, 48], [35.42993, 139.64249, 52],
  [35.43519, 139.63604, 56], [35.41859, 139.63197, 36], [35.41856, 139.63222, 37], [35.42947, 139.61975, 58], [35.42561, 139.59118, 47],
  [35.44125, 139.57745, 63], [35.40103, 139.61603, 41], [35.50773, 139.59858, 44], [35.46250, 139.59930, 40], [35.40025, 139.61477, 35],
];

// Yokohama, a harbor with hills right behind it. The outlines come with heights measured from the air, but the map doesn't record their numbers. Mappers drew nearly every house, so `joins` turns the small ones into blocks.
export default {
  // `hilly`: the harbor and the bay are flat, so the hills of 40 to 60 m around them could count as flat too.
  box: YOKOHAMA, outlines: plateau, ground: plateauGround, hilly: true, joins: true, clay: smoked,
  finer: { spots: TERRACES, read: terraces(YOKOHAMA, TERRACES) },
  source: { name: "Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities", license: "CC BY 4.0, also usable under the ODbL", url: "https://www.mlit.go.jp/plateau/", used: "Ground heights, shapes of some landmarks, and heights of buildings that the map has no height for" },
  greenery: { day: DAY, cover: "ESA_WorldCover_10m_2021_v200_N33E138",
    // Trees stand close around these: Sankeien, Negishi Forest Park, Nogeyama Park and Yamate. [latitude, longitude, meters]
    groves: [[35.4168, 139.6590, 280], [35.4262, 139.6360, 350], [35.4485, 139.6238, 200], [35.4390, 139.6535, 150]],
    source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
};
