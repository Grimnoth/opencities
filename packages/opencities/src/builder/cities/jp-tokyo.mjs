import { plateau, plateauGround } from "../plateau.mjs";

export default {
  // Tokyo's 23 wards. The outlines come with heights measured from the air, but the map doesn't record their numbers.
  box: [35.52, 139.56, 35.82, 139.92], outlines: plateau, ground: plateauGround,
  source: { name: "Project PLATEAU, Ministry of Land, Infrastructure, Transport and Tourism (Japan), edited by OpenCities", license: "CC BY 4.0, also usable under the ODbL", url: "https://www.mlit.go.jp/plateau/", used: "Ground heights, shapes of some landmarks, and heights of buildings that the map has no height for" },
};
