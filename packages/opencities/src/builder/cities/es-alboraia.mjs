import { METERS, middle } from "../geo.mjs";
import { unmapped } from "../rio.mjs";
import { LEVEL, rowOf, solemn } from "../sections.mjs";
import { floorsAround, metersOf, SPAIN_FLOORS, spainFloors } from "../spain-floors.mjs";
import { SPAIN, spainGround } from "../spain.mjs";

// Keep the same clay roof palette and floor estimation method on both sides of the Valencia border.
const ROOFS = ["#b0755d", "#a86f5a", "#b99480", "#a9a39a", "#bd8a70"];
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

const KX = METERS * Math.cos((39.510 * Math.PI) / 180);
const spotOf = (line, floors) => { const [x, y] = middle(line); return { x: x * KX, y: y * METERS, size: metersOf(line), floors }; };
/** The middle count of floors of the nine known buildings closest in place and size. */
let around = () => null;

/** Kinds that are low wherever they stand. */
const LOW = { greenhouse: 1, roof: 1, carport: 1, shed: 1, service: 1, hut: 1, kiosk: 1, industrial: 2, warehouse: 2, farm_auxiliary: 1 };
/** Estimate untagged roofs from similar nearby buildings. Keep farm structures low. */
function typicalRoof({ t, n, size, ring, how, height }, projection) {
  if (how || solemn(t) || t["roof:shape"] || t.min_height || t["building:min_level"]) return;
  const [x, y] = middle(ring), { lat, lon } = projection.from([x, y]), floors = LOW[t.building] ?? around(lon * KX, lat * METERS, size) ?? 2, up = Math.min(27, floors * LEVEL + 0.6);
  if (Math.abs(up - height) < 3) return;
  const row = rowOf(t, ring, up);
  // Without a color of its own the row would be dropped, and with it the height.
  row[7] ||= ROOFS[n % ROOFS.length];
  return row;
}

// Fill gaps in the fields and villages from IGN, keeping mapped outlines first.
async function roofs(buildings, box, { say }) {
  const lines = buildings.map((b) => [lineOf(b), Number(b.tags?.["building:levels"])]).filter(([l]) => l.length > 3), pieces = unmapped(await spainFloors(box, say), lines.map(([l]) => l));
  around = floorsAround([...lines, ...pieces.map((q) => [q.ring, q.floors])].filter(([, f]) => f > 0).map(([l, f]) => spotOf(l, f)));
  // Huts in the fields without a count of floors would stand two floors tall.
  return { added: 0, houses: pieces.filter((q) => q.floors || metersOf(q.ring) >= 60) };
}

// The southern limit leaves about 11 m between this box and València’s proposed 39.487° N limit in #1837.
export default {
  box: [39.4871, -0.37, 39.526, -0.30], ground: spainGround, groundSource: SPAIN, hilly: true, calm: true, roofs, typicalRoof,
  // May 21, 2026, in full leaf and without a cloud.
  greenery: { day: "S2A_MSIL2A_20260521T104651_R051_T30SYJ_20260521T192218", cover: "ESA_WorldCover_10m_2021_v200_N39W003", dry: true, source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: SPAIN_FLOORS,
};
