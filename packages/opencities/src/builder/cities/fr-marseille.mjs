import { franceGround, LIDAR } from "../france.mjs";

export default {
  // Marseille. The hill of Notre-Dame de la Garde rises about 150 m over the Old Port, and the laser scan has its bare ground. A height every 16 m keeps the quays at their real heights.
  box: [43.22, 5.28, 43.36, 5.48], ground: franceGround, groundSource: LIDAR, whole: true, hilly: true, mountains: true, calm: true, step: 16,
};
