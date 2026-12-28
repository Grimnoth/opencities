// Reads squares of Quebec's laser scan, and keeps the lowest point of bare ground and the highest point of all for every square meter.
import { parentPort, workerData } from "node:worker_threads";
import { createLazPerf } from "laz-perf";
import { AGENT } from "./net.mjs";
import { placer } from "./quebec.mjs";

const { center, half, zone, moved, ground, top } = workerData, n = half * 2, EMPTY = -32768, L = await createLazPerf();
// Several workers write to the same grid, so each change is made in one step.
const keep = (grid, i, v, better) => { for (let was = Atomics.load(grid, i); better(v, was); ) { const now = Atomics.compareExchange(grid, i, was, v); if (now === was) return; was = now; } };
const higher = (v, was) => v > was, lower = (v, was) => was === EMPTY || v < was;

async function get(url) {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(900_000) });
      if (!r.ok) await r.body?.cancel();
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Quebec's laser scan server answered ${r.status}`);
      const file = new Uint8Array(await r.arrayBuffer()), size = Number(r.headers.get("content-length"));
      if (String.fromCharCode(...file.subarray(0, 4)) !== "LASF" || (size && size !== file.length)) throw new Error("Quebec's laser scan came back in another form");
      return file;
    } catch (e) { if (tries >= 6) throw e; await new Promise((r) => setTimeout(r, 3000 * (tries + 1))); }
  }
}

function read(file, placed) {
  const at = L._malloc(file.length), zip = new L.LASZip();
  L.HEAPU8.set(file, at);
  zip.open(at, file.length);
  const head = new DataView(file.buffer, file.byteOffset), [sx, sy, sz] = [131, 139, 147].map((o) => head.getFloat64(o, true)), [ox, oy, oz] = [155, 163, 171].map((o) => head.getFloat64(o, true));
  const count = zip.getCount(), newer = zip.getPointFormat() >= 6, point = L._malloc(zip.getPointLength());
  for (let i = 0; i < count; i++) {
    zip.getPoint(point);
    const b = L.HEAPU8, int = (o) => b[point + o] | (b[point + o + 1] << 8) | (b[point + o + 2] << 16) | (b[point + o + 3] << 24), kind = newer ? b[point + 16] : b[point + 15] & 31;
    // 7 and 18 are noise, such as birds.
    if (kind === 7 || kind === 18) continue;
    const [e, u] = placed(int(0) * sx + ox, int(4) * sy + oy), z = int(8) * sz + oz, c = Math.floor(e + half), r = Math.floor(half - u);
    if (c < 0 || r < 0 || c >= n || r >= n || z < -50 || z > 3000) continue;
    const v = Math.round(z * 10);
    // 2 is ground, and 9 is water.
    if (kind === 2 || kind === 9) keep(ground, r * n + c, v, lower);
    keep(top, r * n + c, v, higher);
  }
  zip.delete(); L._free(point); L._free(at);
}

parentPort.on("message", async (url) => {
  try {
    const file = await get(url);
    if (file) read(file, placer(url, center, zone, moved));
    parentPort.postMessage({ none: !file });
  } catch (e) { parentPort.postMessage({ failed: `${url}: ${e.message}` }); }
});
