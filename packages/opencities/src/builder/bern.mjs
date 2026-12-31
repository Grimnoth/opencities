// Bern from the survey office's open data (swisstopo): bare ground, roofs and treetops from a laser scan, and aerial photos, in squares of 1 km. Free for any use, with the source named.
import proj4 from "proj4";
import sharp from "sharp";
import { unLzw } from "./austria.mjs";
import { topsOf } from "./bavaria.mjs";
import { METERS } from "./geo.mjs";
import { getBytes, getJson, RECENT } from "./net.mjs";
import { EMPTY, fitRoofs } from "./prague.mjs";
import { CONE, ROUND } from "../engine/tree-shapes.mjs";

/** The part around Bern that was checked, [south, west, north, east]. */
export const BERN = [46.89, 7.35, 47.04, 7.56];
/** Whom to credit, in the words that the office asks for. Each product has its own page, because `npm run tree-shapes` finds a credit by its address. */
const credit = (product, page) => ({ license: "Free for any use, with the source named", url: `https://www.swisstopo.admin.ch/en/${page}`, name: `Bundesamt für Landestopografie swisstopo, ${product}, edited by OpenCities` });
export const SURFACE = credit("swissSURFACE3D Raster, flown in 2023 over Bern", "height-model-swisssurface3d-raster");
export const GROUND = credit("swissALTI3D", "height-model-swissalti3d");

// The national grid LV95.
const LV95 = proj4("WGS84", "+proj=somerc +lat_0=46.95240555555556 +lon_0=7.439583333333333 +k_0=1 +x_0=2600000 +y_0=1200000 +ellps=bessel +towgs84=674.374,15.056,405.346,0,0,0,0 +units=m"), SIDE = 1000;
const LIST = "https://data.geo.admin.ch/api/stac/v1/collections";
/** The two products, how fine the file is that is read, and which of its smaller pictures: 1 m for roofs, 2 m for the ground. */
const KINDS = { roofs: { id: "ch.swisstopo.swisssurface3d-raster", fine: "0.5", cell: 1 }, ground: { id: "ch.swisstopo.swissalti3d", fine: "2", cell: 2 } };

const lists = new Map();
/** The newest file of each square of 1 km, by the kilometers of its southwest corner. */
function filesOf(kind, [s, w, n, e]) {
  const { id, fine } = KINDS[kind], key = `${kind} ${s} ${w} ${n} ${e}`;
  if (!lists.has(key)) lists.set(key, (async () => {
    const out = new Map();
    for (let url = `${LIST}/${id}/items?bbox=${[w, s, e, n].map((v) => v.toFixed(5)).join(",")}&limit=100`; url; ) {
      const { features, links } = await getJson(url, { maxAge: RECENT });
      for (const f of features) {
        const [, year, square] = /_(\d{4})_(\d{4}-\d{4})$/.exec(f.id) ?? [], file = Object.values(f.assets).find((a) => a.href.includes(`_${fine}_2056`) && a.href.endsWith(".tif"));
        if (file && !(out.get(square)?.year >= year)) out.set(square, { year, href: file.href });
      }
      url = links.find((l) => l.rel === "next")?.href;
    }
    return out;
  })());
  return lists.get(key);
}

/** Part of a file. A piece that a broken connection cut short is asked for again, and never kept. */
export const piece = (href, from, many, timeout) => getBytes(href, { range: [from, many], timeout, whole: (b) => b.length === many });
/** A JPEG ends with these two bytes, so one that was cut short doesn't. */
export const wholeJpeg = (b) => b.length > 2 && b.readUInt16BE(b.length - 2) === 0xffd9;

/** Reads one square at the wanted cell size, in decimeters above the sea, row by row from the northwest. Its files are TIFFs packed with LZW, with smaller copies inside. */
async function squareOf(href, cell) {
  const head = await piece(href, 0, 16384, 60_000);
  if (head.toString("latin1", 0, 2) !== "II" || head.readUInt16LE(2) !== 42) throw new Error("The survey office's height file came back in another form.");
  for (let at = head.readUInt32LE(4); at && at < head.length; ) {
    const count = head.readUInt16LE(at), tags = {};
    for (let i = 0; i < count; i++) { const p = at + 2 + i * 12; tags[head.readUInt16LE(p)] = { short: head.readUInt16LE(p + 2) === 3, many: head.readUInt32LE(p + 4), p: p + 8 }; }
    const values = (t) => { const { short, many, p } = tags[t], wide = short ? 2 : 4, from = many * wide <= 4 ? p : head.readUInt32LE(p); return Array.from({ length: many }, (_, i) => (short ? head.readUInt16LE(from + i * 2) : head.readUInt32LE(from + i * 4))); };
    const [width] = values(256);
    if (width !== SIDE / cell) { at = head.readUInt32LE(at + 2 + count * 12); continue; }
    const [[packing], [tile], starts, sizes] = [259, 322, 324, 325].map(values), first = Math.min(...starts), body = await piece(href, first, Math.max(...starts.map((v, i) => v + sizes[i])) - first, 120_000);
    if (packing !== 5 || (tags[317] && values(317)[0] !== 1)) throw new Error("The survey office's height file is packed in another way.");
    const up = new Int16Array(width * width).fill(EMPTY), row = Math.ceil(width / tile);
    starts.forEach((v, i) => {
      if (!sizes[i]) return;
      const b = unLzw(body.subarray(v - first, v - first + sizes[i]), tile * tile * 4), x0 = (i % row) * tile, y0 = Math.floor(i / row) * tile;
      for (let y = 0; y < tile && y0 + y < width; y++) for (let x = 0; x < tile && x0 + x < width; x++) { const m = b.readFloatLE((y * tile + x) * 4); if (m > 100 && m < 3200) up[(y0 + y) * width + x0 + x] = Math.round(m * 10); }
    });
    return { up, width };
  }
  throw new Error("The survey office's height file has no copy at the size we need.");
}

const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) });

/** Heights above the sea on a square grid of 1 m around the center, in decimeters, row by row from the northwest. */
export async function heights(kind, [lat0, lon0], half) {
  const { cell } = KINDS[kind], n = half * 2, out = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((lat0 * Math.PI) / 180), STEP = 40, wide = Math.ceil(n / STEP) + 1, spots = new Float64Array(wide * wide * 2);
  // Between spots 40 m apart, a straight line onto the other grid is off by less than a millimeter.
  for (let r = 0; r < wide; r++) for (let c = 0; c < wide; c++) spots.set(LV95.forward([lon0 + (c * STEP - half) / kx, lat0 + (half - r * STEP) / METERS]), (r * wide + c) * 2);
  const files = await filesOf(kind, [lat0 - half / METERS - 0.01, lon0 - half / kx - 0.01, lat0 + half / METERS + 0.01, lon0 + half / kx + 0.01]), jobs = [];
  for (const [square, { href }] of files) {
    const [e, m] = square.split("-").map((v) => Number(v) * SIDE), cs = [], rs = [];
    // The two grids are turned against each other by less than a degree, so 25 m more on each side is enough.
    for (const [x, y] of [[0, 0], [SIDE, 0], [0, SIDE], [SIDE, SIDE]]) { const [lon, lat] = LV95.inverse([e + x, m + y]); cs.push((lon - lon0) * kx + half); rs.push(half - (lat - lat0) * METERS); }
    const box = [Math.max(0, Math.floor(Math.min(...cs)) - 25), Math.max(0, Math.floor(Math.min(...rs)) - 25), Math.min(n, Math.ceil(Math.max(...cs)) + 25), Math.min(n, Math.ceil(Math.max(...rs)) + 25)];
    if (box[0] < box[2] && box[1] < box[3]) jobs.push({ href, west: e, north: m + SIDE, box });
  }
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job; (job = jobs.shift()); ) {
      const { href, west, north, box: [c0, r0, c1, r1] } = job, { up, width } = await squareOf(href, cell);
      for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
        const x = (c + 0.5) / STEP, y = (r + 0.5) / STEP, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, k = (j * wide + i) * 2, d = wide * 2;
        const at = (q) => (spots[k + q] * (1 - a) + spots[k + 2 + q] * a) * (1 - b) + (spots[k + d + q] * (1 - a) + spots[k + d + 2 + q] * a) * b;
        const col = Math.floor((at(0) - west) / cell), line = Math.floor((north - at(1)) / cell);
        if (col >= 0 && line >= 0 && col < width && line < width) out[r * n + c] = up[line * width + col];
      }
    }
  }));
  return { up: out, n, half };
}

/** The bare ground, as the middle of nearby spots. */
export async function swissGround(box, say = () => {}) {
  say("Reading bare ground from the survey office's laser scan...");
  const { center: [lat0, lon0], half } = around(box), kx = METERS * Math.cos((lat0 * Math.PI) / 180), { up, n, half: reach } = await heights("ground", [lat0, lon0], half + 40);
  return (lat, lon) => {
    const c = Math.floor((lon - lon0) * kx + reach), r = Math.floor(reach - (lat - lat0) * METERS), seen = [];
    for (let j = Math.max(0, r - 2); j <= Math.min(n - 1, r + 2); j += 2) for (let i = Math.max(0, c - 2); i <= Math.min(n - 1, c + 2); i += 2) if (up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : undefined;
  };
}

/** How far roofs and treetops stand above the ground, on a grid of 1 m in decimeters. */
export async function standing(center, half) {
  const top = await heights("roofs", center, half), floor = await heights("ground", center, half);
  for (let k = 0; k < top.up.length; k++) top.up[k] = top.up[k] === EMPTY || floor.up[k] === EMPTY ? EMPTY : top.up[k] - floor.up[k];
  return top;
}

const TILE = 256, WORLD = 2 * Math.PI * 6378137, MAPS = "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857";
const across = (lon) => (lon + 180) / 360, down = (lat) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
/** The aerial photo between two corners, [west, south, east, north], put together from the office's own tiles. */
export async function swissPhoto([w, s, e, n], size) {
  const finest = (WORLD * Math.cos((s * Math.PI) / 180)) / TILE / (((n - s) * METERS) / size), z = Math.min(20, Math.max(8, Math.ceil(Math.log2(finest) - 0.2))), all = 2 ** z;
  const [x0, x1, y0, y1] = [across(w), across(e), down(n), down(s)].map((v) => v * all * TILE), [a, b, c, d] = [x0, x1, y0, y1].map((v) => Math.floor(v / TILE)), wide = (b - a + 1) * TILE, tall = (d - c + 1) * TILE, sheet = Buffer.alloc(wide * tall * 3, 128), jobs = [];
  for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) jobs.push([x, y]);
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job; (job = jobs.pop()); ) {
      const [x, y] = job, data = await sharp(await getBytes(`${MAPS}/${z}/${x}/${y}.jpeg`, { timeout: 60_000, whole: wholeJpeg })).removeAlpha().toColourspace("srgb").raw().toBuffer();
      for (let r = 0; r < TILE; r++) data.copy(sheet, (((y - c) * TILE + r) * wide + (x - a) * TILE) * 3, r * TILE * 3, (r + 1) * TILE * 3);
    }
  }));
  const left = Math.round(x0 - a * TILE), top = Math.round(y0 - c * TILE), width = Math.max(1, Math.round(x1 - x0)), height = Math.max(1, Math.round(y1 - y0));
  return sharp(sheet, { raw: { width: wide, height: tall, channels: 3 } }).extract({ left, top, width: Math.min(width, wide - left), height: Math.min(height, tall - top) }).resize(size, size, { fit: "fill" }).png({ compressionLevel: 1 }).toBuffer();
}
export const BERN_PHOTO = { country: "ch", area: BERN, read: swissPhoto, source: credit("SWISSIMAGE 10 cm", "orthoimage-swissimage-10") };

/** The photo on the same grid of 1 m. */
async function photoOver([lat0, lon0], half) {
  const n = half * 2, out = new Uint8Array(n * n * 3), kx = METERS * Math.cos((lat0 * Math.PI) / 180), PART = 1024;
  for (let top = 0; top < n; top += PART) for (let left = 0; left < n; left += PART) {
    const x = left - half, y = half - top, data = await sharp(await swissPhoto([lon0 + x / kx, lat0 + (y - PART) / METERS, lon0 + (x + PART) / kx, lat0 + y / METERS], PART)).removeAlpha().raw().toBuffer();
    for (let r = 0; r < Math.min(PART, n - top); r++) out.set(data.subarray(r * PART * 3, (r * PART + Math.min(PART, n - left)) * 3), ((top + r) * n + left) * 3);
  }
  return out;
}

/** What a roof is made of, from its color in the photo. Clay here is weathered brown and only a little redder than it is green, so what passes for slate elsewhere is a tiled roof. */
export function paintOf([r, g, b]) {
  const light = (r + g + b) / 3, step = (list, low, high) => list[Math.min(list.length - 1, Math.max(0, Math.floor(((light - low) / (high - low)) * list.length)))];
  if (g > r * 1.05 && g > b * 1.01) return b > r * 0.98 ? step(["#6f9484", "#86aa98"], 90, 170) : step(["#6c7258", "#7f8568"], 80, 150);
  if (r > g * 1.2 && r > b * 1.32) return step(["#6d4433", "#7f4f3b", "#8f5b44"], 80, 160);
  if (r > g * 1.055 && r > b * 1.08) return step(["#57463d", "#66524a", "#745d51", "#80685a"], 75, 160);
  return step(["#565a5e", "#6e7174", "#878989", "#a5a5a2"], 60, 190);
}

/** Gives every building the roof that the scan measured, in the color of the photo. */
export async function swissRoofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from the survey office's laser scan and photo. The first time takes a few minutes...");
  const { half } = around(box), { up, n } = await standing(center, half), photo = await photoOver(center, half);
  // The sunny half of a roof has its real color.
  const paint = (spots) => { const seen = spots.map(([c, r]) => { const k = (r * n + c) * 3; return [photo[k], photo[k + 1], photo[k + 2]]; }).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]), sunny = seen.slice(seen.length >> 1); return paintOf([0, 1, 2].map((k) => sunny.reduce((s, q) => s + q[k], 0) / sunny.length)); };
  return fitRoofs(buildings, { up, n, half, center, drawn, say, paint, whose: "scan", newer: true });
}

/** Every treetop that the scan saw and the photo shows green, with its real height. The builder leaves out any on a roof or in the water. */
export const swissTrees = (most) => async (box, say = () => {}) => {
  const { center: [lat0, lon0], half } = around(box), { up, n } = await standing([lat0, lon0], half), photo = await photoOver([lat0, lon0], half), kx = METERS * Math.cos((lat0 * Math.PI) / 180);
  const high = new Float32Array(n * n);
  for (let k = 0; k < high.length; k++) high[k] = up[k] > 0 ? up[k] / 10 : 0;
  // The color of nine spots together, because a gray roof has single green ones.
  const green = (x, y) => { const c = [0, 0, 0]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (let q = 0; q < 3; q++) c[q] += photo[((y + j) * n + x + i) * 3 + q]; return c[1] > c[0] * 0.98 && c[1] > c[2] * 1.02; };
  // The photo was taken in spring, when firs and pines are dark green and leafy trees are bare or pale.
  const dark = (x, y) => { let sum = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (let q = 0; q < 3; q++) sum += photo[((y + j) * n + x + i) * 3 + q]; return sum / 27; };
  let tops = topsOf(high, n, n, green).filter((t) => t[2] <= 45);
  const found = tops.length;
  // The tallest in each square stay, and the squares grow until the trees fit.
  for (let side = 5; tops.length > most && side < 40; side++) { const best = new Map(); for (const t of tops) { const k = Math.floor(t[1] / side) * 1e5 + Math.floor(t[0] / side); if (!(best.get(k)?.[2] >= t[2])) best.set(k, t); } tops = [...best.values()]; }
  say(`The scan shows ${found} treetops, and ${tops.length} are kept.`);
  return tops.map(([x, y, m]) => ({ lat: lat0 + (half - y - 0.5) / METERS, lon: lon0 + (x + 0.5 - half) / kx, tall: Math.round(m * 10) / 10, scanned: true, shape: m > 14 && dark(x, y) < 90 ? CONE : ROUND }));
};
