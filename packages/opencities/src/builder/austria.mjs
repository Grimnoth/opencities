// Austria's laser scan, which the survey office (BEV) shares for the whole country under CC BY 4.0, and Vienna's own summer photo.
import proj4 from "proj4";
import sharp from "sharp";
import { topsOf } from "./bavaria.mjs";
import { METERS } from "./geo.mjs";
import { getBytes } from "./net.mjs";
import { EMPTY, fitPhotoRoofs } from "./prague.mjs";

/** The part of Vienna that was checked, [south, west, north, east]. */
export const VIENNA = [48.12, 16.18, 48.33, 16.58];
const BEV = { license: "CC BY 4.0", url: "https://doi.org/10.48677/5848e256-511d-452b-a74d-db758917a1e9" };
/** Over Vienna the scan is from 2023, although the files are dated 2025. */
export const SURFACE = { ...BEV, name: "Bundesamt für Eich- und Vermessungswesen (BEV), ALS DSM 1 m, flown in 2023 over Vienna, edited by OpenCities" };
export const GROUND = { ...BEV, name: "Bundesamt für Eich- und Vermessungswesen (BEV), ALS DTM 1 m, flown in 2023 over Vienna, edited by OpenCities" };

// The files are squares of 50 km on Europe's equal area grid, named after their southwest corner.
const LAEA = proj4("WGS84", "+proj=laea +lat_0=52 +lon_0=10 +x_0=4321000 +y_0=3210000 +ellps=GRS80 +units=m"), SIDE = 50000;
const fileOf = (kind, x, y) => `https://data.bev.gv.at/download/ALS/${kind}/20250915/ALS_${kind}_CRS3035RES50000mN${Math.floor(y / SIDE) * SIDE}E${Math.floor(x / SIDE) * SIDE}.tif`;

/** Unpacks LZW, as TIFF files use it, to a known size. */
export function unLzw(from, size) {
  const out = Buffer.alloc(size), before = new Int16Array(4097).fill(-1), last = new Uint8Array(4097), long = new Uint16Array(4097);
  for (let i = 0; i < 256; i++) { last[i] = i; long[i] = 1; }
  let at = 0, p = 0, held = 0, bits = 0, wide = 9, next = 258, old = -1;
  const put = (code) => { const end = at + long[code]; for (let q = end - 1, c = code; c >= 0 && q >= at; q--, c = before[c]) if (q < size) out[q] = last[c]; at = end; };
  const firstOf = (code) => { while (before[code] >= 0) code = before[code]; return last[code]; };
  while (at < size) {
    while (bits < wide) { if (p >= from.length) return out; held = ((held << 8) | from[p++]) >>> 0; bits += 8; }
    const code = (held >>> (bits - wide)) & ((1 << wide) - 1);
    bits -= wide;
    held &= (1 << bits) - 1;
    if (code === 257) break;
    if (code === 256) { wide = 9; next = 258; old = -1; continue; }
    if (old >= 0 && next < 4096) { before[next] = old; last[next] = firstOf(code < next ? code : old); long[next] = long[old] + 1; next++; }
    put(code);
    old = code;
    if (next + 1 >= 1 << wide && wide < 12) wide++;
  }
  return out;
}

/** Puts numbers back together that were split into their four bytes and stored as differences (TIFF's predictor 3). */
export function unSplit(b, side) {
  const out = new Float32Array(side * side), row = side * 4, view = new DataView(new ArrayBuffer(4));
  for (let r = 0; r < side; r++) {
    const q = r * row;
    for (let i = 1; i < row; i++) b[q + i] = (b[q + i] + b[q + i - 1]) & 255;
    for (let i = 0; i < side; i++) { for (let k = 0; k < 4; k++) view.setUint8(k, b[q + k * side + i]); out[r * side + i] = view.getFloat32(0); }
  }
  return out;
}

const WIDE = { 1: 1, 2: 1, 3: 2, 4: 4, 12: 8, 16: 8 };
/** Opens one of the large files, and answers with a way to read its tiles. */
async function openFile(url) {
  const piece = (at, long) => getBytes(url, { range: [at, long], timeout: 90_000 }), head = await piece(0, 16);
  if (head.toString("latin1", 0, 2) !== "II" || head.readUInt16LE(2) !== 43) throw new Error("Austria's height model came back in another form.");
  const at = Number(head.readBigUInt64LE(8)), n = Number((await piece(at, 8)).readBigUInt64LE(0)), list = await piece(at + 8, n * 20), tags = {};
  for (let i = 0; i < n; i++) tags[list.readUInt16LE(i * 20)] = { kind: list.readUInt16LE(i * 20 + 2), count: Number(list.readBigUInt64LE(i * 20 + 4)), p: i * 20 + 12 };
  const values = async (tag) => {
    const { kind, count, p } = tags[tag] ?? { count: 0 }, w = WIDE[kind], b = w * count <= 8 ? list.subarray(p, p + 8) : await piece(Number(list.readBigUInt64LE(p)), w * count);
    return Array.from({ length: count }, (_, i) => (w === 2 ? b.readUInt16LE(i * 2) : w === 4 ? b.readUInt32LE(i * 4) : kind === 12 ? b.readDoubleLE(i * 8) : Number(b.readBigUInt64LE(i * 8))));
  };
  const [[width], [packing], [split], [side], starts, sizes, [cell], tie] = await Promise.all([256, 259, 317, 322, 324, 325, 33550, 33922].map(values));
  if (packing !== 5 || split !== 3 || cell !== 1) throw new Error("Austria's height model is packed in another way.");
  const row = Math.ceil(width / side);
  return { west: tie[3], north: tie[4], side, row, tile: async (i) => (sizes[i] ? unSplit(unLzw(await piece(starts[i], sizes[i]), side * side * 4), side) : null) };
}

const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) });

/** Heights above the sea on a square grid of 1 m around the center, in decimeters, row by row from the northwest. `kind` is DSM for roofs and treetops, or DTM for the bare ground. */
export async function heights(kind, [lat0, lon0], half) {
  const n = half * 2, out = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((lat0 * Math.PI) / 180), STEP = 40, wide = Math.ceil(n / STEP) + 1, spots = new Float64Array(wide * wide * 2);
  // Turning every spot onto the other grid by itself would be slow. Between spots 40 m apart, a straight line is off by less than a millimeter.
  for (let r = 0; r < wide; r++) for (let c = 0; c < wide; c++) spots.set(LAEA.forward([lon0 + (c * STEP - half) / kx, lat0 + (half - r * STEP) / METERS]), (r * wide + c) * 2);
  const files = new Map(), wanted = new Map();
  const place = (c, r) => { const x = c / STEP, y = r / STEP, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, k = (j * wide + i) * 2, d = wide * 2; return [0, 1].map((q) => (spots[k + q] * (1 - a) + spots[k + 2 + q] * a) * (1 - b) + (spots[k + d + q] * (1 - a) + spots[k + d + 2 + q] * a) * b); };
  // The map is filled in squares, each from the few tiles under it, so the tiles needn't all be held at once.
  const PART = 256, jobs = [];
  for (let top = 0; top < n; top += PART) for (let left = 0; left < n; left += PART) jobs.push([top, left]);
  const tileAt = (x, y) => {
    const url = fileOf(kind, x, y);
    if (!files.has(url)) files.set(url, openFile(url));
    return files.get(url).then((f) => { const i = Math.floor((f.north - y) / f.side) * f.row + Math.floor((x - f.west) / f.side), key = `${url} ${i}`; if (!wanted.has(key)) { wanted.set(key, f.tile(i)); if (wanted.size > 160) wanted.delete(wanted.keys().next().value); } return wanted.get(key).then((up) => ({ f, i, up })); });
  };
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job; (job = jobs.shift()); ) {
      const [top, left] = job, bottom = Math.min(n, top + PART), right = Math.min(n, left + PART), near = new Map();
      for (let r = top; r <= bottom; r += 64) for (let c = left; c <= right; c += 64) { const got = await tileAt(...place(Math.min(c, right - 1) + 0.5, Math.min(r, bottom - 1) + 0.5)); near.set(`${got.f.west} ${got.f.north} ${got.i}`, got); }
      const tiles = [...near.values()].map(({ f, i, up }) => ({ up, side: f.side, west: f.west + (i % f.row) * f.side, north: f.north - Math.floor(i / f.row) * f.side }));
      let t = tiles[0];
      for (let r = top; r < bottom; r++) for (let c = left; c < right; c++) {
        const [x, y] = place(c + 0.5, r + 0.5), on = (q) => x >= q.west && x < q.west + q.side && y <= q.north && y > q.north - q.side;
        if (!on(t)) t = tiles.find(on) ?? t;
        if (!on(t) || !t.up) continue;
        const v = t.up[Math.floor(t.north - y) * t.side + Math.floor(x - t.west)];
        if (v > 50 && v < 3000) out[r * n + c] = Math.round(v * 10);
      }
    }
  }));
  return { up: out, n, half };
}

/** The bare ground, as the middle of nearby spots. */
export async function austriaGround(box, say = () => {}) {
  say("Reading bare ground from Austria's laser scan...");
  const { center: [lat0, lon0], half } = around(box), kx = METERS * Math.cos((lat0 * Math.PI) / 180), { up, n, half: reach } = await heights("DTM", [lat0, lon0], half + 40);
  return (lat, lon) => {
    const c = Math.floor((lon - lon0) * kx + reach), r = Math.floor(reach - (lat - lat0) * METERS), seen = [];
    for (let j = Math.max(0, r - 2); j <= Math.min(n - 1, r + 2); j += 2) for (let i = Math.max(0, c - 2); i <= Math.min(n - 1, c + 2); i += 2) if (up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : undefined;
  };
}

/** How far roofs and treetops stand above the ground, on a grid of 1 m in decimeters. */
export async function standing(center, half) {
  const [top, floor] = [await heights("DSM", center, half), await heights("DTM", center, half)];
  for (let k = 0; k < top.up.length; k++) top.up[k] = top.up[k] === EMPTY || floor.up[k] === EMPTY ? EMPTY : top.up[k] - floor.up[k];
  return top;
}

const TILE = 256, WORLD = 2 * Math.PI * 6378137;
const across = (lon) => (lon + 180) / 360, down = (lat) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
// The photo is a little green: gray roofs and paving read 7 to 9% more green than red. Without this, they pass for old copper.
const CAST = [1.09, 1, 1.08];
const MAPS = "https://mapsneu.wien.gv.at/wmts/lb/farbe/google3857";
/** Vienna's photo between two corners, [west, south, east, north], put together from the city's own tiles. Only the city itself has one. */
export async function viennaPhoto([w, s, e, n], size) {
  const finest = (WORLD * Math.cos((s * Math.PI) / 180)) / TILE / (((n - s) * METERS) / size), z = Math.min(19, Math.max(8, Math.ceil(Math.log2(finest) - 0.2))), all = 2 ** z;
  const [x0, x1, y0, y1] = [across(w), across(e), down(n), down(s)].map((v) => v * all * TILE), [a, b, c, d] = [x0, x1, y0, y1].map((v) => Math.floor(v / TILE)), wide = (b - a + 1) * TILE, tall = (d - c + 1) * TILE, sheet = Buffer.alloc(wide * tall * 3, 128), jobs = [];
  for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) jobs.push([x, y]);
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job; (job = jobs.pop()); ) {
      const [x, y] = job, got = await getBytes(`${MAPS}/${z}/${y}/${x}.jpeg`, { timeout: 60_000 }).catch((err) => { if (/answered 404/.test(err.message)) return null; throw err; });
      if (!got) continue;
      const data = await sharp(got).removeAlpha().toColourspace("srgb").raw().toBuffer();
      for (let r = 0; r < TILE; r++) data.copy(sheet, (((y - c) * TILE + r) * wide + (x - a) * TILE) * 3, r * TILE * 3, (r + 1) * TILE * 3);
    }
  }));
  const left = Math.round(x0 - a * TILE), top = Math.round(y0 - c * TILE), width = Math.max(1, Math.round(x1 - x0)), height = Math.max(1, Math.round(y1 - y0));
  return sharp(sheet, { raw: { width: wide, height: tall, channels: 3 } }).extract({ left, top, width: Math.min(width, wide - left), height: Math.min(height, tall - top) }).resize(size, size, { fit: "fill" }).linear(CAST, [0, 0, 0]).png({ compressionLevel: 1 }).toBuffer();
}
const CITY = { license: "CC BY 4.0", url: "https://data.wien.gv.at" };
export const VIENNA_PHOTO = { area: VIENNA, read: viennaPhoto, source: { ...CITY, name: "Datenquelle: Stadt Wien – data.wien.gv.at, Orthofoto 2025, edited by OpenCities" } };

/** The photo on the same grid of 1 m. */
async function photoOver([lat0, lon0], half) {
  const n = half * 2, out = new Uint8Array(n * n * 3), kx = METERS * Math.cos((lat0 * Math.PI) / 180), PART = 1024;
  for (let top = 0; top < n; top += PART) for (let left = 0; left < n; left += PART) {
    const x = left - half, y = half - top, data = await sharp(await viennaPhoto([lon0 + x / kx, lat0 + (y - PART) / METERS, lon0 + (x + PART) / kx, lat0 + y / METERS], PART)).removeAlpha().raw().toBuffer();
    for (let r = 0; r < Math.min(PART, n - top); r++) out.set(data.subarray(r * PART * 3, (r * PART + Math.min(PART, n - left)) * 3), ((top + r) * n + left) * 3);
  }
  return out;
}

/** Gives every building in Vienna the roof that the scan measured, in the color of the photo. */
export async function viennaRoofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from Austria's laser scan and Vienna's photo. The first time takes a few minutes...");
  const { half } = around(box), { up, n } = await standing(center, half), photo = await photoOver(center, half);
  return fitPhotoRoofs(buildings, { up, n, half, photo }, { center, drawn, say, whose: "scan", newer: true });
}

/** How many trees a map can hold. Woods are thinned to it evenly, so the parks at the map's edge don't end up bare. */
const MOST_TREES = 110_000;
/** Every treetop that the scan saw and the summer photo shows green, with its real height. The builder leaves out any on a roof or in the water. */
export async function viennaTrees(box, say = () => {}) {
  const { center: [lat0, lon0], half } = around(box), { up, n } = await standing([lat0, lon0], half), photo = await photoOver([lat0, lon0], half), kx = METERS * Math.cos((lat0 * Math.PI) / 180);
  const high = new Float32Array(n * n);
  for (let k = 0; k < high.length; k++) high[k] = up[k] > 0 ? up[k] / 10 : 0;
  // The color of nine spots together, because a gray roof has single green ones.
  const green = (x, y) => { const c = [0, 0, 0]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (let q = 0; q < 3; q++) c[q] += photo[((y + j) * n + x + i) * 3 + q]; return c[1] > c[0] * 0.945 && c[1] > c[2] * 0.98; };
  // Nothing here grows taller than 36 m. What does is the edge of a building or a crane.
  let tops = topsOf(high, n, n, green).filter((t) => t[2] <= 36);
  const found = tops.length;
  // The tallest in each square stay, and the squares grow until the trees fit.
  for (let side = 6; tops.length > MOST_TREES && side < 40; side++) { const best = new Map(); for (const t of tops) { const k = Math.floor(t[1] / side) * 1e5 + Math.floor(t[0] / side); if (!(best.get(k)?.[2] >= t[2])) best.set(k, t); } tops = [...best.values()]; }
  say(`The scan shows ${found} treetops, and ${tops.length} are kept.`);
  return tops.map(([x, y, m]) => ({ lat: lat0 + (half - y - 0.5) / METERS, lon: lon0 + (x + 0.5 - half) / kx, tall: Math.round(m * 10) / 10, scanned: true }));
}
