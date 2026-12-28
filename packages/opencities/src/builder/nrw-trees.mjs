// Every tree of North Rhine-Westphalia that is at least 3 m tall, from the state's own laser scan. The state doesn't say which points are trees, but a tree gives itself away:
// a laser pulse that meets leaves and twigs comes back several times, and one that meets a roof comes back once.
// The state's height model from summer photos then confirms each one, because wires and scaffolding look like twigs to a laser.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { cacheDir, getJson } from "./net.mjs";
import { fromGrid, tilesFor } from "./nrw.mjs";

const HEIGHTS = "https://www.opengeodata.nrw.de/produkte/geobasis/hm", SCAN = `${HEIGHTS}/3dm_l_las/3dm_l_las`, SUMMER = `${HEIGHTS}/ndom50_tiff/ndom50_tiff`;
export const NRW_TREES = { name: "Geobasis NRW, 3D-Messdaten Laserscanning and normalisiertes Digitales Oberflächenmodell (nDOM50)", license: "Datenlizenz Deutschland Zero 2.0", url: `${SCAN}/`, used: "Positions and heights of trees" };

/** One file covers a kilometer, and is read in squares of half a meter, row by row from the northwest. */
const SIDE = 1000, N = SIDE * 2;
/** Meters above the ground: what counts as standing on it, the smallest tree, and the tallest. */
const LOW = 2.5, LEAST = 3, MOST = 45;
/** Meters around a very tall one in which other trees should stand. What is closer than `ARM` may be another arm of the same pylon. */
const LONELY = 30, ARM = 8;
/** Numbers kept for each treetop: decimeters east and north of the file's southwest corner, its height by laser and in summer in decimeters, and how many squares around it are plants and how many are something solid. */
export const KEPT = 6;

/**
 * What the scan says about each half meter: the highest point, how many points stand above the ground, and how many of those came from a pulse with several echoes.
 * `each` calls back with every point as [meters east, meters north, meters above the sea, kind, echoes]. Ground is 2, or 26 where the state filled a gap. Water is 9 and a bridge 17. Birds and cellars, 18 and 24, are left out.
 */
export function gridOf(count, each) {
  const cell = new Uint32Array(count), up = new Float32Array(count), many = new Uint8Array(count), ground = new Float32Array(SIDE * SIDE).fill(Infinity);
  let n = 0;
  each((x, y, z, kind, echoes) => {
    if (x < 0 || y < 0 || x >= SIDE || y >= SIDE || kind === 18 || kind === 24) return;
    const c = Math.floor(x * 2), r = Math.min(N - 1, Math.floor((SIDE - y) * 2));
    if (kind === 2 || kind === 26 || kind === 9 || kind === 17) { const k = (r >> 1) * SIDE + (c >> 1); if (z < ground[k]) ground[k] = z; return; }
    cell[n] = r * N + c; up[n] = z; many[n++] = +(echoes > 1);
  });
  // No pulse reaches the ground under a house, so its edges grow inward until they meet.
  for (let left = Infinity; left; ) {
    const before = ground.slice(), was = left;
    left = 0;
    for (let r = 0; r < SIDE; r++) for (let c = 0; c < SIDE; c++) {
      const k = r * SIDE + c;
      if (before[k] < Infinity) continue;
      let sum = 0, seen = 0;
      for (let j = Math.max(0, r - 1); j <= Math.min(SIDE - 1, r + 1); j++) for (let i = Math.max(0, c - 1); i <= Math.min(SIDE - 1, c + 1); i++) { const v = before[j * SIDE + i]; if (v < Infinity) { sum += v; seen++; } }
      if (seen) ground[k] = sum / seen; else left++;
    }
    if (left === was) break;
  }
  const top = new Float32Array(N * N), all = new Uint16Array(N * N), split = new Uint16Array(N * N);
  for (let p = 0; p < n; p++) {
    const k = cell[p], tall = up[p] - ground[(Math.floor(k / N) >> 1) * SIDE + ((k % N) >> 1)];
    if (!(tall >= LOW && tall <= 60)) continue;
    if (tall > top[k]) top[k] = tall;
    all[k]++; split[k] += many[p];
  }
  return { top, all, split };
}

/** Which half meters are plants: at least a third of the points within 1 m came from pulses with several echoes. */
export function plantsOf({ top, all, split }) {
  const W = N + 1, sums = [all, split].map((a) => { const s = new Float64Array(W * W); for (let r = 0; r < N; r++) for (let c = 0, row = 0; c < N; c++) { row += a[r * N + c]; s[(r + 1) * W + c + 1] = s[r * W + c + 1] + row; } return s; }), out = new Uint8Array(N * N);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const r0 = Math.max(0, r - 2) * W, r1 = Math.min(N, r + 3) * W, c0 = Math.max(0, c - 2), c1 = Math.min(N, c + 3), [points, echoes] = sums.map((s) => s[r1 + c1] - s[r0 + c1] - s[r1 + c0] + s[r0 + c0]);
    if (points >= 3 && echoes >= points * 0.35) out[r * N + c] = 1;
  }
  return out;
}

/** The treetops, as `KEPT` numbers each. `summer` is how far everything stood above the ground when the leaves were out, on the same grid. Without it, what the laser saw counts twice. */
export function treetopsOf({ top, ...counts }, summer = null) {
  const plant = plantsOf({ top, ...counts }), wide = new Float32Array(N * N), across = new Float32Array(N * N), crown = new Float32Array(N * N), out = [], own = (k) => (plant[k] ? top[k] : 0), BLUR = [1, 4, 6, 4, 1];
  // Twigs leave gaps, so each spot first takes its highest neighbor. A little blur then makes one crown one hill.
  for (let r = 1; r + 1 < N; r++) for (let c = 1; c + 1 < N; c++) { const k = r * N + c; if (plant[k]) wide[k] = Math.max(own(k), own(k - 1), own(k + 1), own(k - N), own(k + N)); }
  for (const [from, to, step] of [[wide, across, 1], [across, crown, N]]) for (let r = 2; r + 2 < N; r++) for (let c = 2; c + 2 < N; c++) { const k = r * N + c; let sum = 0; for (let i = -2; i <= 2; i++) sum += from[k + i * step] * BLUR[i + 2]; to[k] = sum / 16; }
  for (let r = 2; r + 2 < N; r++) for (let c = 2; c + 2 < N; c++) {
    const k = r * N + c, tall = crown[k];
    if (!plant[k] || tall < LEAST) continue;
    // A tall tree has a wide crown, so its next neighbor stands further away.
    const reach = Math.min(9, Math.round(2.5 + 0.009 * tall * tall));
    let highest = true, peak = 0, leaves = 0, solid = 0, green = 0;
    for (let j = -reach; j <= reach && highest; j++) for (let i = -reach; i <= reach; i++) {
      if (i * i + j * j > reach * reach || r + j < 0 || c + i < 0 || r + j >= N || c + i >= N) continue;
      const o = crown[k + j * N + i];
      if (o > tall || (o === tall && (j < 0 || (!j && i < 0)))) { highest = false; break; }
    }
    if (!highest) continue;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      if (r + j < 0 || c + i < 0 || r + j >= N || c + i >= N) continue;
      const o = k + j * N + i;
      if (summer?.[o] < 80) green = Math.max(green, summer[o]);
      if (Math.max(Math.abs(i), Math.abs(j)) < 4) peak = Math.max(peak, own(o));
      if (i * i + j * j > 17) continue;
      if (plant[o]) leaves++; else if (top[o]) solid++;
    }
    if (peak <= MOST) out.push(Math.round(c * 5 + 2.5), Math.round(SIDE * 10 - r * 5 - 2.5), Math.round(peak * 10), Math.round((summer ? green : peak) * 10), leaves, solid);
  }
  return Uint16Array.from(out);
}

/** Whether a treetop is a real tree: mostly plants around it, not the edge of a roof, and still there in summer. */
export const isTree = ([, , tall, green, leaves, solid]) => leaves >= 20 && solid < leaves * 0.35 && green >= Math.max(20, tall * 0.5);

/** The state's height models are plain pictures of floating numbers, with one row of pixels after another. */
export function readHeights(b) {
  const at = b.readUInt32LE(4), tags = {};
  if (b.toString("latin1", 0, 2) !== "II" || b.readUInt16LE(2) !== 42) throw new Error("A height model came back in another form.");
  for (let i = 0, n = b.readUInt16LE(at); i < n; i++) { const p = at + 2 + i * 12, short = b.readUInt16LE(p + 2) === 3, count = b.readUInt32LE(p + 4); tags[b.readUInt16LE(p)] = { count, value: short && count === 1 ? b.readUInt16LE(p + 8) : b.readUInt32LE(p + 8) }; }
  if (tags[256]?.value !== N || tags[257]?.value !== N || tags[258]?.value !== 32 || tags[259]?.value !== 1 || tags[339]?.value !== 3 || tags[322]) throw new Error("A height model came back in another form.");
  const out = new Float32Array(N * N), { count, value } = tags[273], rows = tags[278].value;
  for (let s = 0; s < count; s++) for (let i = 0, from = count > 1 ? b.readUInt32LE(value + s * 4) : value, end = Math.min(N, (s + 1) * rows) * N - s * rows * N; i < end; i++) out[s * rows * N + i] = b.readFloatLE(from + i * 4);
  return out;
}

/** Two files that meet each find a crown on their edge. The taller of two tops within 2 m stays. */
export function withoutTwins(list) {
  const cells = new Map(), key = (x, y) => x * 1e7 + y, out = [];
  for (const t of [...list].sort((a, b) => b[2] - a[2])) {
    const x = Math.floor(t[0] / 2), y = Math.floor(t[1] / 2);
    let twin = false;
    for (let i = -1; i <= 1 && !twin; i++) for (let j = -1; j <= 1; j++) if (cells.get(key(x + i, y + j))?.some((o) => Math.hypot(o[0] - t[0], o[1] - t[1]) < 2)) { twin = true; break; }
    if (twin) continue;
    if (!cells.has(key(x, y))) cells.set(key(x, y), []);
    cells.get(key(x, y)).push(t);
    out.push(t);
  }
  return out;
}

/** Drops what stands as tall as a wood with nothing half as tall around it. Pylons and masts echo like twigs, in summer too, and around Oelde half of what this drops is one on the map. */
export function withoutMasts(list) {
  const cells = new Map(), key = (x, y) => x * 1e7 + y, cell = ([x, y]) => [Math.floor(x / LONELY), Math.floor(y / LONELY)];
  for (const t of list) { const k = key(...cell(t)), l = cells.get(k); if (l) l.push(t); else cells.set(k, [t]); }
  return list.filter((t) => {
    if (t[2] < 25) return true;
    const [x, y] = cell(t);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cells.get(key(x + i, y + j)) ?? []) { const far = Math.hypot(o[0] - t[0], o[1] - t[1]); if (far > ARM && far < LONELY && o[2] >= t[2] / 2) return true; }
    return false;
  });
}

/** The treetops in each file, by its name. A file is about 75 MB, so only what was found in it is kept, in `.cache/`. The state's server refuses many data centers: run this at home, and take the small files along. */
export async function readTiles(tiles, say = () => {}) {
  const file = (t) => join(cacheDir, `nrw-trees-1-${t}.bin`), missing = tiles.filter((t) => !existsSync(file(t)));
  if (missing.length) {
    const listed = async (folder) => new Set((await getJson(`${folder}/index.json`)).datasets.flatMap((d) => d.files.map((f) => f.name))), [scans, summers] = [await listed(SCAN), await listed(SUMMER)];
    const newest = (t) => [...summers].filter((f) => f.startsWith(`ndom50_32${t}_1_nw_`)).sort().at(-1), jobs = missing.map((t) => ({ tile: t, scan: `3dm_32_${t}_1_nw.laz`, summer: newest(t) })).filter((j) => scans.has(j.scan)).map((j) => ({ ...j, scan: `${SCAN}/${j.scan}`, summer: j.summer && `${SUMMER}/${j.summer}` })), total = jobs.length;
    say(`Reading trees from ${total} files of the state's laser scan...`);
    mkdirSync(cacheDir, { recursive: true });
    let done = 0;
    await Promise.all(Array.from({ length: Math.max(1, Math.min(4, availableParallelism() - 2, total)) }, () => new Promise((finish, fail) => {
      const worker = new Worker(new URL("./nrw-tree-worker.mjs", import.meta.url)), next = () => { const job = jobs.shift(); if (job) worker.postMessage(job); else worker.terminate().then(() => finish()); };
      worker.on("error", fail);
      worker.on("message", ({ tile, found, failed }) => {
        if (failed) { jobs.length = 0; worker.terminate(); return fail(new Error(failed)); }
        writeFileSync(file(tile), Buffer.from(found.buffer, found.byteOffset, found.byteLength));
        if (++done % 10 === 0 || done === total) say(`  ${done} of ${total}`);
        next();
      });
      next();
    })));
  }
  return new Map(tiles.filter((t) => existsSync(file(t))).map((t) => { const b = readFileSync(file(t)); return [t, new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))]; }));
}

/** Every tree inside a box of [south, west, north, east], with its height in meters. */
export async function nrwTrees(box, say) {
  const all = [];
  for (const [tile, tops] of await readTiles(tilesFor(box).map((t) => t.join("_")), say)) {
    const [east, north] = tile.split("_").map((v) => v * SIDE);
    for (let i = 0; i < tops.length; i += KEPT) { const t = tops.subarray(i, i + KEPT); if (isTree(t)) all.push([east + t[0] / 10, north + t[1] / 10, t[2] / 10]); }
  }
  return withoutMasts(withoutTwins(all)).map(([x, y, tall]) => { const [lon, lat] = fromGrid(x, y); return { lat, lon, tall }; });
}
