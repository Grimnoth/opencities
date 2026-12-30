import { doubtful, polandBlocks } from "../poland.mjs";

// Warsaw. The world's heights put a false hill of 13 m under the Palace of Culture. The Old Town stands on the edge of a real 25 m slope, so only towers are taken out, not its four-story houses.
// The laser heights are the middle of each roof, so `middle` keeps them out of the panel of a church or a pitched roof, whose top is higher.
// The map has 127,704 trees here, and only the 40,000 mapped first were drawn, which left whole parks bare.
// Run `npm run plainer -- places/pl/warsaw` after every build. Without it the shapes take all of the 250 MB allowed.
export default {
  box: [52.09, 20.85, 52.37, 21.28], bare: 40, outlines: (box, say) => polandBlocks(["1465"], box, say), doubt: doubtful, middle: true, mostTrees: 150000,
  source: { name: "Główny Urząd Geodezji i Kartografii (GUGiK), 3D building models LoD1 2024, edited by OpenCities", license: "Free for any use, with the source named", url: "https://www.geoportal.gov.pl/pl/dane/inne-dane/modele-3d-budynkow/", used: "Heights of buildings that the map has no height for, from a 2023 laser scan" },
};
