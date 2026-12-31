import { GEDTM } from "../gedtm.mjs";
import { MUNNAR, MUNNAR_PHOTO, MUNNAR_ROADS, munnarGround, munnarHouses, munnarStreets, munnarWoods } from "../munnar.mjs";
import { unmapped } from "../rio.mjs";

// Munnar, a hill town at 1,450 m in the Western Ghats, among tea estates below Anamudi. The map has the tea but few of the houses, and only part of the forest, so Overture's outlines and a satellite picture fill those in.
// The usual world's land cover can't be used here, because it takes three quarters of the tea for trees.
export default {
  box: MUNNAR,
  ground: munnarGround, settle: munnarStreets, groundSource: { ...GEDTM, used: "Ground heights, with the valley below Mattupetty Dam put back, the streets at both ends of the dam laid level with it, and the yard of CSI Christ Church made level" }, whole: true,
  mountains: true, peaks: true, calm: true,
  footbridges: MUNNAR_ROADS,
  outlines: munnarHouses, houses: unmapped, joins: true, square: true,
  woods: munnarWoods,
  woodsSource: { ...MUNNAR_PHOTO, name: "Contains modified Copernicus Sentinel data 2024, edited by OpenCities", used: "Where forest stands between the tea estates" },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
