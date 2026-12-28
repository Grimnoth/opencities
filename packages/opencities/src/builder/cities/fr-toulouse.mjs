import { shapeOf } from "../plants.mjs";
import { franceGround, franceTrees, LIDAR } from "../france.mjs";
import { getJson } from "../net.mjs";
import { CANAL_TREES } from "../toulouse-canals.mjs";

// Plane trees stand far taller than others of their class: these are the middle heights of 402 of them in the laser scan.
const PLANES = { tall: { 2: 13, 3: 19, 4: 25 }, age: { 3: 20, 4: 25 } };
// The city records a tree's height as one of four classes, and its age for many of the rest. Each class is drawn at a typical height within it.
const TALL = { 1: 5, 2: 9.5, 3: 15, 4: 22 }, AGE = { 1: 4.5, 2: 7, 3: 10, 4: 14, 5: 12 };

/** The most trees this map draws. */
const TREES = 50000;

export default {
  // Toulouse. The old town stands several meters over the Garonne behind long brick quays, and the laser scan has its bare ground. A height every 16 m keeps the quays as high as the ends of the bridges, and wide water is leveled.
  box: [43.53, 1.35, 43.67, 1.54], ground: franceGround, groundSource: LIDAR, whole: true, calm: true, step: 16, mostTrees: TREES,
  trees: {
    neat: true,
    // Place du Capitole is an open square: the trees on it stand in tubs, and come and go.
    // The crowns of the plane trees right beside the war memorial would hide it, as they are drawn wider than they are.
    treeless: [[43.60378, 1.44278, 43.60496, 1.44385], [43.59968, 1.45195, 43.59985, 1.45221]],
    source: { name: "Toulouse Métropole, Arbres urbains", license: "Licence Ouverte 2.0", url: "https://data.toulouse-metropole.fr/explore/dataset/arbres-urbains/", used: "Positions, height classes and species of the city's own trees. Trees in private gardens and on the banks come from IGN's LiDAR HD (Licence Ouverte 2.0)" },
    async read([s, w, n, e]) {
      const rows = await getJson(`https://data.toulouse-metropole.fr/api/explore/v2.1/catalog/datasets/arbres-urbains/exports/json?${new URLSearchParams({ select: "geo_point_2d,hauteur_approx_forestry,stade_dev,genre,espece,cultivar_variete", where: `in_bbox(geo_point_2d,${s},${w},${n},${e})` })}`);
      const listed = rows.filter((r) => r.geo_point_2d).map((r) => { const c = r.hauteur_approx_forestry?.[0], a = r.stade_dev?.[0], own = /^platan/i.test(r.genre ?? "") ? PLANES : { tall: {}, age: {} }; return { lon: r.geo_point_2d.lon, lat: r.geo_point_2d.lat, tall: own.tall[c] ?? TALL[c] ?? own.age[a] ?? AGE[a] ?? 6, shape: shapeOf([r.genre, r.espece, r.cultivar_variete].filter(Boolean).join(" ")) }; });
      const known = [...listed, ...CANAL_TREES.filter(([lat, lon]) => lat > s && lat < n && lon > w && lon < e).map(([lat, lon, tall]) => ({ lon, lat, tall, shape: shapeOf("Platanus") }))];
      // The city lists the trees of its own streets and parks. The laser scan adds the ones in courtyards, private gardens and on the river's banks. None stands within 5 m of a listed tree, or within 14 m of a plane tree, so the long rows along the canals and avenues stay clean.
      const K = 111320, kx = K * Math.cos((((s + n) / 2) * Math.PI) / 180), WIDE = 14, grid = new Map(), cell = (t) => [Math.floor((t.lon * kx) / WIDE), Math.floor((t.lat * K) / WIDE)], plane = shapeOf("Platanus"); for (const t of known) { const k = cell(t).join(), l = grid.get(k); if (l) l.push(t); else grid.set(k, [t]); }
      const free = (t) => { const [x, y] = cell(t); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get(`${x + i},${y + j}`) ?? []) if (Math.hypot((o.lon - t.lon) * kx, (o.lat - t.lat) * K) < (o.shape === plane ? WIDE : 5)) return false; return true; };
      // Listed trees always stay. Gardens near the middle of the map come next, then the tallest trees farther out, until the map has all it can draw.
      const far = (t) => Math.hypot((t.lon - (w + e) / 2) * kx, (t.lat - (s + n) / 2) * K), rank = (t) => (far(t) < 1300 ? 100 : 0) + t.tall, found = (await franceTrees([s, w, n, e])).filter(free).sort((a, b) => rank(b) - rank(a));
      return [...known, ...found.slice(0, Math.max(0, TREES - known.length)).map((t) => ({ ...t, shape: shapeOf("") }))];
    },
  },
};
