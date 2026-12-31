// One day's color picture from the Sentinel-2 satellites, read straight from the open copy that Element 84 keeps on Amazon: 10 m a pixel, in squares of 110 km.
import { inflateSync } from "node:zlib";
import sharp from "sharp";
import { METERS } from "./geo.mjs";
import { getBytes } from "./net.mjs";

const FILES = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/";
export const sentinelCredit = (year) => ({ name: `Contains modified Copernicus Sentinel data ${year}`, license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" });

/** Where a picture lies in the store, from its name, such as `S2A_52SCG_20240516_0_L2A`. */
export function sentinelUrl(name) {
  const [, zone, band, square, year, month] = name.match(/^S2[A-Z]_(\d+)([A-Z])([A-Z]{2})_(\d{4})(\d{2})\d{2}_\d_L2A$/) ?? [];
  if (!zone) throw new Error(`${name} isn't the name of a Sentinel-2 picture.`);
  return `${FILES}${Number(zone)}/${band}/${square}/${year}/${Number(month)}/${name}/TCI.tif`;
}

const A = 6378137, E2 = 0.00669437999014, RAD = Math.PI / 180;
/** Meters east and north in a zone of the world's UTM grid, as the pictures use it. */
export function utm(lat, lon, zone) {
  const b = lat * RAD, s = Math.sin(b), c = Math.cos(b), t = Math.tan(b) ** 2, e = E2 / (1 - E2), k = e * c * c, a = c * (lon - (zone * 6 - 183)) * RAD, n = A / Math.sqrt(1 - E2 * s * s);
  const m = A * ((1 - E2 / 4 - (3 * E2 ** 2) / 64 - (5 * E2 ** 3) / 256) * b - ((3 * E2) / 8 + (3 * E2 ** 2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * b) + ((15 * E2 ** 2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * b) - ((35 * E2 ** 3) / 3072) * Math.sin(6 * b));
  const east = 0.9996 * n * (a + ((1 - t + k) * a ** 3) / 6 + ((5 - 18 * t + t * t + 72 * k - 58 * e) * a ** 5) / 120) + 500_000;
  const north = 0.9996 * (m + n * Math.tan(b) * ((a * a) / 2 + ((5 - t + 9 * k + 4 * k * k) * a ** 4) / 24 + ((61 - 58 * t + t * t + 600 * k - 330 * e) * a ** 6) / 720));
  return [east, lat < 0 ? north + 10_000_000 : north];
}

const WIDE = { 3: 2, 4: 4, 12: 8 }, READ = { 3: "readUInt16LE", 4: "readUInt32LE", 12: "readDoubleLE" };
/** A square picture of the ground around `center`, `half` meters to each side and `size` pixels wide, as red, green and blue. */
export async function sentinelPhoto(name, [lat0, lon0], half, size) {
  const url = sentinelUrl(name), zone = Number(name.match(/_(\d+)/)[1]), piece = (from, long) => getBytes(url, { range: [from, long], timeout: 90_000 });
  const head = await piece(0, 8192), start = head.readUInt32LE(4), tags = {};
  if (head.toString("latin1", 0, 2) !== "II" || head.readUInt16LE(2) !== 42) throw new Error("The satellite picture came in another form.");
  for (let i = 0; i < head.readUInt16LE(start); i++) {
    const p = start + 2 + i * 12, kind = head.readUInt16LE(p + 2), count = head.readUInt32LE(p + 4);
    if (READ[kind]) { const at = count * WIDE[kind] <= 4 ? p + 8 : head.readUInt32LE(p + 8); tags[head.readUInt16LE(p)] = Array.from({ length: count }, (_, k) => head[READ[kind]](at + k * WIDE[kind])); }
  }
  const [wide, side, cell, west, north] = [tags[256][0], tags[322][0], tags[33550][0], tags[33922][3], tags[33922][4]], across = Math.ceil(wide / side);
  if (tags[259][0] !== 8 || tags[317]?.[0] !== 2 || tags[277][0] !== 3) throw new Error("The satellite picture is packed in a way that can't be read here.");
  const kx = METERS * Math.cos(lat0 * RAD), tiles = new Map(), spot = (x, y) => { const [e, n] = utm(lat0 + (half - (2 * half * (y + 0.5)) / size) / METERS, lon0 + ((2 * half * (x + 0.5)) / size - half) / kx, zone); return [(e - west) / cell - 0.5, (north - n) / cell - 0.5]; };
  const keyOf = (x, y) => Math.floor(y / side) * across + Math.floor(x / side), wanted = new Set();
  for (let y = 0; y <= size; y += 16) for (let x = 0; x <= size; x += 16) { const [a, b] = spot(x, y); for (const [i, j] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { if (a + i < 0 || b + j < 0 || a + i >= wide || b + j >= wide) throw new Error(`${name} doesn't cover the whole area.`); wanted.add(keyOf(a + i, b + j)); } }
  const queue = [...wanted];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let k; (k = queue.pop()) !== undefined; ) {
      const b = inflateSync(await piece(tags[324][k], tags[325][k]));
      // Each number is stored as the change from the pixel before it.
      for (let y = 0; y < side; y++) for (let x = 3, at = y * side * 3; x < side * 3; x++) b[at + x] = (b[at + x] + b[at + x - 3]) & 255;
      tiles.set(k, b);
    }
  }));
  const read = (x, y, c) => tiles.get(keyOf(x, y))[((y % side) * side + (x % side)) * 3 + c], rgb = Buffer.alloc(size * size * 3);
  for (let y = 0, q = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [a, b] = spot(x, y), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j;
    for (let c = 0; c < 3; c++, q++) rgb[q] = (read(i, j, c) * (1 - u) + read(i + 1, j, c) * u) * (1 - v) + (read(i, j + 1, c) * (1 - u) + read(i + 1, j + 1, c) * u) * v;
  }
  return sharp(rgb, { raw: { width: size, height: size, channels: 3 } });
}
