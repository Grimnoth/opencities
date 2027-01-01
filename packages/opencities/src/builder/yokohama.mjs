// The photo around Yokohama. Japan's aerial photos are sharp but pieced together from several flights, so one clear day from a satellite gives the color, and the aerial photos add only the fine detail, as around Kyoto.
import sharp from "sharp";
import { fromTiles, sharpen } from "./japan.mjs";
import { getBytes } from "./net.mjs";

/** Around the harbor of Yokohama, [south, west, north, east]. It stops short of Tokyo's box. */
export const YOKOHAMA = [35.385, 139.555, 35.518, 139.72];
/** May 17, 2023: no clouds over the city, and every tree in fresh leaf. */
export const DAY = "S2A_MSIL2A_20230517T012701_R074_T54SUE_20240904T105804";
export const YOKOHAMA_PHOTO = {
  name: "Contains modified Copernicus Sentinel data 2023, and GSI Japan photos edited by OpenCities",
  license: "Copernicus Sentinel data terms (free, full and open), and Public Data License 1.0 (Japan), compatible with CC BY 4.0", url: "https://maps.gsi.go.jp/development/ichiran.html",
};
/** The satellite sees about this much, in meters. Anything smaller comes from the aerial photo, which its server shares at these zoom levels. */
const SEES = 10, ZOOMS = [14, 17];

/** One square photo between two corners, [west, south, east, north]. */
export async function yokohamaPhoto(box, size) {
  const pixel = ((box[3] - box[1]) * 111320) / size, small = Math.max(256, Math.min(2048, Math.ceil((size * pixel) / 8))), raw = { raw: { width: size, height: size, channels: 3 } };
  const ask = new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", DAY], ["assets", "B04"], ["assets", "B03"], ["assets", "B02"], ["rescale", "1000,4600"], ["nodata", "0"], ["resampling", "cubic"], ["color_formula", "Gamma RGB 1.8"]]);
  const taken = await getBytes(`https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box.map((v) => v.toFixed(6)).join(",")}/${small}x${small}.png?${ask}`, { timeout: 90_000 });
  const base = await sharp(taken).toColourspace("srgb").removeAlpha().resize(size, size, { kernel: "cubic", fit: "fill" }).modulate({ saturation: 0.72 }).linear([1.04, 1, 1], [0, 0, 0]).raw().toBuffer();
  // Past the map's edge a pixel is wider than anything the aerial photo would add.
  if (pixel > SEES * 0.8) return sharp(base, raw).png({ compressionLevel: 1 }).toBuffer();
  const fine = await fromTiles((z, x, y) => `https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/${z}/${x}/${y}.jpg`, box, size, ZOOMS), soft = await sharp(fine, raw).blur(Math.max(0.5, SEES / pixel)).raw().toBuffer();
  return sharp(sharpen(base, fine, soft), raw).png({ compressionLevel: 1 }).toBuffer();
}
