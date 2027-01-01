import { franceBridges, franceGround, LIDAR } from "../france.mjs";

export default {
  // Foix. The Château de Foix stands on a steep limestone rock above the Ariège and Arget valleys; the laser scan captures its cliff and the town slopes. A height every 16 m keeps the banks and bridges sharp, and wide water is leveled.
  box: [42.92, 1.55, 43.00, 1.66], ground: franceGround, groundSource: LIDAR, bridges: franceBridges, whole: true, calm: true, step: 16,
};
