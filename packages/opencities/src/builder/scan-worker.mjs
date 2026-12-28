// Reads laser scan tiles and keeps, for every square meter, the highest or lowest point of each kind.
import { parentPort, workerData } from "node:worker_threads";
import { createLazPerf } from "laz-perf";
import { DUBLIN_SCAN } from "./dublin.mjs";
import { EARTH, METERS } from "./geo.mjs";
import { TURKU_SCAN } from "./turku.mjs";
import { placer } from "./usgs.mjs";

const { root, center: [lat0, lon0], half, n, grids, wasm, own: ownName } = workerData, own = [TURKU_SCAN, DUBLIN_SCAN].find((o) => o.name === ownName);
const kx = METERS * Math.cos((lat0 * Math.PI) / 180), L = await createLazPerf(wasm ? { wasmBinary: wasm } : {});
// Several workers write to the same grid, so each change is made in one step.
const keep = (grid, i, v, better) => { for (let was = Atomics.load(grid, i); better(v, was); ) { const now = Atomics.compareExchange(grid, i, was, v); if (now === was) return; was = now; } };
const higher = (v, was) => v > was, lower = (v, was) => was === EMPTY || v < was;
const EMPTY = -32768;
const KIND = { 1: "other", 2: "ground", 3: "plant", 4: "plant", 5: "plant", 6: "roof", 17: "bridge", ...(grids.high && { 18: "high" }), ...own?.kinds };

async function get(url, { slow, headers } = {}) {
  for (let tries = 0; ; tries++) {
    let wait = 1000 * (tries + 1);
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(slow ? 300_000 : 60_000) });
      // A city's scan has no file where there is only sea, or past its border.
      if (!r.ok) await r.body?.cancel();
      if (own && r.status === 404) return null;
      if (r.status === 429 || r.status === 503) {
        const after = r.headers.get("Retry-After")?.trim(), delay = /^\d+$/.test(after) ? Number(after) * 1000 : Date.parse(after) - Date.now();
        wait = Math.max(Math.min(90_000, delay || 0), Math.min(60_000, 1000 * 2 ** tries)) + Math.random() * 1000;
      }
      if (!r.ok) throw new Error(`The laser scan server answered ${r.status}`);
      return new Uint8Array(await r.arrayBuffer());
    } catch (e) { if (tries >= (slow ? 10 : 4)) throw e; await new Promise((r) => setTimeout(r, wait)); }
  }
}

/** The server for plain files is slow for each request, so one is read in several pieces at once. */
// Four workers read one file each, for at most 40 requests at once, including retries.
const PIECE = 4_000_000;
async function whole({ url, size }) {
  const file = new Uint8Array(size);
  let next = 0;
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (next < size) {
      const from = next, to = Math.min(size, from + PIECE);
      next = to;
      const bytes = await get(url, { slow: true, headers: { range: `bytes=${from}-${to - 1}` } });
      if (bytes.length !== to - from) throw new Error("The laser scan server sent the wrong part of a file");
      file.set(bytes, from);
    }
  }));
  return file;
}

/** Where a point is, in meters east and north of the center. */
const webMercator = (x, y) => [((x / EARTH) * (180 / Math.PI) - lon0) * kx, (Math.atan(Math.sinh(y / EARTH)) * (180 / Math.PI) - lat0) * METERS];

function read(file, placed, up = 1) {
  const at = L._malloc(file.length), zip = new L.LASZip();
  L.HEAPU8.set(file, at);
  zip.open(at, file.length);
  const head = new DataView(file.buffer, file.byteOffset), scale = [131, 139, 147].map((o) => head.getFloat64(o, true)), offset = [155, 163, 171].map((o) => head.getFloat64(o, true));
  const count = zip.getCount(), newer = zip.getPointFormat() >= 6, point = L._malloc(zip.getPointLength());
  for (let i = 0; i < count; i++) {
    zip.getPoint(point);
    const v = L.HEAP32 ? L.HEAP32.subarray(point >> 2, (point >> 2) + 3) : new Int32Array(L.HEAPU8.buffer, point, 3), flags = L.HEAPU8[point + (newer ? 16 : 15)];
    // Older files mark noise and withheld points with the top bits. Minneapolis's marks its towers that way too, so a scan in LOFTY keeps those.
    if (!newer && flags & 128 && !(grids.high && (flags & 31) === 18)) continue;
    const kind = KIND[newer ? flags : flags & 31];
    if (!kind && !own?.unsorted) continue;
    const x = v[0] * scale[0] + offset[0], y = v[1] * scale[1] + offset[1], z = (v[2] * scale[2] + offset[2]) * up;
    const [e, u] = placed(x, y);
    const c = Math.floor(e + half), r = Math.floor(half - u);
    if (c < 0 || r < 0 || c >= n || r >= n || z < -400 || z > 3000) continue;
    if (own?.unsorted) { keep(grids.ground, r * n + c, Math.round(z * 10), lower); keep(grids.other, r * n + c, Math.round(z * 10), higher); continue; }
    keep(grids[kind], r * n + c, Math.round(z * 10), kind === "ground" ? lower : higher);
  }
  zip.delete(); L._free(point); L._free(at);
}

parentPort.on("message", async (key) => {
  const plain = typeof key === "object";
  try {
    const file = plain ? await whole(key) : own?.bytes ? await own.bytes(key) : await get(own ? own.url(key) : `${root}ept-data/${key}.laz`, { slow: Boolean(own) });
    if (file) read(file, plain ? placer(key) : own ? own.placer(key, [lat0, lon0]) : webMercator, plain ? key.up : 1);
    parentPort.postMessage({ done: key });
  } catch (e) { parentPort.postMessage({ failed: `${plain ? key.url : key}: ${e.message}` }); }
});
