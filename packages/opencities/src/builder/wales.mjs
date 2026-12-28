// Wales's laser scan from the air, flown for the Welsh Government from 2020 to 2023 and shared under the Open Government Licence: how high each square meter stands, with and without what is on it.
// Any town in Wales can use it. Give its file in `cities/` a `box`, and take the functions below, as `gb-cardiff.mjs` does.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { gridder } from "./england.mjs";
import { METERS } from "./geo.mjs";
import { cacheDir, getBytes, getJson } from "./net.mjs";
import { fitRoofs } from "./prague.mjs";
import { around, EMPTY, groundAt, lowered, treesIn } from "./scotland.mjs";

const LAYER = "geonode:welsh_government_lidar_tile_catalogue_2020_2023", TILE = 1000, NONE = -9999;
export const WALES = { name: "Welsh Government, LiDAR 1 m (2020 to 2023), edited by OpenCities", license: "OGL-UK-3.0", url: `https://datamap.gov.wales/layers/${LAYER}`, notice: "Contains public sector information licensed under the Open Government Licence v3.0. © Crown copyright, Welsh Government" };

/** The addresses of the ground and the surface in each square of 1 km, by its southwest corner on the National Grid. A file's name holds the day it was flown, so the survey's own list is asked. Where a square was flown twice, the later flight counts. */
export function filesOf(features) {
  const files = new Map(), day = (p) => p.date?.split("-").reverse().join("") ?? "";
  for (const { properties: p } of features.toSorted((a, b) => day(a.properties).localeCompare(day(b.properties)))) {
    const at = /_(\d{3})(\d{3})_/.exec(p.dtm_link ?? "");
    if (at && p.dsm_link) files.set(`${at[1]}000 ${at[2]}000`, { ground: `https://${p.dtm_link}`, top: `https://${p.dsm_link}` });
  }
  return files;
}
const listOf = async (e0, n0, e1, n1) => filesOf((await getJson(`https://datamap.gov.wales/geoserver/ows?${new URLSearchParams({ service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: LAYER, outputFormat: "application/json", srsName: "EPSG:27700", bbox: `${e0},${n0},${e1},${n1},EPSG:27700` })}`)).features);

/** One square's heights in meters above the sea, row by row from the northwest, or null when the list names a file that isn't there. */
async function readTile(url) {
  let tif;
  try { tif = await getBytes(url, { tries: 6 }); } catch (e) { if (/answered 404/.test(e.message)) return null; throw e; }
  const { data, info } = await sharp(tif).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
  if (info.width !== TILE || info.height !== TILE || info.channels !== 1) throw new Error("Wales's laser scan came back in another form.");
  return new Float32Array(data.buffer, data.byteOffset, TILE * TILE);
}

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest. Squares that lie wholly at sea don't exist, and stay empty. The grid is kept on disk. `layer` is "ground", which has buildings and trees taken off, or "top". */
export async function levels(layer, center, half) {
  const n = half * 2, file = join(cacheDir, `wales-${createHash("sha256").update(JSON.stringify([layer, center, half])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const out = new Int16Array(n * n).fill(EMPTY), grid = await gridder(), kx = METERS * Math.cos((center[0] * Math.PI) / 180), STEP = 100, wide = Math.ceil(n / STEP) + 1;
  // The two grids are turned against each other by a degree or so, and hardly curved over 100 m, so only every 100 m is worked out in full.
  const knots = Array.from({ length: wide * wide }, (_, k) => grid(center[0] + (half - Math.floor(k / wide) * STEP - 0.5) / METERS, center[1] + ((k % wide) * STEP + 0.5 - half) / kx)), wanted = new Map(), all = [0, 1].map((m) => knots.map((q) => q[m]));
  for (let j = 0; j + 1 < wide; j++) for (let i = 0; i + 1 < wide; i++) {
    const k = j * wide + i, four = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q].map((v) => Math.floor(v / TILE) * TILE));
    for (const key of new Set(four.map((q) => q.join(" ")))) { if (!wanted.has(key)) wanted.set(key, []); wanted.get(key).push(k); }
  }
  const files = await listOf(Math.min(...all[0]), Math.min(...all[1]), Math.max(...all[0]), Math.max(...all[1])), queue = [...wanted];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job; (job = queue.pop()); ) {
      const [key, blocks] = job, from = files.get(key)?.[layer];
      if (!from) continue;
      const up = await readTile(from), [fe, fn] = key.split(" ").map(Number);
      if (!up) continue;
      for (const k of blocks) {
        const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), top = Math.floor(k / wide) * STEP, left = (k % wide) * STEP;
        for (let j = top; j < Math.min(n, top + STEP); j++) for (let i = left; i < Math.min(n, left + STEP); i++) {
          const u = (i - left) / STEP, v = (j - top) / STEP, on = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v, x = Math.floor(on(0)) - fe, y = fn + TILE - 1 - Math.floor(on(1));
          if (x < 0 || y < 0 || x >= TILE || y >= TILE) continue;
          const h = up[y * TILE + x];
          if (h !== NONE && h > -50 && h < 1400) out[j * n + i] = Math.round(h * 10);
        }
      }
    }
  }));
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(out.buffer));
  return { up: out, n, half };
}

/** The last grids, because the ground, the roofs and the trees are all read from the same ones. */
const kept = new Map();
const once = (layer, center, half) => { const key = `${layer} ${center} ${half}`; if (!kept.has(key)) kept.set(key, levels(layer, center, half)); return kept.get(key); };

/** What stands above the ground on a square meter grid around a center, in decimeters. */
export async function above(center, half) {
  const [ground, all] = await Promise.all([once("ground", center, half), once("top", center, half)]), up = new Int16Array(all.up.length).fill(EMPTY);
  for (let k = 0; k < up.length; k++) if (all.up[k] !== EMPTY && ground.up[k] !== EMPTY) up[k] = Math.max(0, all.up[k] - ground.up[k]);
  return { up, n: all.n, half };
}

/** The bare ground, for `ground` in a city's file. */
export async function walesGround(box, say = () => {}) {
  say("Reading bare ground from Wales's laser scan...");
  const { center, half } = around(box);
  return groundAt(await once("ground", center, half), center);
}

/** Every roof's gutter, ridge and shape, for `roofs` in a city's file. The scan has no colors, so roofs keep the ones of the city's style. */
export async function walesRoofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from Wales's laser scan...");
  return lowered(buildings, fitRoofs(buildings, { ...(await above(center, around(box).half)), center, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
}

/** Every tree, for `trees.read` in a city's file. */
export async function walesTrees(box, options) {
  const { center, half } = around(box);
  return treesIn(await above(center, half), center, options);
}
