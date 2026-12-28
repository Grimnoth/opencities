// Scotland's laser scan from the air, which the Scottish Government shares under the Open Government Licence: how high the land stands every half meter, with and without what is on it.
// Any town that its fifth survey covers can use it, such as Edinburgh and Glasgow. Give its file in `cities/` a `box`, and take the functions below, as `gb-edinburgh.mjs` does.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gridder, squareOf } from "./england.mjs";
import { METERS } from "./geo.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { fitRoofs } from "./prague.mjs";

export const SRSP = { name: "Scottish Government and Fugro, LiDAR for Scotland Phase 5 (2020 and 2021), edited by OpenCities", license: "OGL-UK-3.0", url: "https://remotesensingdata.gov.scot/data", notice: "Crown copyright Scottish Government and Fugro (2020)" };
export const EMPTY = -32768, SIDE = 10_000, FILE = 5000, PIECE = 256;

/** The survey's name for the 5 km square that holds a spot on the National Grid, such as NT27SE: a square of 10 km, and which quarter of it. */
export function quarterOf(east, north) {
  const name = squareOf(east, north);
  return `${name.slice(0, 3)}${name[4]}${name[5] === "5" ? "N" : "S"}${name[3] === "5" ? "E" : "W"}`;
}
/** `ground` has buildings and trees taken off, and `top` is the highest thing the laser met. */
const fileOf = (layer, name) => { const kind = { ground: "dtm", top: "dsm" }[layer]; return `https://srsp-open-data.s3.eu-west-2.amazonaws.com/lidar/phase-5/${kind}/27700/gridded/${name}_50CM_${kind.toUpperCase()}_PHASE5.tif`; };

/** Unpacks one piece of a TIFF file, which is packed with LZW, into `out`. */
export function unpack(bytes, out) {
  const from = new Uint16Array(4097), last = new Uint8Array(4097), long = new Uint16Array(4097);
  for (let i = 0; i < 256; i++) { last[i] = i; long[i] = 1; }
  let held = 0, bits = 0, at = 0, width = 9, next = 258, before = -1, end = 0;
  while (end < out.length) {
    while (bits < width) { if (at >= bytes.length) return end; held = ((held << 8) | bytes[at++]) >>> 0; bits += 8; }
    const code = (held >>> (bits - width)) & ((1 << width) - 1);
    bits -= width; held &= (1 << bits) - 1;
    if (code === 257) break;
    if (code === 256) { width = 9; next = 258; before = -1; continue; }
    // A code that isn't in the table yet stands for the one before it, with its own first byte again.
    const known = before < 0 || code < next, use = known ? code : before, size = long[use];
    let k = use;
    for (let i = end + size - 1; i >= end; i--) { if (i < out.length) out[i] = last[k]; k = from[k]; }
    const first = out[end];
    end += size;
    if (!known) out[end++] = first;
    if (before >= 0 && next < 4096) { from[next] = before; last[next] = first; long[next] = long[before] + 1; next++; }
    if (next >= (1 << width) - 1 && width < 12) width++;
    before = code;
  }
  return end;
}

/** Where a file keeps its pieces of 256 by 256 heights, row by row, or null when there is no such file, as at sea. */
async function openFile(layer, name) {
  const url = fileOf(layer, name);
  let b;
  // The store says 403 for a file that it doesn't have.
  try { b = await getBytes(url, { range: [0, 65_536] }); } catch (e) { if (/answered 40[34]/.test(e.message)) return null; throw e; }
  const at = b.readUInt32LE(4), tags = new Map();
  for (let i = 0, count = b.readUInt16LE(at); i < count; i++) { const k = at + 2 + i * 12, type = b.readUInt16LE(k + 2); tags.set(b.readUInt16LE(k), { count: b.readUInt32LE(k + 4), at: b.readUInt32LE(k + 8), value: type === 3 ? b.readUInt16LE(k + 8) : b.readUInt32LE(k + 8) }); }
  const is = (tag) => tags.get(tag)?.value, list = (tag) => Array.from({ length: tags.get(tag).count }, (_, i) => b.readUInt32LE(tags.get(tag).at + i * 4));
  if (b.readUInt16LE(0) !== 0x4949 || is(256) !== SIDE || is(257) !== SIDE || is(258) !== 32 || is(259) !== 5 || (is(317) ?? 1) !== 1 || is(322) !== PIECE || is(323) !== PIECE) throw new Error("Scotland's laser scan came back in another form.");
  return { url, across: Math.ceil(SIDE / PIECE), starts: list(324), sizes: list(325) };
}

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest. Only the pieces of each file that the grid needs are asked for. The grid is kept on disk, because unpacking it takes a minute or two. */
async function heights(layer, center, half) {
  const n = half * 2, file = join(cacheDir, `scotland-${createHash("sha256").update(JSON.stringify([layer, center, half])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const out = new Int16Array(n * n).fill(EMPTY), grid = await gridder(), kx = METERS * Math.cos((center[0] * Math.PI) / 180), STEP = 100, wide = Math.ceil(n / STEP) + 1;
  // The two grids are turned against each other by a degree or so, and hardly curved over 100 m, so only every 100 m is worked out in full.
  const knots = Array.from({ length: wide * wide }, (_, k) => grid(center[0] + (half - Math.floor(k / wide) * STEP - 0.5) / METERS, center[1] + ((k % wide) * STEP + 0.5 - half) / kx));
  // Which squares of 100 m need which row of pieces, so a row can be let go once it is used.
  const wanted = new Map(), PART = PIECE / 2;
  for (let j = 0; j + 1 < wide; j++) for (let i = 0; i + 1 < wide; i++) {
    const k = j * wide + i, four = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), [e0, e1, n0, n1] = [Math.min(...four.map((q) => q[0])), Math.max(...four.map((q) => q[0])), Math.min(...four.map((q) => q[1])), Math.max(...four.map((q) => q[1]))];
    for (let fe = Math.floor(e0 / FILE) * FILE; fe <= e1; fe += FILE) for (let fn = Math.floor(n0 / FILE) * FILE; fn <= n1; fn += FILE) {
      const r0 = Math.max(0, Math.floor((fn + FILE - n1) / PART)), r1 = Math.min(Math.ceil(FILE / PART) - 1, Math.floor((fn + FILE - n0) / PART)), c0 = Math.max(0, Math.floor((e0 - fe) / PART)), c1 = Math.min(Math.ceil(FILE / PART) - 1, Math.floor((e1 - fe) / PART));
      for (let r = r0; r <= r1; r++) { const key = `${fe} ${fn} ${r}`, w = wanted.get(key) ?? { fe, fn, r, c0, c1, blocks: [] }; w.c0 = Math.min(w.c0, c0); w.c1 = Math.max(w.c1, c1); w.blocks.push(k); wanted.set(key, w); }
    }
  }
  const files = new Map(), opened = (e, f) => { const name = quarterOf(e, f); if (!files.has(name)) files.set(name, openFile(layer, name)); return files.get(name); };
  const queue = [...wanted.values()];
  await Promise.all(Array.from({ length: 8 }, async () => {
    const raw = Buffer.alloc(PIECE * PIECE * 4);
    for (let job; (job = queue.pop()); ) {
      const { fe, fn, r, c0, c1, blocks } = job, tif = await opened(fe, fn);
      if (!tif) continue;
      const first = r * tif.across + c0, count = c1 - c0 + 1, from = tif.starts[first], ends = Array.from({ length: count }, (_, i) => tif.starts[first + i] + tif.sizes[first + i]), size = Math.max(...ends) - from;
      if (!(size > 0)) continue;
      const bytes = await getBytes(tif.url, { range: [from, size], tries: 6 }), row = new Int16Array(count * PIECE * PIECE).fill(EMPTY);
      for (let c = 0; c < count; c++) {
        const s = tif.starts[first + c] - from;
        if (!tif.sizes[first + c]) continue;
        unpack(bytes.subarray(s, s + tif.sizes[first + c]), raw);
        // The last pieces of a file reach past its edge, and are empty there.
        for (let y = 0; y < PIECE && r * PIECE + y < SIDE; y++) for (let x = 0; x < PIECE && (c0 + c) * PIECE + x < SIDE; x++) { const v = raw.readFloatLE((y * PIECE + x) * 4); if (v > -50 && v < 1400) row[(y * count + c) * PIECE + x] = Math.round(v * 10); }
      }
      for (const k of blocks) {
        const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), top = Math.floor(k / wide) * STEP, left = (k % wide) * STEP;
        for (let j = top; j < Math.min(n, top + STEP); j++) for (let i = left; i < Math.min(n, left + STEP); i++) {
          const u = (i - left) / STEP, v = (j - top) / STEP, on = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v;
          const x = Math.floor((on(0) - fe) * 2) - c0 * PIECE, y = Math.floor((fn + FILE - on(1)) * 2) - r * PIECE;
          if (x >= 0 && x < count * PIECE && y >= 0 && y < PIECE && row[y * count * PIECE + x] !== EMPTY) out[j * n + i] = row[y * count * PIECE + x];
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
const once = (layer, center, half) => { const key = `${layer} ${center} ${half}`; if (!kept.has(key)) kept.set(key, heights(layer, center, half)); return kept.get(key); };
export const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });

/** Reads the ground at any spot from a square meter grid around a center: the middle of nine spots 4 m apart, or undefined where the survey has nothing. */
export function groundAt({ up, n, half }, center) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return (lat, lon) => {
    const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
    for (let j = r - 4; j <= r + 4; j += 4) for (let i = c - 4; i <= c + 4; i += 4) if (i >= 0 && j >= 0 && i < n && j < n && up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : undefined;
  };
}

/** The bare ground, for `ground` in a city's file. */
export async function scotlandGround(box, say = () => {}) {
  say("Reading bare ground from Scotland's laser scan...");
  const { center, half } = around(box);
  return groundAt(await once("ground", center, half), center);
}

/** Heights in decimeters above the sea on a square meter grid around a center, for a script that shapes one landmark. `layer` is "ground" or "top". */
export const levels = (layer, center, half) => heights(layer, center, half);

/** What stands above the ground on a square meter grid around a center, in decimeters. */
export async function above(center, half) {
  const [ground, all] = await Promise.all([once("ground", center, half), once("top", center, half)]), up = new Int16Array(all.up.length).fill(EMPTY);
  for (let k = 0; k < up.length; k++) if (all.up[k] !== EMPTY && ground.up[k] !== EMPTY) up[k] = Math.max(0, all.up[k] - ground.up[k]);
  return { up, n: all.n, half };
}

/** Marks measured roofs that are drawn lower where their slopes would run into each other. Only Scotland asks for it so far: in Prague it would change a third of the steep roofs. */
export function lowered(buildings, fitted) {
  for (const b of buildings) if (b.official?.rise) b.official.lowered = true;
  return fitted;
}

/** Every roof's gutter, ridge and shape, for `roofs` in a city's file. The scan has no colors, so roofs keep the ones of the city's style. */
export async function scotlandRoofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from Scotland's laser scan...");
  return lowered(buildings, fitRoofs(buildings, { ...(await above(center, around(box).half)), center, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
}

/** How uneven a spot is: the middle one of how far each height nearby is from the mean of the two on either side of it, in decimeters. A slope of any steepness has none, and a crown of leaves has a lot. */
export function roughness(up, n, k) {
  const off = [];
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    const q = k + j * n + i, v = up[q];
    if (v === EMPTY) continue;
    for (const s of [1, n]) if (up[q - s] !== EMPTY && up[q + s] !== EMPTY) off.push(Math.abs(2 * v - up[q - s] - up[q + s]) / 2);
  }
  return off.length ? off.sort((a, b) => a - b)[off.length >> 1] : 0;
}

/** Trees at the tops of their crowns, for `trees.read` in a city's file. This survey keeps only the highest echo, so leaves are told from roofs by how uneven they are. The builder also leaves out any that stand on a building of the map. `most` trees stay, fewer of them farther from the center. */
export async function scotlandTrees(box, options) {
  const { center, half } = around(box);
  return treesIn(await above(center, half), center, options);
}
/** The same for any scan. `worth` says how much more a tree counts at a spot, such as in a town between large woods. `up` is what stands above the ground, in decimeters, on a square meter grid of `n` by `n` spots around `center`. */
export function treesIn({ up, n, half }, center, { most = 38000, rough = 3.5, worth = () => 1 } = {}) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180), tops = [];
  const roll = (k) => { const x = Math.sin((k % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
  for (let r = 4; r + 4 < n; r++) for (let c = 4; c + 4 < n; c++) {
    const k = r * n + c, v = up[k];
    if (v < 35 || v > 350) continue;
    let top = true;
    for (let j = -3; j <= 3 && top; j++) for (let i = -3; i <= 3; i++) { const o = up[k + j * n + i]; if (o > v || (o === v && (j < 0 || (!j && i < 0)))) { top = false; break; } }
    if (top && roughness(up, n, k) >= rough) tops.push(k);
  }
  // Only where each stands is kept, because the woods around a town can have many millions.
  const xOf = (k) => (k % n) + 0.5 - half, yOf = (k) => half - Math.floor(k / n) - 0.5, near = Float64Array.from(tops, (k) => (1.25 - Math.min(1, Math.hypot(xOf(k), yOf(k)) / half)) * worth(center[0] + yOf(k) / METERS, center[1] + xOf(k) / kx));
  let by = 4;
  while (by > 0.02 && near.reduce((s, v) => s + Math.min(1, by * v), 0) > most) by *= 0.95;
  return tops.filter((k, i) => roll(k) < Math.min(1, by * near[i])).map((k) => ({ lat: center[0] + yOf(k) / METERS, lon: center[1] + xOf(k) / kx, tall: Math.min(28, up[k] / 10), scanned: true }));
}
