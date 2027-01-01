// Etna and the country around Taormina's map, in the colors of one clear day: the snow on its summit, the dark lava below it and the green coast.
//   node site/scripts/art/taormina-etna.mjs     writes beyond.webp and beyond-small.webp. Run it again only if `far` or the center changes
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";

const FOLDER = join(dirname(fileURLToPath(import.meta.url)), "../../../places/it/taormina"), json = (f) => JSON.parse(readFileSync(join(FOLDER, f)));
const { center: [lat0, lon0] } = json("place.json"), { beyond: { half }, hills } = json("scene.json"), WILD = json("style.json").wild.match(/\w\w/g).map((h) => parseInt(h, 16));
/** April 10, 2026 had no clouds from Etna to the coast. The satellite's path ends just west of the summit, so the pass of the next morning lies under it. */
const DAYS = ["S2C_MSIL2A_20260411T095031_R079_T33SVB_20260411T132016", "S2C_MSIL2A_20260411T095031_R079_T33SVC_20260411T132016", "S2A_MSIL2A_20260410T094121_R036_T33SVC_20260410T162116", "S2A_MSIL2A_20260410T094121_R036_T33SWC_20260410T162116", "S2A_MSIL2A_20260410T094121_R036_T33SVB_20260410T162116", "S2A_MSIL2A_20260410T094121_R036_T33SWB_20260410T162116"];
const SIZE = 2048, kx = METERS * Math.cos((lat0 * Math.PI) / 180), box = [lon0 - half / kx, lat0 - half / METERS, lon0 + half / kx, lat0 + half / METERS];
/** Lifts dark forest and leaves snow as bright as it was, as around Mount Fuji. */
const LIFT = Array.from({ length: 256 }, (_, v) => 255 * (v / 255) ** 0.72);

const ask = (item) => `https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box.map((v) => v.toFixed(6)).join(",")}/${SIZE}x${SIZE}.png?${new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", item], ["assets", "B04"], ["assets", "B03"], ["assets", "B02"], ["rescale", "1000,11500"], ["nodata", "0"], ["resampling", "cubic"], ["color_formula", "Gamma RGB 2.1"]])}`;
const layers = await Promise.all(DAYS.map((item) => getBytes(ask(item), { timeout: 90_000 })));
const flat = await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: WILD[0], g: WILD[1], b: WILD[2], alpha: 1 } } }).composite(layers.map((input) => ({ input }))).removeAlpha().png({ compressionLevel: 1 }).toBuffer();
const out = await sharp(flat).modulate({ saturation: 0.95 }).raw().toBuffer();
// The map itself is painted in one green, so the photo comes in over the first kilometers past its edge.
const smooth = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
for (let j = 0, k = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
  const away = (Math.max(Math.abs(i + 0.5 - SIZE / 2), Math.abs(j + 0.5 - SIZE / 2)) * 2 * half) / SIZE, mix = smooth((away - hills.half) / 9000);
  for (let c = 0; c < 3; c++, k++) out[k] = Math.round(WILD[c] + (LIFT[out[k]] - WILD[c]) * mix);
}
const wide = await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
writeFileSync(join(FOLDER, "beyond.webp"), await sharp(wide).webp({ quality: 60 }).toBuffer());
writeFileSync(join(FOLDER, "beyond-small.webp"), await sharp(wide).resize(1024).webp({ quality: 60 }).toBuffer());
