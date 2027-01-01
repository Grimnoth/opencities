// Bare ground for places in Taiwan: the Ministry of the Interior's own model with a height every 20 m, 2024 edition.
// Its download is one large file for the whole island, so this reads the few tiles a place needs from Mapterhorn's open copy, which stores heights as colors in one PMTiles file.
import { gunzipSync } from "node:zlib";
import sharp from "sharp";
import { getBytes } from "./net.mjs";

const FILE = "https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/mapterhorn/mapterhorn/planet.pmtiles", ZOOM = 12, SIZE = 512;
/** The credit for it. */
export const TAIWAN_GROUND = { name: "內政部地政司 (Department of Land Administration, Ministry of the Interior), 2024 20 m digital terrain model, through Mapterhorn, edited by OpenCities", license: "Open Government Data License, version 1.0 (Taiwan)", url: "https://data.gov.tw/en/datasets/169807", used: "Ground heights" };

const piece = (from, long) => getBytes(FILE, { range: [from, long], timeout: 60_000 });

/** A tile's number in the file: all tiles of the smaller zooms come first, then this zoom along a Hilbert curve. */
export function tileNumber(z, x, y) {
  let d = (4 ** z - 1) / 3;
  for (let s = 2 ** (z - 1); s >= 1; s /= 2) {
    const rx = x & s ? 1 : 0, ry = y & s ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (!ry) { if (rx) { x = s - 1 - (x & (s - 1)); y = s - 1 - (y & (s - 1)); } [x, y] = [y, x]; }
  }
  return d;
}

/** Reads a list of tiles: the first tile's number, how many tiles share it, its length and where it starts. */
export function readList(b) {
  let p = 0;
  const next = () => { let v = 0, k = 1, c; do { c = b[p++]; v += (c & 127) * k; k *= 128; } while (c > 127); return v; }, n = next(), list = Array.from({ length: n }, () => ({}));
  let id = 0;
  for (const e of list) e.id = id += next();
  for (const e of list) e.run = next();
  for (const e of list) e.long = next();
  list.forEach((e, i) => { const v = next(); e.at = v === 0 && i ? list[i - 1].at + list[i - 1].long : v - 1; });
  return list;
}

/** The bare ground inside a box of [south, west, north, east], as a function of latitude and longitude. The sea is 0. */
export async function taiwanGround([south, west, north, east], say = () => {}) {
  say("Reading Taiwan's 20 m ground heights...");
  const head = await piece(0, 127);
  if (head.toString("latin1", 0, 7) !== "PMTiles") throw new Error("The ground file came in another form.");
  const [root, rootLong, , , leaves, , tiles] = Array.from({ length: 8 }, (_, i) => Number(head.readBigUInt64LE(8 + i * 8))), first = readList(gunzipSync(await piece(root, rootLong)));
  const px = (lon) => ((lon + 180) / 360) * 2 ** ZOOM * SIZE - 0.5, py = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** ZOOM * SIZE - 0.5;
  const kept = new Map(), jobs = [];
  const find = async (id, list) => {
    const e = list.findLast((q) => q.id <= id);
    if (e && !e.run) return find(id, readList(gunzipSync(await piece(leaves + e.at, e.long))));
    return e && id < e.id + e.run ? e : null;
  };
  for (let y = Math.floor(py(north) / SIZE); y <= Math.floor((py(south) + 1) / SIZE); y++) for (let x = Math.floor(px(west) / SIZE); x <= Math.floor((px(east) + 1) / SIZE); x++) jobs.push((async () => {
    const e = await find(tileNumber(ZOOM, x, y), first);
    if (e) kept.set(`${x}/${y}`, await sharp(await piece(tiles + e.at, e.long)).removeAlpha().raw().toBuffer());
  })());
  await Promise.all(jobs);
  const read = (x, y) => { const t = kept.get(`${Math.floor(x / SIZE)}/${Math.floor(y / SIZE)}`), i = ((y % SIZE) * SIZE + (x % SIZE)) * 3; return t ? t[i] * 256 + t[i + 1] + t[i + 2] / 256 - 32768 : 0; };
  return (lat, lon) => {
    const x = px(lon), y = py(lat), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    return Math.max(0, (read(i, j) * (1 - u) + read(i + 1, j) * u) * (1 - v) + (read(i, j + 1) * (1 - u) + read(i + 1, j + 1) * u) * v);
  };
}
