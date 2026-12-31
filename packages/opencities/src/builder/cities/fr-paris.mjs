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
  // The elevated parts of lines 6 and 2. `along` is the middle of the two tracks, with the height of the rails above the street, measured in IGN's LiDAR HD.
  // `halls` are the stations, from one end to the other: whole halls on line 6, and on line 2 a roof over each platform. `bridge` is where a road bridge carries the viaduct, and `long` lists the spans over the railways to the Gare du Nord and the Gare de l'Est.
  // `clear` lists the blocks that the map draws for the stations, and the pieces of deck and platform roof beside them.
  viaducts: {
    // `low` lists kiosks and other low buildings under or beside the rails. No source gives their height, and the scan sees the viaduct over them, so these meters are estimates. Without them they get the height of a block of flats.
    lines: [
      {
        name: "6",
        clear: ["w78473241", "w78473243", "r2431017", "w53944130"],
        low: { w1203310783: 3, w249012595: 3, w80292553: 3 },
        along: [[48.843877, 2.311840, 0.1], [48.845133, 2.310835, 7.6], [48.845204, 2.310758, 7.7], [48.845263, 2.310677, 7.7], [48.845315, 2.310579, 7.8], [48.845364, 2.310458, 7.9], [48.845405, 2.310332, 8.0], [48.845571, 2.309742, 8.3], [48.846606, 2.306064, 7.1], [48.847650, 2.302510, 7.7], [48.847831, 2.301908, 7.3], [48.849014, 2.298076, 7.3], [48.849729, 2.295792, 6.6], [48.850154, 2.294474, 6.7], [48.850677, 2.292818, 8.0], [48.850726, 2.292680, 8.1], [48.850793, 2.292539, 8.1], [48.850893, 2.292379, 8.1], [48.851017, 2.292237, 8.2], [48.852641, 2.290623, 9.6], [48.853249, 2.290016, 11.1], [48.853635, 2.289628, 10.2], [48.854554, 2.288719, 6.2], [48.856713, 2.286565, 6.3], [48.856867, 2.286412, 8.5], [48.857103, 2.286176, 7.7]],
        halls: [[48.845497, 2.310006, 48.845765, 2.309052], [48.847380, 2.303434, 48.847656, 2.302492], [48.848595, 2.299436, 48.848884, 2.298496], [48.850274, 2.294092, 48.850570, 2.293153], [48.853613, 2.289651, 48.854185, 2.289086]],
        bridge: [[48.854688, 2.288581], [48.856709, 2.286560]],
      },
      {
        name: "2", open: true,
        clear: ["w63201768", "w63203484"],
        low: { w63203639: 4.5 },
        along: [[48.883621, 2.348576, 1.9], [48.883710, 2.349321, 5.5], [48.883749, 2.349696, 6.4], [48.883863, 2.351243, 8.5], [48.884049, 2.353822, 6.5], [48.884293, 2.357318, 6.7], [48.884390, 2.358703, 5.5], [48.884409, 2.359030, 5.6], [48.884414, 2.359434, 5.9], [48.884405, 2.361067, 7.1], [48.884399, 2.362699, 6.2], [48.884389, 2.364194, 6.4], [48.884376, 2.364507, 6.6], [48.884190, 2.367402, 6.5], [48.884150, 2.368069, 7.3], [48.884132, 2.368225, 7.6], [48.884105, 2.368364, 7.8], [48.884069, 2.368483, 7.9], [48.884016, 2.368611, 7.9], [48.883950, 2.368726, 7.9], [48.883877, 2.368828, 7.9], [48.883770, 2.368931, 7.8], [48.883746, 2.368951, 7.8], [48.883730, 2.368964, 7.8]],
        halls: [[48.883782, 2.350088, 48.883855, 2.351120], [48.884411, 2.359927, 48.884407, 2.360862], [48.884321, 2.365329, 48.884257, 2.366328]],
        long: [[48.884233, 2.356447, 48.884287, 2.357239], [48.884300, 2.357389, 48.884363, 2.358331], [48.884399, 2.362537, 48.884395, 2.363315]],
      },
    ],
  },
};
