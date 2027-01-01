// The ground photo around Punalur and Thenmala: forest hills and the lake behind Thenmala Dam. No open photo of them is sharper than a satellite's, which sees 10 m.
import sharp from "sharp";
import { METERS } from "./geo.mjs";
import { getBytes } from "./net.mjs";

export const PUNALUR = [8.83, 76.89, 9.135, 77.2];
export const PUNALUR_PHOTO = { name: "Contains modified Copernicus Sentinel data 2022 and 2023, edited by OpenCities", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" };
/** November 24, 2022: the hills were green after the monsoon, the lake was full, and only four small clouds stood over the map. */
const DAY = ["S2A_MSIL2A_20221124T051121_R019_T43PGL_20221125T121845", "S2A_MSIL2A_20221124T051121_R019_T43PGK_20221125T112143"];
/** The tiles west of them on the same day, for the country beyond the edge. */
const WEST = ["S2A_MSIL2A_20221124T051121_R019_T43PFL_20221125T111503", "S2A_MSIL2A_20221124T051121_R019_T43PFK_20221125T090338"];
/** January 3, 2023, which was clear at those four spots. */
const CLEAR = ["S2A_MSIL2A_20230103T051221_R019_T43PGL_20240807T084203", "S2A_MSIL2A_20230103T051221_R019_T43PGK_20240807T084203"];
/** The clouds with their shadows: latitude, longitude and radius in meters. */
const CLOUDS = [[8.9183, 76.9545, 620], [9.1088, 76.9063, 560], [9.1107, 76.98, 420], [8.8953, 76.9848, 380]];

async function day(items, box, size) {
  const parts = await Promise.all(items.map((item) => getBytes(`https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box.map((v) => v.toFixed(6)).join(",")}/${size}x${size}.png?${new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", item], ...["B04", "B03", "B02"].map((b) => ["assets", b]), ["rescale", "1000,3600"], ["nodata", "0"], ["resampling", "bilinear"], ["reproject", "bilinear"], ["color_formula", "Gamma RGB 1.6"]])}`, { timeout: 90_000 })));
  const [last, ...above] = await Promise.all(parts.reverse().map((part) => sharp(part).ensureAlpha().png().toBuffer()));
  const joined = await sharp(last).composite(above.map((input) => ({ input }))).png().toBuffer();
  return sharp(joined).removeAlpha().raw().toBuffer();
}

/** The photo of a square, [west, south, east, north], with the clouds taken from the other day. */
export async function punalurPhoto(box, size) {
  const [w, s, e, n] = box, kx = METERS * Math.cos((((s + n) / 2) * Math.PI) / 180);
  const near = CLOUDS.filter(([lat, lon, r]) => lon + r / kx > w && lon - r / kx < e && lat + r / METERS > s && lat - r / METERS < n), main = await day(w < 76.83 ? [...DAY, ...WEST] : DAY, box, size);
  if (near.length) {
    const other = await day(CLEAR, box, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const lat = n - ((y + 0.5) / size) * (n - s), lon = w + ((x + 0.5) / size) * (e - w), k = (y * size + x) * 3;
      const share = Math.max(...near.map(([a, b, r]) => Math.max(0, Math.min(1, (r - Math.hypot((lat - a) * METERS, (lon - b) * kx)) / 150))));
      if (share) for (let c = 0; c < 3; c++) main[k + c] += (other[k + c] - main[k + c]) * share;
    }
  }
  return sharp(main, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}
