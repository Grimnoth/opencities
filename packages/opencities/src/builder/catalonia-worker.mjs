// Reads squares of Catalonia's laser scan, and keeps the lowest point of bare ground and the highest of each other kind for every square meter.
import { parentPort, workerData } from "node:worker_threads";
import { createLazPerf } from "laz-perf";
import { AGENT } from "./net.mjs";
import { placer } from "./catalonia.mjs";

const { center, half, ground, roof, plant, deck, top, color } = workerData, n = half * 2, EMPTY = -32768, L = await createLazPerf(), PIECE = 16_000_000, MOST = 1_500_000_000;
// 8 are spots of ground that the survey picked out for its own terrain model, and 9 is water.
const KIND = { 2: ground, 8: ground, 9: ground, 3: plant, 4: plant, 5: plant, 6: roof, 17: deck };
// Several workers write to the same grid, so each change is made in one step.
const keep = (grid, i, v, better) => { for (let was = Atomics.load(grid, i); better(v, was); ) { const now = Atomics.compareExchange(grid, i, was, v); if (now === was) return true; was = now; } return false; };
const higher = (v, was) => v > was, lower = (v, was) => was === EMPTY || v < was;

async function piece(url, from) {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": AGENT, range: `bytes=${from}-${from + PIECE - 1}` }, signal: AbortSignal.timeout(300_000) });
      if (!r.ok) await r.body?.cancel();
      // There is no file where there is only sea.
      if (r.status === 404) return null;
      if (r.status !== 206) throw new Error(`Catalonia's laser scan server answered ${r.status}`);
      return { bytes: new Uint8Array(await r.arrayBuffer()), size: Number(r.headers.get("content-range").split("/")[1]) };
    } catch (e) { if (tries >= 7) throw e; await new Promise((r) => setTimeout(r, 3000 * (tries + 1))); }
  }
}
async function get(url) {
  const first = await piece(url, 0);
  if (!first) return null;
  if (String.fromCharCode(...first.bytes.subarray(0, 4)) !== "LASF") throw new Error("Catalonia's laser scan came back in another form");
  // A square is about 250 MB. The server says how large it is, so an answer that makes no sense never takes the memory.
  if (!(first.size >= first.bytes.length && first.size <= MOST)) throw new Error(`Catalonia's laser scan server says that a file has ${first.size} bytes`);
  const file = new Uint8Array(first.size);
  file.set(first.bytes);
  for (let at = PIECE; at < first.size; at += PIECE) {
    const { bytes } = await piece(url, at);
    if (bytes.length !== Math.min(PIECE, first.size - at)) throw new Error("Catalonia's laser scan server sent the wrong part of a file");
    file.set(bytes, at);
  }
  return file;
}

function read(file, placed) {
  const at = L._malloc(file.length), zip = new L.LASZip();
  L.HEAPU8.set(file, at);
  zip.open(at, file.length);
  const head = new DataView(file.buffer), [sx, sy, sz] = [131, 139, 147].map((o) => head.getFloat64(o, true)), [ox, oy, oz] = [155, 163, 171].map((o) => head.getFloat64(o, true));
  if (zip.getPointFormat() !== 8) throw new Error("Catalonia's laser scan came back in another form");
  const count = zip.getCount(), point = L._malloc(zip.getPointLength());
  for (let i = 0; i < count; i++) {
    zip.getPoint(point);
    const b = L.HEAPU8, int = (o) => b[point + o] | (b[point + o + 1] << 8) | (b[point + o + 2] << 16) | (b[point + o + 3] << 24), kind = b[point + 16];
    // 7 and 18 are noise, such as birds.
    if (kind === 7 || kind === 18) continue;
    const [e, u] = placed(int(0) * sx + ox, int(4) * sy + oy), z = int(8) * sz + oz, c = Math.floor(e + half), r = Math.floor(half - u);
    if (c < 0 || r < 0 || c >= n || r >= n || z < -50 || z > 3200) continue;
    const v = Math.round(z * 10), k = r * n + c, grid = KIND[kind];
    if (grid) { const kept = keep(grid, k, v, grid === ground ? lower : higher); if (kept && grid === roof) Atomics.store(color, k, b[point + 31] | (b[point + 33] << 8) | (b[point + 35] << 16)); }
    keep(top, k, v, higher);
  }
  zip.delete(); L._free(point); L._free(at);
}

parentPort.on("message", async (url) => {
  try {
    const file = await get(url);
    if (file) read(file, placer(url, center));
    parentPort.postMessage({ none: !file });
  } catch (e) { parentPort.postMessage({ failed: `${url}: ${e.message}` }); }
});
