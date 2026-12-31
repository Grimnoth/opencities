import { METERS, middle } from "../geo.mjs";
import { unmapped } from "../rio.mjs";
import { LEVEL, solemn } from "../sections.mjs";
import { floorsAround, metersOf, SPAIN_FLOORS, spainFloors } from "../spain-floors.mjs";
import { SPAIN, spainGround } from "../spain.mjs";

/** Outlines that are left out, as [latitude, longitude, meters around]: at least nine tenths of each stands in water of this map, or it is a building that is drawn already. The land survey took basins, tanks and piers for houses there. Make the list again when the water or the outlines change. */
const LEFT_OUT = [
  [38.976327, -0.170445, 11],
];
export const stays = ({ ring }) => { const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n, k = Math.cos((y * Math.PI) / 180); return !LEFT_OUT.some(([lat, lon, m]) => Math.hypot((x - lon) * k, y - lat) * METERS < m); };

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** A piece smaller than this, in square meters, whose floors nobody counted is nearly always a hut in the orange groves. */
const HUT = 60;
/** Leaves out huts without floors. The usual height for a small building here is two floors, so 1,300 huts would stand 7 m tall among the trees. */
export const withoutHuts = (pieces) => pieces.filter((q) => q.floors || metersOf(q.ring) >= HUT);

const KX = METERS * Math.cos((38.986 * Math.PI) / 180);
/** The old town and the streets around it, as [longitude, latitude] and meters. Nobody counted floors there, except for a few tall blocks that would make every house around them tall. */
const TOWN = { x: -0.1799 * KX, y: 38.9668 * METERS, wide: 750 };
/** Kinds that are low wherever they stand. */
const LOW = { greenhouse: 1, roof: 1, carport: 1, shed: 1, service: 1, hut: 1, kiosk: 1, garage: 1, garages: 1, industrial: 2, warehouse: 2, farm_auxiliary: 1 };
/** Schools, shops, clinics and the bars and first aid posts on the sand. Following the towers beside them made a school 20 m tall and a beach bar 17 m. */
const PUBLIC = /^(school|kindergarten|retail|supermarket|commercial|civic|public|sports_hall|hospital|university)$/;
const isPublic = (t) => PUBLIC.test(t.building ?? "") || Boolean(t.amenity || t.shop || t.healthcare || t.leisure || t.information);
/** The most floors a guess may have, this many meters from the old town: five in town, seven at the beach. */
export const withinReason = (floors, away) => Math.min(floors, away < 2500 ? 5 : 7);
let around = () => null;
/** A likely count of floors for a building with these tags and size at a spot in meters. In the old town it is two for a narrow house and three for a wider one: our own choice, close to the counted houses in the streets around it. Elsewhere it follows the nearest counted buildings, but never past five floors in town and seven at the beach, because the tallest blocks were counted first. */
export function likelyFloors(t, x, y, size) {
  const low = LOW[t.building], away = Math.hypot(x - TOWN.x, y - TOWN.y);
  if (low) return low;
  if (size < HUT) return away < TOWN.wide ? 2 : 1;
  if (isPublic(t)) return size < 300 ? 1 : 2;
  if (away < TOWN.wide) return size < 120 ? 2 : 3;
  return withinReason(around(x, y, size) ?? 2, away);
}
/** Most wide buildings with known floors are flats at the beach, so an unknown hall or school came out 14 m tall. This only changes a guess, so the building still shows no height. It returns nothing, because the roof stays the usual one. */
function typicalRoof(b, projection) {
  if (b.how || solemn(b.t) || b.t["roof:shape"] || b.t.min_height || b.t["building:min_level"]) return;
  const { lat, lon } = projection.from(middle(b.ring)), vary = 0.93 + 0.14 * ((b.n * 0.618) % 1);
  b.height = (likelyFloors(b.t, lon * KX, lat * METERS, b.size) * LEVEL + 0.6) * vary;
}

/** OpenStreetMap lacks more than half of the buildings here. The national survey has them, three in four with their floors. */
async function roofs(buildings, box, { say }) {
  const lines = buildings.map((b) => [lineOf(b), Number(b.tags?.["building:levels"])]).filter(([l]) => l.length > 3), houses = unmapped(withoutHuts(await spainFloors(box, say)), lines.map(([l]) => l));
  around = floorsAround([...lines, ...houses.map((q) => [q.ring, q.floors])].filter(([, f]) => f > 0).map(([l, floors]) => { const [x, y] = middle(l); return { x: x * KX, y: y * METERS, size: metersOf(l), floors }; }));
  return { added: 0, houses: houses.filter(stays) };
}

/** Raises the seabed to 0, because the lowest ground is the map's zero and would lift the beach above the water. It also lowers a single spot on the plain that stands over 5 m above all its neighbors: a piece of a bridge that stayed in the scan. */
export function settle(up, across) {
  const dry = Array.from(up, (v) => Math.max(v, 0));
  return dry.map((v, k) => {
    const c = k % across, r = Math.floor(k / across);
    if (v > 30 || !c || !r || c === across - 1 || r === dry.length / across - 1) return v;
    const most = Math.max(...[-1, 0, 1].flatMap((j) => [-1, 0, 1].filter((i) => i || j).map((i) => dry[k + j * across + i])));
    return v > most + 5 ? most : v;
  });
}

// Gandia, on a plain between the sea and steep hills. `hilly` keeps Santa Anna and the rise from the beach to the old town.
export default {
  box: [38.935, -0.235, 39.037, -0.105], ground: spainGround, groundSource: SPAIN, settle, hilly: true, calm: true, roofs, typicalRoof,
  // May 21, 2026, in full leaf and without a cloud. WorldCover is cut at 39 degrees north, which runs through the beach.
  greenery: { day: "S2A_MSIL2A_20260521T104651_R051_T30SYJ_20260521T192218", cover: ["ESA_WorldCover_10m_2021_v200_N36W003", "ESA_WorldCover_10m_2021_v200_N39W003"], dry: true, source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: SPAIN_FLOORS,
};
