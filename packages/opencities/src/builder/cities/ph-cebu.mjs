import { heightsIn } from "../copernicus.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";
import { area, boxOf, inside, METERS } from "../geo.mjs";
import { addTops, openTops, topOf, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Outlines that are left out, as [latitude, longitude, meters around]: at least nine tenths of each stands in water of this map, or it is a building that is drawn already. A computer read these from pictures, and the map has water, a landmark or the same house there. Make the list again when the water or the outlines change. */
const LEFT_OUT = [
  [10.301254, 123.894506, 13], [10.304232, 123.908843, 12], [10.269685, 123.872324, 11], [10.304627, 123.908993, 10], [10.259624, 123.946741, 8], [10.348393, 123.886206, 7],
  [10.303738, 123.908662, 7], [10.323413, 123.896782, 6], [10.348478, 123.918902, 6], [10.349722, 123.918822, 6], [10.301775, 123.908751, 5], [10.27909, 123.864944, 5],
  [10.322185, 123.920425, 5], [10.305328, 123.858311, 5], [10.34316, 123.888427, 5], [10.306258, 123.902584, 5], [10.321408, 123.928594, 5], [10.34851, 123.886147, 4],
  [10.323799, 123.920486, 4], [10.346893, 123.886969, 4], [10.296383, 123.909391, 4], [10.328563, 123.936202, 4], [10.317444, 123.897542, 4], [10.297818, 123.86745, 4],
  [10.321152, 123.897218, 4], [10.266909, 123.875581, 4], [10.346731, 123.887014, 4], [10.340099, 123.890009, 4], [10.323233, 123.896784, 4], [10.305869, 123.902689, 4],
  [10.297654, 123.867767, 4], [10.329832, 123.896841, 4], [10.328466, 123.935234, 4], [10.305406, 123.879297, 4], [10.326555, 123.921235, 4], [10.327727, 123.897138, 4],
  [10.282511, 123.943344, 4], [10.322766, 123.897263, 3], [10.338103, 123.89149, 3], [10.327988, 123.93454, 3], [10.324114, 123.89695, 3], [10.27839, 123.864953, 3],
  [10.315434, 123.897642, 3], [10.328572, 123.936076, 3], [10.326589, 123.931685, 3], [10.350111, 123.918859, 3], [10.325821, 123.921105, 3], [10.306812, 123.879539, 3],
  [10.266983, 123.853942, 3], [10.265324, 123.855884, 3], [10.297879, 123.867019, 3], [10.326847, 123.89727, 3], [10.312508, 123.914415, 3], [10.289872, 123.898598, 3],
  [10.304236, 123.902899, 3], [10.321798, 123.920473, 2], [10.347782, 123.886667, 2],
];
export const stays = ({ ring }) => { const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n, k = Math.cos((y * Math.PI) / 180); return !LEFT_OUT.some(([lat, lon, m]) => Math.hypot((x - lon) * k, y - lat) * METERS < m); };

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The satellite's heights lie 4 m east and 8 m north of the map's outlines, so they are read there. Measured on 788 large outlines: low, middle and tall ones all fit best with that shift. */
const EAST = 4 / (METERS * Math.cos((10.305 * Math.PI) / 180)), NORTH = 8 / METERS;
/** They also read too high, more so the taller the building. Fitted on 1,007 buildings whose floors or height the map has. */
const settled = (r) => (r > 8 ? 8 + 0.8 * (r - 8) : r) - 0.5;
const corrected = (at) => (lat, lon) => { const r = at(lat + NORTH, lon + EAST); return r === null ? null : settled(r); };

const EDGE = 12, TALL = 30, LEAST = 35, WIDE = 300;
const flat = (ring) => { const [x0, y0] = ring[0], k = Math.cos((y0 * Math.PI) / 180); return ring.map(([x, y]) => [(x - x0) * k * METERS, (y - y0) * METERS]); };
const sizeOf = (ring) => Math.abs(area(flat(ring).map(([x, y]) => [x * 2, y * 2])));
/** No piece may be taller than three times its width: beside a tower that nobody mapped, a shed reads the tower's height. Under 60 square meters it gets at most 10 m, because the tall ones among trees on the hills are trees. */
export const slender = (ring, m) => (sizeOf(ring) < 60 ? Math.min(m, 10) : m > 12 ? Math.min(m, Math.round(Math.max(12, Math.sqrt(sizeOf(ring)) * 3) * 10) / 10) : m);

/** Says whether a spot is inside one of these outlines or within EDGE meters of it. Each is a ring of [longitude, latitude]. */
function besides(rings) {
  const CELL = 0.001, KY = METERS, KX = METERS * Math.cos((10.305 * Math.PI) / 180), grid = new Map(), key = (i, j) => `${i},${j}`;
  for (const ring of rings) { const b = boxOf(ring), e = 0.00015; for (let i = Math.floor((b[0] - e) / CELL); i <= Math.floor((b[2] + e) / CELL); i++) for (let j = Math.floor((b[1] - e) / CELL); j <= Math.floor((b[3] + e) / CELL); j++) { const k = key(i, j); (grid.get(k) ?? grid.set(k, []).get(k)).push(ring); } }
  const close = (x, y, r) => r.some((q, i) => { const n = r[(i + 1) % r.length], ax = (q[0] - x) * KX, ay = (q[1] - y) * KY, dx = (n[0] - q[0]) * KX, dy = (n[1] - q[1]) * KY, long = dx * dx + dy * dy, t = long ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / long)) : 0; return Math.hypot(ax + t * dx, ay + t * dy) < EDGE; });
  return (lat, lon, own) => (grid.get(key(Math.floor(lon / CELL), Math.floor(lat / CELL))) ?? []).some((r) => r !== own && (inside([lon, lat], r) || close(lon, lat, r)));
}
/** Whether most of a small outline lies in a larger one. */
const holds = (big, small) => big !== small && sizeOf(big) > sizeOf(small) * 1.2 && small.filter((q) => inside(q, big)).length >= small.length * 0.6;

/** The satellite sees about 4 m, so the malls and sheds at a tower's foot read the tower's height: the whole block under four towers came out 73 m tall. What stands beside or around a tower is read again without the spots in or near the tower. Where nothing is left, it gets at most 12 m. */
export function lowered(ring, m, at, near) {
  const seen = heightsIn(ring, at, 2), rest = heightsIn(ring, (lat, lon) => (near(lat, lon, ring) ? null : at(lat, lon)), 2);
  if (rest.length === seen.length) return m;
  return rest.length >= 12 ? Math.max(3.5, Math.min(m, topOf(rest) ?? 3.5)) : Math.min(m, 12);
}

/** Published heights in meters for towers that the map has wrong, or has only floors for. `buildings/` names the page of each. */
const PUBLISHED = new Map(Object.entries({
  // Skyscraper Center: Horizons 101 (both towers), Crown Regency, JEG Tower.
  560609938: 178, 560609939: 157, 611915005: 140, 1173349946: 97,
  // SM Seaside Tower: its owner.
  420002280: 147,
  // Wikipedia's list: The Alcoves, 38 Park Avenue, Solinea Turquoise, Palatine and Cerule, Cityscape Grand Tower, Taft East Gate, City Clou C, Latitude, Lexmark Plaza 1, Calyx Centre, Marco Polo Parkview, Grand Tower Cebu, One Mandani Bay, and the two hotels of Nustar.
  925261508: 148.4, 1082684286: 135, 539908080: 140.8, 1419302531: 116, 1419302532: 130, 966563051: 120, 1285189442: 131, 938754267: 101, 1153183841: 110, 156415000: 100, 156416255: 102, 621374790: 101, 925257736: 120, 1441799356: 114, 1083135325: 116, 1083135326: 116,
}).map(([id, m]) => [Number(id), m]));
/** Mandani Bay Quay's first two towers, each mapped in two pieces. The list says 183 m, but their shadows in satellite pictures of December 2025 and November 2026 fit about 110 m. Google's heights stop too low for them. */
const SHADOWS = new Map([1441799357, 1441799358, 1441799359, 1441799360].map((id) => [id, 110]));

/** OpenStreetMap has about 37,000 of the buildings here, most of them without a height, and Overture has the rest. Google's satellite heights of 2023 fill in what the map doesn't say. */
async function roofs(buildings, box, { drawn, say }) {
  // A radio mast of 120 m that the map also calls a building. It would be drawn as a solid block.
  const mast = buildings.findIndex((b) => b.type === "way" && b.id === 1116008131);
  if (mast >= 0) buildings.splice(mast, 1);
  // The map has this tower twice, under one name. The outline without a height would stay, 70 m tall by satellite, instead of the one with 35 floors and 127 m.
  const twin = buildings.findIndex((b) => b.type === "way" && b.id === 447598679);
  if (twin >= 0) buildings.splice(twin, 1);
  // The base of this tower ends at 11 m, and the tower is mapped from its fourth floor, which left it in the air.
  for (const b of drawn) if (b.type === "way" && b.id === 1448329494) b.tags = { ...b.tags, min_height: "11" };
  for (const b of [...buildings, ...drawn]) if (b.type === "way") {
    const m = PUBLISHED.get(b.id) ?? SHADOWS.get(b.id);
    if (m) b.tags = { ...b.tags, height: String(m) };
    if (SHADOWS.has(b.id)) b.middle = "rough";
    // The map gives this row of flats 5 m, and the satellite sees about 36 m, like the one beside it.
    if (b.id === 1091608835) { const { height: _, ...rest } = b.tags; b.tags = rest; }
  }
  const mapped = buildings.map((b) => [b, lineOf(b)]).filter(([, l]) => l.length > 3);
  const pieces = unmapped(await overturePieces(box, say), mapped.map(([, l]) => l));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = corrected(await openTops({ manifest: "33_EPSG_32651_2023_06_30.json", zone: 51 }, box));
  const known = (t = {}) => parseFloat(t.height) >= TALL || parseFloat(t["building:levels"]) * 3.3 >= TALL, towers = [...mapped, ...drawn.map((b) => [b, lineOf(b)]).filter(([, l]) => l.length > 3)].filter(([b]) => known(b.tags)).map(([, l]) => l);
  const added = addTops(buildings, at), rough = mapped.filter(([b]) => b.middle === "rough" && !SHADOWS.has(b.id)).map(([b, ring]) => ({ ring, m: Number(b.tags.height), b })), rest = withTops(pieces, at).map((q) => ({ ring: q.ring, m: q.m, q })), all = [...rough, ...rest.filter((o) => o.m)];
  // First beside the towers that the map gives a height, then beside those that only the satellite sees.
  const first = besides(towers);
  for (const o of all) o.m = lowered(o.ring, o.m, at, first);
  const high = all.filter((o) => o.m >= LEAST && sizeOf(o.ring) >= WIDE), own = new Set(high.filter((o) => !high.some((u) => holds(o.ring, u.ring))).map((o) => o.ring)), second = besides([...own]);
  for (const o of all) if (!own.has(o.ring)) o.m = lowered(o.ring, o.m, at, second);
  for (const { ring, m, b } of rough) b.tags.height = String(Math.round(slender(ring, m) * 10) / 10);
  return { added, houses: rest.map(({ ring, m, q }) => { if (!m) return q; const { own: _, ...more } = q, h = Math.round(slender(ring, m) * 10) / 10; return { ...more, m: h, ...(h >= 10 && { own: true }) }; }).filter(stays) };
}

/** Where the world's ground heights hold a false hill of 23 m, because the satellite saw the roof of a large mall on flat filled land, as [latitude, longitude, meters around]. */
const MALL = [10.3117, 123.9187, 190];
/** `was`, without the false hill. */
export function flatten(was) {
  const [lat, lon, r] = MALL, e = METERS * Math.cos((lat * Math.PI) / 180);
  const ring = Array.from({ length: 24 }, (_, i) => { const a = (i / 12) * Math.PI, x = r * Math.cos(a), y = r * Math.sin(a); return [x, y, was(lat + y / METERS, lon + x / e)]; }).filter(([, , z]) => z !== null);
  // Inside, the height comes from the ground all around, the nearest most.
  return (la, lo) => { const x = (lo - lon) * e, y = (la - lat) * METERS; if (!ring.length || Math.hypot(x, y) >= r) return was(la, lo); let z = 0, n = 0; for (const [a, b, c] of ring) { const w = 1 / ((x - a) ** 2 + (y - b) ** 2 + 1); z += c * w; n += w; } return z / n; };
}
const ground = async (...ask) => flatten(await townGround(...ask));

// Cebu City, between green hills and a flat coast of ports and filled land. `hilly`: much of the map is sea and flat ground, so its hills could count as flat.
export default {
  box: [10.24, 123.83, 10.37, 123.97], ground, groundSource: GEDTM, hilly: true, roofs, joins: true, square: true,
  // Here the map's own height can't fit its own floors. The first has 20 floors in 10 m, and the satellite sees a tower. The others are homes with 6 m or more a floor, one of 38 square meters and 20 m tall. eBloc 4 has 12 floors on its owner's page, https://web.archive.org/web/20250709214110/https://ayalalandoffices.com.ph/offices/cebu/ebloc-4, and 9 on the map.
  trueFloors: { w539903977: 20, w290801491: 12, w742405057: 2, w692161227: 2, w679623680: 2, w742405046: 2, w742405042: 2, w692161224: 1, w742405052: 1, w742405055: 1 },
  // March 16, 2026: only a few small clouds, over the hills and the western edge.
  greenery: { day: "S2A_MSIL2A_20260316T022351_R103_T51PWM_20260316T070513", cover: "ESA_WorldCover_10m_2021_v200_N09E123", dry: true, source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
