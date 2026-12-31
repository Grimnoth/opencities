import { readFileSync } from "node:fs";
import { bareGround } from "../bare.mjs";
import { METERS, inside } from "../geo.mjs";
import { SPAIN, SPAIN_TOPS, spainGround, spainOpenGround, spainRoofs } from "../spain.mjs";

/** Drawn roughly by hand around the walls of the Alcazaba, and around Gibralfaro with the long walls that climb to it, as [longitude, latitude]. */
const CASTLES = [
  [[-4.41615, 36.72188], [-4.41476, 36.72188], [-4.41476, 36.72122], [-4.41606, 36.72063], [-4.41648, 36.72024], [-4.41716, 36.72063], [-4.41688, 36.72103], [-4.41648, 36.72103]],
  [[-4.41297, 36.72402], [-4.41038, 36.72402], [-4.41038, 36.72331], [-4.41149, 36.72274], [-4.41297, 36.72265], [-4.4149, 36.72164], [-4.4152, 36.72188], [-4.41297, 36.72295]],
];
/** Two bare rocks on the slopes of the east that the scan took for houses, as [longitude, latitude]. */
const ROCKS = [[-4.40482, 36.73501], [-4.39432, 36.72837]];
/** Leaves out rocks, and the walls and towers that the laser scan took for houses. `site/scripts/art/malaga.mjs` draws those. */
export const outsideWalls = (houses) => houses.filter(({ ring }) => !ROCKS.some((r) => inside(r, ring))).filter(({ ring }) => { const q = [0, 1].map((k) => ring.reduce((t, p) => t + p[k], 0) / ring.length); return !CASTLES.some((c) => inside(q, c)); });

/** Large sheds, and the two terminals of the airport with their piers, whose roofs are in both models of the bare ground, as tables up to 34 m high. Their corners, as [longitude, latitude], are drawn by hand around the buildings of OpenStreetMap: w196820436, w753011337, w808778958, w889464562, w898405817, w759356776, w539984685 and r10285666 among them. */
const SHEDS = [
  [[-4.49762, 36.70322], [-4.49526, 36.70341], [-4.49541, 36.70456], [-4.49777, 36.70436]],
  [[-4.46837, 36.69152], [-4.46771, 36.69247], [-4.46859, 36.69286], [-4.46925, 36.69192]],
  [[-4.42005, 36.70666], [-4.41989, 36.70767], [-4.42061, 36.70774], [-4.42076, 36.70673]],
  [[-4.47069, 36.70064], [-4.46938, 36.70066], [-4.4694, 36.7014], [-4.4707, 36.70138]],
  [[-4.47715, 36.71258], [-4.47713, 36.71367], [-4.47869, 36.71369], [-4.47871, 36.7126]],
  [[-4.4921, 36.678], [-4.4902, 36.6766], [-4.4911, 36.6754], [-4.4934, 36.6771]],
  [[-4.4956, 36.6784], [-4.4955, 36.6786], [-4.4933, 36.6772], [-4.4935, 36.6770]],
  [[-4.4904, 36.6763], [-4.4883, 36.6751], [-4.4889, 36.6742], [-4.4917, 36.6752]],
  [[-4.4886, 36.6751], [-4.4881, 36.6753], [-4.4867, 36.6741], [-4.4871, 36.6736]],
  [[-4.4898, 36.6741], [-4.4893, 36.6744], [-4.4872, 36.6731], [-4.4875, 36.6726]],
  [[-4.4813, 36.6944], [-4.4820, 36.6936], [-4.4833, 36.6943], [-4.4827, 36.6950]],
  [[-4.4889, 36.6948], [-4.4871, 36.6948], [-4.4874, 36.6926], [-4.4889, 36.6928]],
  [[-4.4668, 36.6990], [-4.4658, 36.6990], [-4.4658, 36.6980], [-4.4668, 36.6980]],
];
/** Spots all over each shed, close enough that `bareGround` drops every height on its roof. */
const ROOFS = SHEDS.flatMap(([a, b, c, d]) => Array.from({ length: 49 }, (_, i) => { const u = (i % 7) / 6, v = Math.floor(i / 7) / 6; return [...[0, 1].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v), 0]; }));

/** Bridges over valleys whose deck is in the models of the bare ground, as a wall under it, from end to end as [longitude, latitude]. They follow OpenStreetMap. */
const BRIDGES = JSON.parse(readFileSync(new URL("es-malaga-bridges.json", import.meta.url), "utf8"));
/** Lowers the ground under each bridge to a line between the lowest spots 30 to 50 m to its left and right. It never raises any, and leaves the last 9 m at each end, where the road comes back to the ground, and the bank of the road for 45 m beyond, which the bridge beside it could take. `up` is the grid that `hillsFor` settles. */
export function underBridges(up, across, half, [lat0, lon0], bridges) {
  const cell = (2 * half) / (across - 1), kx = METERS * Math.cos((lat0 * Math.PI) / 180), out = Array.from(up), WIDE = 18, END = 9;
  const at = (x, y) => { const a = Math.min(across - 1.001, Math.max(0, (x + half) / cell)), b = Math.min(across - 1.001, Math.max(0, (half - y) / cell)), i = Math.floor(a), j = Math.floor(b), k = j * across + i, u = a - i, v = b - j; return (up[k] * (1 - u) + up[k + 1] * u) * (1 - v) + (up[k + across] * (1 - u) + up[k + across + 1] * u) * v; };
  const lines = bridges.map((line) => line.map(([lon, lat]) => [(lon - lon0) * kx, (lat - lat0) * METERS]));
  const along = ([x, y], [px, py], [qx, qy]) => { const long = Math.hypot(qx - px, qy - py) || 1, dx = (qx - px) / long, dy = (qy - py) / long; return [(x - px) * dx + (y - py) * dy, (y - py) * dx - (x - px) * dy, long]; };
  const near = (p, line) => line.some((q, n) => { if (!n) return false; const [s, off, long] = along(p, line[n - 1], q); return s > -END && s < long + END && Math.abs(off) < END; });
  // An end that touches another bridge has no bank: the road goes on in the air.
  const banks = lines.flatMap((line) => [[line[0], line[1]], [line.at(-1), line.at(-2)]].filter(([end]) => !lines.some((other) => other !== line && near(end, other))));
  const bank = (p) => banks.some(([end, next]) => { const [s, off] = along(p, end, next); return s < 0 && s > -45 && Math.abs(off) < 12; });
  for (const line of lines) line.forEach(([x, y], n, all) => {
    if (!n) return;
    const [px, py] = all[n - 1], long = Math.hypot(x - px, y - py) || 1, dx = (x - px) / long, dy = (y - py) / long;
    for (let j = Math.max(0, Math.floor((half - Math.max(y, py) - WIDE) / cell)); j <= Math.min(across - 1, (half - Math.min(y, py) + WIDE) / cell); j++) for (let i = Math.max(0, Math.floor((Math.min(x, px) - WIDE + half) / cell)); i <= Math.min(across - 1, (Math.max(x, px) + WIDE + half) / cell); i++) {
      const cx = i * cell - half - px, cy = half - j * cell - py, s = cx * dx + cy * dy, off = cy * dx - cx * dy;
      if (s < (n === 1 ? END : 0) || s > long - (n === all.length - 1 ? END : 0) || Math.abs(off) > WIDE || bank([cx + px, cy + py])) continue;
      const [l, r] = [1, -1].map((k) => [30, 40, 50].map((o) => [at(px + s * dx - k * o * dy, py + s * dy + k * o * dx), k * o]).sort((a, b) => a[0] - b[0])[0]);
      const k = j * across + i, low = r[0] + ((l[0] - r[0]) * (off - r[1])) / (l[1] - r[1]);
      out[k] = Math.min(out[k], low);
    }
  });
  return out;
}

const roofs = async (...all) => { const got = await spainRoofs(...all); return { ...got, houses: outsideWalls(got.houses) }; };

/** The bare ground around one spot, for `finer`: from meters east and north of it. */
const close = async ([lat, lon], half) => {
  const dy = half / METERS, kx = METERS * Math.cos((lat * Math.PI) / 180), at = await spainGround([lat - dy, lon - half / kx, lat + dy, lon + half / kx]);
  return (x, y) => at(lat + y / METERS, lon + x / kx) ?? undefined;
};

// Málaga lies on a small plain between the sea and steep hills. OpenStreetMap has most of its buildings, but few of their heights.
export default {
  box: [36.63, -4.54, 36.815, -4.31], roofs, source: SPAIN_TOPS, ground: spainOpenGround,
  groundSource: { ...SPAIN, name: "Instituto Geográfico Nacional, PNOA-LiDAR through Mapterhorn, and MDT05, CC BY 4.0 scne.es" },
  // Streets climb the hills of the east and north, and the Castle of Gibralfaro stands 130 m over the harbor. The survey left bridges over the bed of the Guadalmedina.
  whole: true, calm: true, step: 16, hilly: true,
  settle: (up, across, half, center) => underBridges(bareGround(up, across, half, center, ROOFS), across, half, center, BRIDGES),
  // The seats of the Roman theatre are cut into the slope under the Alcazaba, and both castles stand on terraces.
  finer: { spots: [[36.72115, -4.4160, 130], [36.7233, -4.4118, 130]], read: close },
  // April 4, 2026 had no clouds, at the end of the rains. By June the grass is dry and brown. The glitter on the sea looks like leaves, so nothing grows on water.
  greenery: { day: "S2A_MSIL2A_20260404T105711_R094_T30SUF_20260404T175010", cover: ["ESA_WorldCover_10m_2021_v200_N36W006"], dry: true,
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
};
