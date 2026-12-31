import { readFileSync } from "node:fs";
import { crownsIn, SAO_PAULO_CROWNS } from "../crowns.mjs";
import { GEDTM, bareGround } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Where people look from: the temple, the bridges at Kozhencherry, the river bed at Maramon, the boat house at Arattupuzha and the bridge at Cherukolpuzha. Gardens are full of trees there and thin out from there. */
const EYES = [[9.3281, 76.6877], [9.3378, 76.7029], [9.3337, 76.6995], [9.3289, 76.6470], [9.3516, 76.7204]];
const MOST = 70000;

/** Treetops from the open canopy height map. `scanned` keeps them off roofs, landmarks and water, and `curb` off the streets, because crowns there hang over from beside. The whole map has far more, so each square of 9 m keeps its tallest one, and squares far from where people look are left out by chance. */
async function trees([south, west, north, east]) {
  const kx = METERS * Math.cos((((south + north) / 2) * Math.PI) / 180), APART = 9, across = Math.ceil(((east - west) * kx) / APART), tallest = new Map();
  for (const { lat, lon, tall, extra } of await crownsIn([south, west, north, east], ["1233211212"])) {
    // The boatyard at Arattupuzha stays open, or the crowns hide the boat.
    if (extra || Math.hypot((lat - 9.32883) * METERS, (lon - 76.64694) * kx) < 26) continue;
    const k = Math.floor(((lat - south) * METERS) / APART) * across + Math.floor(((lon - west) * kx) / APART);
    if (tall > (tallest.get(k)?.tall ?? 0)) tallest.set(k, { lat, lon, tall, scanned: true });
  }
  const roll = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  return [...tallest].map(([k, t]) => {
    const far = Math.min(...EYES.map(([a, b]) => Math.hypot((t.lat - a) * METERS, (t.lon - b) * kx)));
    return [-Math.log(1 - roll(k + 0.53)) * (1 + (far / 1200) ** 2), t];
  }).sort((a, b) => a[0] - b[0]).slice(0, MOST).map(([, t]) => t);
}

/** Outlines from satellite pictures inside the landmarks are parts of them, and not houses. Each landmark has a model of its own. South, west, north, east. */
const LANDMARKS = [
  [9.32758, 76.68720, 9.32855, 76.68834], // Aranmula Parthasarathy Temple
];
/** Single houses from satellite pictures that stand in a landmark's model: where the boat lies at Arattupuzha, on the temple's river steps and in its walls. Latitude and longitude of their middles. */
const IN_MODELS = [[9.328846, 76.646958], [9.328940, 76.646957], [9.328602, 76.687563], [9.328359, 76.687173], [9.327920, 76.688352]];
/** Outlines from satellite pictures whose middle, or more than a third, lies on a road or in water of the map. Latitude and longitude of their middles. */
const MISPLACED = new Set(JSON.parse(readFileSync(new URL("./data/in-aranmula-misplaced.json", import.meta.url), "utf8")).map((q) => q.map((n) => n.toFixed(6)).join()));
const houses = async (box, say) => (await overturePieces(box, say)).filter(({ ring }) => {
  const [lon, lat] = [0, 1].map((k) => ring.reduce((sum, q) => sum + q[k], 0) / ring.length);
  if (MISPLACED.has([lat, lon].map((n) => n.toFixed(6)).join())) return false;
  if (IN_MODELS.some(([a, b]) => Math.hypot(lat - a, lon - b) * METERS < 2.5)) return false;
  return !LANDMARKS.some(([s, w, n, e]) => lat > s && lat < n && lon > w && lon < e);
});

/** The temple's yard is a level terrace over the Pamba, 18 steps above the street in the east. North of the cloister lies a lower court, from which 57 steps go down to the river. The satellite heights blur all of it over 30 m, so the levels are set here from the map's outlines and photos. Meters east and north of the temple's spot, and heights above the sea. */
const TEMPLE = [9.32785, 76.68752], YARD = 14, COURT = 11, STREET = 11.2, RIVER = 1.1;
const inRing = (x, y, ring) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd; } return odd; };
const TERRACE = [[-34.4, -26.8], [82.7, -30], [83.6, -6], [88.3, -6], [88.3, 36], [85, 48], [85.5, 72.5], [31.4, 74], [-31.6, 75.8]], LOW = [[-19, 47.6], [25.2, 47.6], [25.2, 59.8], [31.6, 59.8], [31.6, 74.2], [-19, 75.6]];
const STEPS = [[10.6, 74.4], [33.8, 74], [29, 105], [7.2, 105]];
// The river's south bank, from OpenStreetMap. The heights blur the bank over the water.
const BANK = [[-250, 41], [-139, 72], [-22, 104], [22, 103.4], [133, 146], [250, 185]], bankAt = (x) => { const i = Math.max(1, BANK.findIndex(([a]) => a >= x)), [a, b] = BANK[i - 1], [c, d] = BANK[i]; return b + ((d - b) * (x - a)) / (c - a); };
async function terrace([lat, lon]) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), natural = await bareGround([lat - 0.004, lon - 0.004, lat + 0.004, lon + 0.004]);
  return (east, north) => {
    const ground = Math.max(RIVER, natural(lat + north / METERS, lon + east / kx) ?? RIVER), x = east + (lon - TEMPLE[1]) * kx, y = north + (lat - TEMPLE[0]) * METERS;
    // Under paving and steps the ground lies about 0.3 m lower, or it shows through. `floors` in scene.json carry people there.
    if (inRing(x, y, STEPS)) return Math.max(RIVER - 0.4, COURT - 0.42 - ((y - 74) * (COURT - RIVER + 0.35)) / 25.5);
    if (y > bankAt(x)) return RIVER;
    if (inRing(x, y, LOW)) return COURT;
    if (y > 66.9 && y < 73 && x >= 31.6 && x < 42) return Math.max(COURT, COURT + ((x - 31.6) / 10.4) * (YARD - COURT) - 0.3);
    if (x > 60.2 && x <= 88 && y > (x < 77.6 ? 11.4 : 14) && y < (x < 74.8 ? 25.2 : 28)) return YARD - 0.3;
    if (x > 88 && x < 93 && y > 15.2 && y < 26.8) return YARD - 0.3 - ((x - 88) / 5.6) * (YARD - STREET);
    if (inRing(x, y, TERRACE)) return YARD;
    // The stairs of the east gate, and the street at their foot.
    if (x > 88 && x < 108 && y > 6 && y < 40) { const at = x < 93.6 ? YARD - ((x - 88) / 5.6) * (YARD - STREET) : STREET, away = Math.max(0, (x - 101) / 7, (12 - y) / 6, (y - 32) / 8); return at + (ground - at) * Math.min(1, away); }
    return ground;
  };
}

/** The riverbed at Maramon, OpenStreetMap's way 1550283880, falls dry before the summer. The map calls it a marsh inside the river, so it is raised a little here to be a sandbank. */
export const RIVERBED = [[9.3324984, 76.6996047], [9.3327775, 76.6997515], [9.3331156, 76.7001486], [9.3334484, 76.7004967], [9.3339261, 76.700921], [9.334291, 76.701231], [9.3346614, 76.70159], [9.3350908, 76.7020469], [9.3355148, 76.7023733], [9.3360408, 76.7029879], [9.3368351, 76.7036406], [9.3369961, 76.7038745], [9.3367224, 76.7037657], [9.3353645, 76.703298], [9.334232, 76.7028791], [9.3337221, 76.7024114], [9.3333357, 76.7018457], [9.3328955, 76.7016063], [9.3327077, 76.7012854], [9.3325145, 76.7008503], [9.3323481, 76.7006708], [9.3323159, 76.7003934], [9.332289, 76.700203], [9.3323857, 76.6996373]];
const SAND = RIVER + 0.9;

// Aranmula, Kerala: a temple village on the south bank of the Pamba river, among low laterite hills covered with gardens, rubber and coconut palms.
export default {
  box: [9.28, 76.641, 9.38, 76.74],
  ground: async (box) => { const ground = await bareGround(box); return (lat, lon) => { if (inRing(lat, lon, RIVERBED)) return SAND; const z = ground(lat, lon); return z === null ? null : Math.max(0, z); }; },
  groundSource: { ...GEDTM, used: "Bare ground" },
  finer: { spots: [[TEMPLE[0] + 0.0001, TEMPLE[1] + 0.00027, 125]], read: terrace },
  hilly: true, step: 20, calm: true, joins: true, square: true,
  outlines: houses, houses: unmapped,
  mostTrees: MOST,
  trees: {
    read: trees, every: true, measured: true, neat: true, curb: true,
    source: { ...SAO_PAULO_CROWNS.source, used: "Where trees stand and how tall they are, estimated from canopy peaks" },
  },
  // Coconut palms stand in most gardens. The share is a guess, because no open survey counts them here.
  palms: () => 0.4,
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  // January 17, 2025 was free of clouds over tile 43PFL, which covers the whole map.
  greenery: {
    day: "S2B_MSIL2A_20250117T051039_R019_T43PFL_20250117T093134",
    cover: "ESA_WorldCover_10m_2021_v200_N09E075",
    source: {
      name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
