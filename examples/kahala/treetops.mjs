// Finds which spots are green in the laser scan, for a computer that can't reach the infrared photos.
//   node examples/kahala/treetops.mjs
// A laser pulse goes through leaves and comes back several times. From a roof or a car it comes back once. It writes data/treetops.png, one dot for 2 by 2 meters.
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { halfOf } from "../../packages/opencities/src/builder/scene.mjs";

const { createLazPerf } = createRequire(new URL("../../packages/opencities/package.json", import.meta.url))("laz-perf");
const SCAN = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/HI_NOAAMauiOahu_2_B20/", EARTH = 6378137, ENOUGH = 14e6;
const { center: [lat, lon], reach } = JSON.parse(readFileSync(new URL("map/place.json", import.meta.url), "utf8")), half = halfOf(reach), n = Math.ceil(half), rad = Math.PI / 180;
const read = async (path) => { for (let i = 0; ; i++) { try { const r = await fetch(SCAN + path); if (!r.ok) throw new Error(`${path}: ${r.status}`); return Buffer.from(await r.arrayBuffer()); } catch (e) { if (i > 4) throw e; } } }, json = async (path) => JSON.parse(await read(path));
const { bounds: b } = await json("ept.json"), long = b[3] - b[0], x0 = lon * rad * EARTH, y0 = Math.asinh(Math.tan(lat * rad)) * EARTH, wide = half / Math.cos(lat * rad), east = 111320 * Math.cos(lat * rad);
const near = (key) => { const [d, x, y] = key.split("-").map(Number), w = long / 2 ** d, e = b[0] + x * w, u = b[1] + y * w; return e < x0 + wide && e + w > x0 - wide && u < y0 + wide && u + w > y0 - wide; };

const tiles = new Map();
for (let pages = ["0-0-0-0"]; pages.length; ) {
  const more = [];
  await Promise.all(pages.map(async (p) => { for (const [key, count] of Object.entries(await json(`ept-hierarchy/${p}.json`))) if (near(key)) { if (count < 0) more.push(key); else if (count) tiles.set(key, count); } }));
  pages = more.filter((p) => !tiles.has(p));
}
// The coarse levels come first and already cover everything, so finer ones are read only until there are enough points.
const depth = (key) => Number(key.split("-")[0]), levels = [...new Set([...tiles.keys()].map(depth))].sort((a, b) => a - b), queue = [];
for (let d = 0, sum = 0; d < levels.length && sum < ENOUGH; d++) for (const [key, count] of tiles) if (depth(key) === levels[d]) { queue.push(key); sum += count; }
console.log(`Reading ${queue.length} of ${tiles.size} tiles.`);

const laz = await createLazPerf(), all = new Uint16Array(n * n), split = new Uint16Array(n * n);
await Promise.all(Array.from({ length: 16 }, async () => {
  while (queue.length) {
    const f = await read(`ept-data/${queue.pop()}.laz`), at = laz._malloc(f.length), zip = new laz.LASZip();
    laz.HEAPU8.set(f, at); zip.open(at, f.length);
    const scale = [131, 139].map((o) => f.readDoubleLE(o)), from = [155, 163].map((o) => f.readDoubleLE(o)), newer = zip.getPointFormat() >= 6, p = laz._malloc(zip.getPointLength());
    for (let i = 0, count = zip.getCount(); i < count; i++) {
      zip.getPoint(p);
      const v = new DataView(laz.HEAPU8.buffer, p, 30), x = v.getInt32(0, true) * scale[0] + from[0], y = v.getInt32(4, true) * scale[1] + from[1], c = Math.floor(((x / EARTH / rad - lon) * east + half) / 2), r = Math.floor((half - (Math.atan(Math.sinh(y / EARTH)) / rad - lat) * 111320) / 2);
      if (c < 0 || r < 0 || c >= n || r >= n) continue;
      const returns = newer ? v.getUint8(14) >> 4 : (v.getUint8(14) >> 3) & 7;
      all[r * n + c]++; if (returns > 1) split[r * n + c]++;
    }
    zip.delete(); laz._free(p); laz._free(at);
  }
}));
const dots = Buffer.alloc(n * n);
for (let r = 1; r + 1 < n; r++) for (let c = 1; c + 1 < n; c++) {
  let a = 0, s = 0;
  for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) { a += all[(r + dr) * n + c + dc]; s += split[(r + dr) * n + c + dc]; }
  if (s > 3 && s > a * 0.22) dots[r * n + c] = 255;
}
mkdirSync(new URL("data", import.meta.url), { recursive: true });
await sharp(dots, { raw: { width: n, height: n, channels: 1 } }).png({ compressionLevel: 9 }).toFile(fileURLToPath(new URL("data/treetops.png", import.meta.url)));
console.log(`${Math.round((100 * dots.filter(Boolean).length) / dots.length)}% of the map is green.`);
