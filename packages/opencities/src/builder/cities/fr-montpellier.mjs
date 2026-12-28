import { shapeOf } from "../plants.mjs";
import { franceGround, lambert93, LIDAR } from "../france.mjs";
import { getBytes, getJson } from "../net.mjs";

const CELL = 2, SIZE = 1000, WIDE = CELL * SIZE;
/** How high the national laser scan sees something above the ground (LiDAR HD, MNH), at each of these trees: the highest spot within about 3 m. */
async function measure(trees) {
  const tiles = new Map(), at = (x, y) => { const i = Math.floor(x / WIDE), j = Math.floor(y / WIDE), t = tiles.get(`${i},${j}`), c = Math.floor((x - i * WIDE) / CELL), r = SIZE - 1 - Math.floor((y - j * WIDE) / CELL); return t?.getFloat32((r * SIZE + c) * 4, true) ?? NaN; };
  const spots = trees.map((t) => lambert93(t.lat, t.lon)), wanted = [...new Set(spots.flatMap(([x, y]) => [-4, 4].flatMap((a) => [-4, 4].map((b) => `${Math.floor((x + a) / WIDE)},${Math.floor((y + b) / WIDE)}`))))];
  await Promise.all([0, 1, 2].map(async () => {
    for (let k; (k = wanted.pop()); ) {
      const [i, j] = k.split(",").map(Number), b = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", STYLES: "", CRS: "EPSG:2154", BBOX: [i * WIDE, j * WIDE, (i + 1) * WIDE, (j + 1) * WIDE].join(","), WIDTH: SIZE, HEIGHT: SIZE, FORMAT: "image/x-bil;bits=32" })}`, { timeout: 90_000 });
      if (b.length === SIZE * SIZE * 4) tiles.set(k, new DataView(b.buffer, b.byteOffset, b.length));
    }
  }));
  return spots.map(([x, y]) => { let top = 0; for (const a of [-2, 0, 2]) for (const b of [-2, 0, 2]) { const h = at(x + a, y + b); if (h > top && h < 60) top = h; } return top; });
}

export default {
  // Montpellier. The old town and the Peyrou stand on hills over the Lez plain, and the laser scan has their bare ground. Wide water, such as the Lez and the basin at Port Marianne, is leveled.
  box: [43.53, 3.76, 43.69, 4.0], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16, mostTrees: 61000, closerPhoto: [3072, 1536],
  trees: {
    source: { name: "Montpellier Méditerranée Métropole, Arbres de Montpellier", license: "ODbL-1.0", url: "https://data.montpellier3m.fr/dataset/arbres-dalignement-de-montpellier", used: "Positions and species of trees. Their heights are from IGN's LiDAR HD" },
    async read([s, w, n, e]) {
      const { features } = await getJson("https://data.montpellier3m.fr/sites/default/files/ressources/MMM_MTP_Arbres.json", { timeout: 180_000 });
      const trees = features.filter((f) => f.geometry).map(({ geometry: { coordinates: [lon, lat] }, properties: p }) => ({ lon, lat, shape: shapeOf(p.nom_latin ?? "") })).filter((t) => t.lat > s && t.lat < n && t.lon > w && t.lon < e);
      // The list has the species but no heights. A tree beside a tall building would take its roof's height, and one planted since the scan has none.
      const tall = await measure(trees);
      return trees.map((t, i) => ({ ...t, tall: tall[i] >= 2.5 && tall[i] <= 28 ? Math.max(3, tall[i]) : 7 }));
    },
  },
};
