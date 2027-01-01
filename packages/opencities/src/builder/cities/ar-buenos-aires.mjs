import { buenosAiresTrees, buenosAiresVolumes, TREES, VOLUMES } from "../buenos-aires.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";
import { tiers } from "../lazio.mjs";
import { doubtful } from "../poland.mjs";
import { unmapped } from "../rio.mjs";

// Buenos Aires stands on a plain that drops a few meters to the river. The city shares the volumes of every building, most with a count of floors, so their heights are typical and the panel never shows them. A newer tower keeps what the map says.
export default {
  box: [-34.71, -58.54, -34.52, -58.28], outlines: buenosAiresVolumes, houses: unmapped, doubt: (tags, m) => doubtful(tags, m, 2018),
  sections: (volumes, buildings, drawn) => tiers(volumes, buildings, drawn, 55).map((q) => ({ ...q, typical: true })),
  roof: (_tags, _line, m) => ({ eaves: m, roof: "flat", wall: null, year: null }),
  ground: townGround, groundSource: GEDTM,
  source: { ...VOLUMES, used: "Heights of buildings that the map has no height for, most from their floors at 3.05 m each, the tiers of tall ones, and houses that the map doesn't have" },
  trees: { spread: true, source: { ...TREES, used: "Positions, heights and species of trees along streets and in parks" }, read: buenosAiresTrees },
};
