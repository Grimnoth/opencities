// IGN's MDSn de edificaciones already gives metres above ground. There is
// no terrain to subtract. ASCII rows start at the north edge of the grid.
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

export async function readGrid(path) {
  const keys = ["ncols", "nrows", "xllcorner", "yllcorner", "cellsize"], header = [], rows = [];
  for await (const line of createInterface({ input: createReadStream(path) })) {
    if (!line.trim()) continue;
    const words = line.trim().split(/\s+/);
    if (header.length < keys.length) {
      if (words[0].toLowerCase() !== keys[header.length] || words.length !== 2 || !Number.isFinite(+words[1])) throw new Error("Bad IGN grid header");
      header.push(+words[1]);
    } else {
      const row = Float32Array.from(words);
      if (row.length !== header[0] || !row.every(Number.isFinite)) throw new Error("Bad IGN grid row");
      rows.push(row);
    }
  }
  const [width, height, west, south, step] = header;
  if (!width || !height || rows.length !== height || !(step > 0)) throw new Error("Incomplete IGN grid");
  return { rows, west, north: south + height * step, step };
}

// Keep pixel centres at least half a cell away from every wall, including
// the inside corners of L-shaped houses. The next roof might be much taller.
export function distance([x, y], [a, b], [c, d]) {
  const u = c - a, v = d - b, f = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - a - f * u, y - b - f * v);
}
