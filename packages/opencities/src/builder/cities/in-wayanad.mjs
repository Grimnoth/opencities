import { ROUND } from "../../engine/tree-shapes.mjs";
import { crownsIn, SAO_PAULO_CROWNS } from "../crowns.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Where people look from: Kalpetta, Pookode Lake, Meppadi, Karapuzha Dam, the view point at Lakkidi and the lake on Chembra Peak. Woods are full there and thin out from there. */
const EYES = [[11.608, 76.083], [11.542, 76.027], [11.555, 76.135], [11.618, 76.174], [11.512, 76.019], [11.5473, 76.0828]];
const MOST = 100000;

/** Treetops from the open canopy height map. The whole map has millions, so each square of 11 m keeps its tallest one, and squares far from where people look are left out by chance. Tea is lower than the 5 m that count as a tree. */
async function trees([south, west, north, east]) {
  const kx = METERS * Math.cos((((south + north) / 2) * Math.PI) / 180), APART = 11, STRIPS = 16, across = Math.ceil(((east - west) * kx) / APART), tallest = new Map();
  for (let i = 0; i < STRIPS; i++) {
    const strip = (k) => south + ((north - south) * k) / STRIPS;
    for (const { lat, lon, tall, extra } of await crownsIn([strip(i), west, strip(i + 1), east], ["1233033220", "1233033222"])) {
      if (extra) continue;
      const k = Math.floor(((lat - south) * METERS) / APART) * across + Math.floor(((lon - west) * kx) / APART);
      if (tall > (tallest.get(k)?.tall ?? 0)) tallest.set(k, { lat, lon, tall, shape: ROUND });
    }
  }
  const roll = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  return [...tallest].map(([k, t]) => {
    const far = Math.min(...EYES.map(([a, b]) => Math.hypot((t.lat - a) * METERS, (t.lon - b) * kx)));
    return [-Math.log(1 - roll(k + 0.53)) * (1 + (far / 1500) ** 2), t];
  }).sort((a, b) => a[0] - b[0]).slice(0, MOST).map(([, t]) => t);
}

/** The ground under the heart-shaped lake on Chembra Peak is made level, as water is, at the 1,380 m that OpenStreetMap gives for it (way 1149213707), and meets the hillside 130 m out. Heights 30 m apart gave the lake a slope of 10 m. */
const HEART = { at: [11.547293, 76.082766], height: 1380, level: 62, meets: 130 };
const levelled = (ground) => (lat, lon) => {
  const z = ground(lat, lon), far = Math.hypot((lat - HEART.at[0]) * METERS, (lon - HEART.at[1]) * METERS * Math.cos((HEART.at[0] * Math.PI) / 180));
  if (z === null || far >= HEART.meets) return z;
  const t = Math.max(0, (far - HEART.level) / (HEART.meets - HEART.level)), own = t * t * (3 - 2 * t);
  return HEART.height * (1 - own) + z * own;
};

/** Four outlines at Karapuzha Dam are its hoist, its tower and the wall along its spillway, and not houses. The dam has its own model. */
const DAM = [11.6181, 76.1737, 11.6187, 76.1743];
const houses = async (box, say) => (await overturePieces(box, say)).filter(({ ring }) => {
  const [lon, lat] = [0, 1].map((k) => ring.reduce((sum, q) => sum + q[k], 0) / ring.length);
  return lat < DAM[0] || lat > DAM[2] || lon < DAM[1] || lon > DAM[3];
});

// Wayanad around Kalpetta: a plateau at about 750 m with tea and coffee estates, and the grassy ridge of Chembra Peak, 2,100 m high, inside the map.
// The world's bare ground has a height every 30 m, so closer ones would add nothing, and 27 m froze phones on a map as wide as this one (Koh Samui).
export default {
  box: [11.49, 76.0, 11.68, 76.19],
  ground: async (box, say, ways) => levelled(await townGround(box, say, ways)), groundSource: GEDTM,
  mountains: true, step: 30, peaks: true, calm: true,
  outlines: houses, houses: unmapped, joins: true, square: true,
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  mostTrees: MOST,
  trees: {
    read: trees, every: true, measured: true,
    source: { ...SAO_PAULO_CROWNS.source, used: "Where trees stand and how tall they are, estimated from canopy peaks" },
  },
};
