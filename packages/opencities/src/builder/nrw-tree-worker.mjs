// Finds the treetops in one square kilometer of North Rhine-Westphalia's laser scan.
import { parentPort } from "node:worker_threads";
import { createLazPerf } from "laz-perf";
import { gridOf, readHeights, treetopsOf } from "./nrw-trees.mjs";

const L = await createLazPerf();

async function bytesOf(url) {
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(300_000) });
      if (!r.ok) throw new Error(`${url} answered ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { if (tries > 3) throw e; await new Promise((r) => setTimeout(r, 3000 * (tries + 1))); }
  }
}

function pointsOf(file, [east, north]) {
  const at = L._malloc(file.length), zip = new L.LASZip();
  L.HEAPU8.set(file, at);
  zip.open(at, file.length);
  const scale = [131, 139, 147].map((o) => file.readDoubleLE(o)), offset = [155, 163, 171].map((o) => file.readDoubleLE(o)), count = zip.getCount(), point = L._malloc(zip.getPointLength());
  const grid = gridOf(count, (on) => {
    for (let i = 0; i < count; i++) {
      zip.getPoint(point);
      const v = new Int32Array(L.HEAPU8.buffer, point, 3);
      on(v[0] * scale[0] + offset[0] - east, v[1] * scale[1] + offset[1] - north, v[2] * scale[2] + offset[2], L.HEAPU8[point + 15] & 31, (L.HEAPU8[point + 14] >> 3) & 7);
    }
  });
  zip.delete(); L._free(point); L._free(at);
  return grid;
}

parentPort.on("message", async ({ tile, scan, summer }) => {
  try {
    const [points, heights] = await Promise.all([bytesOf(scan), summer ? bytesOf(summer) : null]);
    parentPort.postMessage({ tile, found: treetopsOf(pointsOf(points, tile.split("_").map((v) => v * 1000)), heights && readHeights(heights)) });
  } catch (e) { parentPort.postMessage({ failed: `${tile}: ${e.message}` }); }
});
