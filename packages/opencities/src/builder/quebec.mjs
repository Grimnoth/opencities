// Quebec's laser scans from the air, which the province shares under CC BY 4.0 as clouds of points: the bare ground is marked in them, and everything else is what stands on it.
// They are often years newer than the same town in Canada's national mosaic. `ca-quebec-city.mjs` shows how to use one.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import proj4 from "proj4";
import { settled } from "./canada.mjs";
import { decksIn } from "./england.mjs";
import { METERS } from "./geo.mjs";
import { cells } from "./measure.mjs";
import { cacheDir } from "./net.mjs";
import { EMPTY, treesIn } from "./scotland.mjs";

export const LIDARQC = { name: "Gouvernement du Québec, Données lidar du Québec, edited by OpenCities", license: "CC-BY-4.0", url: "https://www.donneesquebec.ca/recherche/dataset/donnees-lidar-du-quebec" };
const FILES = "https://diffusion.mern.gouv.qc.ca/diffusion/RGQ/Lidar";
/** The province's grid (MTM, NAD83), in meters east and north. Zone 7 has its middle at 70.5° west, and each next one is 3° farther west. */
export const toMtm = (zone) => { const { forward } = proj4(`+proj=tmerc +lat_0=0 +lon_0=${-49.5 - zone * 3} +k=0.9999 +x_0=304800 +y_0=0 +ellps=GRS80 +units=m +no_defs`); return (lat, lon) => forward([lon, lat]); };
const fromMtm = (zone) => { const { inverse } = proj4(`+proj=tmerc +lat_0=0 +lon_0=${-49.5 - zone * 3} +k=0.9999 +x_0=304800 +y_0=0 +ellps=GRS80 +units=m +no_defs`); return (east, north) => inverse([east, north]).reverse(); };

/** The names of the squares of 1 km that a map needs, from the kilometers east and north of their southwest corners, such as 2515186F07. */
export function squares(center, half, { zone, moved = [0, 0] }) {
  const to = toMtm(zone), kx = METERS * Math.cos((center[0] * Math.PI) / 180), out = new Set();
  for (let y = -half; ; y = Math.min(half, y + 200)) {
    for (let x = -half; ; x = Math.min(half, x + 200)) {
      const [e, n] = to(center[0] + (y - moved[1]) / METERS, center[1] + (x - moved[0]) / kx);
      out.add(`${Math.floor(e / 1000)}${Math.floor(n / 1000)}F${String(zone).padStart(2, "0")}`);
      if (x === half) break;
    }
    if (y === half) break;
  }
  return [...out].sort();
}

/** Fills the holes in the bare ground, drawn straight across from their edges, along the rows and the columns. A small hole is where no pulse reached the ground, and a large one is filled only where something in `top` stands on it. What is left is water. */
export function whole(own, top, n, { small = 12, widest = 320 } = {}) {
  const sum = new Float32Array(n * n), weight = new Float32Array(n * n);
  const across = (start, step) => {
    for (let i = 0, last = -1; i < n; i++) {
      if (own[start + i * step] === EMPTY) continue;
      const wide = i - last - 1;
      if (last >= 0 && wide > 0 && wide <= widest) for (let q = last + 1; q < i; q++) {
        const k = start + q * step, u = (q - last) / (i - last);
        if (wide > small && top[k] === EMPTY) continue;
        // The nearer the edges, the surer.
        const w = 1 / wide ** 2;
        sum[k] += w * (own[start + last * step] * (1 - u) + own[start + i * step] * u); weight[k] += w;
      }
      last = i;
    }
  };
  for (let i = 0; i < n; i++) { across(i * n, 1); across(i, n); }
  return Int16Array.from(own, (v, k) => (v === EMPTY && weight[k] ? Math.round(sum[k] / weight[k]) : v));
}

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest: the bare `ground`, and `top`, the highest thing the laser met. The points are gigabytes, so only the grids are kept on disk. `survey` is the folder and the start and end of the files' names. */
export async function heights(center, half, { survey, zone, moved = [0, 0] }, say = () => {}) {
  const n = half * 2, file = join(cacheDir, `quebec-${createHash("sha256").update(JSON.stringify([center, half, survey, zone, moved])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { ground: new Int16Array(b.buffer, b.byteOffset, n * n), top: new Int16Array(b.buffer, b.byteOffset + n * n * 2, n * n), n, half }; }
  const [ground, top] = [0, 1].map(() => new Int16Array(new SharedArrayBuffer(n * n * 2)).fill(EMPTY)), queue = squares(center, half, { zone, moved }), all = queue.length;
  say(`Reading ${all} pieces of Quebec's laser scan. The first time takes a while...`);
  let read = 0, missing = 0;
  await Promise.all(Array.from({ length: Math.min(5, all) }, () => new Promise((done, fail) => {
    const w = new Worker(new URL("./quebec-worker.mjs", import.meta.url), { workerData: { center, half, zone, moved, ground, top } });
    const next = () => { const name = queue.pop(); if (name) w.postMessage(`${FILES}/${survey.folder}/${survey.before}${name}${survey.after}.laz`); else w.terminate().then(done); };
    w.on("message", ({ failed, none }) => {
      if (failed) { queue.length = 0; w.terminate(); return fail(new Error(failed)); }
      if (none) missing++;
      if (++read % 10 === 0) say(`Read ${read} of ${all}`);
      next();
    });
    w.on("error", fail);
    next();
  })));
  if (missing === all) throw new Error("Quebec's laser scan has nothing here");
  const filled = whole(ground, top, n);
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.concat([Buffer.from(filled.buffer), Buffer.from(top.buffer)]));
  return { ground: filled, top: Int16Array.from(top), n, half };
}

/** Raises the ground to decks that people walk on and that the survey leaves out of it, such as a boardwalk along a cliff. Each has a `height` in meters above the sea and a `ring` of [latitude, longitude] corners. Higher ground stays. */
export function floored(grid, center, floors) {
  const { ground, half, n } = grid, kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  for (const { ring, height } of floors) cells(ring.map(([lat, lon]) => [((lon - center[1]) * kx) * 2, (lat - center[0]) * METERS * 2]), half, n, (k) => { if (ground[k] < height * 10) ground[k] = Math.round(height * 10); });
  return grid;
}

/** The bare ground, what stands on it and the trees of one town, for its file in `cities/`. `moved` is how many meters east and north OpenStreetMap lies there from the scan. `area` is the center of the map and how far the grid goes from it. Every step asks for a slightly different box, and they all share that grid, because reading it again takes as long as the first time. */
export function quebec({ area, floors = [], ...options }) {
  const kept = new Map(), around = ([s, w, n, e]) => {
    const own = { center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 }, off = Math.max(Math.abs(own.center[0] - area.center[0]) * METERS, Math.abs(own.center[1] - area.center[1]) * METERS * Math.cos((area.center[0] * Math.PI) / 180));
    return own.half - 40 + off <= area.half ? area : own;
  };
  const once = (center, half, say) => { const key = `${center} ${half}`; if (!kept.has(key)) kept.set(key, heights(center, half, options, say).then((grid) => floored(grid, center, floors))); return kept.get(key); };
  /** What stands above the ground, in decimeters. */
  const above = async (center, half, say) => {
    const { ground, top, n } = await once(center, half, say);
    return { up: Int16Array.from(top, (v, k) => (v === EMPTY || ground[k] === EMPTY ? EMPTY : Math.max(0, v - ground[k]))), n, half };
  };
  return {
    around, above,
    async ground(box, say = () => {}) {
      say("Reading bare ground from Quebec's laser scan...");
      const { center, half } = around(box), { ground, n } = await once(center, half, say), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
      return (lat, lon, world) => {
        const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
        for (let j = r - 2; j <= r + 2; j += 2) for (let i = c - 2; i <= c + 2; i += 2) if (i >= 0 && j >= 0 && i < n && j < n && ground[j * n + i] !== EMPTY) seen.push(ground[j * n + i]);
        return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : world < 20 ? null : undefined;
      };
    },
    /** How high raised roads stand, for `bridges` in a city's file: it takes a spot and the height that was expected there, in meters above the sea. */
    async decks(box, say = () => {}) {
      const { center, half } = around(box), { ground, top, n } = await once(center, half, say), kx = METERS * Math.cos((center[0] * Math.PI) / 180), at = decksIn({ up: ground }, { up: top, n }, { half, low: 0 }), even = (v) => Math.round(v * 1e5) / 1e5;
      return (lat, lon, expected) => {
        const east = even((lon - center[1]) * kx), north = even((lat - center[0]) * METERS), up = at(east, north, expected);
        if (up !== null) return up;
        // The survey takes some short overpasses for ground. One shows by the road or river well below it, close by.
        const c = Math.floor(east + half), r = Math.floor(half - north), v = top[r * n + c];
        if (!(c >= 24 && r >= 24 && c < n - 24 && r < n - 24) || v === EMPTY || Math.abs(v - ground[r * n + c]) > 10) return null;
        for (let j = r - 24; j <= r + 24; j += 3) for (let i = c - 24; i <= c + 24; i += 3) if (ground[j * n + i] !== EMPTY && v - ground[j * n + i] > 35) return v / 10;
        return null;
      };
    },
    settled: async (pieces, box) => { const { center, half } = around(box); return settled(pieces, await above(center, half), center); },
    trees: (how) => async (box) => { const { center, half } = around(box); return treesIn(await above(center, half), center, how); },
  };
}

/** How the squares of a tile are placed on the grid, every 100 m, for the worker. */
export function placer(url, center, zone, moved) {
  const [, east, north] = /(\d{3})(\d{4})F\d\d[^/]*$/.exec(url).map(Number), from = fromMtm(zone), kx = METERS * Math.cos((center[0] * Math.PI) / 180), W = 13, x0 = east * 1000 - 100, y0 = north * 1000 - 100;
  const knots = Float64Array.from({ length: W * W * 2 }, (_, k) => { const i = k >> 1, [lat, lon] = from(x0 + (i % W) * 100, y0 + Math.floor(i / W) * 100); return k & 1 ? (lat - center[0]) * METERS + moved[1] : (lon - center[1]) * kx + moved[0]; });
  const spot = [0, 0];
  return (x, y) => {
    const u = (x - x0) / 100, v = (y - y0) / 100, i = Math.max(0, Math.min(W - 2, Math.floor(u))), j = Math.max(0, Math.min(W - 2, Math.floor(v))), p = u - i, q = v - j, a = (j * W + i) * 2;
    for (const m of [0, 1]) spot[m] = (knots[a + m] * (1 - p) + knots[a + 2 + m] * p) * (1 - q) + (knots[a + W * 2 + m] * (1 - p) + knots[a + W * 2 + 2 + m] * p) * q;
    return spot;
  };
}
