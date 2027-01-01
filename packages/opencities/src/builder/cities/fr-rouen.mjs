import { franceGround, LIDAR } from "../france.mjs";

export default {
  // Rouen. The Seine runs between steep hills, and the laser scan has their bare ground. A height every 16 m keeps the quays above the river, and wide water is leveled, because seagoing ships moor along them.
  box: [49.37, 0.99, 49.51, 1.2], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16,
  // The old town's walking streets and squares are stone on the map: small setts on the Rue du Gros-Horloge and the Place de la Cathédrale, slabs elsewhere.
  paved: true,
};
