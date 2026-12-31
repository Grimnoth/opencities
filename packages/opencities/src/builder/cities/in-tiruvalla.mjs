import { readFileSync } from "node:fs";
import { GEDTM, bareGround } from "../gedtm.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// Tiruvalla, a temple and church town between the Manimala River's flat rice fields in the west and low laterite hills in the east.
// OpenStreetMap lacks many of its homes among the trees, so Overture Maps fills them in.
/** The yards of the two temples, as [west, south, east, north]. Their halls stand there as 3D models, so the satellite's outlines would show through. The small building in the north wall of the first is part of its model too. */
const YARDS = [[76.56164, 9.37291, 76.56321, 9.37449], [76.61034, 9.39612, 76.61124, 9.39666]];
const inYard = ({ ring }) => { const [x, y] = [0, 1].map((j) => ring.reduce((t, c) => t + c[j], 0) / ring.length); return YARDS.some(([w, s, e, n]) => x > w && x < e && y > s && y < n); };

/** The middles of satellite outlines that stand in water or on a road, as [latitude, longitude]: their middle, or more than a third of them, lies there on the finished map. Made from Overture's release of December 2026. Make the list again when the roads, the water or the release change. */
const MISPLACED = JSON.parse(readFileSync(new URL("./data/in-tiruvalla-misplaced.json", import.meta.url))), CELL = 1e-4, cellOf = (lat, lon) => `${Math.floor(lat / CELL)},${Math.floor(lon / CELL)}`;
const wrong = new Map();
for (const q of MISPLACED) { const k = cellOf(...q); wrong.set(k, [...(wrong.get(k) ?? []), q]); }
/** Whether an outline's middle is on that list, to about half a meter. */
const misplaced = ({ ring }) => { const [lon, lat] = [0, 1].map((j) => ring.reduce((t, c) => t + c[j], 0) / ring.length); return [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => wrong.get(cellOf(lat + i * CELL, lon + j * CELL))?.some(([a, b]) => Math.abs(a - lat) < 5e-6 && Math.abs(b - lon) < 5e-6))); };

/** The north wall of Kaviyoor's temple, 2 m outside its face, from west to east. The satellite's outline of a neighbor reaches 2 m into the yard, so it ends here. */
const WALL = [[76.61045, 9.396681], [76.611241, 9.396652]];
/** How far a point lies north of that line, in degrees. */
const past = ([x, y]) => { const [[a, b], [c, d]] = WALL; return y - b - ((x - a) * (d - b)) / (c - a); };
function besideWall(p) {
  const [a, c] = [WALL[0][0], WALL[1][0]], { ring } = p, off = ring.map(past);
  if (!ring.some(([x]) => x > a && x < c) || Math.max(...off) < 0 || Math.min(...off) >= 0 || Math.max(...off) > 0.0002) return p;
  return { ...p, ring: ring.flatMap((q, i) => {
    const k = (i + 1) % ring.length, next = ring[k], cut = off[i] >= 0 === off[k] >= 0 ? [] : [q.map((v, j) => v + ((next[j] - v) * off[i]) / (off[i] - off[k]))];
    return off[i] >= 0 ? [q, ...cut] : cut;
  }) };
}

export default {
  box: [9.32, 76.51, 9.45, 76.64],
  // Not `townGround`: the town has few tall buildings, and that would cut up to 13 m off its steep laterite hillsides.
  ground: async (box) => { const ground = await bareGround(box); return (lat, lon) => { const z = ground(lat, lon); return z === null ? null : Math.max(0, z); }; },
  groundSource: { ...GEDTM, used: "Bare ground" },
  hilly: true,
  calm: true,
  outlines: async (...all) => (await overturePieces(...all)).filter((p) => !inYard(p) && !misplaced(p)).map(besideWall),
  houses: unmapped,
  joins: true,
  square: true,
  // Coconut palms stand in most gardens. The share is a guess, because no open survey counts them here.
  palms: () => 0.45,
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
