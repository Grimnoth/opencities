import { doubtful, polandBlocks } from "../poland.mjs";

// Łódź city county (TERYT 1061). Limit the lookup to maps centered in the urban core.
export default {
  box: [51.73, 19.42, 51.8, 19.51],
  outlines: (box, say) => polandBlocks(["1061"], box, say),
  doubt: doubtful,
  middle: true,
  source: {
    name: "Główny Urząd Geodezji i Kartografii (GUGiK), 3D building models LoD1 2024, edited by OpenCities",
    license: "Free for any use, with the source named",
    url: "https://www.geoportal.gov.pl/pl/dane/inne-dane/modele-3d-budynkow/",
    used: "Building heights in Łódź where OpenStreetMap lacks a measured height",
  },
};
