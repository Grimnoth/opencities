// Finer bare ground for a few spots in Yokohama. `plateauGround` averages PLATEAU's heights over some 66 m, which turns a terrace cut into a hill into a slope that comes up through the roof on it. Here its corners, about 5 m apart, are kept.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AGENT, cacheDir, getJson } from "./net.mjs";
import { METERS } from "./geo.mjs";

const CATALOG = "https://api.plateauview.mlit.go.jp/datacatalog/citygml/", LIST = "<gml:posList>";
/** How far a corner still counts, in meters, and the size of the squares that find it, in degrees. */
const REACH = 9, CELL = 0.0001;
const cellOf = (lat, lon) => Math.floor(lat / CELL) * 1e7 + Math.floor(lon / CELL);
const wide = (lat) => METERS * Math.cos((lat * Math.PI) / 180);

/** Whether a file of bare ground can hold a spot, [latitude, longitude, meters]. Its name starts with a map sheet of 5 by 7.5 minutes, and may end with a quarter of it. */
export function touches(url, [lat, lon, r]) {
  const m = url.match(/\/(\d\d)(\d\d)(\d)(\d)_dem_\d+(?:_([05])([05]))?_op\.gml$/);
  if (!m) return true;
  const half = m[5] === undefined ? 1 : 0.5, high = half / 12, long = half / 8, s = m[1] / 1.5 + m[3] / 12 + (m[5] === "5" ? high : 0), w = 100 + +m[2] + m[4] / 8 + (m[6] === "5" ? long : 0), a = r / METERS, b = r / wide(lat);
  return lat + a >= s && lat - a <= s + high && lon + b >= w && lon - b <= w + long;
}

/** Keeps the corners near `spots`, from a file of small triangles that arrives in pieces. The result lists each corner once, as [latitude, longitude, meters above the sea]. */
export function cornersNear(spots) {
  const found = new Map(), near = (lat, lon) => spots.some(([a, b, r]) => Math.hypot((lat - a) * METERS, (lon - b) * wide(a)) <= r);
  let rest = Buffer.alloc(0);
  return {
    take(piece) {
      const b = rest.length ? Buffer.concat([rest, piece]) : piece;
      let at = 0;
      for (;;) {
        const from = b.indexOf(LIST, at), end = from < 0 ? -1 : b.indexOf("<", from + LIST.length);
        if (end < 0) { rest = b.subarray(from < 0 ? Math.max(at, b.length - LIST.length) : from); return; }
        const n = b.toString("latin1", from + LIST.length, end).trim().split(/\s+/).map(Number);
        at = end;
        for (let i = 0; i + 2 < n.length; i += 3) if (n[i + 2] > -100 && n[i + 2] < 4000 && near(n[i], n[i + 1])) found.set(`${n[i].toFixed(6)},${n[i + 1].toFixed(6)}`, [n[i], n[i + 1], n[i + 2]]);
      }
    },
    result: () => [...found.values()],
  };
}

/** A way to ask for the height at a place, from the corners around it. The nearest count most. The answer is undefined where nobody measured. */
export function groundFrom(corners) {
  const cells = new Map();
  for (const c of corners) { const k = cellOf(c[0], c[1]); cells.get(k)?.push(c) ?? cells.set(k, [c]); }
  return (lat, lon) => {
    const kx = wide(lat); let z = 0, n = 0;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const [a, b, up] of cells.get(cellOf(lat + i * CELL, lon + j * CELL)) ?? []) {
      const d = Math.hypot((a - lat) * METERS, (b - lon) * kx); if (d > REACH) continue;
      const w = 1 / (d + 0.3) ** 3; z += up * w; n += w;
    }
    return n ? z / n : undefined;
  };
}

async function readFile(url, spots) {
  const file = join(cacheDir, `yokohama-ground-${createHash("sha256").update(JSON.stringify([url, spots])).digest("hex").slice(0, 24)}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const { take, result } = cornersNear(spots), r = await fetch(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(600_000) });
      if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
      for await (const piece of r.body) take(Buffer.from(piece.buffer, piece.byteOffset, piece.length));
      const out = result();
      mkdirSync(cacheDir, { recursive: true });
      writeFileSync(file, JSON.stringify(out));
      return out;
    } catch (e) { last = e; await new Promise((f) => setTimeout(f, 3000 * (i + 1))); }
  }
  throw last;
}

/** What `finer` reads: the bare ground around each of `spots`, each [latitude, longitude, meters]. The files are read once for all of them. */
export function terraces([s, w, n, e], spots) {
  // The squares at the edge of a spot need corners from past it.
  const wider = spots.map(([lat, lon, r]) => [lat, lon, r + 65]); let ground;
  const load = async () => {
    const { cities } = await getJson(`${CATALOG}r:${[w, s, e, n].map((v) => v.toFixed(5)).join(",")}`);
    const files = [...new Set(cities.flatMap((c) => (c.files.dem ?? []).map((f) => f.url)))].map((url) => [url, wider.filter((p) => touches(url, p))]).filter(([, p]) => p.length), all = [];
    await Promise.all(Array.from({ length: 4 }, async () => { for (let f; (f = files.pop()); ) for (const c of await readFile(...f)) all.push(c); }));
    return groundFrom(all);
  };
  return async ([lat, lon]) => { const at = await (ground ??= load()), kx = wide(lat); return (x, y) => at(lat + y / METERS, lon + x / kx); };
}
