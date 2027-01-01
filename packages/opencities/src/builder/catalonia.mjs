// Catalonia's laser scan from the air, which its mapping institute (ICGC) shares under CC BY 4.0 as clouds of points, flown from 2021 to 2023. Every point is marked as ground, water, roof, plant or bridge, and has the color that a photo from the same flight gave it.
// Any town in Catalonia can use it. Give its file in `cities/` a `box` and an `area`, as `es-badalona.mjs` does.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import proj4 from "proj4";
import { METERS } from "./geo.mjs";
import { cacheDir } from "./net.mjs";
import { fitRoofs, paintOf } from "./prague.mjs";
import { whole } from "./quebec.mjs";
import { EMPTY, lowered, treesIn } from "./scotland.mjs";

export const ICGC = { name: "Institut Cartogràfic i Geològic de Catalunya (ICGC), LiDAR Territorial v3.1 (2021 to 2023), edited by OpenCities", license: "CC-BY-4.0", url: "https://www.icgc.cat/ca/Geoinformacio-i-mapes/Dades-i-productes/Elevacions/Elevacions-territorial/LiDAR-Territorial" };
const FILES = "https://datacloud.icgc.cat/datacloud/lidar-territorial/vigent/laz_unzip";
const UTM = proj4("+proj=utm +zone=31 +ellps=GRS80 +units=m +no_defs");
const GRIDS = ["ground", "roof", "plant", "deck"];

/** The file of one square of 1 km, from the kilometers east and north of its southwest corner. */
export const fileOf = (east, north) => `${FILES}/full10km${Math.floor(east / 10)}${Math.floor((north % 1000) / 10)}/lidar-territorial-full1km${east}${String(north % 1000).padStart(3, "0")}.laz`;

/** The files that a map needs. */
export function squares(center, half) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180), out = new Set(), steps = Math.ceil((half * 2) / 200);
  for (let j = 0; j <= steps; j++) for (let i = 0; i <= steps; i++) {
    const [e, n] = UTM.forward([center[1] + (-half + (i * half * 2) / steps) / kx, center[0] + (-half + (j * half * 2) / steps) / METERS]);
    out.add(fileOf(Math.floor(e / 1000), Math.floor(n / 1000)));
  }
  return [...out].sort();
}

/** Turns the survey's meters into meters east and north of the center. The two grids are hardly curved over 100 m, so only every 100 m is worked out in full. */
export function placer(url, center) {
  const [, east, north] = /full1km(\d{3})(\d{3})\.laz$/.exec(url).map(Number), kx = METERS * Math.cos((center[0] * Math.PI) / 180), W = 13, x0 = east * 1000 - 100, y0 = (4000 + north) * 1000 - 100;
  const knots = Float64Array.from({ length: W * W * 2 }, (_, k) => { const i = k >> 1, [lon, lat] = UTM.inverse([x0 + (i % W) * 100, y0 + Math.floor(i / W) * 100]); return k & 1 ? (lat - center[0]) * METERS : (lon - center[1]) * kx; });
  const spot = [0, 0];
  return (x, y) => {
    const u = (x - x0) / 100, v = (y - y0) / 100, i = Math.max(0, Math.min(W - 2, Math.floor(u))), j = Math.max(0, Math.min(W - 2, Math.floor(v))), p = u - i, q = v - j, a = (j * W + i) * 2;
    for (const m of [0, 1]) spot[m] = (knots[a + m] * (1 - p) + knots[a + 2 + m] * p) * (1 - q) + (knots[a + W * 2 + m] * (1 - p) + knots[a + W * 2 + 2 + m] * p) * q;
    return spot;
  };
}

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest: the bare `ground`, and the highest `roof`, `plant` and bridge `deck`. `color` holds red, green and blue of each spot of roof. The points are gigabytes, so only the grids are kept on disk. */
export async function heights(center, half, say = () => {}) {
  const n = half * 2, cells = n * n, file = join(cacheDir, `catalonia-${createHash("sha256").update(JSON.stringify([center, half])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) {
    const b = readFileSync(file);
    return { ...Object.fromEntries(GRIDS.map((name, i) => [name, new Int16Array(b.buffer, b.byteOffset + i * cells * 2, cells)])), color: new Uint32Array(b.buffer, b.byteOffset + GRIDS.length * cells * 2, cells), n, half };
  }
  const shared = Object.fromEntries([...GRIDS, "top"].map((name) => [name, new Int16Array(new SharedArrayBuffer(cells * 2)).fill(EMPTY)])), color = new Uint32Array(new SharedArrayBuffer(cells * 4));
  const queue = squares(center, half), all = queue.length;
  say(`Reading ${all} pieces of Catalonia's laser scan, about 250 MB each. The first time takes most of an hour...`);
  let read = 0, missing = 0;
  await Promise.all(Array.from({ length: Math.min(5, all) }, () => new Promise((done, fail) => {
    const w = new Worker(new URL("./catalonia-worker.mjs", import.meta.url), { workerData: { center, half, ...shared, color } });
    const next = () => { const url = queue.pop(); if (url) w.postMessage(url); else w.terminate().then(done); };
    w.on("message", ({ failed, none }) => {
      if (failed) { queue.length = 0; w.terminate(); return fail(new Error(failed)); }
      if (none) missing++;
      if (++read % 5 === 0) say(`Read ${read} of ${all}`);
      next();
    });
    w.on("error", fail);
    next();
  })));
  if (missing === all) throw new Error("Catalonia's laser scan has nothing here");
  // Copied as a whole: `from` walks a shared grid spot by spot, and runs out of memory on a wide map.
  const out = { ...Object.fromEntries(GRIDS.map((name) => [name, new Int16Array(shared[name])])), color: new Uint32Array(color), n, half };
  out.ground = whole(out.ground, new Int16Array(shared.top), n);
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.concat([...GRIDS.map((name) => out[name]), out.color].map((a) => Buffer.from(a.buffer))));
  return out;
}

/** What one kind of thing measures above the ground, in decimeters. */
function above(up, ground) {
  const out = new Int16Array(up.length).fill(EMPTY);
  for (let k = 0; k < up.length; k++) if (up[k] !== EMPTY && ground[k] !== EMPTY) out[k] = Math.max(0, up[k] - ground[k]);
  return out;
}

/** A roof's color, from the sunny half of its spots, so that shade doesn't make it gray. */
export function roofColor(seen) {
  const spots = seen.map((v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255]).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]), clay = spots.filter(([r, g, b]) => r > g * 1.12 && r > b * 1.18), sunny = clay.length > spots.length * 0.4 ? clay.slice(clay.length >> 1) : spots.slice(spots.length >> 1);
  return sunny.length ? paintOf([0, 1, 2].map((k) => sunny.reduce((s, q) => s + q[k], 0) / sunny.length)) : "";
}

/** The bare ground, the roofs, the bridges and the trees of one town, for its file in `cities/`. `area` is the center of the map and how far the grid goes from it. Every step asks for a slightly different box, and they all share that grid. */
export function catalonia({ area }) {
  const kept = new Map(), around = ([s, w, n, e]) => {
    const own = { center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 }, off = Math.max(Math.abs(own.center[0] - area.center[0]) * METERS, Math.abs(own.center[1] - area.center[1]) * METERS * Math.cos((area.center[0] * Math.PI) / 180));
    return own.half - 40 + off <= area.half ? area : own;
  };
  const once = (box, say) => { const { center, half } = around(box), key = `${center} ${half}`; if (!kept.has(key)) kept.set(key, heights(center, half, say).then((grid) => ({ ...grid, center }))); return kept.get(key); };
  const spotOf = ({ center, half }, lat, lon) => [Math.floor((lon - center[1]) * METERS * Math.cos((center[0] * Math.PI) / 180) + half), Math.floor(half - (lat - center[0]) * METERS)];
  const middle = (up, n, c, r, far, step) => { const seen = []; for (let j = r - far; j <= r + far; j += step) for (let i = c - far; i <= c + far; i += step) if (i >= 0 && j >= 0 && i < n && j < n && up[j * n + i] !== EMPTY) seen.push(up[j * n + i]); return { seen: seen.length, up: seen.sort((a, b) => a - b)[seen.length >> 1] / 10 }; };
  return {
    once,
    async ground(box, say = () => {}) {
      say("Reading bare ground from Catalonia's laser scan...");
      const grid = await once(box, say);
      return (lat, lon, world) => { const { seen, up } = middle(grid.ground, grid.n, ...spotOf(grid, lat, lon), 2, 2); return seen ? up : world < 20 ? null : undefined; };
    },
    async roofs(buildings, box, { drawn = [], say = () => {} } = {}) {
      say("Reading roofs from Catalonia's laser scan...");
      const { ground, roof, color, n, half, center } = await once(box, say);
      return lowered(buildings, fitRoofs(buildings, { up: above(roof, ground), n, half, center, drawn, say, paint: (spots) => roofColor(spots.map(([c, r]) => color[r * n + c])), whose: "laser scan", newer: true, stepped: true }));
    },
    /** How high raised roads stand, for `bridges` in a city's file, in meters above the sea. Null where the survey saw no bridge. Beside a short bridge it can see the road above or the edge of another one, which `doubt` says. */
    async decks(box, say = () => {}) {
      const grid = await once(box, say);
      return Object.assign((lat, lon) => { const { seen, up } = middle(grid.deck, grid.n, ...spotOf(grid, lat, lon), 2, 1); return seen >= 8 ? up : null; }, { doubt: true, every: true });
    },
    /** Trees at the tops of their crowns. The survey marks plants, so roofs and masts need no guessing. */
    trees: (how) => async (box, say) => { const { ground, plant, n, half, center } = await once(box, say); return treesIn({ up: above(plant, ground), n, half }, center, { rough: 0, ...how }); },
  };
}
