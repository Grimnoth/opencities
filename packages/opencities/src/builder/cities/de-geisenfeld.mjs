import { addRoofs, bavariaHouses } from "../bavaria.mjs";

// Geisenfeld. Bavaria's survey office measured nearly every house in the state, so a wider box is all another Bavarian town needs.
export default {
  box: [48.62, 11.5, 48.75, 11.73], outlines: bavariaHouses, sections: addRoofs,
  source: { name: "Bayerische Vermessungsverwaltung, www.geodaten.bayern.de, 3D building models LoD2, edited by OpenCities", license: "CC BY 4.0", url: "https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=lod2", used: "Heights of buildings that the map has no height for, and the shapes of roofs, with typical colors" },
};
