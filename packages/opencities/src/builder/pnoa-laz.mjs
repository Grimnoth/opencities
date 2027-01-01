// Decode one-kilometre LAS tiles into metre cells with elevations in decimetres.
import { readFileSync } from "node:fs";
import { Worker, parentPort, workerData } from "node:worker_threads";
import { join } from "node:path";

export const EMPTY = -32768;
function tile(L, file, west, north, { minElevation, maxElevation }) {
  if (file.length < 375 || file.toString("ascii", 0, 4) !== "LASF" || file[104] !== 136 || file.readUInt16LE(105) !== 38) throw new Error("Expected a compressed LAS 1.4 format 8 file");
  const [x1, x0, y1, y0] = [179, 187, 195, 203].map((o) => file.readDoubleLE(o));
  if (!(x0 >= west && x1 <= west + 1000 && y0 >= north - 1000 && y1 <= north)) throw new Error("PNOA tile bounds do not match its name");
  const [sx, sy, sz, ox, oy, oz] = [131, 139, 147, 155, 163, 171].map((o) => file.readDoubleLE(o));
  const roof = new Int16Array(1e6).fill(EMPTY), ground = new Int16Array(1e6).fill(EMPTY);
  const buffer = L._malloc(file.length), point = L._malloc(38), zip = new L.LASZip();
  try {
    L.HEAPU8.set(file, buffer);
    zip.open(buffer, file.length);
    const count = zip.getCount();
    if (!count || count !== Number(file.readBigUInt64LE(247))) throw new Error("Invalid point count");
    for (let i = 0; i < count; i++) {
      zip.getPoint(point);
      const kind = L.HEAPU8[point + 16];
      if ((kind !== 2 && kind !== 6) || (L.HEAPU8[point + 15] & 12)) continue;
      const view = L.HEAP32, at = point >> 2;
      const x = Math.floor(view[at] * sx + ox - west);
      const y = Math.floor(view[at + 1] * sy + oy - north + 1000);
      const z = Math.round((view[at + 2] * sz + oz) * 10);
      if (x < 0 || y < 0 || x >= 1000 || y >= 1000 || z < minElevation * 10 || z > maxElevation * 10) continue;
      const j = y * 1000 + x;
      if (kind === 6) roof[j] = Math.max(roof[j], z);
      else if (ground[j] === EMPTY || z < ground[j]) ground[j] = z;
    }
  } finally {
    zip.delete();
    L._free(point);
    L._free(buffer);
  }
  return { roof, ground };
}

// A worker holds only one compressed file and its decoder. Transfer the
// two 1 m grids back to the caller, including ground across tile boundaries.
if (workerData?.pnoaTile) {
  const { createLazPerf } = await import("laz-perf");
  const { pnoaTile, west, north, limits } = workerData;
  const result = tile(await createLazPerf(), readFileSync(pnoaTile), west, north, limits);
  parentPort.postMessage(result, [result.roof.buffer, result.ground.buffer]);
}

function decode(pnoaTile, west, north, limits) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { pnoaTile, west, north, limits } });
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", () => reject(new Error(`No grids received from ${pnoaTile}`)));
  });
}

export async function readTiles(path, files, limits, say = console.error) {
  const tiles = new Map();
  let next = 0;
  async function load() {
    while (next < files.length) {
      const { name, west, north } = files[next++];
      tiles.set(west + north / 1000 - 1, await decode(join(path, name), west, north, limits));
      say(name);
    }
  }
  await Promise.all(Array.from({ length: 4 }, load));
  return (x, y) => {
    const t = tiles.get(Math.floor(x / 1000) * 1000 + Math.floor(y / 1000));
    if (!t) return;
    const j = (y % 1000) * 1000 + (x % 1000);
    return [t.roof[j], t.ground[j]];
  };
}
