import { SPAIN, SPAIN_TOPS, spainGround, spainRoofs } from "../spain.mjs";

// The national PNOA scan fills in roof heights and outlines that OpenStreetMap lacks.
export default {
  box: [37.22, -6.03, 37.289, -5.84],
  roofs: spainRoofs,
  source: SPAIN_TOPS,
  ground: spainGround,
  groundSource: SPAIN,
  // As in Seville, which this map overlaps: ground every 16 m keeps the cuttings and banks under the bridges, and the river is leveled.
  calm: true,
  step: 16,
};
