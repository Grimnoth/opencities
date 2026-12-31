import { franceBridges, franceGround, LIDAR } from "../france.mjs";

export default {
  // Albi. The old town stands high over the Tarn, behind steep banks and brick walls, and the laser scan has its bare ground. A height every 16 m keeps the banks as high as the ends of the bridges, and wide water is leveled.
  // The same scan gives the height of each bridge. Without it, the Pont Neuf dipped 11 m beside the north bank.
  box: [43.88, 2.08, 43.98, 2.21], ground: franceGround, groundSource: LIDAR, bridges: franceBridges, whole: true, calm: true, step: 16,
};
