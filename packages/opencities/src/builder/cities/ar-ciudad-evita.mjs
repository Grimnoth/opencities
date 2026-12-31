import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { inside } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The town's border on OpenStreetMap, relation 1748246, with its long straight sides only, as longitude and latitude. */
const TOWN = [[-58.5702, -34.721], [-58.5372, -34.746], [-58.5273, -34.7441], [-58.5223, -34.7408], [-58.5152, -34.7399], [-58.5095, -34.7346], [-58.5067, -34.7271], [-58.5102, -34.7238], [-58.5401, -34.7011], [-58.5422, -34.6999], [-58.5494, -34.7071], [-58.5628, -34.7143]];
/** The planned town is known for its white houses under roofs of red tile, so each keeps its own outline there. Smaller shapes are sheds. */
const size = (r) => Math.abs(r.reduce((t, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return t + (x - r[0][0]) * (v - r[0][1]) - (u - r[0][0]) * (y - r[0][1]); }, 0) / 2) * 111320 * 91500;
export const inTown = (q) => inside(q.ring[0], TOWN) && size(q.ring) > 40;

/** Outlines that a satellite saw in the round pool of the temple's court, among the cars of its parking lot, and around the old water tower, which has a model of its own. */
const NO_HOUSE = [[-34.728869, -58.518797], [-34.728116, -58.518472], [-34.728729, -58.530642]];
export const isHouse = ({ ring }) => !NO_HOUSE.some(([lat, lon]) => Math.hypot((ring.reduce((t, q) => t + q[0], 0) / ring.length - lon) * 91500, (ring.reduce((t, q) => t + q[1], 0) / ring.length - lat) * 111320) < 8);

/** Tanks and ponds that a satellite took for houses: the water treatment plant beside the freeway, and ponds by the southern edge. Each is a spot and how far around it, in meters. */
const TANKS = [[-34.71505, -58.50465, 330], [-34.7628, -58.5554, 110]];
const middle = (r) => [0, 1].map((k) => r.reduce((t, q) => t + q[k], 0) / r.length);
/** Leaves out those, and the second outline of a house that is in the list twice: within 5 m of the first and nearly as large. */
export function once(pieces) {
  const seen = new Map(), cell = (x, y) => `${Math.floor(x / 5)},${Math.floor(y / 5)}`;
  return pieces.filter(({ ring }) => {
    const [lon, lat] = middle(ring), [x, y, m] = [lon * 91500, lat * K, size(ring)];
    if (TANKS.some(([a, b, far]) => Math.hypot(y - a * K, x - b * 91500) < far)) return false;
    for (const i of [-5, 0, 5]) for (const j of [-5, 0, 5]) if (seen.get(cell(x + i, y + j))?.some(([u, v, n]) => Math.hypot(u - x, v - y) < 5 && Math.abs(n - m) < 0.2 * m)) return false;
    seen.set(cell(x, y), [...(seen.get(cell(x, y)) ?? []), [x, y, m]]); return true;
  });
}

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = once(unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3)).filter(isHouse));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "95_EPSG_32721_2023_06_30.json", zone: 21, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at).map((q) => (inTown(q) ? { ...q, own: true } : q)) };
}

const K = 111320;
/** Where the lower quarter of the heights is looked for, how wide the result is smoothed, and how far apart it is kept, all in meters. */
const AROUND = 175, SMOOTH = 110, GRID = 50;
/** North of the first latitude the ground stays as it is, because the map of Buenos Aires begins there. South of the second it is smoothed whole. */
const AS_IT_IS = -34.7, WHOLE = -34.7055;
/** The world's heights hold part of the trees and wide roofs on this flat river plain, which put false hills of up to 5 m under them. This takes the lower quarter of the heights around each spot, smoothed. */
export function flatter(ground, [s, w, n, e]) {
  const kx = K * Math.cos((((s + n) / 2) * Math.PI) / 180), cols = Math.ceil(((e - w) * kx) / GRID) + 1, rows = Math.ceil(((n - s) * K) / GRID) + 1, at = (i, j) => [s + (j * GRID) / K, w + (i * GRID) / kx];
  const raw = Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i) => ground(...at(i, j)))), near = (r) => { const out = [], m = Math.ceil(r / GRID); for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) { const d = Math.hypot(a, b) * GRID; if (d <= r) out.push([a, b, d]); } return out; };
  const low = raw.map((row, j) => row.map((_, i) => { const all = near(AROUND).map(([a, b]) => raw[j + b]?.[i + a]).filter((z) => z !== null && z !== undefined).sort((a, b) => a - b); return all.length ? all[Math.floor(all.length / 4)] : null; }));
  const wide = near(SMOOTH * 2), soft = low.map((row, j) => row.map((_, i) => { let t = 0, sum = 0; for (const [a, b, d] of wide) { const z = low[j + b]?.[i + a]; if (z === null || z === undefined) continue; const g = Math.exp(-0.5 * (d / SMOOTH) ** 2); t += g; sum += g * z; } return t ? sum / t : null; }));
  return (lat, lon) => {
    const z = ground(lat, lon), share = Math.min(1, Math.max(0, (AS_IT_IS - lat) / (AS_IT_IS - WHOLE))); if (z === null || !share) return z;
    const x = Math.min(cols - 1.001, Math.max(0, ((lon - w) * kx) / GRID)), y = Math.min(rows - 1.001, Math.max(0, ((lat - s) * K) / GRID)), i = Math.floor(x), j = Math.floor(y), [a, b, c, d] = [soft[j][i], soft[j][i + 1], soft[j + 1][i], soft[j + 1][i + 1]];
    if ([a, b, c, d].includes(null)) return z;
    const u = x - i, v = y - j, flat = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
    return z + (flat - z) * share * share * (3 - 2 * share);
  };
}

// Ciudad Evita lies on the flat land beside the Matanza river, among woods and wetlands. No open laser scan covers it.
export default {
  box: [-34.8, -58.64, -34.71, -58.42], roofs, joins: true, lawns: true, step: 24, 
  ground: async (box, say, ways, options) => flatter(await townGround(box, say, ways, options), box), groundSource: { ...GEDTM, used: "Ground heights, smoothed on the flat plain to take out false hills under trees and wide roofs" },
  greenery: { day: "S2C_MSIL2A_20260318T134711_R024_T21HUB_20260318T204610", cover: "ESA_WorldCover_10m_2021_v200_S36W060",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
