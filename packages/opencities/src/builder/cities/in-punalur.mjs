import { readFileSync } from "node:fs";
import { ROUND } from "../../engine/tree-shapes.mjs";
import { crownsIn, SAO_PAULO_CROWNS } from "../crowns.mjs";
import { bareGround, GEDTM } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Where people look from: the suspension bridge, the arched railway bridge, the dam at Thenmala, Palaruvi Falls and the weir at Ottackal. The forest is full there and thins out from there. */
const EYES = [[9.018, 76.9276], [8.9671, 77.0911], [8.9558, 77.067], [8.9425, 77.164], [8.9763, 77.0384], [8.9927, 77.0195]];
/** The middles of outlines that stand in water or on a road of this map, so nobody lives there. */
const misplaced = new Set(JSON.parse(readFileSync(new URL("./data/in-punalur-misplaced.json", import.meta.url), "utf8")).map(String)), middleOf = (ring) => [1, 0].map((k) => Number((ring.reduce((a, q) => a + q[k], 0) / ring.length).toFixed(6)));
const MOST = 110000, QUADS = ["1233211212", "1233211213", "1233211230", "1233211231"];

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

// Punalur, a town on the Kallada River, with Thenmala upstream, where the river leaves the Western Ghats: rubber estates, forest hills, a dam with its lake, and the railway over the pass.
// The world's bare ground has a height every 30 m, so closer ones would add nothing.
export default {
  box: [8.84, 76.9, 9.124, 77.19],
  ground: (box, say = () => {}) => (say("Reading bare ground from GEDTM30..."), bareGround(box)), groundSource: GEDTM,
  mountains: true, step: 30, hilly: true,
  outlines: overturePieces, houses: (pieces, taken) => unmapped(pieces.filter((q) => !misplaced.has(String(middleOf(q.ring)))), taken),
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  mostTrees: MOST,
  trees: { read: trees, every: true, measured: true, source: { ...SAO_PAULO_CROWNS.source, used: "Where trees stand and how tall they are, estimated from canopy peaks" } },
};