// Buildings of Spain's national survey (Instituto Geográfico Nacional, CC BY 4.0) and the floors it counted, from Overture's open files.
// Any Spanish place can use it. Overture leaves out the survey's copy of a building that OpenStreetMap has, so this only helps where the map has gaps.
import { parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";
import { METERS } from "./geo.mjs";
import { getBytes, getJson, RECENT } from "./net.mjs";

const STAC = "https://stac.overturemaps.org", SURVEY = "Instituto Geográfico Nacional (España)";
export const SPAIN_FLOORS = { name: "Instituto Geográfico Nacional, CC BY 4.0 ign.es, through the Overture Maps Foundation", license: "CC BY 4.0", url: "https://docs.overturemaps.org/attribution/", used: "Buildings that OpenStreetMap doesn't have, and their floors" };

/** Square meters inside an outline of [longitude, latitude] corners. */
export const metersOf = (ring) => {
  const [x, y] = ring[0], k = Math.cos((y * Math.PI) / 180);
  return (Math.abs(ring.reduce((t, [a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return t + (a - x) * (d - y) - (c - x) * (b - y); }, 0)) / 2) * METERS ** 2 * k;
};

/** Past this size, in square meters, one tall count of floors can't be right for a whole outline. A hospital's site in Valencia came as one outline with the 16 floors of its tower. */
const WIDE = 3000;

/** One outline of the survey as a house: its outer ring as [longitude, latitude] corners, and its floors where the survey counted them. Null for a building that comes from anywhere else, or only partly from the survey: OpenStreetMap has those already. */
export function surveyed(r) {
  if (!r.sources?.some((s) => s.dataset === SURVEY) || r.sources.some((s) => s.dataset === "OpenStreetMap") || r.is_underground) return null;
  const g = r.geometry, ring = g?.type === "Polygon" ? g.coordinates[0] : g?.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]).sort((a, b) => metersOf(b) - metersOf(a))[0] : null;
  if (!ring || ring.length < 4) return null;
  const floors = Number(r.num_floors);
  return { ring: ring.slice(0, -1), main: true, ...(floors >= 1 && floors <= (metersOf(ring) > WIDE ? 6 : 40) && { floors }) };
}

/** Whether a part of a file is surely outside a box of [south, west, north, east], by the smallest and largest corners in its statistics. One without statistics isn't, so it is read. */
export function outside([s, w, n, e], columns) {
  const stat = (k) => columns.find((c) => c.meta_data.path_in_schema.join(".") === `bbox.${k}`)?.meta_data.statistics, number = (v) => (v === undefined || v === null ? NaN : Number(v));
  const lo = (k) => number(stat(k)?.min_value ?? stat(k)?.min), hi = (k) => number(stat(k)?.max_value ?? stat(k)?.max);
  // Nothing is smaller or larger than a missing number.
  return lo("xmin") > e || hi("xmax") < w || lo("ymin") > n || hi("ymax") < s;
}

/** The survey's buildings inside a box of [south, west, north, east], from Overture's newest release. */
export async function spainFloors([s, w, n, e], say) {
  const { links } = await getJson(`${STAC}/catalog.json`, { maxAge: RECENT }), release = links.map((l) => l.href.match(/(\d{4}-\d\d-\d\d\.\d+)\/catalog\.json$/)?.[1]).filter(Boolean).sort().at(-1);
  if (!release) throw new Error("Overture lists no release");
  const files = await getJson(`${STAC}/${release}/buildings/building/collection.json`, { maxAge: RECENT }), over = (x0, y0, x1, y1) => x0 <= e && x1 >= w && y0 <= n && y1 >= s, out = [];
  for (const [i, box] of files.extent.spatial.bbox.slice(1).entries()) {
    if (!over(...box)) continue;
    const name = String(i).padStart(5, "0"), item = await getJson(`${STAC}/${release}/buildings/building/${name}/${name}.json`, { maxAge: RECENT });
    const url = Object.values(item.assets).map((a) => a.href).find((h) => h.startsWith("https://") && h.includes(".s3.") && h.endsWith(".parquet"));
    if (!url) throw new Error(`Overture's file ${i} has no address to read`);
    const head = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(60_000) }), byteLength = Number(head.headers.get("content-length"));
    if (!head.ok || !byteLength) throw new Error(`Overture answered ${head.status}`);
    const file = { byteLength, slice: async (a, b = byteLength) => { const q = await getBytes(url, { range: [a, b - a], timeout: 120_000 }); return q.buffer.slice(q.byteOffset, q.byteOffset + q.length); } };
    const metadata = await parquetMetadataAsync(file);
    let start = 0;
    for (const g of metadata.row_groups) {
      const rows = Number(g.num_rows);
      if (!outside([s, w, n, e], g.columns)) for (const r of await parquetReadObjects({ file, metadata, compressors, rowStart: start, rowEnd: start + rows, columns: ["bbox", "sources", "num_floors", "is_underground", "geometry"] })) {
        const q = over(r.bbox.xmin, r.bbox.ymin, r.bbox.xmax, r.bbox.ymax) && surveyed(r);
        if (q) out.push(q);
      }
      start += rows;
    }
  }
  say(`The national survey has ${out.length} buildings here that OpenStreetMap lacks in Overture's release ${release}.`);
  return out;
}

/** The size in meters of the squares that sort the buildings. A guess looks at its own square and the eight around it, so between 150 and about 420 m far. */
const SQUARE = 150;
/** Guesses a building's floors from those around it: the middle count of the nine that are closest in place and size, or null with fewer than four at hand. `known` lists `{ x, y, size, floors }` in meters and square meters. */
export function floorsAround(known) {
  const grid = new Map(), cell = (v) => Math.floor(v / SQUARE);
  for (const q of known) { const k = `${cell(q.x)},${cell(q.y)}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  return (x, y, size) => {
    const near = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => grid.get(`${cell(x) + i},${cell(y) + j}`) ?? [])).map((q) => [Math.hypot(q.x - x, q.y - y) * (1 + Math.abs(Math.log(Math.max(q.size, 5) / Math.max(size, 5)))), q.floors]).sort((a, b) => a[0] - b[0]).slice(0, 9).map(([, f]) => f).sort((a, b) => a - b);
    return near.length < 4 ? null : near[near.length >> 1];
  };
}
