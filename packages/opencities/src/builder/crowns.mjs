// WRI and Meta's open canopy height estimates. Each pixel gives meters above the ground.
// In São Paulo this also finds trees along narrow streets outside the mapped parks.
import { inflateSync } from "node:zlib";
import { boxOf, EARTH, inside, insideOf, sites } from "./geo.mjs";
import { levelsOf } from "./newzealand.mjs";
import { getBytes } from "./net.mjs";

const BASE = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/chm";
const R = Math.PI / 180, east = (lon) => lon * R * EARTH, north = (lat) => Math.asinh(Math.tan(lat * R)) * EARTH;
const latitude = (y) => Math.atan(Math.sinh(y / EARTH)) / R;
export const SAO_PAULO_CROWNS = {
  source: { name: "Meta and World Resources Institute, Canopy Height Maps v2 (2026), source imagery © 2016 Vantor", short: "Meta & WRI CHMv2, imagery © 2016 Vantor", license: "CC BY 4.0", url: "https://registry.opendata.aws/dataforgood-fb-forestsv2/", used: "Tree positions and heights estimated from canopy peaks and continuous cover in parks" },
  // One file north of the Paulista ridge and one south of it.
  read: (box) => crownsIn(box, ["2103111211", "2103111213"]),
};

/** The same survey over Stockholm, read by `site/scripts/art/stockholm-trees.mjs`. One file for the city and one for its northern edge. */
export const STOCKHOLM_CROWNS = {
  source: { name: "Meta and World Resources Institute, Canopy Height Maps v2 (2026), source imagery © 2016 Vantor", short: "Meta & WRI CHMv2, imagery © 2016 Vantor", license: "CC BY 4.0", url: "https://registry.opendata.aws/dataforgood-fb-forestsv2/", used: "Tree positions and heights" },
  read: (box) => crownsIn(box, ["1200312211", "1200312213"]),
};

// From sampa.world's OpenFoliage. Vary the position within each cell so
// the trees of a level wood don't stand in rows. Stable between builds.
function offset(x, y) {
  let seed = Math.imul(x, 2246822519) ^ Math.imul(y, 3266489917);
  seed = Math.imul(seed ^ (seed >>> 15), 668265263);
  return 0.14 + 0.72 * (((seed ^ (seed >>> 13)) >>> 0) / 4294967296);
}

/** A crown has a high middle and a shoulder. Look for peaks in the total height in 4 by 4
 * squares, to avoid counting separate branches or one high pixel as trees.
 * In a forest with continuous cover, also sample the high ground between
 * peaks. Only the inside of a mapped green area can use these extra points. */
export function peaksIn(data, tile, woods = false) {
  const n = tile / 4, sums = new Uint16Array(n * n), peaks = [];
  for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) {
    const h = data[y * tile + x];
    if (h < 80) sums[(y >> 2) * n + (x >> 2)] += h;
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, weight = sums[k];
    if (weight < 4 * 16) continue;
    let highest = true, biggest = weight, sides = 0;
    for (let y = Math.max(0, j - 1); y <= Math.min(n - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(n - 1, i + 1); x++) {
      const q = y * n + x;
      if (sums[q] > biggest) biggest = sums[q];
      if (Math.abs(y - j) + Math.abs(x - i) === 1 && sums[q] >= 4 * 16) sides++;
      if (sums[q] > weight || (sums[q] === weight && q < k)) highest = false;
    }
    // As in OpenFoliage, check four neighbors about 4 m away.
    if (!highest && (!woods || weight < 6 * 16 || 3 * weight < 2 * biggest || sides < 2)) continue;
    let top = 0, left = 0, down = 0;
    for (let y = j * 4; y < j * 4 + 4; y++) for (let x = i * 4; x < i * 4 + 4; x++) {
      const h = data[y * tile + x];
      if (h >= 80) continue;
      top = Math.max(top, h);
      left += (x + 0.5) * h;
      down += (y + 0.5) * h;
    }
    if (highest) {
      if (top >= 5) peaks.push([left / weight, down / weight, Math.min(top, 30)]);
    } else {
      const x = 4 * (i + offset(i, j)), y = 4 * (j + offset(j, i + 35));
      const height = data[Math.floor(y) * tile + Math.floor(x)];
      if (height >= 5 && height < 80) peaks.push([x, y, Math.min(30, top), true]);
    }
  }
  return peaks;
}

/** Only the 512-pixel tiles that intersect the map, and only at the finest resolution. The names are Bing's quadkeys at zoom 10. */
export async function crownsIn([s, w, n, e], names) {
  const jobs = [];
  for (const name of names) {
    const read = (from, length) => getBytes(`${BASE}/${name}.tif`, { range: [from, length], timeout: 75_000 });
    const [layer] = await levelsOf(await read(0, 131072), read);
    const { cell, west, north: y0, tile, width, height, packing } = layer;
    if (packing !== 8 || tile !== 512) throw new Error("The canopy grid came in another format.");
    const side = tile * cell, x1 = Math.max(0, Math.floor((east(w) - west) / side)), x2 = Math.min(width / tile, Math.ceil((east(e) - west) / side));
    const y1 = Math.max(0, Math.floor((y0 - north(n)) / side)), y2 = Math.min(height / tile, Math.ceil((y0 - north(s)) / side));
    for (let j = y1; j < y2; j++) for (let i = x1; i < x2; i++) {
      const k = j * width / tile + i;
      if (!layer.sizes[k]) continue;
      jobs.push(async () => {
        const data = inflateSync(await read(layer.starts[k], layer.sizes[k]));
        if (data.length !== tile * tile) throw new Error("The canopy tile is incomplete.");
        const trees = [];
        for (const [a, b, tall, extra] of peaksIn(data, tile, true)) {
          const lon = (west + (i * tile + a) * cell) / (EARTH * R), lat = latitude(y0 - (j * tile + b) * cell);
          if (lon >= w && lon <= e && lat >= s && lat <= n) trees.push({ lon, lat, tall, extra });
        }
        return trees;
      });
    }
  }
  // Store in map order regardless of which request comes back first.
  const rows = [];
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < jobs.length) { const k = next++; rows[k] = await jobs[k](); }
  }));
  return rows.flat();
}

/** Trunks often fit between the curb and the housing block even where their bounding
 * boxes overlap. Index the candidates, then test only nearby walls and paving.
 * Map coordinates are in half meters. */
export function freeCrowns(crowns, { to, h, wetAt, buildings, roads, decks, trees, green = [], pitches = [] }) {
  const points = [], more = [];
  for (const t of crowns) {
    const q = to(t);
    if (Math.max(Math.abs(q[0]), Math.abs(q[1])) > h) continue;
    if (t.extra) more.push([...q, t.tall]);
    else if (!wetAt(q)) points.push([...q, t.tall]);
  }
  const park = sites(more);
  for (const ring of green) park.mark(...boxOf(ring), insideOf(ring));
  const cover = [...park.blocked].filter((q) => !wetAt(q));
  const mapped = new Set(trees);
  const { blocked, mark, beside } = sites(points.concat(cover, trees));
  for (const ring of pitches) mark(...boxOf(ring), insideOf(ring));
  for (const [lines, stride] of [[roads, 2], [decks, 3]]) for (const [width, ...line] of lines) {
    // The trunk is up to 3.5% of the tree's height in radius. Keep
    // mapped trees at the curb, but never in the middle of a lane.
    const reach = (q) => mapped.has(q) ? Math.max(0, width - 1) : width + Math.max(1, 0.07 * q[2]);
    for (let k = stride; k < line.length; k += stride) beside(line[k - stride], line[k - stride + 1], line[k], line[k + 1], width + 2.1, reach);
  }
  const wall = (q) => mapped.has(q) ? 0 : 3;
  for (const { ring } of buildings) {
    mark(...boxOf(ring), (q) => inside(q, ring));
    for (let i = 0; i < ring.length; i++) beside(...ring[i], ...ring[(i + 1) % ring.length], 3, wall);
  }
  const standing = trees.filter((q) => !blocked.has(q) && !wetAt(q));
  for (const [x, y] of standing) beside(x, y, x, y, 10);
  // Keep one peak when the same tree is visible on both sides of a tile boundary.
  const spots = new Map();
  for (const q of points.sort((a, b) => b[2] - a[2])) if (!blocked.has(q)) {
    const [x, y] = q;
    spots.set(x * 65536 + y, q);
    beside(x, y, x, y, 9);
  }
  // Keep the peaks first, including the ones on thin strips of sidewalk.
  // Leave room for a crown before filling a gap in a park.
  const room = ([x, y, top]) => beside(x, y, x, y, Math.max(10, top * 0.9));
  for (const q of spots.values()) room(q);
  const groves = new Map();
  for (const q of cover.sort((a, b) => b[2] - a[2])) if (!blocked.has(q)) {
    groves.set(q[0] * 65536 + q[1], q);
    room(q);
  }
  return { spots, groves, standing };
}
