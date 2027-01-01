// The photo around Hachijō, a volcanic island in the Pacific, and the colors of its roofs.
// Japan's aerial photo is sharp here, but it lies under a bluish haze, and each strip of sea has another color. One clear day from a satellite gives the broad colors of woods, fields and sea, and the aerial photo everything smaller, without its haze.
import sharp from "sharp";
import { boxOf, inside, METERS } from "./geo.mjs";
import { fromTiles } from "./japan.mjs";
import { getBytes } from "./net.mjs";

/** Around Hachijō-jima and Hachijō-kojima, [south, west, north, east]. */
export const HACHIJO = [33, 139.6, 33.2, 139.93];
/** May 3, 2025: no cloud over either island. */
export const DAY = "S2C_MSIL2A_20250503T011711_R031_T54SUB_20250503T044513";
export const HACHIJO_PHOTO = {
  name: "Contains modified Copernicus Sentinel data 2025, and GSI Japan photos edited by OpenCities",
  license: "Copernicus Sentinel data terms (free, full and open), and Public Data License 1.0 (Japan), compatible with CC BY 4.0", url: "https://maps.gsi.go.jp/development/ichiran.html",
};
/** The satellite gives the tone of ground about this wide, in meters. Its own pixels are 10 m, but any less smears white roofs into the gardens around them. The server shares the aerial photo at these zoom levels. */
const BROAD = 40, ZOOMS = [14, 17];
/** What the haze adds to red, green and blue, and what white paint shows. Both were measured on the airport's runway, whose asphalt and markings have no color of their own. */
const VEIL = [26, 44, 44], WHITE = [219, 221, 217];
const tile = (z, x, y) => `https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/${z}/${x}/${y}.jpg`;
/** The open sea has no aerial photo. A piece of one even gray adds nothing to the satellite's color. */
const blank = sharp({ create: { width: 256, height: 256, channels: 3, background: "#808080" } }).png().toBuffer();
const pieceOf = (address, options) => getBytes(address, options).catch((e) => { if (/answered 404/.test(e.message)) return blank; throw e; });

/** The satellite's picture of one square, as red, green and blue. */
async function fromSpace(box, size) {
  const ask = new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", DAY], ["assets", "B04"], ["assets", "B03"], ["assets", "B02"], ["rescale", "1000,4600"], ["nodata", "0"], ["resampling", "cubic"], ["color_formula", "Gamma RGB 1.8"]]);
  return sharp(await getBytes(`https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box.map((v) => v.toFixed(6)).join(",")}/${size}x${size}.png?${ask}`, { timeout: 90_000 })).toColourspace("srgb").removeAlpha().raw().toBuffer();
}

/** One square photo between two corners, [west, south, east, north]. */
export async function hachijoPhoto(box, size) {
  const pixel = ((box[3] - box[1]) * METERS) / size, small = Math.max(256, Math.min(2048, Math.ceil((size * pixel) / 8))), raw = { raw: { width: size, height: size, channels: 3 } };
  const base = await sharp(await fromSpace(box, small), { raw: { width: small, height: small, channels: 3 } }).resize(size, size, { kernel: "cubic", fit: "fill" }).modulate({ saturation: 0.8 }).raw().toBuffer();
  // Past the map's edge a pixel is wider than anything the aerial photo would add.
  if (pixel > 8) return sharp(base, raw).png({ compressionLevel: 1 }).toBuffer();
  const seen = await fromTiles(tile, box, size, ZOOMS, pieceOf), clear = VEIL.map((v, c) => Uint8Array.from({ length: 256 }, (_, n) => Math.min(255, Math.max(0, ((n - v) / (WHITE[c] - v)) * 235 + 6)))), fine = Buffer.alloc(seen.length);
  for (let k = 0; k < seen.length; k++) fine[k] = clear[k % 3][seen[k]];
  const [tone, soft] = await Promise.all([base, fine].map((b) => sharp(b, raw).blur(BROAD / pixel).raw().toBuffer())), out = Buffer.alloc(seen.length);
  // Where there is no aerial photo, its even gray leaves the satellite's picture as it is.
  for (let k = 0; k < out.length; k += 3) { const none = seen[k] === 128 && seen[k + 1] === 128 && seen[k + 2] === 128; for (let c = k; c < k + 3; c++) out[c] = none ? base[c] : Math.min(255, tone[c] * Math.min(4, Math.max(0.3, (fine[c] + 6) / (soft[c] + 6)))); }
  return sharp(out, raw).png({ compressionLevel: 1 }).toBuffer();
}

/** The width of a piece of the photo in which roofs are read, by zoom level. A pixel is about 1 m. */
const ROOFS_AT = 17;

/** Reads the color of each roof from the aerial photo: the middle one of the spots inside its outline. The answer is a list as long as `rings`, with red, green and blue from 0 to 1, or null for a roof too small to tell. Another photo needs its own address, haze and white. */
export async function roofColors(rings, say = () => {}, { address = tile, veil = VEIL, white = WHITE } = {}) {
  const all = 256 * 2 ** ROOFS_AT, px = ([lon, lat]) => [((lon + 180) / 360) * all, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * all], pieces = new Map();
  const flat = rings.map((r) => r.map(px)), boxes = flat.map(boxOf);
  for (const [a, b, c, d] of boxes) for (let x = Math.floor(a / 256); x <= Math.floor(c / 256); x++) for (let y = Math.floor(b / 256); y <= Math.floor(d / 256); y++) pieces.set(`${x}/${y}`, [x, y]);
  say(`Reading ${pieces.size} pieces of the aerial photo for the colors of the roofs...`);
  const queue = [...pieces];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let t; (t = queue.pop()); ) pieces.set(t[0], await sharp(await pieceOf(address(ROOFS_AT, ...t[1]), { timeout: 45_000 })).toColourspace("srgb").removeAlpha().raw().toBuffer()); }));
  const middle = (list) => list.sort((p, q) => p - q)[list.length >> 1];
  return flat.map((ring, k) => {
    const [a, b, c, d] = boxes[k], seen = [[], [], []];
    for (let y = Math.ceil(b); y <= d; y++) for (let x = Math.ceil(a); x <= c; x++) {
      if (!inside([x, y], ring)) continue;
      const piece = pieces.get(`${Math.floor(x / 256)}/${Math.floor(y / 256)}`), i = ((y % 256) * 256 + (x % 256)) * 3;
      for (let n = 0; n < 3; n++) seen[n].push(piece[i + n]);
    }
    return seen[0].length < 12 ? null : seen.map((list, n) => Math.min(1, Math.max(0, (middle(list) - veil[n]) / (white[n] - veil[n]))));
  });
}
