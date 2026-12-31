// The laser scan, the bare ground and the aerial photo that Switzerland's survey office (swisstopo) shares for the whole country, free for any use with the source named.
// Any town there can use them: give its file in `cities/` a `box`, and take what is exported here, as `ch-zurich.mjs` does.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import proj4 from "proj4";
import sharp from "sharp";
import { CONE, ROUND } from "../engine/tree-shapes.mjs";
import { unLzw } from "./austria.mjs";
import { topsOf } from "./bavaria.mjs";
import { decksIn } from "./england.mjs";
import { METERS } from "./geo.mjs";
import { cacheDir, getBytes, getJson } from "./net.mjs";
import { EMPTY, fitRoofs, paintOf } from "./prague.mjs";

const OFFICE = "Federal Office of Topography swisstopo", TERMS = { license: "Free for any use, with the source named", notice: "©swisstopo" }, page = (name) => `https://www.swisstopo.admin.ch/en/height-model-${name}`;
export const SURFACE = { ...TERMS, name: `${OFFICE}, swissSURFACE3D Raster, edited by OpenCities`, url: page("swisssurface3d-raster") };
export const GROUND = { ...TERMS, name: `${OFFICE}, swissALTI3D, edited by OpenCities`, url: page("swissalti3d") };
export const PHOTO = { ...TERMS, name: `${OFFICE}, SWISSIMAGE 10 cm, edited by OpenCities`, url: "https://www.swisstopo.admin.ch/en/orthoimage-swissimage-10" };

// The country's own grid, LV95 (EPSG:2056): meters east and north, with Bern's old observatory at 2,600,000 and 1,200,000.
const GRID = proj4("WGS84", "+proj=somerc +lat_0=46.95240555555556 +lon_0=7.439583333333333 +k_0=1 +x_0=2600000 +y_0=1200000 +ellps=bessel +towgs84=674.374,15.056,405.346,0,0,0,0 +units=m");
/** Where a spot lies on the country's grid, as [east, north] in meters. */
export const toGrid = (lat, lon) => GRID.forward([lon, lat]);
/** The spot at [east, north] on the country's grid, as [lat, lon]. */
export const fromGrid = (east, north) => { const [lon, lat] = GRID.inverse([east, north]); return [lat, lon]; };

const LIST = "https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.", SIDE = 1000;
/** `cell` is the size of a pixel in each product's finest file, which its name ends with. */
const PRODUCTS = { top: { name: "swisssurface3d-raster", cell: "0.5" }, ground: { name: "swissalti3d", cell: "0.5" }, photo: { name: "swissimage-dop10", cell: "0.1" } };

/** The newest file for each square kilometer in an answer of the survey's list, by the square's southwest corner in kilometers, such as "2683-1247". */
export function newest(features, cell, before = Infinity) {
  const out = new Map();
  for (const { id, assets } of features) {
    const [, year, square] = /_(\d{4})_(\d{4}-\d{4})$/.exec(id) ?? [], file = Object.values(assets).find((a) => a.href.includes(`_${cell}_2056`) && a.href.endsWith(".tif"));
    if (file && Number(year) <= before && !(out.get(square)?.year >= Number(year))) out.set(square, { year: Number(year), url: file.href });
  }
  return out;
}
const lists = new Map();
/** The newest files of a product over [south, west, north, east], up to the year `before`. */
export function filesOver(kind, [s, w, n, e], before) {
  const { name, cell } = PRODUCTS[kind], first = `${LIST}${name}/items?bbox=${[w, s, e, n].map((v) => v.toFixed(4)).join(",")}&limit=100`, key = `${first} ${before}`;
  if (!lists.has(key)) lists.set(key, (async () => {
    const found = [];
    for (let url = first; url; ) { const got = await getJson(url); found.push(...got.features); url = got.links.find((l) => l.rel === "next")?.href; }
    return newest(found, cell, before);
  })());
  return lists.get(key);
}

const WIDE = { 1: 1, 2: 1, 3: 2, 4: 4, 7: 1, 12: 8 }, HEAD = 65_536;
/** Reads where each size of a picture keeps its pieces, from the start of one of these TIFF files. The largest comes first, and `cell` counts from it. */
export function sizesOf(b) {
  if (b.toString("latin1", 0, 2) !== "II" || b.readUInt16LE(2) !== 42) throw new Error("Switzerland's survey came back in another form.");
  const out = [];
  for (let at = b.readUInt32LE(4); at; ) {
    const count = b.readUInt16LE(at), tags = new Map();
    for (let i = 0; i < count; i++) {
      const p = at + 2 + i * 12, type = b.readUInt16LE(p + 2), many = b.readUInt32LE(p + 4), w = WIDE[type] ?? 1, from = w * many <= 4 ? p + 8 : b.readUInt32LE(p + 8);
      if (from + w * many > b.length) throw new Error("The start of a file from Switzerland's survey is longer than expected.");
      tags.set(b.readUInt16LE(p), type === 7 ? b.subarray(from, from + many) : Array.from({ length: many }, (_, k) => (w === 1 ? b[from + k] : w === 2 ? b.readUInt16LE(from + k * 2) : w === 4 ? b.readUInt32LE(from + k * 4) : b.readDoubleLE(from + k * 8))));
    }
    const wide = tags.get(256)[0];
    out.push({ wide, side: tags.get(322)?.[0], packing: tags.get(259)[0], split: tags.get(317)?.[0] ?? 1, starts: tags.get(324), bytes: tags.get(325), tables: tags.get(347), cell: out.length ? out[0].wide / wide : 1 });
    at = b.readUInt32LE(at + 2 + count * 12);
  }
  return out;
}

/** All pieces of one size of a file, in one go because they lie beside each other. */
async function piecesOf(url, pick) {
  const all = sizesOf(await getBytes(url, { range: [0, HEAD] })), size = pick(all), full = size.starts.filter((_, i) => size.bytes[i]), from = Math.min(...full), end = Math.max(...size.starts.map((v, i) => (size.bytes[i] ? v + size.bytes[i] : 0)));
  const b = await getBytes(url, { range: [from, end - from], tries: 6 });
  return { ...size, across: Math.ceil(size.wide / size.side), piece: (i) => (size.bytes[i] ? b.subarray(size.starts[i] - from, size.starts[i] - from + size.bytes[i]) : null) };
}

/** One square kilometer of heights in decimeters, 1,000 by 1,000 spots from its northwest corner. */
async function heightsIn(url) {
  const { wide, side, packing, split, across, piece } = await piecesOf(url, (all) => all.find((s) => s.wide === SIDE)), out = new Int16Array(SIDE * SIDE).fill(EMPTY);
  if (packing !== 5 || split !== 1 || wide !== SIDE) throw new Error("Switzerland's heights are packed in another way.");
  for (let i = 0; i < across * across; i++) {
    const got = piece(i);
    if (!got) continue;
    const raw = unLzw(got, side * side * 4), top = Math.floor(i / across) * side, left = (i % across) * side;
    for (let y = 0; y < side && top + y < SIDE; y++) for (let x = 0; x < side && left + x < SIDE; x++) { const v = raw.readFloatLE((y * side + x) * 4); if (v > 100 && v < 3270) out[(top + y) * SIDE + left + x] = Math.round(v * 10); }
  }
  return out;
}

/** One square kilometer of the photo, with pixels no larger than `most` meters where the file has them. */
async function photoIn(url, most) {
  const { wide, side, packing, across, tables, piece } = await piecesOf(url, (all) => all.filter((s) => SIDE / s.wide <= most).at(-1) ?? all[0]);
  if (packing !== 7 || !tables) throw new Error("Switzerland's photo is packed in another way.");
  const out = Buffer.alloc(wide * wide * 3);
  for (let i = 0; i < across * across; i++) {
    const got = piece(i);
    if (!got) continue;
    // The pieces are JPEGs that share their tables, which are kept once for the whole picture.
    const data = await sharp(Buffer.concat([tables.subarray(0, -2), got.subarray(2)])).toColourspace("srgb").removeAlpha().raw().toBuffer(), top = Math.floor(i / across) * side, left = (i % across) * side, w = Math.min(side, wide - left);
    for (let y = 0; y < side && top + y < wide; y++) data.copy(out, ((top + y) * wide + left) * 3, y * side * 3, (y * side + w) * 3);
  }
  return { rgb: out, wide };
}

/** Goes through a square picture of `n` by `n` spots, `cell` meters apart, one square kilometer of the survey at a time. `read` gets a square's file ready, and `on` gets what it made, the spot's number, and how far it lies east and south of the square's northwest corner, in meters. The two grids are turned against each other, but hardly curved over 100 m, so only every 100 m is worked out in full. */
async function overSquares(files, center, half, n, read, on) {
  const cell = (2 * half) / n, STEP = Math.max(1, Math.round(100 / cell)), wide = Math.ceil(n / STEP) + 1, kx = METERS * Math.cos((center[0] * Math.PI) / 180), wanted = new Map();
  const knots = Array.from({ length: wide * wide }, (_, k) => toGrid(center[0] + (half - (Math.floor(k / wide) * STEP + 0.5) * cell) / METERS, center[1] + (((k % wide) * STEP + 0.5) * cell - half) / kx));
  for (let j = 0; j + 1 < wide; j++) for (let i = 0; i + 1 < wide; i++) {
    const k = j * wide + i, four = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), [e, f] = [0, 1].map((a) => four.map((q) => Math.floor(q[a] / SIDE)));
    for (let x = Math.min(...e); x <= Math.max(...e); x++) for (let y = Math.min(...f); y <= Math.max(...f); y++) { const name = `${x}-${y}`; if (files.has(name)) (wanted.get(name) ?? wanted.set(name, []).get(name)).push(k); }
  }
  const queue = [...wanted];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job; (job = queue.pop()); ) {
      const [name, blocks] = job, [west, south] = name.split("-").map((v) => Number(v) * SIDE), north = south + SIDE, got = await read(files.get(name).url);
      for (const k of blocks) {
        const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), top = Math.floor(k / wide) * STEP, left = (k % wide) * STEP;
        for (let j = top; j < Math.min(n, top + STEP); j++) for (let i = left; i < Math.min(n, left + STEP); i++) {
          const u = (i - left) / STEP, v = (j - top) / STEP, at = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v, x = at(0) - west, y = north - at(1);
          if (x >= 0 && y >= 0 && x < SIDE && y < SIDE) on(got, j * n + i, x, y);
        }
      }
    }
  }));
}

const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });
/** The corners of a square around a center, a little wider, as [south, west, north, east]. */
const boxOf = ([lat, lon], half) => { const up = (half + 20) / METERS, side = up / Math.cos((lat * Math.PI) / 180); return [lat - up, lon - side, lat + up, lon + side]; };

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest, kept on disk. `top` is the highest thing the laser met, and `ground` has buildings, bridges and trees taken off. */
export async function heights(kind, center, half) {
  const n = half * 2, files = await filesOver(kind, boxOf(center, half)), file = join(cacheDir, `switzerland-${createHash("sha256").update(JSON.stringify([kind, center, half, [...files.values()].map((f) => f.url).sort()])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const up = new Int16Array(n * n).fill(EMPTY);
  await overSquares(files, center, half, n, heightsIn, (got, k, x, y) => { up[k] = got[Math.floor(y) * SIDE + Math.floor(x)]; });
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(up.buffer));
  return { up, n, half };
}
/** The last grids, because the ground, the roofs, the bridges and the trees are all read from the same ones. */
const kept = new Map();
const once = (...what) => { const key = JSON.stringify(what); if (!kept.has(key)) kept.set(key, heights(...what)); return kept.get(key); };

/** What stands above the ground on the same grid, in decimeters. Where either has nothing, this has nothing. */
export function above(center, half) {
  const key = JSON.stringify(["above", center, half]);
  if (!kept.has(key)) kept.set(key, Promise.all([once("top", center, half), once("ground", center, half)]).then(([{ up: top, n }, { up: ground }]) => {
    // In a loop, because a list as long as a large city's grid is too much for Int16Array.from.
    const up = new Int16Array(top.length);
    for (let k = 0; k < up.length; k++) up[k] = top[k] === EMPTY || ground[k] === EMPTY ? EMPTY : Math.max(0, top[k] - ground[k]);
    return { up, n, half };
  }));
  return kept.get(key);
}

/** The bare ground, as the middle of nearby spots, for `ground` in a city's file. Undefined past the country's border, where the world's heights stay. */
export async function swissGround(box, say = () => {}) {
  say("Reading bare ground from Switzerland's survey...");
  const { center, half } = around(box), { up, n } = await once("ground", center, half), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return (lat, lon) => {
    const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
    for (let j = r - 2; j <= r + 2; j += 2) for (let i = c - 2; i <= c + 2; i += 2) if (i >= 0 && j >= 0 && i < n && j < n && up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : undefined;
  };
}

/** Reads a spot of a square grid by meters east and north of its center: meters above the sea, or undefined where there is nothing. */
export const spotOf = ({ up, n, half }) => (x, y) => { const c = Math.floor(x + half), r = Math.floor(half - y), v = c < 0 || r < 0 || c >= n || r >= n ? EMPTY : up[r * n + c]; return v === EMPTY ? undefined : v / 10; };

/** Bare ground every meter around a spot, for `finer` in a city's file, such as a river between quay walls. */
export const swissFine = async (center, half) => spotOf(await heights("ground", center, Math.ceil(half)));

/** How high raised roads stand, for `bridges` in a city's file. The bare ground has the bridges taken off, and the scan has them. */
export async function swissBridges(box) {
  const { center, half } = around(box), [ground, top] = await Promise.all([once("ground", center, half), once("top", center, half)]), kx = METERS * Math.cos((center[0] * Math.PI) / 180), at = decksIn(ground, top, { half, low: 0 }), even = (v) => Math.round(v * 1e5) / 1e5;
  return Object.assign((lat, lon, expected) => at(even((lon - center[1]) * kx), even((lat - center[0]) * METERS), expected), { doubt: true });
}

/** The country's photo between two corners, [west, south, east, north], as a square picture. Each spot is the middle of the pixels around it. */
export async function swissPhoto([w, s, e, n], size, { before, cast = [1, 1, 1] } = {}) {
  const center = [(s + n) / 2, (w + e) / 2], half = ((n - s) * METERS) / 2, cell = (2 * half) / size, out = Buffer.alloc(size * size * 3, 128), files = await filesOver("photo", boxOf(center, half), before);
  await overSquares(files, center, half, size, (url) => photoIn(url, cell), ({ rgb, wide }, k, x, y) => {
    const m = wide / SIDE, q = cell / 4;
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (const [i, j] of [[-q, -q], [q, -q], [-q, q], [q, q]]) sum += rgb[(Math.min(wide - 1, Math.max(0, Math.floor((y + j) * m))) * wide + Math.min(wide - 1, Math.max(0, Math.floor((x + i) * m)))) * 3 + c];
      out[k * 3 + c] = Math.min(255, (sum / 4) * cast[c]);
    }
  });
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}
/** The photo on the same grid as the heights. */
export async function photoOver(center, half, options) {
  const n = half * 2, up = half / METERS, side = up / Math.cos((center[0] * Math.PI) / 180);
  return new Uint8Array(await sharp(await swissPhoto([center[1] - side, center[0] - up, center[1] + side, center[0] + up], n, options), { limitInputPixels: false }).removeAlpha().raw().toBuffer());
}

/** The country's photo of the year `before` or older for the ground, for `PHOTOS` in ground.mjs, and a satellite picture `space` for anything wider than 20 km, where thousands of the survey's files would shrink to nothing. */
export const swissPhotos = (space, options) => async ([w, s, e, n], size) => {
  if ((n - s) * METERS < 20_000) return swissPhoto([w, s, e, n], size, options);
  const layers = await Promise.all(space([w, s, e, n], size).map((url) => getBytes(url, { timeout: 90_000 })));
  return sharp({ create: { width: size, height: size, channels: 4, background: "#0000" } }).composite(layers.map((input) => ({ input }))).png({ compressionLevel: 1 }).toBuffer();
};

/** What a roof is made of, from its average color in the photo and whether it slopes. Clay tiles here are old and brown, close to gray in the photo: the slopes of Zurich's old town have a median of 3% more red than green and 10% more than blue, and gravel, tar and metal have about as much of each. So a slope that is only a little warm is brown clay, and a flat roof has to be much warmer. New tiles are red, and old copper is green. */
export function roofColor([r, g, b], sloped = true) {
  const light = (r + g + b) / 3, step = (list) => list[Math.min(list.length - 1, Math.max(0, Math.floor(((light - 95) / 80) * list.length)))];
  if (r > g * 1.13 && r > b * 1.3) return step(["#7c4c3a", "#8f5841", "#9d664c"]);
  if (r > g && r > b * (sloped ? 1.05 : 1.16)) return step(r > g * 1.07 ? ["#6f4f40", "#7f5b49", "#8d6852"] : ["#65534a", "#735e51", "#816a5a", "#8f7764"]);
  return paintOf([r, g, b]);
}
/** The color of one roof from its `spots` of [column, row, height in decimeters] on a photo `n` spots wide. The sunny half counts, and skylights and sheds don't make a clay roof gray. */
export function roofPaint(photo, n) {
  return (spots) => {
    const heights = spots.map((q) => q[2]).sort((a, b) => a - b), sloped = heights[Math.floor(heights.length * 0.9)] - heights[Math.floor(heights.length * 0.1)] > 12;
    const seen = spots.map(([c, r]) => { const k = (r * n + c) * 3; return [photo[k], photo[k + 1], photo[k + 2]]; }).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]), warm = seen.filter(([r, g, b]) => r > g && r > b * 1.06), sunny = sloped && warm.length > seen.length * 0.45 ? warm.slice(warm.length >> 1) : seen.slice(seen.length >> 1);
    return roofColor([0, 1, 2].map((k) => sunny.reduce((sum, q) => sum + q[k], 0) / sunny.length), sloped);
  };
}

/** Gives every building the roof that the scan measured, in the color of the photo, for `roofs` in a city's file. */
export async function swissRoofs(buildings, box, { center, drawn = [], say = () => {}, photo: options } = {}) {
  say("Reading roofs from Switzerland's laser scan and photo. The first time takes a few minutes...");
  const { half } = around(box);
  const grid = await above(center, half);
  return fitRoofs(buildings, { ...grid, center, drawn, say, paint: roofPaint(await photoOver(center, half, options), grid.n), whose: "scan", newer: true });
}

/** Every treetop that the scan saw and the summer photo shows green, with its real height, for `trees.read` in a city's file. `summer` and `winter` are years whose photo was taken with and without leaves: what is still green in winter is a conifer. At most `most` trees stay: the tallest in each square, and the squares grow until the trees fit, so woods are thinned and streets are not. The builder leaves out any on a roof or in the water. */
export async function swissTrees(box, { most = 110_000, summer, winter, say = () => {} } = {}) {
  const { center, half } = around(box), { up, n } = await above(center, half), high = new Float32Array(n * n), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  for (let k = 0; k < high.length; k++) high[k] = up[k] > 0 ? up[k] / 10 : 0;
  // The color of nine spots together, because a gray roof has single green ones.
  const colorIn = (photo) => (x, y) => { const c = [0, 0, 0]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (let q = 0; q < 3; q++) c[q] += photo[((y + j) * n + x + i) * 3 + q]; return c; };
  const leaves = colorIn(await photoOver(center, half, { before: summer })), green = (x, y) => { const [r, g, b] = leaves(x, y); return g > r * 1.03 && g > b * 1.03; };
  // Nothing here grows taller than 45 m. What does is the edge of a tower or a crane.
  let tops = topsOf(high, n, n, green);
  const found = tops.length;
  for (let side = 5; tops.length > most && side < 40; side += 0.5) { const best = new Map(); for (const t of tops) { const k = Math.floor(t[1] / side) * 1e5 + Math.floor(t[0] / side); if (!(best.get(k)?.[2] >= t[2])) best.set(k, t); } tops = [...best.values()]; }
  say(`The scan shows ${found} treetops, and ${tops.length} are kept.`);
  const bare = winter && colorIn(await photoOver(center, half, { before: winter })), evergreen = (x, y) => { if (!bare) return false; const [r, g, b] = bare(x, y); return g > r * 1.02 && g > b * 1.02; };
  return tops.map(([x, y, m]) => ({ lat: center[0] + (half - y - 0.5) / METERS, lon: center[1] + (x + 0.5 - half) / kx, tall: Math.round(m * 10) / 10, shape: evergreen(x, y) ? CONE : ROUND, scanned: true }));
}
