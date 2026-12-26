import { overturePieces } from "../overture.mjs";
import { PORTUGAL, portugalGround } from "../portugal.mjs";
import { unmapped } from "../rio.mjs";

// Nazaré, whose old town stands on a sea cliff 110 m high, so it needs bare rock although it has no mountains, and a height every 10 m, or the cliff becomes a slope. The laser scan covers all of mainland Portugal, and another town only needs a box of its own.
// The map lacks about half of its houses.
export default {
  box: [39.55, -9.12, 39.66, -9.0], ground: portugalGround, groundSource: PORTUGAL, outlines: overturePieces, houses: unmapped, mountains: true, step: 10,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
