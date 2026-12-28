// Belfast's three laser scans from the air, which Northern Ireland shares under the Open Government Licence. The city was flown in 2006, the hills in the east in 2013, and the river, the docks and the coast in 2021. Where two overlap, the newest counts.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { gunzipSync } from "node:zlib";
import { fromIrishGrid } from "./dublin.mjs";
import { EARTH, METERS, area, inside } from "./geo.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { filesIn } from "./poland.mjs";
import { fitRoofs } from "./prague.mjs";
import { lowered, roughness } from "./scotland.mjs";

export const BELFAST = [54.545, -6.02, 54.66, -5.8];
export const EMPTY = -32768;
const LICENSE = "OGL-UK-3.0";
export const COAST = { name: "Department of Agriculture, Environment and Rural Affairs (DAERA) and Bluesky, 2021 NI 3D Coastal Survey, edited by OpenCities", license: LICENSE, url: "https://www.arcgis.com/home/item.html?id=a8cc7cc1603443139e41b9c6ef5b67f1" };
/** The survey asks for exactly these words. */
export const CITY = { name: "Belfast City LIDAR (2006) and River Basin LIDAR (2013), edited by OpenCities", license: LICENSE, url: "https://www.data.gov.uk/dataset/1af1f042-2934-4912-8548-9186303ddb5f/lidar-belfast-city-2006", notice: "Belfast City LIDAR is provided by the Department for Infrastructure (Rivers) with the permission of the copyright owner, Cyient Europe Limited, and licensed under the Open Government Licence v3.0" };

/** The older scans are zips of text files. Each file is a square of 1 km on the Irish Grid, with a height every half meter or meter. */
const OLD = [
  ...["NorthEast", "NorthWest", "SouthEast", "SouthWest"].map((part) => ({ year: 2006, url: `https://opendatani.blob.core.windows.net/dfiriverslidar/BelfastCityLidar_${part}_18032006.zip` })),
  { year: 2013, url: "https://opendatani.blob.core.windows.net/lpslidar/East%20Belfast_29_05_2013.zip" },
];
/** The newest one is a cloud of points for Esri's viewer, which comes in ever finer pieces. */
const POINTS = "https://tiles-eu1.arcgis.com/kswen6BYexuc1SUk/arcgis/rest/services/3D_Coastal_Survey_Full_NI_LAS/SceneServer/layers/0";
const ask = async (path) => { const b = await getBytes(`${POINTS}/${path}`, { tries: 6, timeout: 60_000 }); return b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b; };

/** One list of whole numbers, each written with only as many bits as the largest needs. A long list with few different numbers comes with a table of them. */
function unpack(b, from) {
  const head = b[from], bits = head & 31, size = head >> 6 ? 3 - (head >> 6) : 4, count = b.readUIntLE(from + 1, size);
  let at = from + 1 + size;
  const read = (n, wide) => {
    const out = new Uint32Array(n), end = at + Math.ceil((n * wide) / 8);
    // Kept as an ordinary number, because 32 bits aren't enough for a leftover and the next byte.
    for (let i = 0, held = 0, have = 0; i < n && wide; i++) {
      while (have < wide) { held += b[at++] * 2 ** have; have += 8; }
      out[i] = held % 2 ** wide; held = Math.floor(held / 2 ** wide); have -= wide;
    }
    at = end;
    return out;
  };
  if (!(head & 32)) return [read(count, bits), at];
  const many = b[at++], table = read(many - 1, bits), which = read(count, Math.ceil(Math.log2(many)));
  return [which.map((i) => (i ? table[i - 1] : 0)), at];
}

/** The points of one piece, packed the way Esri's open "LEPCC" describes: rows from south to north, and in each row the steps from one point to the next. Answers with x and y in web mercator and the height above the sea, all in meters. */
export function readPoints(b) {
  if (b.toString("latin1", 0, 5) !== "LEPCC") throw new Error("The coastal survey's points came back in another form.");
  const n = b.readUInt32LE(96), [x0, y0, z0] = [24, 32, 40].map((o) => b.readDoubleLE(o)), [sx, sy, sz] = [72, 80, 88].map((o) => b.readDoubleLE(o) * 2), out = new Float64Array(n * 3);
  let at = 104, k = 0, y = 0;
  // Each long list is cut into blocks of 128, after a list with the lowest number of every block.
  const list = () => { let low, some; const parts = []; [low, at] = unpack(b, at); for (const l of low) { [some, at] = unpack(b, at); for (const v of some) parts.push(l + v); } return parts; };
  const steps = list(), row = list(), xs = list(), zs = list();
  steps.forEach((step, r) => {
    y += step;
    for (let i = 0, x = 0; i < row[r]; i++, k++) { x += xs[k]; out[k * 3] = x0 + x * sx; out[k * 3 + 1] = y0 + y * sy; out[k * 3 + 2] = z0 + zs[k] * sz; }
  });
  if (k !== n) throw new Error("The coastal survey's points are incomplete.");
  return out;
}

/** Calls `each(points, kinds, colors)` for every piece of the 2021 scan around a spot. `fine` is how many points a square meter of the web map must hold before a finer piece is no longer asked for: 0.05 gives about 3 for each real square meter, and Infinity gives all, about 40. */
export async function pointsAround([lat0, lon0], half, each, { fine = 0.05, colors = false } = {}) {
  const wide = (half / METERS) * 1.01, kx = Math.cos((lat0 * Math.PI) / 180), east = (lon) => (lon * Math.PI * EARTH) / 180, north = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * EARTH;
  const [x0, x1, y0, y1] = [east(lon0 - wide / kx), east(lon0 + wide / kx), north(lat0 - wide), north(lat0 + wide)], pages = new Map();
  const node = async (i) => { const p = i >> 6; if (!pages.has(p)) pages.set(p, ask(`nodepages/${p}`).then((b) => JSON.parse(b).nodes)); return (await pages.get(p))[i & 63]; };
  const queue = [0];
  let busy = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (;;) {
      const i = queue.pop();
      if (i === undefined) { if (!busy) return; await new Promise((r) => setTimeout(r, 20)); continue; }
      busy++;
      try {
        const { obb: { center: [x, y], halfSize: [w, h] }, firstChild, childCount, vertexCount, lodThreshold, resourceId } = await node(i);
        if (x + w < x0 || x - w > x1 || y + h < y0 || y - h > y1) continue;
        if (childCount && vertexCount / lodThreshold < fine) { for (let k = 0; k < childCount; k++) queue.push(firstChild + k); continue; }
        const [points, kinds, paint] = await Promise.all([ask(`nodes/${resourceId}/geometries/0`), ask(`nodes/${resourceId}/attributes/8`), colors ? ask(`nodes/${resourceId}/attributes/4`) : null]);
        each(readPoints(points), kinds, paint);
      } finally { busy--; }
    }
  }));
}

/** Numbers out of a text file, much faster than splitting it into words. */
function readGrid(text) {
  const head = text.toString("latin1", 0, 400).split(/\r?\n/).slice(0, 6), [cols, rows, east, north, cell] = head.map((l) => Number(l.trim().split(/\s+/)[1])), up = new Float32Array(cols * rows);
  let at = 0;
  for (let i = 0; i < 6; at++) if (text[at] === 10) i++;
  for (let k = 0; k < up.length; k++) {
    let v = 0, sign = 1, dot = 0, power = "";
    while (text[at] <= 32) at++;
    for (; at < text.length && text[at] > 32; at++) { const c = text[at]; if (power || c === 101 || c === 69) power += String.fromCharCode(c); else if (c === 45) sign = -1; else if (c === 46) dot = 1; else { v = v * 10 + c - 48; if (dot) dot *= 10; } }
    v = (sign * v) / (dot || 1);
    up[k] = power ? v * 10 ** Number(power.slice(1)) : v;
  }
  return { cols, rows, east, north, cell, up };
}

/** Fills the holes between points from the squares next to them, a few times over. */
function close(up, n, times) {
  for (let t = 0; t < times; t++) {
    const was = up.slice();
    for (let r = 1; r + 1 < n; r++) for (let c = 1; c + 1 < n; c++) {
      const k = r * n + c;
      if (was[k] !== EMPTY) continue;
      let sum = 0, seen = 0;
      for (const q of [k - n - 1, k - n, k - n + 1, k - 1, k + 1, k + n - 1, k + n, k + n + 1]) if (was[q] !== EMPTY) { sum += was[q]; seen++; }
      if (seen >= 3) up[k] = Math.round(sum / seen);
    }
  }
}

/** The ground and the top of whatever stands on it, in decimeters above the sea, on a square meter grid around a center, row by row from the northwest, with the last two digits of the year each was measured. Kept on disk, because it takes some minutes. */
async function survey([lat0, lon0], half) {
  const n = half * 2, file = join(cacheDir, `belfast-${createHash("sha256").update(JSON.stringify([lat0, lon0, half])).digest("hex").slice(0, 20)}`), kx = METERS * Math.cos((lat0 * Math.PI) / 180), names = ["ground", "top", "year"];
  if (names.every((q) => existsSync(`${file}-${q}`))) { const [ground, top, year] = names.map((q) => readFileSync(`${file}-${q}`)); return { ground: new Int16Array(ground.buffer, ground.byteOffset, n * n), top: new Int16Array(top.buffer, top.byteOffset, n * n), year, n, half }; }
  const blank = () => new Int16Array(n * n).fill(EMPTY), ground = blank(), top = blank(), year = new Uint8Array(n * n);
  const lay = (from, to, stamp) => { for (let k = 0; k < to.length; k++) if (from[k] !== EMPTY) { to[k] = from[k]; if (stamp) year[k] = stamp; } };
  for (const when of [2006, 2013]) {
    const now = { DTM: blank(), DSM: blank() };
    for (const { url } of OLD.filter((o) => o.year === when)) for (const f of filesIn(await getBytes(url, { timeout: 900_000 }))) {
      const layer = /\/(DTM|DSM)_[^/]*\/[^/]*\.asc$/i.exec(f.name)?.[1].toUpperCase();
      if (!layer) continue;
      const { cols, rows, east, north, cell, up } = readGrid(f.read()), out = now[layer];
      // Straight lines between a file's corners are right to within a centimeter or two.
      const [a, b, c, d] = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => { const [lat, lon] = fromIrishGrid(east + u * cols * cell, north + v * rows * cell); return [(lon - lon0) * kx + half, half - (lat - lat0) * METERS]; });
      if (Math.max(b[0], d[0]) < 0 || Math.min(a[0], c[0]) > n || Math.max(a[1], b[1]) < 0 || Math.min(c[1], d[1]) > n) continue;
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const h = up[r * cols + q];
        if (!(h > -20 && h < 600)) continue;
        const u = (q + 0.5) / cols, v = 1 - (r + 0.5) / rows, x = Math.floor((a[0] * (1 - u) + b[0] * u) * (1 - v) + (c[0] * (1 - u) + d[0] * u) * v), y = Math.floor((a[1] * (1 - u) + b[1] * u) * (1 - v) + (c[1] * (1 - u) + d[1] * u) * v);
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const k = y * n + x, m = Math.round(h * 10);
        if (m > out[k]) out[k] = m;
      }
    }
    for (const g of Object.values(now)) close(g, n, 1);
    lay(now.DTM, ground); lay(now.DSM, top, when % 100);
  }
  const low = blank(), high = blank();
  await pointsAround([lat0, lon0], half, (points, kinds) => {
    for (let i = 0; i < kinds.length; i++) {
      const kind = kinds[i];
      if (kind === 7 || kind === 18) continue;
      const lat = (Math.atan(Math.sinh(points[i * 3 + 1] / EARTH)) * 180) / Math.PI, lon = ((points[i * 3] / EARTH) * 180) / Math.PI, x = Math.floor((lon - lon0) * kx + half), y = Math.floor(half - (lat - lat0) * METERS);
      if (x < 0 || y < 0 || x >= n || y >= n) continue;
      const k = y * n + x, m = Math.round(points[i * 3 + 2] * 10);
      if (m > high[k]) high[k] = m;
      // Ground, tracks and paving. 20 is ground that the survey sets aside beside water.
      if ((kind === 2 || kind === 10 || kind === 11 || kind === 20) && (low[k] === EMPTY || m < low[k])) low[k] = m;
    }
  });
  close(high, n, 2); close(low, n, 3);
  lay(low, ground); lay(high, top, 21);
  mkdirSync(cacheDir, { recursive: true });
  names.forEach((q, i) => writeFileSync(`${file}-${q}`, Buffer.from([ground, top, year][i].buffer)));
  return { ground, top, year, n, half };
}

const kept = new Map();
/** The grid around a center, read once for the ground, the roofs and the trees. */
export const levels = (center, half) => { const key = `${center} ${half}`; if (!kept.has(key)) kept.set(key, survey(center, half)); return kept.get(key); };
const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });

/** The city's dry docks, as [latitude, longitude] corners. The scans read their floors, up to 13 m below the quays, and the map's own ground is too coarse for such walls. So the ground runs on level over them here, and `pits` in `place.json` cuts them open again. */
export const DOCKS = [
  { name: "Building Dock", quay: 3.2, floor: -8.7, ring: [[54.610214, -5.898382], [54.609681, -5.897257], [54.605805, -5.902924], [54.60635, -5.904044]] },
  { name: "Thompson Dock", quay: 2.9, floor: -10.2, ring: [[54.6140, -5.90087], [54.61638, -5.89990], [54.61640, -5.90060], [54.6141, -5.90153], [54.6140, -5.9014]] },
  { name: "Hamilton Dock", quay: 3, floor: -4.2, ring: [[54.60584, -5.91163], [54.60684, -5.91021], [54.60698, -5.91030], [54.60697, -5.91055], [54.60600, -5.91190]] },
];

/** The steps up to Parliament Buildings. */
const STEPS = [[54.604804, -5.832474], [54.604691, -5.832086], [54.60445, -5.832295], [54.604563, -5.832683]];

/** The bare ground, for `ground` in a city's file: the middle of nine spots 4 m apart, or undefined where nothing was scanned. */
export async function belfastGround(box, say = () => {}) {
  say("Reading bare ground from Belfast's laser scans...");
  const { center, half } = around(box), { ground, n } = await levels(center, half), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return (lat, lon) => {
    const dock = DOCKS.find(({ ring }) => within([lat, lon], ring, 12));
    if (dock) return dock.quay;
    const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
    for (let j = r - 4; j <= r + 4; j += 4) for (let i = c - 4; i <= c + 4; i += 4) if (i >= 0 && j >= 0 && i < n && j < n && ground[j * n + i] !== EMPTY) seen.push(ground[j * n + i]);
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : undefined;
  };
}

/** What stands above the ground on a square meter grid around a center, in decimeters. */
export async function above(center, half) {
  const { ground, top, n } = await levels(center, half), up = new Int16Array(n * n).fill(EMPTY);
  for (let k = 0; k < up.length; k++) if (top[k] !== EMPTY && ground[k] !== EMPTY) up[k] = Math.max(0, top[k] - ground[k]);
  return { up, n, half };
}

/** Whether a spot is in an outline or within some meters of it. */
function within([lat, lon], ring, room) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), at = ring.map(([a, b]) => [(b - lon) * kx, (a - lat) * METERS]);
  return inside([0, 0], at) || at.some(([x, y], i) => { const [u, v] = at[(i + 1) % at.length], t = Math.max(0, Math.min(1, -(x * (u - x) + y * (v - y)) / ((u - x) ** 2 + (v - y) ** 2))); return Math.hypot(x + t * (u - x), y + t * (v - y)) < room; });
}

/** The harbor, from the Lagan to the airport. Its large halls are clad in steel. */
const HARBOR = [54.598, -5.93, 54.65, -5.86], STEEL = ["#c3c8ca", "#aeb6ba", "#d2d1ca", "#93a2ab", "#b9bfb8", "#d9dad7"], SHAPES = { 1: "hipped", 3: "gabled" };
/** Gives the harbor's halls plain steel walls, unless the map says what they are made of. Otherwise a shed where aircraft wings are made gets rows of office windows in red brick. */
function clad(buildings) {
  for (const b of buildings) {
    const t = b.tags, line = (b.geometry ?? b.members?.find((m) => m.role === "outer")?.geometry ?? []).filter(Boolean);
    if (!line.length || !/^(industrial|warehouse|hangar|yes)$/.test(t?.building ?? "") || t["building:levels"] || t["building:material"] || t["building:colour"] || t.name && t.building === "yes") continue;
    const { lat, lon } = line[0], kx = METERS * Math.cos((lat * Math.PI) / 180), size = Math.abs(area(line.map((q) => [(q.lon - lon) * kx * 2, (q.lat - lat) * METERS * 2])));
    if (lat < HARBOR[0] || lat > HARBOR[2] || lon < HARBOR[1] || lon > HARBOR[3] || size < (t.building === "yes" ? 2500 : 700)) continue;
    t["building:material"] = "metal"; t["building:colour"] = STEEL[b.id % STEEL.length];
    const roof = b.official, shape = roof && SHAPES[roof.shape];
    if (roof) { t.height = (roof.eaves + roof.rise * (shape ? 1 : 0.5)).toFixed(1); if (shape) { t["roof:shape"] = shape; t["roof:height"] = roof.rise.toFixed(1); if (roof.across) t["roof:orientation"] = "across"; } delete b.official; }
  }
}

/** Puts sections that float above everything the scan saw back on their roofs, such as corner domes that the map puts 15 m too high. */
function settle(drawn, center, { up, n, half }) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  for (const { tags: t, geometry } of drawn) {
    const [low, high] = [t?.min_height, t?.height].map(parseFloat), at = (geometry ?? []).filter(Boolean).map((q) => [Math.floor((q.lon - center[1]) * kx + half), Math.floor(half - (q.lat - center[0]) * METERS)]);
    if (!(low >= 3 && high > low) || !at.length) continue;
    // A dome's outline is often a meter or two off, so the scan is read a little beyond it.
    const [xs, ys] = [0, 1].map((i) => at.map((q) => q[i])), seen = [];
    for (let r = Math.min(...ys) - 2; r <= Math.max(...ys) + 2; r++) for (let c = Math.min(...xs) - 2; c <= Math.max(...xs) + 2; c++) if (r >= 0 && c >= 0 && r < n && c < n && up[r * n + c] >= 30) seen.push(up[r * n + c] / 10);
    if (seen.length < 6) continue;
    seen.sort((a, b) => a - b);
    const top = seen.at(-1), roof = seen[seen.length >> 1];
    if (top < low - 1 && top > high - low) [t.min_height, t.height] = [(top - high + low).toFixed(1), top.toFixed(1)];
    // What it stands on ends lower than the map says.
    if (roof < t.min_height && t.min_height - roof < 8) t.min_height = (roof - 0.5).toFixed(1);
  }
}

/** Every roof's gutter, ridge and shape, for `roofs` in a city's file. */
export async function belfastRoofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from Belfast's laser scans...");
  const grid = await above(center, around(box).half);
  settle(drawn, center, grid);
  const found = lowered(buildings, fitRoofs(buildings, { ...grid, center, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
  clad(buildings);
  return found;
}

/** Trees at the tops of their crowns, for `trees.read` in a city's file. The older scans keep only the highest echo, so leaves are told from roofs by how uneven they are, as in Scotland. That works in March too, because bare branches are more uneven still. `most` trees stay, fewer of them farther from the center. */
export async function belfastTrees(box, { most = 38000, rough = 4 } = {}) {
  const { center, half } = around(box), { up, n } = await above(center, half), kx = METERS * Math.cos((center[0] * Math.PI) / 180), tops = [];
  const roll = (k) => { const x = Math.sin((k % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
  for (let r = 4; r + 4 < n; r++) for (let c = 4; c + 4 < n; c++) {
    const k = r * n + c, v = up[k];
    if (v < 35 || v > 350) continue;
    let top = true;
    for (let j = -3; j <= 3 && top; j++) for (let i = -3; i <= 3; i++) { const o = up[k + j * n + i]; if (o > v || (o === v && (j < 0 || (!j && i < 0)))) { top = false; break; } }
    if (top && roughness(up, n, k) >= rough) tops.push({ x: c + 0.5 - half, y: half - r - 0.5, tall: Math.min(28, v / 10), lot: roll(k) });
  }
  // Dockside cranes, scaffolding and what lies in the docks are as uneven as a crown.
  // Nor does a bush that the scan saw beside the steps of Parliament Buildings stand on them.
  const open = (t) => { const at = [center[0] + t.y / METERS, center[1] + t.x / kx]; return !DOCKS.some(({ name, ring }) => within(at, ring, name === "Building Dock" ? 60 : 4)) && !within(at, STEPS, 1); };
  const share = (t, by) => Math.min(1, by * (1.25 - Math.min(1, Math.hypot(t.x, t.y) / half)));
  let by = 4;
  while (by > 0.02 && tops.reduce((s, t) => s + share(t, by), 0) > most) by *= 0.95;
  return tops.filter((t) => t.lot < share(t, by) && open(t)).map(({ x, y, tall }) => ({ lat: center[0] + y / METERS, lon: center[1] + x / kx, tall, scanned: true }));
}

const TILES = "https://tiles-eu1.arcgis.com/kswen6BYexuc1SUk/arcgis/rest/services/Lot1_Ortho_NI/MapServer/tile";
/** Brings the plane's red, green and blue to the satellite's, so the edge between them doesn't show. */
const BALANCE = [1.09, 1.02, 0.92];

/** The coastal survey's photo of the river and the docks, laid over a satellite's picture of the rest. `space` gives the addresses of the satellite's picture. The two melt together over about 40 m. */
export const belfastPhoto = (space) => async ([w, s, e, n], size) => {
  // The satellite's own 10 m a pixel are enlarged here, because the service enlarges them as hard squares.
  const small = Math.min(size, Math.ceil(((n - s) * METERS) / 10)), [address] = space([w, s, e, n], small), out = await sharp(await getBytes(address, { timeout: 120_000 })).removeAlpha().resize(size, size, { kernel: "cubic", fit: "fill" }).raw().toBuffer();
  const pixel = ((n - s) * METERS) / size, zoom = Math.min(20, Math.max(12, Math.ceil(Math.log2((2 * Math.PI * EARTH * Math.cos((s * Math.PI) / 180)) / 256 / pixel)))), many = 2 ** zoom;
  const across = (lon) => ((lon + 180) / 360) * many, down = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * many, [x0, x1, y0, y1] = [across(w), across(e), down(n), down(s)], pieces = [], jobs = [];
  for (let y = Math.floor(y0); y <= Math.floor(y1); y++) for (let x = Math.floor(x0); x <= Math.floor(x1); x++) jobs.push([x, y]);
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let job; (job = jobs.pop()); ) {
      const [x, y] = job;
      try { pieces.push({ input: await getBytes(`${TILES}/${zoom}/${y}/${x}`, { tries: 5, timeout: 60_000 }), left: (x - Math.floor(x0)) * 256, top: (y - Math.floor(y0)) * 256 }); }
      catch (error) { if (!/answered 404/.test(error.message)) throw error; }
    }
  }));
  if (!pieces.length) return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
  const wide = (Math.floor(x1) - Math.floor(x0) + 1) * 256, tall = (Math.floor(y1) - Math.floor(y0) + 1) * 256, whole = await sharp({ create: { width: wide, height: tall, channels: 4, background: "#0000" } }).composite(pieces).png({ compressionLevel: 1 }).toBuffer();
  const [left, top] = [(x0 - Math.floor(x0)) * 256, (y0 - Math.floor(y0)) * 256].map(Math.round), air = await sharp(whole).extract({ left, top, width: Math.min(wide - left, Math.round((x1 - x0) * 256)), height: Math.min(tall - top, Math.round((y1 - y0) * 256)) }).resize(size, size, { fit: "fill" }).raw().toBuffer();
  // How much of the ground around each spot was photographed: a blur of what is there and what isn't, on squares of about 5 m.
  const STEP = Math.max(1, Math.round(5 / pixel)), m = Math.ceil(size / STEP), there = Buffer.alloc(m * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { let all = 255; for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) all = Math.min(all, air[(Math.min(size - 1, j * STEP + b * (STEP - 1)) * size + Math.min(size - 1, i * STEP + a * (STEP - 1))) * 4 + 3]); there[j * m + i] = all; }
  const trust = await sharp(there, { raw: { width: m, height: m, channels: 1 } }).blur(Math.max(0.5, 20 / (STEP * pixel))).resize(size, size, { kernel: "cubic", fit: "fill" }).toColourspace("b-w").raw().toBuffer();
  for (let k = 0; k < size * size; k++) {
    if (air[k * 4 + 3] < 250) continue;
    const much = Math.min(1, Math.max(0, (trust[k] / 255 - 0.5) * 2.2));
    for (let c = 0; c < 3; c++) out[k * 3 + c] = Math.round(out[k * 3 + c] * (1 - much) + Math.min(255, air[k * 4 + c] * BALANCE[c]) * much);
  }
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
};
export const BELFAST_PHOTO = { name: "Department of Agriculture, Environment and Rural Affairs (DAERA) and Bluesky, 2021 NI 3D Coastal Survey. Away from the river and the docks, contains modified Copernicus Sentinel data 2019", license: "OGL-UK-3.0; Copernicus Sentinel data terms (free, full and open)", url: "https://www.arcgis.com/home/item.html?id=9c0fd3d15cfd446a9678cd6ea4d54dc7" };
