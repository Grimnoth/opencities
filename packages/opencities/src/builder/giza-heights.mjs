// Reads building heights for Giza, whose map was built with it. `openbuildings.mjs` reads the same dataset for other cities, and takes a quarter from the top of each roof instead of the middle.
// Building heights from Open Buildings 2.5D Temporal: one height for every half meter, worked out from Sentinel-2 satellite pictures, for Africa, South and Southeast Asia and Latin America.
// It is an open dataset, and holds nothing from Google Maps or Google Earth. Its authors found heights 1.5 m off on average, tested in North America, Europe and Japan, and a detail of about 4 m.
import { inflateSync } from "node:zlib";
import { boxOf, inside, METERS } from "./geo.mjs";
import { unpack } from "./gedtm.mjs";
import { getBytes } from "./net.mjs";

export const OPEN_HEIGHTS = { name: "Google Research, Open Buildings 2.5D Temporal Dataset (2023), modified by OpenCities", license: "CC BY 4.0, also offered under ODbL-1.0", url: "https://sites.research.google/gr/open-buildings/temporal/", used: "Rough heights of buildings that the map has no height or floors for" };

const FILES = "https://storage.googleapis.com/open-buildings-temporal-data/v1/geotiffs/";
/** Heights are kept every 2 m, because the satellite sees nothing finer. */
const EVERY = 4;
/** How sure the satellite must be that a spot is built. */
const BUILT = 0.4;

const A = 6378137, F = 1 / 298.257223563, E2 = F * (2 - F), RAD = Math.PI / 180;
/** Meters east and north in a UTM zone, north of the equator. */
export function toUtm(lat, lon, zone) {
  const f = lat * RAD, l = (lon - (zone * 6 - 183)) * RAD, s = Math.sin(f), c = Math.cos(f), t = Math.tan(f) ** 2, ep = E2 / (1 - E2), k = ep * c * c, n = A / Math.sqrt(1 - E2 * s * s), a = l * c;
  const m = A * ((1 - E2 / 4 - (3 * E2 ** 2) / 64 - (5 * E2 ** 3) / 256) * f - ((3 * E2) / 8 + (3 * E2 ** 2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * f) + ((15 * E2 ** 2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * f) - ((35 * E2 ** 3) / 3072) * Math.sin(6 * f));
  return [500000 + 0.9996 * n * (a + ((1 - t + k) * a ** 3) / 6 + ((5 - 18 * t + t * t + 72 * k - 58 * ep) * a ** 5) / 120), 0.9996 * (m + n * Math.tan(f) * (a * a / 2 + ((5 - t + 9 * k + 4 * k * k) * a ** 4) / 24 + ((61 - 58 * t + t * t + 600 * k - 330 * ep) * a ** 6) / 720))];
}

/** Opens one file: where it lies, and a way to read one of its squares. Its layers are how many buildings, how high, and how sure. */
async function open(name) {
  const url = FILES + name, piece = (from, long) => getBytes(url, { range: [from, long], timeout: 60_000 }), head = await piece(0, 4096);
  if (head.toString("latin1", 0, 2) !== "II" || head.readUInt16LE(2) !== 42) throw new Error("The file of building heights came in another form.");
  const start = head.readUInt32LE(4), tags = {};
  for (let i = 0, n = head.readUInt16LE(start); i < n; i++) { const p = start + 2 + i * 12, kind = head.readUInt16LE(p + 2); tags[head.readUInt16LE(p)] = { count: head.readUInt32LE(p + 4), at: head.readUInt32LE(p + 8), value: kind === 3 ? head.readUInt16LE(p + 8) : head.readUInt32LE(p + 8) }; }
  const size = tags[322].value, wide = Math.ceil(tags[256].value / size), layer = wide * Math.ceil(tags[257].value / size);
  if (tags[259].value !== 8 || tags[317].value !== 3 || tags[284].value !== 2) throw new Error("The file of building heights is packed in a way that can't be read here.");
  const [cell, tie, at, long] = [await piece(tags[33550].at, 8), await piece(tags[33922].at, 48), await piece(tags[324].at, tags[324].count * 4), await piece(tags[325].at, tags[325].count * 4)];
  return {
    size, cell: cell.readDoubleLE(0), west: tie.readDoubleLE(24), north: tie.readDoubleLE(32), wide: tags[256].value, high: tags[257].value,
    async read(kind, i, j) { const k = kind * layer + j * wide + i, n = long.readUInt32LE(k * 4); return n ? unpack(inflateSync(await piece(at.readUInt32LE(k * 4), n)), size, { predictor: 3, bytes: 4 }) : null; },
  };
}

/** Heights inside a box of [south, west, north, east], as an answer for a latitude and longitude: meters above the street, or 0 where nothing is built. `files` are the names that hold it, and `zone` is their UTM zone. */
export async function openHeights([s, w, n, e], { files, zone }, say = () => {}) {
  const corners = [[s, w], [s, e], [n, w], [n, e]].map(([a, b]) => toUtm(a, b, zone)), [x0, y0, x1, y1] = boxOf(corners), step = EVERY / 2, across = Math.ceil((x1 - x0) / step), down = Math.ceil((y1 - y0) / step), up = new Uint8Array(across * down), jobs = [];
  for (const f of await Promise.all(files.map(open))) {
    const side = f.size * f.cell;
    for (let j = Math.max(0, Math.floor((f.north - y1) / side)); j * side < Math.min(f.north - y0, f.high * f.cell); j++) for (let i = Math.max(0, Math.floor((x0 - f.west) / side)); i * side < Math.min(x1 - f.west, f.wide * f.cell); i++) jobs.push(async () => {
      const sure = await f.read(2, i, j);
      if (!sure?.some((v) => v >= BUILT)) return;
      const tall = await f.read(1, i, j);
      for (let y = EVERY >> 1; y < f.size; y += EVERY) for (let x = EVERY >> 1; x < f.size; x += EVERY) {
        const k = y * f.size + x, c = Math.floor((f.west + i * side + x * f.cell - x0) / step), r = Math.floor((y1 - (f.north - j * side - y * f.cell)) / step);
        // In half meters, up to 127 m.
        if (c >= 0 && r >= 0 && c < across && r < down && sure[k] >= BUILT) up[r * across + c] = Math.min(255, Math.max(0, Math.round(tall[k] * 2)));
      }
    });
  }
  say(`Reading ${jobs.length} squares of building heights from Open Buildings 2.5D...`);
  await Promise.all(Array.from({ length: 16 }, async () => { for (let job; (job = jobs.pop()); ) await job(); }));
  return (lat, lon) => { const [x, y] = toUtm(lat, lon, zone), c = Math.floor((x - x0) / step), r = Math.floor((y1 - y) / step); return c < 0 || r < 0 || c >= across || r >= down ? 0 : up[r * across + c] / 2; };
}

/** The middle height inside an outline of [longitude, latitude], or null when the satellite saw a building on less than a third of it. A small house takes the height at its middle. */
export function heightIn(ring, at, step = 2) {
  const [w, s, e, n] = boxOf(ring), dy = step / METERS, dx = dy / Math.cos((s * Math.PI) / 180), all = [];
  for (let y = s + dy / 2; y < n; y += dy) for (let x = w + dx / 2; x < e; x += dx) if (inside([x, y], ring)) all.push(at(y, x));
  const built = all.filter((v) => v >= 2).sort((a, b) => a - b);
  return built.length && built.length >= all.length / 3 ? built[built.length >> 1] : null;
}