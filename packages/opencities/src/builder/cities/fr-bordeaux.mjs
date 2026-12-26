import { franceGround, LIDAR } from "../france.mjs";
import { getJson } from "../net.mjs";

export default {
  // Bordeaux. The Garonne's right bank climbs 60 m, and the laser scan has its bare ground. A height every 16 m keeps its quays, which stand 7 m over the river, as high as the ends of its bridges. Another French city can use the same ground with a box of its own.
  box: [44.77, -0.68, 44.92, -0.48], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16,
  trees: {
    source: { name: "Bordeaux Métropole, Patrimoine arboré", license: "Licence Ouverte 2.0", url: "https://opendata.bordeaux-metropole.fr/explore/dataset/ec_arbre_p/", used: "Positions and heights of trees" },
    async read([s, w, n, e]) {
      // The list also holds stumps, dead trees and planned ones.
      const rows = await getJson(`https://opendata.bordeaux-metropole.fr/api/explore/v2.1/catalog/datasets/ec_arbre_p/exports/json?${new URLSearchParams({ select: "geo_point_2d,hauteur", where: `statut="VIVANT" and in_bbox(geo_point_2d,${s},${w},${n},${e})` })}`);
      return rows.filter((r) => r.geo_point_2d).map((r) => ({ lon: r.geo_point_2d.lon, lat: r.geo_point_2d.lat, tall: r.hauteur > 1 && r.hauteur <= 40 ? Math.max(3, r.hauteur) : 6 }));
    },
  },
};
