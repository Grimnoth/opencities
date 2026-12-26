import { doubtful, polandBlocks } from "../poland.mjs";

// Gdańsk, up to its borders on land and out into the bay. The county number and the box are from the survey office's own service (https://uldk.gugik.gov.pl, read December 25, 2026).
// Only towers are taken out of the ground here too, because the city climbs from the sea to a real edge of hills.
export default {
  box: [54.27, 18.42, 54.59, 19.08], bare: 40, outlines: (box, say) => polandBlocks(["2261"], box, say), doubt: (tags, m) => doubtful(tags, m, 2024), middle: true,
  source: { name: "Główny Urząd Geodezji i Kartografii (GUGiK), 3D building models LoD1 2024, edited by OpenCities", license: "Free for any use, with the source named", url: "https://www.geoportal.gov.pl/pl/dane/inne-dane/modele-3d-budynkow/", used: "Heights of buildings that the map has no height for, from a 2024 laser scan" },
};
