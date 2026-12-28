import { franceBridges, franceGround, LIDAR } from "../france.mjs";
import { shapeOf } from "../plants.mjs";
import { getJson } from "../net.mjs";

export default {
  // The world's heights count roofs as ground, which put Paris 8 m too high on average. After a rebuild, run site/scripts/art/seine-ground.mjs for the finer ground along the quays.
  box: [48.81, 2.22, 48.91, 2.47], ground: franceGround, groundSource: LIDAR, whole: true, bridges: franceBridges,
  trees: {
    source: { name: "Ville de Paris, Les arbres", license: "ODbL-1.0", url: "https://opendata.paris.fr/explore/dataset/les-arbres/", used: "Positions, heights and species of trees" },
    async read([s, w, n, e]) {
      const rows = await getJson(`https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/les-arbres/exports/json?${new URLSearchParams({ select: "geo_point_2d,hauteurenm,genre,espece,varieteoucultivar", where: `in_bbox(geo_point_2d,${s},${w},${n},${e})` })}`);
      // A few heights are typing mistakes, and new trees often have none.
      return rows.filter((r) => r.geo_point_2d).map((r) => ({ lon: r.geo_point_2d.lon, lat: r.geo_point_2d.lat, tall: r.hauteurenm > 1 && r.hauteurenm <= 35 ? Math.max(3, r.hauteurenm) : 6, shape: shapeOf([r.genre, r.espece, r.varieteoucultivar].filter(Boolean).join(" ")) }));
    },
  },
};
