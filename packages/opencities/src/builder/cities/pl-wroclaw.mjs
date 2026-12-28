import { doubtful, POLAND_GROUND, polandBlocks, polandGrid } from "../poland.mjs";

// Wrocław. The city has a county of its own, 0264 (its TERYT number on https://www.wikidata.org/wiki/Q1799 starts with it, read December 27, 2026).
// The ground comes from the survey office too, as in Kraków, so the flat banks and islands of the Oder don't take their height from roofs.
export default {
  box: [51.04, 16.8, 51.22, 17.18], ground: polandGrid, groundSource: POLAND_GROUND, outlines: (box, say) => polandBlocks(["0264"], box, say), doubt: doubtful, middle: true,
  source: { name: "Główny Urząd Geodezji i Kartografii (GUGiK), 3D building models LoD1 2024, edited by OpenCities", license: "Free for any use, with the source named", url: "https://www.geoportal.gov.pl/pl/dane/inne-dane/modele-3d-budynkow/", used: "Heights of buildings that the map has no height for, from a laser scan" },
};
