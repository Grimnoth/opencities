import { krabiGround, krabiWoods } from "../krabi.mjs";
import { WORLDCOVER } from "../landcover.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Krabi and Ao Nang, among limestone towers that rise straight out of the sea and the plain. The world's heights miss the thinnest ones, so `ground` puts them back. The map lacks most of the houses between them, and the forest and plantations east of Ao Nang, which `woods` adds.
export default {
  box: [7.9, 98.7, 8.25, 99.05], ground: krabiGround, outlines: overturePieces, houses: unmapped, mountains: true, woods: krabiWoods, woodsSource: WORLDCOVER,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
