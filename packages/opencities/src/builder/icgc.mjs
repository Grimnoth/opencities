// Catalonia's laser scans from the air, which the Institut Cartogràfic i Geològic de Catalunya (ICGC) shares under CC BY 4.0: the bare ground, the highest thing the laser met, and how tall the plants are.
// The files themselves stand on a server that refuses many data centers. The institute's map service answers everywhere, but draws heights as colors. A map service takes a color scale from whoever asks (a styled layer descriptor), so this sends one in which every color is one step of height, and reads the heights back from the picture.
// Any town in the metropolitan area of Barcelona can use it. Give its file in `cities/` a `box`, and take the functions below, as `es-barcelona.mjs` does.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { METERS } from "./geo.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { fitRoofs } from "./prague.mjs";
import { around, groundAt, lowered, treesIn } from "./scotland.mjs";

export const ICGC = { name: "Institut Cartogràfic i Geològic de Catalunya (ICGC), laser scans of 2021 to 2023, edited by OpenCities", license: "CC BY 4.0", url: "https://www.icgc.cat/en/Geoinformation-and-Maps/Data-and-products/Elevations/Territorial-elevations/Elevation-models" };
export const EMPTY = -32768;
const SERVER = "https://geoserveis.icgc.cat/servei/catalunya/elevacions-territorial/wms", TILE = 1000;
/** The ground and the surface are the metropolitan area's own scan of 2022, with a spot every 25 cm. The plants come from the scan of the whole region. `step` and `low` are in decimeters. */
const LAYERS = {
  ground: { name: "model-elevacions-terreny-amb-lidar-25cm-2022", low: -100, step: 2 },
  top: { name: "model-superficies-amb-lidar-25cm-2022", low: -100, step: 2 },
  plants: { name: "model-alcaries-vegetacio-catalunya-lidar-1m-2021-2023", low: 4, step: 1 },
};
/** How many steps one picture can tell apart. The server refuses a scale of about 2,000. */
const STEPS = 1700;

/** A color scale in which the nth color stands for the nth step of height from `low`, in decimeters. */
export function scaleOf(name, low, step, steps = STEPS) {
  const colors = Array.from({ length: steps + 1 }, (_, i) => `<ColorMapEntry color="#${(i + 1).toString(16).padStart(6, "0")}" quantity="${((low + i * step) / 10).toFixed(1)}"/>`).join("");
  return `<StyledLayerDescriptor version="1.0.0"><NamedLayer><Name>${name}</Name><UserStyle><FeatureTypeStyle><Rule><RasterSymbolizer><ColorMap>${colors}</ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`;
}

/** The height that a color stands for, in decimeters: the middle of its step. `EMPTY` where the survey has nothing, and Infinity where the spot is higher than the scale. */
export function heightOf(red, green, blue, low, step, steps = STEPS) {
  const k = (red << 16) + (green << 8) + blue;
  return k < 1 || k > steps + 1 ? EMPTY : k === steps + 1 ? Infinity : low + (k - 1) * step + (step >> 1);
}

/** Whether a PNG picture came through to its end, at the size that was asked for. A download that was cut off starts like a good one, so the first bytes don't tell. */
export const wholePicture = (b, w, h) => b.length > 24 && b.readUInt32BE(0) === 0x89504e47 && b.toString("latin1", b.length - 8, b.length - 4) === "IEND" && b.readUInt32BE(16) === w && b.readUInt32BE(20) === h;

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest. The grid is kept on disk. */
export async function heights(layer, center, half) {
  const n = half * 2, file = join(cacheDir, `catalonia-${createHash("sha256").update(JSON.stringify([layer, center, half])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const { name, low, step } = LAYERS[layer], up = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((center[0] * Math.PI) / 180), jobs = [];
  for (let r = 0; r < n; r += TILE) for (let c = 0; c < n; c += TILE) jobs.push([r, c]);
  const read = async ([r, c]) => {
    const w = Math.min(TILE, n - c), h = Math.min(TILE, n - r), box = [center[1] + (c - half) / kx, center[0] + (half - r - h) / METERS, center[1] + (c + w - half) / kx, center[0] + (half - r) / METERS];
    // A hill higher than the scale is asked for again with a scale that starts where the last one ended.
    for (let from = low, left = true; left && from < 32000; from += STEPS * step) {
      const body = new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetMap", LAYERS: name, STYLES: "", SRS: "EPSG:4326", BBOX: box.map((v) => v.toFixed(8)).join(","), WIDTH: String(w), HEIGHT: String(h), FORMAT: "image/png", SLD_BODY: scaleOf(name, from, step) }).toString();
      const { data, info } = await sharp(await getBytes(SERVER, { body, whole: (b) => wholePicture(b, w, h), timeout: 90_000 })).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (info.width !== w || info.height !== h) throw new Error("Catalonia's laser scan came back in another form.");
      left = false;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, k = (r + y) * n + c + x;
        if (from !== low && up[k] !== 32767) continue;
        const v = data[i + 3] < 128 ? EMPTY : heightOf(data[i], data[i + 1], data[i + 2], from, step);
        if (v === Infinity) left = true;
        up[k] = v === Infinity ? 32767 : v;
      }
    }
  };
  // Three at a time, to be polite.
  await Promise.all([0, 1, 2].map(async () => { for (let job; (job = jobs.shift()); ) await read(job); }));
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(up.buffer));
  return { up, n, half };
}

/** The last grids, because the ground, the roofs and the trees are read from the same ones. */
const kept = new Map();
const once = (layer, center, half) => { const key = `${layer} ${center} ${half}`; if (!kept.has(key)) kept.set(key, heights(layer, center, half)); return kept.get(key); };

/** The bare ground, for `ground` in a city's file. It has nothing out at sea, where the world's heights stand in. */
export async function cataloniaGround(box, say = () => {}) {
  say("Reading bare ground from Catalonia's laser scan...");
  const { center, half } = around(box);
  return groundAt(await once("ground", center, half), center);
}

/** Every roof's gutter, ridge and shape, for `roofs` in a city's file. The scan has no colors, so roofs keep the ones of the city's style. */
export async function cataloniaRoofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from Catalonia's laser scan...");
  const { half } = around(box), [ground, top] = await Promise.all([once("ground", center, half), once("top", center, half)]), up = new Int16Array(top.up.length).fill(EMPTY);
  for (let k = 0; k < up.length; k++) if (top.up[k] !== EMPTY && ground.up[k] !== EMPTY) up[k] = Math.max(0, top.up[k] - ground.up[k]);
  return lowered(buildings, fitRoofs(buildings, { up, n: top.n, half, center, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
}

/** Trees at the tops of their crowns, for `trees.read` in a city's file. The institute has already told plants from roofs, so no crown is left out for being smooth. */
export async function cataloniaTrees(box, options) {
  const { center, half } = around(box);
  return treesIn(await once("plants", center, half), center, { rough: 0, ...options });
}

/** An aerial photo with the ground under every plant taller than 2 m in green shade. The map draws a tree as one round crown, so without it the pale earth of a photo shines through between the crowns of a thick wood. */
export async function shadeUnderTrees(photo, [w, s, e, n], size) {
  const body = new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetMap", LAYERS: LAYERS.plants.name, STYLES: "", SRS: "EPSG:4326", BBOX: [w, s, e, n].join(","), WIDTH: String(size), HEIGHT: String(size), FORMAT: "image/png", SLD_BODY: scaleOf(LAYERS.plants.name, 20, 10, 60) }).toString();
  const { data: plants, info: got } = await sharp(await getBytes(SERVER, { body, whole: (b) => wholePicture(b, size, size), timeout: 90_000 })).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (got.width !== size || got.height !== size) throw new Error("Catalonia's map of plants came back in another form.");
  const tall = Buffer.alloc(size * size);
  for (let i = 0; i < tall.length; i++) if (plants[i * 4 + 3] > 127 && (plants[i * 4] << 16) + (plants[i * 4 + 1] << 8) + plants[i * 4 + 2] > 1) tall[i] = 255;
  const soft = await sharp(tall, { raw: { width: size, height: size, channels: 1 } }).blur(1.5).extractChannel(0).raw().toBuffer(), { data, info } = await sharp(photo).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < soft.length; i++) for (let c = 0, a = soft[i] / 255; c < 3; c++) data[i * 4 + c] = Math.round(shaded(data[i * 4 + c], c, a));
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ compressionLevel: 1 }).toBuffer();
}
/** A color of the photo on its way to the floor of a wood, as far as `a` says. */
const FLOOR = [62, 74, 46], shaded = (v, c, a) => v + (Math.min(v, v * 0.35 + FLOOR[c] * 0.65) - v) * a;
