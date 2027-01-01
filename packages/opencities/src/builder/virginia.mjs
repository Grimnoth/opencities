// The photo of Northern Virginia. The survey flew here between October 11 and November 13, 2023, so the sun was low, and the long shade of towers and trees is deep blue.
import sharp from "sharp";
import { getBytes } from "./net.mjs";

/** Arlington, Tysons and Alexandria, as [south, west, north, east] around the middles of their maps. */
export const VIRGINIA = [38.79, -77.25, 38.94, -77.08];

const step = (from, to, v) => { const t = Math.min(1, Math.max(0, (v - from) / (to - from))); return t * t * (3 - 2 * t); };
/** What shaded ground looks like for its brightness, a little warmer than gray. */
const SHADED = [0.99, 1.01, 0.94];

/** Gives dark, blue ground a plain color and a little more light. Sunny ground, white roofs and autumn leaves keep their own. */
export function openShade(photo) {
  const out = Buffer.from(photo);
  for (let k = 0; k < photo.length; k += 3) {
    const [r, g, b] = [photo[k], photo[k + 1], photo[k + 2]], l = r * 0.3 + g * 0.59 + b * 0.11, shade = (1 - step(70, 150, l)) * step(-4, 14, Math.max(b, g * 0.97) - r) * 0.88;
    for (let c = 0; c < 3; c++) out[k + c] = Math.round(photo[k + c] + ((l + (118 - l) * 0.38) * SHADED[c] - photo[k + c]) * shade);
  }
  return out;
}

/** One square photo between two corners, [west, south, east, north]. `air` gives the address of the aerial photo. */
export async function virginiaPhoto(box, size, air) {
  const fine = await sharp(await getBytes(air(box, size), { timeout: 90_000 })).resize(size, size, { fit: "fill" }).removeAlpha().raw().toBuffer();
  return sharp(openShade(fine), { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}
