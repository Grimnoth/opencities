import { readFileSync } from "node:fs";
import { ROUND } from "../../engine/tree-shapes.mjs";
import { crownsIn, SAO_PAULO_CROWNS } from "../crowns.mjs";
import { bareGround, GEDTM } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Where people look from: the Teak Museum, Conolly's Plot, Adyanpara Falls, the river below the town, the railway station and the main street. Woods are full there and thin out from there. */
const EYES = [[11.3002, 76.2504], [11.2689, 76.2061], [11.3546, 76.2032], [11.2824, 76.2244], [11.2788, 76.2538], [11.2776, 76.2275]];
const MOST = 100000;

/** Treetops from the open canopy height map. The whole map has millions, so each square of 11 m keeps its tallest one, and squares far from where people look are left out by chance. */
async function trees([south, west, north, east]) {
  const kx = METERS * Math.cos((((south + north) / 2) * Math.PI) / 180), APART = 11, STRIPS = 16, across = Math.ceil(((east - west) * kx) / APART), tallest = new Map();
  for (let i = 0; i < STRIPS; i++) {
    const strip = (k) => south + ((north - south) * k) / STRIPS;
    for (const { lat, lon, tall, extra } of await crownsIn([strip(i), west, strip(i + 1), east], ["1233033222", "1233033223"])) {
      if (extra) continue;
      const k = Math.floor(((lat - south) * METERS) / APART) * across + Math.floor(((lon - west) * kx) / APART);
      if (tall > (tallest.get(k)?.tall ?? 0)) tallest.set(k, { lat, lon, tall, shape: ROUND });
    }
  }
  const roll = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  return [...tallest].map(([k, t]) => {
    const far = Math.min(...EYES.map(([a, b]) => Math.hypot((t.lat - a) * METERS, (t.lon - b) * kx)));
    return [-Math.log(1 - roll(k + 0.53)) * (1 + (far / 1200) ** 2), t];
  }).sort((a, b) => a[0] - b[0]).slice(0, MOST).map(([, t]) => t);
}

/** The river's middle line through Adyanpara Falls, as OpenStreetMap's way 719900213 has it, and the height of its water in meters above the sea at distances along it. The step after 80 m is the slide in the photos. Its 6 m and every ledge are estimates, and the whole drop of 18 m is from the ground heights. */
export const FALLS = {
  line: [[11.355157, 76.202696], [11.355031, 76.202824], [11.354591, 76.203209], [11.354411, 76.203374], [11.353899, 76.203567]],
  water: [[0, 152.4], [35, 146.3], [45, 145.5], [78, 145], [81, 144.5], [96, 138.5], [122, 138.2], [135, 136], [150, 134.5], [172, 132.5]],
};
const kx = METERS * Math.cos((FALLS.line[2][0] * Math.PI) / 180), flat = FALLS.line.map(([lat, lon]) => [(lon - FALLS.line[2][1]) * kx, (lat - FALLS.line[2][0]) * METERS]);
/** How far along the falls' line a spot is, and how far to its left, looking downstream. Meters east and north of the line's third point. */
export function alongFalls([x, y]) {
  let best = null, run = 0;
  for (let i = 0; i + 1 < flat.length; i++) {
    const [[a, b], [c, d]] = [flat[i], flat[i + 1]], long = Math.hypot(c - a, d - b), t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / long ** 2)), off = Math.hypot(x - a - t * (c - a), y - b - t * (d - b));
    if (!best || off < best.off) best = { off, s: run + t * long, left: Math.sign((c - a) * (y - b) - (d - b) * (x - a)) * off };
    run += long;
  }
  return best;
}
export const waterAt = (s) => { const w = FALLS.water; for (let i = 1; i < w.length; i++) if (s <= w[i][0]) return w[i - 1][1] + ((w[i][1] - w[i - 1][1]) * Math.max(0, s - w[i - 1][0])) / (w[i][0] - w[i - 1][0]); return w.at(-1)[1]; };
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const LONG = flat.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - flat[i][0], y - flat[i][1]), 0);
/** Half the width of the water, and how far the bare rock reaches to one side: `left` is above 0 on the left, looking downstream. */
export const wetTo = (s) => 5.8 + 2.4 * smooth(100, 108, s) - 2.4 * smooth(118, 130, s) - 1.5 * smooth(70, 80, s) * (1 - smooth(92, 100, s));
export const rockTo = (s, left) => left > 0 ? 27 + 13 * smooth(40, 80, s) - 9 * smooth(115, 160, s) : 19 + 8 * smooth(50, 85, s) - 6 * smooth(100, 150, s);
/** The ground at the falls, half a meter under the water, with the slide and the banks of the photos. It turns into the hillside past the rock and at both ends. Heights 30 m apart don't show any of it. The rock itself is a model that lies on this ground, so people walk on it. */
const bedded = (ground) => (lat, lon) => {
  const z = ground(lat, lon);
  if (z === null || z === undefined || Math.abs(lat - FALLS.line[2][0]) > 0.0025 || Math.abs(lon - FALLS.line[2][1]) > 0.0025) return z;
  const { off, s, left } = alongFalls([(lon - FALLS.line[2][1]) * kx, (lat - FALLS.line[2][0]) * METERS]), side = rockTo(s, left), over = off - wetTo(s);
  const rock = waterAt(s) - 0.5 + 0.7 * smooth(-0.8, 4, over) + (left > 0 ? 2.1 : 2.8) * smooth(2, 26, over);
  const own = Math.max(smooth(side - 6, side + 26, off), 1 - smooth(0, 26, s), smooth(LONG - 26, LONG, s));
  return rock * (1 - own) + z * own;
};
let bed;

/** Houses whose outline, guessed by a computer from satellite photos, stands on a street or in a river. The list holds the middle of each, as [latitude, longitude]. */
const misplaced = (pieces) => {
  const listed = new Set(JSON.parse(readFileSync(new URL("./data/in-nilambur-misplaced.json", import.meta.url), "utf8")).map(String));
  return pieces.filter(({ ring }) => !listed.has(String([1, 0].map((k) => Number((ring.reduce((sum, q) => sum + q[k], 0) / ring.length).toFixed(6))))));
};

// Nilambur on the Chaliyar, between teak plantations and the foot of the Western Ghats.
export default {
  box: [11.2, 76.1, 11.42, 76.35],
  // Nothing is lowered under the streets, because the slopes here are real. The rivers aren't made level either: over this map they fall 10 m.
  ground: async (box, say = () => {}) => (say("Reading bare ground from GEDTM30..."), (bed = bedded(await bareGround(box)))), groundSource: GEDTM,
  finer: { spots: [[11.35458, 76.20315, 125]], read: async ([lat, lon]) => (x, y) => bed(lat + y / METERS, lon + x / (METERS * Math.cos((lat * Math.PI) / 180))) ?? undefined },
  mountains: true, step: 20, hilly: true,
  outlines: overturePieces, houses: (pieces, taken) => unmapped(misplaced(pieces), taken), joins: true, square: true,
  source: {
    name: "Overture Maps Foundation, from Google Open Buildings",
    license: "CC BY 4.0, also offered under ODbL-1.0",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  mostTrees: MOST,
  trees: {
    read: trees, every: true, measured: true,
    source: { ...SAO_PAULO_CROWNS.source, used: "Where trees stand and how tall they are, estimated from canopy peaks" },
  },
};
