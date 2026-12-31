import { ROUND } from "../../engine/tree-shapes.mjs";
import { crownsIn, SAO_PAULO_CROWNS } from "../crowns.mjs";
import { bareGround, GEDTM } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Where people look from: the two dams, the town of Cheruthoni, Idukki below the arch dam, Calvary Mount and Kulamavu. The forest is full there and thins out from there. */
const EYES = [[9.8436, 76.9762], [9.846, 76.9672], [9.8582, 76.9618], [9.8475, 76.9812], [9.8112, 77.0335], [9.803, 76.8865]];
const MOST = 110000, QUADS = ["1233211210", "1233211211", "1233211032", "1233211033"];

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

// Idukki, on the Periyar where an arch dam closes the gorge between two rock hills. Forest, small farms and the long arms of the lake fill the map.
// The world's bare ground has a height every 30 m, so closer ones would add little.
export default {
  box: [9.7525, 76.875, 9.93, 77.055],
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
