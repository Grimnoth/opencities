import { franceGround, LIDAR } from "../france.mjs";
import { getJson } from "../net.mjs";
import { shapeOf } from "../plants.mjs";

/** Along the edge of the scan, in Kehl, a few empty spots read as about 0 m, which dug a shaft 130 m deep. Nothing here lies below 120 m. */
const ground = async (box, say) => { const at = await franceGround(box, say); return (lat, lon) => { const m = at(lat, lon); return m > 120 ? m : undefined; }; };

export default {
  // Strasbourg. The laser scan has the bare ground of the French side, with the quays of the Ill and the banks of the Rhine. It stops in Kehl, across the river, where the world's heights take over. A height every 16 m keeps the quays as high as the ends of the bridges.
  box: [48.5, 7.62, 48.67, 7.88], ground, groundSource: LIDAR, calm: true, step: 16, rails: true,
  trees: {
    source: { name: "Ville et Eurométropole de Strasbourg, Patrimoine arboré", license: "Licence Ouverte 2.0", url: "https://data.strasbourg.eu/explore/dataset/patrimoine_arbore/", used: "Positions, heights and species of the city's own trees" },
    async read([s, w, n, e]) {
      const rows = await getJson(`https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets/patrimoine_arbore/exports/json?${new URLSearchParams({ select: "geo_point_2d,si_hauteur,genre,si_essence", where: `in_bbox(geo_point_2d,${s},${w},${n},${e})` })}`);
      // A height of 0 means that nobody measured it.
      return rows.filter((r) => r.geo_point_2d).map((r) => { const m = Number(r.si_hauteur); return { lon: r.geo_point_2d.lon, lat: r.geo_point_2d.lat, tall: m > 1 && m <= 40 ? Math.max(3, m) : 6, shape: shapeOf(r.si_essence || r.genre || "") }; });
    },
  },
};
