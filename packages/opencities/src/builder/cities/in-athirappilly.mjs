import { ROUND } from "../../engine/tree-shapes.mjs";
import { crownsIn, SAO_PAULO_CROWNS } from "../crowns.mjs";
import { bareGround, GEDTM } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Where people look from: the three waterfalls, the hanging bridge at Thumboormuzhi, the dam at Peringalkuthu and the village of Vettilappara. The forest is full there and thins out from there. */
const EYES = [[10.2848, 76.5691], [10.3003, 76.5912], [10.304, 76.5797], [10.297, 76.452], [10.3154, 76.6345], [10.292, 76.505]];
const MOST = 110000, QUADS = ["1233211021", "1233211030"];

/** Treetops from the open canopy height map. The whole map has millions, so each square of 11 m keeps its tallest one, and squares far from where people look are left out by chance. */
async function trees([south, west, north, east]) {
  const kx = METERS * Math.cos((((south + north) / 2) * Math.PI) / 180), APART = 11, STRIPS = 16, across = Math.ceil(((east - west) * kx) / APART), tallest = new Map();
  for (let i = 0; i < STRIPS; i++) {
    const strip = (k) => south + ((north - south) * k) / STRIPS;
    for (const { lat, lon, tall, extra } of await crownsIn([strip(i), west, strip(i + 1), east], QUADS)) {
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

// Athirappilly, a village on the Chalakudy River where it leaves the hills of the Western Ghats. Most of the map is forest, and the river drops over three waterfalls.
// The world's bare ground has a height every 30 m, so closer ones would add nothing.
export default {
  box: [10.19, 76.43, 10.41, 76.655],
  ground: (box, say = () => {}) => (say("Reading bare ground from GEDTM30..."), bareGround(box)), groundSource: GEDTM,
  mountains: true, step: 30, hilly: true,
  outlines: overturePieces, houses: unmapped,
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  mostTrees: MOST,
  trees: { read: trees, every: true, measured: true, source: { ...SAO_PAULO_CROWNS.source, used: "Where trees stand and how tall they are, estimated from canopy peaks" } },
};
