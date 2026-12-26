// Building outlines and floors from Taichung City's survey, which anyone may use if they name the source (Taiwan's Open Government Data License).
// The city shares one file of all 29 districts as a packed shapefile, about 78 MB. The `tar` of macOS and Windows opens it. Linux needs `bsdtar`, from the package libarchive-tools.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fromMercator } from "./geo.mjs";
import { cacheDir, getBytes } from "./net.mjs";

/** The end of 2025, from the list at https://data.gov.tw/dataset/158889. */
const FILE = "https://drive.usercontent.google.com/download?id=1i8TxgAoLGCFdSe5Ug5550oKvjzzGPcr4&export=download";
/** Taiwan's own grid (EPSG:3826). */
export const fromGrid = (east, north) => fromMercator(east - 250000, north, 121, 0.9999);
/** Meters from one floor to the next, and what a flat roof's edge adds. */
export const FLOOR = 3.2;

/** The outlines and the table of a shapefile, as { ring, floors }, for buildings that overlap a box of [west, south, east, north] on the grid. */
export function readShapes(shp, dbf, [x0, y0, x1, y1]) {
  const start = dbf.readUInt16LE(8), long = dbf.readUInt16LE(10), out = [];
  let from = 1, width = 0;
  for (let i = 32, at = 1; dbf[i] !== 13; i += 32) { if (dbf.toString("latin1", i, i + 11).replace(/\0.*$/s, "") === "B1D") { from = at; width = dbf[i + 16]; } at += dbf[i + 16]; }
  for (let i = 100, n = 0; i + 8 <= shp.length; n++) {
    const size = shp.readInt32BE(i + 4) * 2, b = i + 8;
    i = b + size;
    // An empty shape has only its type.
    if (size < 44) continue;
    if (shp.readDoubleLE(b + 4) > x1 || shp.readDoubleLE(b + 12) > y1 || shp.readDoubleLE(b + 20) < x0 || shp.readDoubleLE(b + 28) < y0) continue;
    // The first ring is the outside, and its last corner repeats the first.
    const rings = shp.readInt32LE(b + 36), first = b + 44 + rings * 4, corners = rings > 1 ? shp.readInt32LE(b + 48) : shp.readInt32LE(b + 40), ring = [];
    for (let k = 0; k < corners - 1; k++) ring.push([shp.readDoubleLE(first + k * 16), shp.readDoubleLE(first + k * 16 + 8)]);
    if (ring.length > 2) out.push({ ring, floors: Number(dbf.toString("latin1", start + n * long + from, start + n * long + from + width)) || 0 });
  }
  return out;
}

async function unpacked(say) {
  const folder = join(cacheDir, "taichung-2025"), has = (end) => readdirSync(folder).find((f) => f.endsWith(end));
  if (!existsSync(folder)) {
    say("Downloading Taichung's buildings, about 78 MB...");
    const file = `${folder}.7z`, half = `${folder}-half`;
    mkdirSync(cacheDir, { recursive: true }); writeFileSync(file, await getBytes(FILE)); rmSync(half, { recursive: true, force: true }); mkdirSync(half);
    // The names inside are Chinese, which needs a language setting that knows them.
    const env = { ...process.env, LC_ALL: process.platform === "darwin" ? "en_US.UTF-8" : "C.UTF-8" };
    const done = ["bsdtar", "tar"].some((tool) => spawnSync(tool, ["-xf", file, "-C", half, "--strip-components", "1"], { env }).status === 0);
    rmSync(file);
    if (!done) throw new Error("Taichung's buildings come in a 7z file, which this computer can't open. Install bsdtar (on Linux: libarchive-tools)");
    renameSync(half, folder);
  }
  return [".shp", ".dbf"].map((end) => readFileSync(join(folder, has(end))));
}

/** Every building inside a box of [south, west, north, east]. `own` says that it may keep its own outline near the center. */
export async function taichungPieces([s, w, n, e], say = () => {}) {
  const [shp, dbf] = await unpacked(say);
  // The grid is nearly straight here, so a degree is a fixed number of meters to well within the margin.
  const mid = [(w + e) / 2, (s + n) / 2], at = (lon, lat) => [250000 + (lon - 121) * 111320 * Math.cos((lat * Math.PI) / 180), lat * 110750], [cx, cy] = at(...mid), wide = ((e - w) / 2) * 102500 + 600, tall = ((n - s) / 2) * 111000 + 6000;
  const out = readShapes(shp, dbf, [cx - wide, cy - tall, cx + wide, cy + tall]).map(({ ring, floors }) => ({ ring: ring.map(([x, y]) => fromGrid(x, y)), ...(floors > 0 && { floors, m: floors * FLOOR }), main: true, own: true })).filter((q) => q.ring.some(([lon, lat]) => lon > w && lon < e && lat > s && lat < n));
  say(`Taichung's survey has ${out.length} buildings here.`);
  return out;
}
