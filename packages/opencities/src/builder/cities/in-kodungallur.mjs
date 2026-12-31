import { readFileSync } from "node:fs";
import { crownsIn, SAO_PAULO_CROWNS } from "../crowns.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";
import { insideOf, METERS, project } from "../geo.mjs";
import { overpass } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { landFrom } from "../shapes.mjs";

const unit = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => { const t = unit(v); return t * t * (3 - 2 * t); };

async function coastalGround(box, say, ways) {
  const ground = await townGround(box, say, ways);
  const [s, w, n, e] = box, projection = project([(s + n) / 2, (w + e) / 2]);
  const edge = Math.round((n - s) * METERS) + 400;
  const bounds = [s - 0.003, w - 0.003, n + 0.003, e + 0.003].map((v) => v.toFixed(5));
  const coast = await overpass(`[out:json][timeout:30];way["natural"="coastline"](${bounds.join(",")});out geom;`, { rounds: 2 })
    .catch((error) => (say(`Kodungallur's shoreline could not be read: ${error.message}`), []));
  const lines = coast.map((way) => (way.geometry ?? []).filter(Boolean).map(projection.to));
  const land = (landFrom(lines, edge) ?? []).map((ring) => insideOf(ring));
  const segments = lines.flatMap((line) => line.slice(1).flatMap(([x, y], i) => {
    const [a, b] = line[i], dx = x - a, dy = y - b, length2 = dx * dx + dy * dy;
    return length2 ? [[a, b, dx, dy, length2]] : [];
  }));
  return (lat, lon) => {
    const q = projection.to({ lat, lon }), [x, y] = q;
    if (land.length && !land.some((on) => on(q))) return null;
    const height = ground(lat, lon);
    if (height === null) return null;
    // The 30 m heights blur the shore, so the beach rises gently from the sea there.
    let nearest = 128 ** 2;
    for (const [a, b, dx, dy, length2] of segments) {
      if (x < Math.min(a, a + dx) - 128 || x > Math.max(a, a + dx) + 128 ||
          y < Math.min(b, b + dy) - 128 || y > Math.max(b, b + dy) + 128) continue;
      const t = unit(((x - a) * dx + (y - b) * dy) / length2);
      nearest = Math.min(nearest, (x - a - t * dx) ** 2 + (y - b - t * dy) ** 2);
    }
    const distance = Math.sqrt(nearest);
    const shore = Math.min(height, 0.04 * distance);
    return height + (shore - height) * smooth((128 - distance) / 32);
  };
}

/** Where people look from: the two temples and the mosque, the fort and the basilica, Azhikode's beach and the middle of the map. Gardens are full of trees there and thin out from there. */
const EYES = [[10.227, 76.1985], [10.2103, 76.2065], [10.2129, 76.2022], [10.17, 76.181], [10.1676, 76.1828], [10.186, 76.158], [10.2, 76.19]];
const MOST = 70000;

/** The court in front of Kodungallur Bhagavathy Temple is open in photos, with a lamp pillar and a roof in its middle. South, west, north, east. */
const COURT = [10.22717, 76.19828, 10.22757, 76.19852];

/** Treetops from the open canopy height map. `scanned` keeps them off roofs, landmarks and water, and `curb` off the streets, because crowns there hang over from beside. The whole map has far more, so each square of 9 m keeps its tallest one, and squares far from where people look are left out by chance. */
async function trees([south, west, north, east]) {
  const kx = METERS * Math.cos((((south + north) / 2) * Math.PI) / 180), APART = 9, across = Math.ceil(((east - west) * kx) / APART), tallest = new Map();
  for (const { lat, lon, tall, extra } of await crownsIn([south, west, north, east], ["1233211020"])) {
    if (extra || (lat > COURT[0] && lat < COURT[2] && lon > COURT[1] && lon < COURT[3])) continue;
    const k = Math.floor(((lat - south) * METERS) / APART) * across + Math.floor(((lon - west) * kx) / APART);
    if (tall > (tallest.get(k)?.tall ?? 0)) tallest.set(k, { lat, lon, tall, scanned: true });
  }
  const roll = (n) => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  return [...tallest].map(([k, t]) => {
    const far = Math.min(...EYES.map(([a, b]) => Math.hypot((t.lat - a) * METERS, (t.lon - b) * kx)));
    return [-Math.log(1 - roll(k + 0.53)) * (1 + (far / 1200) ** 2), t];
  }).sort((a, b) => a[0] - b[0]).slice(0, MOST).map(([, t]) => t);
}

/** Outlines from satellite pictures inside the landmarks are parts of them, such as a roof or a yard, and not houses. Each landmark has a model of its own. South, west, north, east. */
const LANDMARKS = [
  [10.22673, 76.19826, 10.22730, 76.19875], // Kodungallur Bhagavathy Temple
  [10.21006, 76.20609, 10.21051, 76.20694], // Thiruvanchikulam Temple with its gate tower and halls
  [10.21273, 76.20188, 10.21296, 76.20230], // Cheraman Juma Masjid
  [10.16992, 76.18085, 10.17010, 76.18104], // Pallippuram Fort
  [10.16754, 76.18304, 10.16788, 76.18333], // The paved square in front of the basilica, which is empty in photos
  [10.16716, 76.18275, 10.16739, 76.18295], // The graveyard behind the old church, where a photo shows only graves
];
/** The middle of an outline, whose corners are longitude first, as [latitude, longitude]. */
const middle = (ring) => [1, 0].map((k) => ring.reduce((sum, q) => sum + q[k], 0) / ring.length), named = (spot) => spot.map((v) => v.toFixed(6)).join();
/** The middles of outlines that stand in water or on a road of the finished map, or have more than a third of themselves there. */
const misplaced = new Set(JSON.parse(readFileSync(new URL("./data/in-kodungallur-misplaced.json", import.meta.url))).map(named));
const houses = async (box, say) => (await overturePieces(box, say)).filter(({ ring }) => {
  const spot = middle(ring), [lat, lon] = spot;
  return !misplaced.has(named(spot)) && !LANDMARKS.some(([s, w, n, e]) => lat > s && lat < n && lon > w && lon < e);
});

// Kodungallur, Kerala: an old port town on flat land between the sea and the mouth of the Periyar, with islands in the backwaters south of it.
export default {
  box: [10.145, 76.13, 10.255, 76.25],
  ground: coastalGround,
  groundSource: { ...GEDTM, used: "Bare ground, adjusted along the OpenStreetMap shoreline" },
  calm: true, joins: true, square: true,
  outlines: houses, houses: unmapped,
  mostTrees: MOST,
  trees: {
    read: trees, every: true, measured: true, neat: true, curb: true,
    source: { ...SAO_PAULO_CROWNS.source, used: "Where trees stand and how tall they are, estimated from canopy peaks" },
  },
  // Coconut palms stand in most gardens. The share of the typical trees is a guess, because no open survey counts them here.
  palms: () => 0.5,
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have",
  },
  // December 11, 2026 was almost cloud-free (0.0005%) over tile 43PFM, which covers the whole map.
  greenery: {
    day: "S2B_MSIL2A_20261211T052229_R062_T43PFM_20261211T085942",
    cover: "ESA_WorldCover_10m_2021_v200_N09E075",
    source: {
      name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
};
