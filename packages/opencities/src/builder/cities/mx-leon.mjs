import { Readable } from "node:stream";
import { createGunzip } from "node:zlib";
import { grain } from "../blocks.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";
import { METERS, area, boxOf, inside, middle } from "../geo.mjs";
import { getBytes } from "../net.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The ground around the Arco de la Calzada. From above, the arch looks like a house. */
const ARCO = [[-101.67223, 21.11876], [-101.67188, 21.11876], [-101.67188, 21.11903], [-101.67223, 21.11903]];
const GOOGLE = "https://storage.googleapis.com/open-buildings-data/v3/polygons_s2_level_6_gzip_no_header/842b_buildings.csv.gz";
/** Bytes in that file, which Google last changed in June 2023. A download that broke off is shorter. If this ever fails for a whole download, Google has a new file: check it and write its size here. */
export const WHOLE = 299_850_654;

/** What VictorMMorG measured for the landmarks. INEGI's terms ask for its name, the products' names, and a word on who changed the data. */
const INEGI = { name: "Fuente: INEGI, Modelo Digital de Elevación Tipo Superficie y Tipo Terreno con resolución de 1.5 metros, 2025", short: "INEGI", license: "INEGI free use terms", url: "https://www.inegi.org.mx/inegi/terminos.html", used: "Heights of the Arco de la Calzada and the Estadio León, main roofs of the Templo Expiatorio and the cathedral, and the outline of the Teatro del Bicentenario. VictorMMorG worked them out from these two models. INEGI didn't publish, check or endorse them" };

/** Creeks that the map calls rivers, so they would be drawn 12 m wide and lie under the street beside them. Each runs in a channel about 5.5 m from the middle of that street. */
const CREEKS = new Set([1504783233, 1504783223, 553356335]);
const CREEK = 6;

/** Large halls on one level floor, as [lat, lon, angle, long, wide]: the middle, the turn from east to north in degrees, and the size in meters. The satellites' ground climbs up to 13 m through each of them and came out of the roof. */
const HALLS = [[21.143175, -101.7084, 9, 61, 83], [21.143122, -101.708224, 86, 73, 113], [21.122857, -101.721906, 59, 192, 162], [21.137106, -101.722187, 67, 47, 57]];
/** Meters around a hall over which the level floor runs out into the slope. */
const BANK = 50;
/** The most houses that keep their own walls. The builder allows 40% of the 44,200 buildings that this map draws. */
const SINGLE = 17_600;
/** Square meters from which a house counts as a large hall. */
const LARGE = 900;
/** Where people look and walk: the cathedral, the Templo Expiatorio, where the map opens, and the Arco de la Calzada. */
const SIGHTS = [[21.1242, -101.6819], [21.1203, -101.6748], [21.1189, -101.6721]];
/** Meters. No step of a row is cut shorter than this. */
const SHORTEST = 3;

/** Every outline of Google's Open Buildings v3 inside a box of [south, west, north, east]. Overture passes on only some of them, and left whole blocks of the center empty. The file covers S2 cell 842b, which holds all of León, and has no header. */
export async function googleHouses([s, w, n, e], read = getBytes) {
  const out = [], take = (row) => {
    const [lat, lon, , confidence] = row.split(",", 4).map(Number);
    if (!(lat >= s && lat <= n && lon >= w && lon <= e)) return;
    const ring = row.match(/POLYGON\s*\(+([^)]+)\)/)?.[1].split(",").map((q) => q.trim().split(/\s+/).map(Number));
    if (ring?.length > 3) out.push({ ring: ring.slice(0, -1), main: true, found: "Google", confidence });
  };
  let rest = "";
  for await (const part of Readable.from([await read(GOOGLE, { timeout: 900_000, whole: (bytes) => bytes.length === WHOLE })]).pipe(createGunzip())) {
    const rows = (rest + part.toString("latin1")).split("\n");
    rest = rows.pop();
    rows.forEach(take);
  }
  if (rest) take(rest);
  return out;
}

/** The same houses without the ones that lie mostly inside a larger one. The satellites' outlines often have a hall and also a part of its roof, and one would be drawn inside the other. */
export function unrepeated(houses) {
  const CELL = 0.0005, kept = new Map(), out = new Set(), cells = ([a, b, c, d]) => { const all = []; for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) all.push(`${i},${j}`); return all; };
  // Measured from the first corner, because degrees this small lose their last digits.
  const size = ({ ring }) => Math.abs(area(ring.map(([x, y]) => [(x - ring[0][0]) * 1e5, (y - ring[0][1]) * 1e5])));
  for (const [, q] of houses.map((q) => [size(q), q]).sort((a, b) => b[0] - a[0])) {
    const c = middle(q.ring), spots = [c, ...q.ring.map(([x, y]) => [(x + c[0]) / 2, (y + c[1]) / 2])], box = boxOf(q.ring);
    const over = cells(boxOf(spots)).flatMap((k) => kept.get(k) ?? []);
    const on = (p) => over.some(([[a, b, c, d], ring]) => p[0] >= a && p[0] <= c && p[1] >= b && p[1] <= d && inside(p, ring));
    if (spots.filter(on).length > spots.length / 2) continue;
    out.add(q);
    for (const k of cells(box)) (kept.get(k) ?? kept.set(k, []).get(k)).push([box, q.ring]);
  }
  return houses.filter((q) => out.has(q));
}

/** An outline in meters east and north of its first corner, and the ground at each corner. */
function placed({ ring }, ground) {
  const [lon0, lat0] = ring[0], kx = METERS * Math.cos((lat0 * Math.PI) / 180), at = ([x, y]) => ground(lat0 + y / METERS, lon0 + x / kx);
  return { flat: ring.map(([lon, lat]) => [(lon - lon0) * kx, (lat - lat0) * METERS]), at, back: ([x, y]) => [lon0 + x / kx, lat0 + y / METERS] };
}
/** How far the ground's highest corner stands above the middle of all corners, on which the builder sets a roof. */
const above = (heights) => (heights.includes(null) ? 0 : Math.max(...heights) - heights.reduce((a, b) => a + b, 0) / heights.length);

/** Meters. Some of Microsoft's houses have no height, and the builder gives the usual house about this one. */
const tall = (house) => house.m || 6.5;

/** Cuts an outline into steps where the ground climbs so far along it that less than a third of its wall would show at the top. Up there, one outline is often a whole row of houses, and their roofs climb with the street. `ground` gives a height for a latitude and longitude. */
export function steps(house, ground) {
  const { flat, at, back } = placed(house, ground);
  const cut = (ring, turn) => {
    const heights = ring.map(at);
    if (above(heights) <= (tall(house) * 2) / 3) return [ring];
    // Across the walls that climb the most, halfway along.
    const ways = [turn, turn + Math.PI / 2].map((a) => {
      const along = ring.map(([x, y]) => x * Math.cos(a) + y * Math.sin(a)), low = Math.min(...along), long = Math.max(...along) - low;
      const side = (up) => { const z = heights.filter((_, i) => along[i] > low + long / 2 === up); return z.reduce((s, v) => s + v, 0) / z.length; };
      return { along, long, half: low + long / 2, climb: Math.abs(side(true) - side(false)) || 0 };
    }).filter((w) => w.long > SHORTEST * 2).sort((a, b) => b.climb - a.climb);
    if (!ways.length) return [ring];
    const { along, half } = ways[0], part = (sign) => ring.flatMap((p, i) => {
      const j = (i + 1) % ring.length, a = (along[i] - half) * sign, b = (along[j] - half) * sign, t = a / (a - b);
      return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [[p[0] + (ring[j][0] - p[0]) * t, p[1] + (ring[j][1] - p[1]) * t]] : [])];
    });
    return [part(1), part(-1)].filter((r) => r.length > 2).flatMap((r) => cut(r, turn));
  };
  const rings = cut(flat, grain([flat]));
  return rings.length < 2 ? [house] : rings.map((r) => ({ ...house, ring: r.map(back), step: true }));
}

/** Marks the houses that keep their own walls and height. The builder joins the rest into blocks as high as their middle house, so a factory hall beside a few sheds became as low as a shed. Steps, large halls and houses on steep ground come first, wherever they stand, and then the houses nearest the sights. */
export function singled(houses, ground, { sights = SIGHTS, most = SINGLE } = {}) {
  const kx = Math.cos((sights[0][0] * Math.PI) / 180), far = ({ ring: [[lon, lat]] }) => Math.min(...sights.map(([a, b]) => Math.hypot((lon - b) * kx, lat - a)));
  const first = new Set(houses.filter((q) => { const { flat, at } = placed(q, ground); return q.step || Math.abs(area(flat)) * 4 >= LARGE || above(flat.map(at)) > tall(q) / 3; }));
  const near = new Set(houses.filter((q) => !first.has(q)).map((q) => [far(q), q]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, most - first.size)).map(([, q]) => q));
  return houses.map(({ step, ...q }, i) => ({ ...q, own: first.has(houses[i]) || near.has(houses[i]) }));
}

/** The same ground, with a level floor under those halls. */
export const leveled = (ground, halls = HALLS) => halls.reduce((under, [lat0, lon0, angle, long, wide]) => {
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), c = Math.cos((angle * Math.PI) / 180), s = Math.sin((angle * Math.PI) / 180);
  const edge = Array.from({ length: 32 }, (_, i) => (i * Math.PI) / 16 + 0.05).map((a) => [(Math.sign(Math.cos(a)) * long) / 2, (Math.sign(Math.sin(a)) * wide) / 2]).map(([u, v]) => under(lat0 + (u * s + v * c) / METERS, lon0 + (u * c - v * s) / kx));
  if (edge.includes(null)) return under;
  const floor = edge.reduce((a, b) => a + b, 0) / edge.length;
  return (lat, lon) => {
    const z = under(lat, lon), x = (lon - lon0) * kx, y = (lat - lat0) * METERS;
    const far = Math.hypot(Math.max(0, Math.abs(x * c + y * s) - long / 2), Math.max(0, Math.abs(y * c - x * s) - wide / 2));
    if (z === null || far >= BANK) return z;
    const t = 1 - far / BANK;
    return z + (floor - z) * t * t * (3 - 2 * t);
  };
}, ground);

/** The city lies at about 1,800 m, far above the usual ceiling for taking false hills out. Without this, the Teatro del Bicentenario stood on a hill of 19 m that isn't there. */
const townUnder = async (box, say, ways) => leveled(await townGround(box, say, ways, { near: 75, ceiling: 1950 }));

/** The ground as the map draws it, with a height every 32 m. Asking the full ground at each corner of 450,000 houses takes two minutes more. */
export function sampled(ground, [south, west]) {
  const known = new Map(), dy = 32 / METERS, dx = dy / Math.cos((south * Math.PI) / 180);
  const node = (i, j) => { const k = i * 1e6 + j; let z = known.get(k); if (z === undefined) known.set(k, (z = ground(south + j * dy, west + i * dx))); return z; };
  return (lat, lon) => {
    const x = (lon - west) / dx, y = (lat - south) / dy, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, [a, b, c, d] = [node(i, j), node(i + 1, j), node(i, j + 1), node(i + 1, j + 1)];
    return [a, b, c, d].includes(null) ? null : (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
}

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say, ground = [] }) {
  for (const w of ground) if (CREEKS.has(w.id) && w.tags?.waterway) w.tags = { width: String(CREEK), ...w.tags };
  const taken = [...buildings.map(lineOf).filter((l) => l.length > 3), ARCO];
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "85_EPSG_32614_2023_06_30.json", zone: 14 }, box);
  // Google's outlines follow single houses. Few of them reach the score for 80% precision here, so the heights decide: where the satellites saw nothing standing in 2023, there is no house.
  const google = withTops(unmapped(await googleHouses(box), taken), at).filter((q) => q.m);
  const others = (await overturePieces(box, say)).filter((q) => q.found === "Microsoft");
  const more = withTops(unmapped(others, [...taken, ...google.map((q) => q.ring)]), at);
  say(`Google's own files have ${google.length} houses here that the map lacks, and Microsoft adds ${more.length}.`);
  const under = sampled(await townUnder(box, say, ground.filter((e) => e.tags?.highway)), box);
  return { added: addTops(buildings, at), also: [INEGI], houses: singled(unrepeated([...google, ...more]).flatMap((q) => steps(q, under)), under) };
}

// León lies in the wide valley of the Río de los Gómez, and its houses climb the hills in the north.
export default {
  box: [21.0, -101.85, 21.26, -101.52], roofs, joins: true, hilly: true, groundSource: GEDTM,
  ground: townUnder,
  // Gardens, street trees and groves that nobody has mapped. October 20, 2026 had no clouds, at the end of the rainy season. By spring the grass is dry and brown.
  greenery: { day: "S2C_MSIL2A_20261020T171331_R112_T14QKJ_20261020T201708", cover: "ESA_WorldCover_10m_2021_v200_N21W102",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Google Open Buildings v3, with heights from Google Open Buildings 2.5D Temporal (2023), and Microsoft Global ML Building Footprints from the Overture Maps Foundation", short: "Google Open Buildings, Microsoft, Overture", license: "CC BY 4.0, also offered under ODbL-1.0 (Google); ODbL-1.0 (Microsoft)", url: "https://sites.research.google/gr/open-buildings/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
