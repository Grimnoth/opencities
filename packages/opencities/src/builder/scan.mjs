// Public laser scans, as square meter grids of what stands where: the US (USGS 3D Elevation Program), and cities elsewhere that share their own.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { EARTH, inside } from "./geo.mjs";
import { DUBLIN_SCAN } from "./dublin.mjs";
import { cacheDir, getJson } from "./net.mjs";
import { TURKU_SCAN } from "./turku.mjs";
import { filesOf, newerThan, scansAt } from "./usgs.mjs";

export const EMPTY = -32768;
const KINDS = ["ground", "roof", "plant", "bridge", "other"], STORE = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/";
const yearOf = (name) => Math.max(0, ...(name.match(/(?:19|20)\d\d/g) ?? []).map(Number), ...(name.match(/_[A-Z]?(\d\d)$/) ? [2000 + Number(name.slice(-2))] : []));

/** Scans that a city shares as plain files. Each has a `box` of [south, west, north, east], lists the names of its files around a spot in `tiles`, and says in `placer` where a file's own coordinates are. To add one, its points must be sorted into ground, roofs and plants with the usual numbers. One that isn't has `unsorted`, and a `sort` that finds the ground. */
const OWN = [TURKU_SCAN, DUBLIN_SCAN];
const US = { name: "US Geological Survey 3DEP", license: "Public domain", url: "https://www.usgs.gov/3d-elevation-program" };

/** Scans that mark everything high above the street as noise (18), tall towers included. Dallas's stops at about 45 m, Southwest Florida's at about 50 m, and Minneapolis's at about 77 m, so their skylines are only in those points. */
export const LOFTY = new Set(["TX_Pecos_Dallas_B3_2018", "MN_CentralMissRiver_4_B22", "USGS_LPC_FL_Southwest_A_2018_LAS_2019", "USGS_LPC_FL_Southwest_B_2018_LAS_2019"]);

/** Adds the high points of a scan like that to its other points. A roof has points at its own height all around it, and a bird or a speck of dust doesn't. */
export function withHigh(other, high, n) {
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const k = r * n + c, v = high[k];
    if (v === EMPTY || v <= other[k]) continue;
    let near = 0;
    for (let j = Math.max(0, r - 2); j <= Math.min(n - 1, r + 2); j++) for (let i = Math.max(0, c - 2); i <= Math.min(n - 1, c + 2); i++) { const o = high[j * n + i]; if (o !== EMPTY && Math.abs(o - v) < 40) near++; }
    if (near >= 5) other[k] = v;
  }
  return other;
}

/** How much older than the newest scan another may be and still fill its gaps, in years. */
const RECENT = 10;

/** The public scans that a square map needs, the newest first. Another one is added only where the newer ones stop inside the map, as at a county line. A newer one that is only shared as plain files comes alone, with the `files` that a map this size needs. */
export async function scansFor(center, half, say = () => {}) {
  const [lat, lon] = center, own = OWN.find(({ box: [s, w, n, e] }) => lat > s && lat < n && lon > w && lon < e);
  if (own) return [{ name: own.name, year: own.year, source: own.source, unsorted: own.unsorted }];
  const all = await getJson("https://raw.githubusercontent.com/hobuinc/usgs-lidar/master/boundaries/resources.geojson");
  const store = pickScans(all.features, center, half).map((s) => ({ ...s, source: US }));
  try {
    const newer = newerThan(store, await scansAt(center)), files = newer && (await filesOf(newer, center, half, say));
    if (files) return [{ name: newer.name, year: newer.year, source: US, files }];
    if (newer && store.length) say(`So the older ${store[0].name} is used.`);
  } catch (e) { if (!store.length) throw e; say(`Couldn't look for a newer laser scan (${e.message}), so the ${store[0].year} one is used. Run this again later to try once more.`); }
  return store;
}

/** Goes through the scans from new to old, and keeps each one that covers some spot no newer one does. Exported for its test. */
export function pickScans(features, [lat, lon], half) {
  const dy = half / 111320, dx = dy / Math.cos((lat * Math.PI) / 180), steps = [-0.95, -0.7, -0.45, -0.2, 0, 0.2, 0.45, 0.7, 0.95];
  const spots = steps.flatMap((y) => steps.map((x) => [lon + x * dx, lat + y * dy])), covered = new Set(), out = [];
  const known = features.map((f) => ({ name: f.properties.name, year: yearOf(f.properties.name), shape: f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates] }));
  const holds = (shape, spot) => shape.some(([outer, ...holes]) => inside(spot, outer) && !holes.some((h) => inside(spot, h))), middle = known.filter((s) => holds(s.shape, [lon, lat])).sort((a, b) => b.year - a.year)[0];
  if (!middle) return [];
  // The scan under the middle of the map comes first, so a map that one scan covers reads what it always did.
  for (const s of [middle, ...known.filter((s) => s !== middle).sort((a, b) => b.year - a.year)]) {
    if (s !== middle && s.year < middle.year - RECENT) continue;
    const fresh = spots.flatMap((p, i) => (!covered.has(i) && holds(s.shape, p) ? [i] : []));
    if (s !== middle && !fresh.length) continue;
    fresh.forEach((i) => covered.add(i));
    out.push({ name: s.name, year: s.year });
  }
  return out;
}

/** Fills the parts of a scan where it saw nothing at all, in squares of 32 m, from the next one. Returns how many it filled. */
export function fillScan(scan, next, SIZE = 32, blocks = null) {
  const { n } = scan, kinds = KINDS.filter((k) => scan[k] && next[k]);
  let filled = 0;
  for (let r0 = 0; r0 < n; r0 += SIZE) for (let c0 = 0; c0 < n; c0 += SIZE) {
    const r1 = Math.min(n, r0 + SIZE), c1 = Math.min(n, c0 + SIZE);
    let seen = false;
    for (let r = r0; r < r1 && !seen; r++) for (let k = r * n + c0; k < r * n + c1; k++) if (kinds.some((kind) => scan[kind][k] !== EMPTY)) { seen = true; break; }
    if (seen) continue;
    let some = false;
    for (const kind of kinds) for (let r = r0; r < r1; r++) { const row = next[kind].subarray(r * n + c0, r * n + c1); some ||= row.some((v) => v !== EMPTY); scan[kind].set(row, r * n + c0); }
    if (some) { filled++; blocks?.push([r0, r1, c0, c1]); }
  }
  return filled;
}

/** How deep to read a US scan. Its points are at most a meter apart at that depth. A scan of half a state needs more steps than one of a city.
 * One that only fills gaps starts from less, because a small, dense scan has many times more points at depth 10 than a map can show. */
export const depthOf = ({ bounds, span }, fills = false) => { let d = fills ? 7 : 10; while (d < 14 && (bounds[3] - bounds[0]) / 2 ** d / span > 1) d++; return d; };

/** The pieces of a US scan that touch a square map. */
export async function piecesOf(root, center, half, depth) {
  const box = (await getJson(`${root}ept.json`)).bounds, size = box[3] - box[0];
  const stretch = 1 / Math.cos((center[0] * Math.PI) / 180), mx = ((center[1] * Math.PI) / 180) * EARTH, my = Math.asinh(Math.tan((center[0] * Math.PI) / 180)) * EARTH, k = half * stretch;
  const near = (key) => { const [d, x, y] = key.split("-").map(Number), w = size / 2 ** d, e = box[0] + x * w, u = box[1] + y * w; return d <= depth && e < mx + k && e + w > mx - k && u < my + k && u + w > my - k; };
  const tiles = new Set();
  for (let pages = ["0-0-0-0"]; pages.length; ) {
    const more = [];
    // One scan can have 19,000 pages. Asking for all of them at once makes the connections time out.
    const left = [...pages], read = async () => { for (let p; (p = left.pop()); ) for (const [key, count] of Object.entries(await getJson(`${root}ept-hierarchy/${p}.json`))) if (near(key)) { if (count === -1) more.push(key); else if (count > 0) tiles.add(key); } };
    await Promise.all(Array.from({ length: 48 }, read));
    pages = more.filter((p) => !tiles.has(p));
  }
  return tiles;
}

/** Heights in decimeters above the sea for every square meter, row by row from the northwest. `depth` is worked out from the scan unless it is given. */
export async function readScan({ name, files }, center, half, { depth, fills = false, say = () => {} } = {}) {
  depth ??= files || OWN.some((o) => o.name === name) ? 10 : depthOf(await getJson(`${STORE}${name}/ept.json`), fills);
  const n = half * 2, key = createHash("sha256").update(JSON.stringify([name, center, half, depth, LOFTY.has(name) ? "high" : 1])).digest("hex").slice(0, 20), file = (k) => join(cacheDir, `scan-${key}-${k}.bin`);
  if (KINDS.every((k) => existsSync(file(k)))) return { n, half, ...Object.fromEntries(KINDS.map((k) => { const b = readFileSync(file(k)); return [k, new Int16Array(b.buffer, b.byteOffset, n * n)]; })) };
  const own = OWN.find((o) => o.name === name), root = `${STORE}${name}/`, tiles = files ?? (own ? new Set(own.tiles(center, half)) : await piecesOf(root, center, half, depth)), whole = Boolean(own || files);
  const grids = Object.fromEntries([...KINDS, ...(LOFTY.has(name) ? ["high"] : [])].map((k) => [k, new Int16Array(new SharedArrayBuffer(n * n * 2)).fill(EMPTY)]));
  const queue = [...tiles], total = queue.length, crew = Math.min(total, files ? 4 : Math.max(2, Math.min(8, availableParallelism() - (whole ? 1 : 3))));
  say(`Reading ${total} ${files ? `files (${(files.reduce((t, f) => t + f.size, 0) / 1e9).toFixed(1)} GB)` : "tiles"} of the laser scan ${name}...`);
  let done = 0, told = 0;
  const workers = [];
  try {
    await Promise.all(Array.from({ length: crew }, () => new Promise((finish, fail) => {
      const worker = new Worker(new URL("./scan-worker.mjs", import.meta.url), { workerData: { root, center, half, n, grids, own: own?.name } });
      workers.push(worker);
      let out = 0;
      const next = () => { const key = queue.pop(); if (key) { out++; worker.postMessage(key); } else if (!out) worker.terminate().then(() => finish()); };
      worker.on("error", fail);
      worker.on("message", (m) => {
        if (m.failed) return fail(new Error(m.failed));
        out--; done++;
        if (done / total >= told + 0.2) { told = Math.floor((done / total) * 5) / 5; say(`  ${Math.round(told * 100)}%`); }
        next();
      });
      // Several downloads wait at once while one tile is being read. Whole files are a hundred times larger.
      for (let i = 0; i < (files ? 1 : whole ? 2 : 6); i++) next();
    })));
  } catch (error) {
    queue.length = 0;
    await Promise.allSettled(workers.map((w) => w.terminate()));
    throw error;
  }
  if (grids.high) withHigh(grids.other, grids.high, n);
  own?.sort?.(grids, n);
  mkdirSync(cacheDir, { recursive: true });
  for (const k of KINDS) writeFileSync(file(k), Buffer.from(grids[k].buffer));
  return { n, half, ...Object.fromEntries(KINDS.map((k) => [k, grids[k]])) };
}

/** How high roofs stand above the sea, and which ground is bare, from every US scan that covers a map. Used where a finished map gets houses it lacked. */
export async function roofScan(center, half, say = () => {}) {
  const scans = await scansFor(center, half, say);
  let whole = null;
  for (const from of scans) {
    const { n, ground, roof, other } = await readScan(from, center, half, { say, fills: true });
    // Some scans don't say what a roof is, so the highest points inside an outline have to do.
    const s = { n, half, ground, roof: roof.map((v, k) => (v === EMPTY ? other[k] : v)) };
    if (whole) fillScan(whole, s); else whole = s;
  }
  return whole;
}
