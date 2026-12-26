// Dublin's laser scan and aerial photo of March 26, 2015, which New York University shares under CC BY 4.0. They cover the center, about 2 km across, with over 300 points per square meter.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import sharp from "sharp";
import { METERS } from "./geo.mjs";
import { AGENT, cacheDir, getBytes } from "./net.mjs";

/** Around the city center, [south, west, north, east]. */
export const DUBLIN = [53.325, -6.3, 53.365, -6.225];
const RECORD = "https://ultraviolet.library.nyu.edu/api/records/aqjnq-6c976/files", SIDE = 500, EMPTY = -32768;
/** The number of each piece in NYU's archive. Pieces are 500 m on a side and named by their southwest corner. */
const PIECES = { "315500_234500": 38586, "314000_233500": 38587, "314000_234000": 38588, "314500_233000": 38589, "314500_233500": 38590, "314500_234000": 38591, "314500_234500": 38592, "315000_233000": 38593, "315000_233500": 38594, "315000_234000": 38595, "315000_234500": 38596, "315000_235000": 38597, "315500_232500": 38598, "315500_233000": 38599, "315500_233500": 38600, "315500_234000": 38601, "315500_235000": 38602, "316000_232500": 38603, "316000_233000": 38604, "316000_233500": 38605, "316000_234000": 38606, "316000_234500": 38607, "316000_235000": 38608, "316000_235500": 38609, "316500_232500": 38610, "316500_233000": 38611, "316500_233500": 38612, "316500_234000": 38613, "316500_234500": 38614, "316500_235000": 38615, "317000_232500": 38617, "317000_233000": 38618, "317000_233500": 38619, "317000_234000": 38620, "317000_234500": 38621 };

const A = 6377340.189, B = 6356034.447, E2 = 1 - (B * B) / (A * A), RAD = Math.PI / 180;
/** From latitude and longitude to meters east and north on the Irish Grid (TM75, EPSG:29903), by the published shift between the two (EPSG:1641). */
export function irishGrid(lat, lon) {
  const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), p0 = lat * RAD, l0 = lon * RAD, n0 = a / Math.sqrt(1 - e2 * Math.sin(p0) ** 2);
  const X = n0 * Math.cos(p0) * Math.cos(l0) - 482.5, Y = n0 * Math.cos(p0) * Math.sin(l0) + 130.6, Z = n0 * (1 - e2) * Math.sin(p0) - 564.6;
  const s = 1 - 8.15e-6, sec = RAD / 3600, rx = 1.042 * sec, ry = 0.214 * sec, rz = 0.631 * sec;
  const x = s * (X - rz * Y + ry * Z), y = s * (rz * X + Y - rx * Z), z = s * (-ry * X + rx * Y + Z), q = Math.hypot(x, y), l = Math.atan2(y, x);
  let p = Math.atan2(z, q * (1 - E2));
  for (let i = 0; i < 6; i++) p = Math.atan2(z + E2 * (A / Math.sqrt(1 - E2 * Math.sin(p) ** 2)) * Math.sin(p), q);
  const k = 1.000035, from = 53.5 * RAD, si = Math.sin(p), co = Math.cos(p), t = Math.tan(p) ** 2, w = l + 8 * RAD, m = (A - B) / (A + B), nu = (A * k) / Math.sqrt(1 - E2 * si * si), rho = (A * k * (1 - E2)) / (1 - E2 * si * si) ** 1.5, h = nu / rho - 1;
  const arc = B * k * ((1 + m + 1.25 * m ** 2 + 1.25 * m ** 3) * (p - from) - (3 * m + 3 * m ** 2 + 2.625 * m ** 3) * Math.sin(p - from) * Math.cos(p + from) + 1.875 * (m ** 2 + m ** 3) * Math.sin(2 * (p - from)) * Math.cos(2 * (p + from)) - (35 / 24) * m ** 3 * Math.sin(3 * (p - from)) * Math.cos(3 * (p + from)));
  return [200000 + nu * co * w + (nu / 6) * co ** 3 * (nu / rho - t) * w ** 3 + (nu / 120) * co ** 5 * (5 - 18 * t + t * t) * w ** 5, 250000 + arc + (nu / 2) * si * co * w ** 2 + (nu / 24) * si * co ** 3 * (5 - t + 9 * h) * w ** 4];
}

/** From that grid back to latitude and longitude, by stepping closer until it fits. */
export function fromIrishGrid(east, north) {
  let lat = 53.35, lon = -6.26;
  for (let i = 0; i < 6; i++) { const [e, n] = irishGrid(lat, lon); lat += (north - n) / METERS; lon += (east - e) / (METERS * Math.cos(lat * RAD)); }
  return [lat, lon];
}

/** Names of the pieces that touch a square map. */
export function piecesAround([lat0, lon0], half) {
  const [e, n] = irishGrid(lat0, lon0), PAD = half * 1.02;
  return Object.keys(PIECES).filter((k) => { const [x, y] = k.split("_").map(Number); return x < e + PAD && x + SIDE > e - PAD && y < n + PAD && y + SIDE > n - PAD; });
}

/** Turns a piece's own coordinates into meters east and north of the map's center. Straight lines between its corners are right to within a centimeter. */
export function placer(name, [lat0, lon0]) {
  const [e0, n0] = name.split("_").map(Number), kx = METERS * Math.cos(lat0 * RAD);
  const [a, b, c, d] = [[0, 0], [SIDE, 0], [0, SIDE], [SIDE, SIDE]].map(([e, n]) => { const [lat, lon] = fromIrishGrid(e0 + e, n0 + n); return [(lon - lon0) * kx, (lat - lat0) * METERS]; });
  return (east, north) => { const u = (east - e0) / SIDE, v = (north - n0) / SIDE, on = (k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (c[k] * (1 - u) + d[k] * u) * v; return [on(0), on(1)]; };
}

/** Part of a large file. It isn't kept, because the whole is. */
async function part(url, at, long) {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": AGENT, Range: `bytes=${at}-${at + long - 1}` }, signal: AbortSignal.timeout(180_000) });
      if (r.status !== 206) { await r.body?.cancel(); throw new Error(`NYU's archive answered ${r.status}`); }
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { if (tries > 3) throw e; await new Promise((done) => setTimeout(done, 3000 * (tries + 1))); }
  }
}

/** One file out of a piece's archive, such as its points or its photo. The archives hold up to 12 GB each, so only the part with this file is read, and kept. */
export async function fileOf(name, ending) {
  const kept = join(cacheDir, "dublin", `${ending === ".laz" ? "T_" : ""}${name}${ending}`);
  if (existsSync(kept)) return readFileSync(kept);
  const key = `nyu_2451_${PIECES[name]}_manifest_T_${name}.zip`, url = `${RECORD}/${key}/content`, { entries } = await (await fetch(RECORD, { signal: AbortSignal.timeout(60_000) })).json();
  const { size } = entries.find((e) => e.key === key), read = (at, long) => part(url, at, long);
  // The list of files is at the end. Archives over 4 GB keep the real numbers in a second, wider record.
  const SHORT = Buffer.from([0x50, 0x4b, 5, 6]), WIDE = Buffer.from([0x50, 0x4b, 6, 6]), tail = await read(Math.max(0, size - 65536), Math.min(size, 65536)), end = tail.lastIndexOf(SHORT), wide = tail.lastIndexOf(WIDE);
  const [long, from] = wide >= 0 ? [Number(tail.readBigUInt64LE(wide + 40)), Number(tail.readBigUInt64LE(wide + 48))] : [tail.readUInt32LE(end + 12), tail.readUInt32LE(end + 16)], list = await read(from, long);
  for (let i = 0; i < list.length; ) {
    let [packed, full, at] = [20, 24, 42].map((o) => list.readUInt32LE(i + o));
    const [n, more, note] = [28, 30, 32].map((o) => list.readUInt16LE(i + o)), title = list.toString("utf8", i + 46, i + 46 + n), extra = list.subarray(i + 46 + n, i + 46 + n + more), way = list.readUInt16LE(i + 10);
    for (let j = 0; j + 4 <= extra.length; j += 4 + extra.readUInt16LE(j + 2)) if (extra.readUInt16LE(j) === 1) { let k = j + 4; const next = () => { const v = Number(extra.readBigUInt64LE(k)); k += 8; return v; }, NO = 0xffffffff; if (full === NO) full = next(); if (packed === NO) packed = next(); if (at === NO) at = next(); }
    i += 46 + n + more + note;
    if (!title.endsWith(ending) || !full) continue;
    const head = await read(at, 30), start = at + 30 + head.readUInt16LE(26) + head.readUInt16LE(28), PART = 16e6, parts = Array.from({ length: Math.ceil(packed / PART) }, (_, k) => k), out = Buffer.alloc(packed);
    await Promise.all(Array.from({ length: 4 }, async () => { while (parts.length) { const k = parts.shift(); (await read(start + k * PART, Math.min(PART, packed - k * PART))).copy(out, k * PART); } }));
    const data = way === 8 ? inflateRawSync(out) : out;
    mkdirSync(join(cacheDir, "dublin"), { recursive: true });
    writeFileSync(`${kept}.part`, data); renameSync(`${kept}.part`, kept);
    return data;
  }
  return null;
}

/** The scan calls roofs, trees and cars "ground" too, so its labels are ignored. `other` holds the highest point of each square meter and `ground` the lowest, and this keeps only the real ground: whatever isn't far above the lowest land around it. Heights are in decimeters. */
export function sortGround({ ground, other, bridge }, n) {
  const STEP = 8, m = Math.ceil(n / STEP), low = new Float32Array(m * m).fill(1e6), WATER = 16, CLIMB = 0.1 * STEP * 10;
  // The typical low point of each 8 m square, so a sunken yard in front of a basement doesn't count as the street.
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const seen = [];
    for (let y = j * STEP; y < Math.min(n, (j + 1) * STEP); y++) for (let x = i * STEP; x < Math.min(n, (i + 1) * STEP); x++) { const v = ground[y * n + x]; if (v > WATER) seen.push(v); }
    if (seen.length > 12) low[j * m + i] = seen.sort((a, b) => a - b)[Math.floor(seen.length * 0.4)];
  }
  // The highest surface that never climbs faster than a steep street, in two passes over the squares.
  const pull = (k, o, d) => { if (low[o] + d < low[k]) low[k] = low[o] + d; }, far = CLIMB * Math.SQRT2;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * m + i; if (i) pull(k, k - 1, CLIMB); if (j) { pull(k, k - m, CLIMB); if (i) pull(k, k - m - 1, far); if (i + 1 < m) pull(k, k - m + 1, far); } }
  for (let j = m - 1; j >= 0; j--) for (let i = m - 1; i >= 0; i--) { const k = j * m + i; if (i + 1 < m) pull(k, k + 1, CLIMB); if (j + 1 < m) { pull(k, k + m, CLIMB); if (i) pull(k, k + m - 1, far); if (i + 1 < m) pull(k, k + m + 1, far); } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, v = ground[k]; if (v !== EMPTY && (v <= WATER || Math.abs(v - low[Math.floor(y / STEP) * m + Math.floor(x / STEP)]) > 12)) ground[k] = EMPTY; }
  // A bird or a reflection is one square meter high above all of its neighbors.
  const was = other.slice();
  for (let y = 1; y + 1 < n; y++) for (let x = 1; x + 1 < n; x++) {
    const k = y * n + x;
    if (was[k] === EMPTY) continue;
    let first = EMPTY, second = EMPTY;
    for (const o of [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1]) { const v = was[k + o]; if (v > first) { second = first; first = v; } else if (v > second) second = v; }
    if (second !== EMPTY && was[k] > second + 60) other[k] = second;
  }
  bridge.set(other);
}

/** For `scan.mjs`. */
export const DUBLIN_SCAN = {
  name: "Dublin 2015", year: 2015, box: DUBLIN, tiles: piecesAround, placer, unsorted: true, sort: sortGround, bytes: (name) => fileOf(name, ".laz"),
  source: { name: "Laefer et al., 2015 Aerial Laser and Photogrammetry Survey of Dublin City, New York University", license: "CC BY 4.0", url: "https://doi.org/10.17609/N8MQ0N" },
};

/** The pieces that also have a photo, at 5 cm a pixel. It covers about 1.5 km of the center. 316500_233500 has one too, but the archive's own copy breaks off after a tenth of it. */
const PICTURED = ["315500_235000", "315500_234500", "316000_234500", "316500_234500", "315000_234000", "315500_234000", "316000_234000", "316500_234000", "315000_233500", "315500_233500", "316000_233500", "316000_233000"], FINE = 4, SIZE = SIDE * FINE;
/** Brings the photo's red, green and blue to the brightness of the satellite's, so the edge between them doesn't show. */
const BALANCE = [1.07, 0.97, 0.84];

/** One piece of the photo at 25 cm a pixel, see-through where nothing was taken. The archive paints that part white. */
async function pictureOf(name) {
  const kept = join(cacheDir, "dublin", `${name}-photo.png`);
  if (!existsSync(kept)) {
    const small = await sharp(await fileOf(name, ".tif"), { limitInputPixels: false }).removeAlpha().resize(SIZE, SIZE, { kernel: "cubic" }).raw().toBuffer(), STEP = 40, m = SIZE / STEP, white = new Uint8Array(m * m), out = Buffer.alloc(SIZE * SIZE * 4);
    const blank = (k) => small[k * 3] > 252 && small[k * 3 + 1] > 252 && small[k * 3 + 2] > 252;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { let all = 1; for (let y = 0; all && y < STEP; y++) for (let x = 0; x < STEP; x++) if (!blank((j * STEP + y) * SIZE + i * STEP + x)) { all = 0; break; } white[j * m + i] = all; }
    // A white roof is small. Only white next to a square with nothing else in it was never photographed.
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const k = y * SIZE + x, i = Math.floor(x / STEP), j = Math.floor(y / STEP);
      let gap = 0;
      if (blank(k)) for (let b = Math.max(0, j - 1); b <= Math.min(m - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(m - 1, i + 1); a++) gap |= white[b * m + a];
      for (let c = 0; c < 3; c++) out[k * 4 + c] = small[k * 3 + c];
      out[k * 4 + 3] = gap ? 0 : 255;
    }
    writeFileSync(kept, await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 4 } }).png({ compressionLevel: 6 }).toBuffer());
  }
  return sharp(kept).raw().toBuffer();
}

/** The survey's photo laid over a satellite's, which shows the rest of the city. `around` gives the addresses of the satellite's picture. The two melt together over the last 60 m. */
export const dublinPhoto = (around) => async ([w, s, e, n], size) => {
  // Asked for at its own 10 m a pixel and enlarged here, because the service enlarges it as hard squares.
  const own = Math.min(size, Math.ceil(((n - s) * METERS) / 10)), [address] = around([w, s, e, n], own), under = await sharp(await getBytes(address, { timeout: 120_000 })).removeAlpha().resize(size, size, { kernel: "cubic", fit: "fill" }).raw().toBuffer(), out = Buffer.from(under);
  const spots = [[s, w], [s, e], [n, w], [n, e]].map(([a, b]) => irishGrid(a, b)), [e0, e1, n0, n1] = [Math.min(...spots.map((q) => q[0])), Math.max(...spots.map((q) => q[0])), Math.min(...spots.map((q) => q[1])), Math.max(...spots.map((q) => q[1]))];
  const pieces = new Map();
  for (const name of PICTURED) { const [x, y] = name.split("_").map(Number); if (x < e1 + 100 && x + SIDE > e0 - 100 && y < n1 + 100 && y + SIDE > n0 - 100) pieces.set(name, await pictureOf(name)); }
  const at = (east, north) => { const x = Math.floor(east / SIDE) * SIDE, y = Math.floor(north / SIDE) * SIDE, p = pieces.get(`${x}_${y}`); return p && [p, (Math.min(SIZE - 1, Math.floor((y + SIDE - north) * FINE)) * SIZE + Math.min(SIZE - 1, Math.floor((east - x) * FINE))) * 4]; };
  // How much of the 60 m around a spot was photographed, on squares of 10 m.
  const share = new Map(), taken = (i, j) => { const q = at(i * 10 + 5, j * 10 + 5); return q && q[0][q[1] + 3] ? 1 : 0; };
  const trust = (i, j) => { const key = i * 1e6 + j; if (!share.has(key)) { let sum = 0, all = 0; for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) if (a * a + b * b <= 36) { all++; sum += taken(i + a, j + b); } share.set(key, Math.max(0, Math.min(1, (sum / all - 0.55) * 2.3))); } return share.get(key); };
  const pixel = ((e - w) * METERS * Math.cos(((s + n) / 2) * RAD)) / size, reach = Math.max(1, Math.round((pixel * FINE) / 2)), corner = (u, v) => irishGrid(n - v * (n - s), w + u * (e - w)), [nw, ne, sw, se] = [corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size, [east, north] = [0, 1].map((k) => (nw[k] * (1 - u) + ne[k] * u) * (1 - v) + (sw[k] * (1 - u) + se[k] * u) * v);
    if (!at(east, north)) continue;
    // Between the four nearest squares, so the change is smooth.
    const p = east / 10 - 0.5, q = north / 10 - 0.5, i = Math.floor(p), j = Math.floor(q), a = p - i, b = q - j, much = (trust(i, j) * (1 - a) + trust(i + 1, j) * a) * (1 - b) + (trust(i, j + 1) * (1 - a) + trust(i + 1, j + 1) * a) * b;
    if (!much) continue;
    let r = 0, g = 0, l = 0, count = 0;
    for (let dy = 0; dy < reach * 2; dy += 1) for (let dx = 0; dx < reach * 2; dx += 1) { const o = at(east + (dx - reach + 0.5) / FINE, north + (dy - reach + 0.5) / FINE); if (o && o[0][o[1] + 3]) { r += o[0][o[1]]; g += o[0][o[1] + 1]; l += o[0][o[1] + 2]; count++; } }
    if (!count) continue;
    const k = (y * size + x) * 3;
    [r, g, l].forEach((sum, c) => { out[k + c] = Math.round(under[k + c] * (1 - much) + Math.min(255, (sum / count) * BALANCE[c]) * much); });
  }
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
};

export const DUBLIN_PHOTO = { name: "Laefer et al., 2015 Aerial Laser and Photogrammetry Survey of Dublin City, New York University. Around the center, contains modified Copernicus Sentinel data 2023", license: "CC BY 4.0; Copernicus Sentinel data terms (free, full and open)", url: "https://doi.org/10.17609/N8MQ0N" };
