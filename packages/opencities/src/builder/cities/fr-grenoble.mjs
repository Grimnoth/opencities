import { franceGround, LIDAR } from "../france.mjs";

export default {
  // Grenoble. The city sits in a flat plain between the Chartreuse and Vercors massifs,
  // with the Bastille hill rising 260 m above the Isère. The laser scan has its bare ground.
  // A height every 16 m keeps the quays and bridges at their real heights.
  box: [45.14, 5.63, 45.24, 5.82], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16,
};
