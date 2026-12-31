import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { decksIn } from "../england.mjs";
import { METERS } from "../geo.mjs";
import { remeasured, toUtm, trusted, withoutTrees } from "../lidarbc.mjs";
import { AGENT, cacheDir, getBytes, getJson } from "../net.mjs";
import { speciesShape } from "../plants.mjs";
import { fitRoofs } from "../prague.mjs";
import { EMPTY, lowered, treesIn } from "../scotland.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// Edmonton. The City flew its own laser scan on June 29 and 30, 2025, with a height every 20 cm, with and without what stands on the ground.
// `MOVED` was measured on the walls of 5,254 buildings spread over the map: OpenStreetMap lies this far east and north of the same walls in the scan. By neighborhood it runs from 0.75 to 1.25 m west and from 0.5 to 1 m north.
// Each half is one zip file of 27 or 43 GB on its open data site. The site can send part of a file, so only the squares that the map needs are read, about 11 MB each, and only a height for every meter is kept of them.
const BOX = [53.48, -113.6, 53.6, -113.38], MOVED = [-1, 0.6];
const LICENSE = { license: "Open Government Licence – City of Edmonton", notice: "Contains information licensed under the Open Government Licence – City of Edmonton." };
const LAYERS = { ground: { id: "i85g-8mg6", size: 26_727_609_386, name: "be" }, top: { id: "sz3i-y5ze", size: 42_684_827_008, name: "ff" } };
const address = (id) => `https://data.edmonton.ca/download/${id}/application%2Fzip`;
/** Squares of 512 m, counted from this corner of the City's grid (EPSG:3776), with 2,560 heights a side. */
const WEST = 18_749, SOUTH = 5_911_424, SIDE = 512, FINE = 2560;

/** A spot on the City's grid, in meters. It is like the UTM grid, but its middle line is 114° west, without 500 km added, and with another scale. */
export function toCity(lat, lon) { const [e, n] = toUtm(lat, lon, 11.5), k = 0.9999 / 0.9996; return [(e - 500_000) * k, n * k]; }

/** Where each file in a zip starts and how long it is, from the list at its end. These are too big for the usual kind of zip, so the longer numbers stand in the extra fields. */
export function filesIn(list) {
  const out = new Map();
  for (let at = 0; at + 46 <= list.length && list.readUInt32LE(at) === 0x02014b50; ) {
    const long = list.readUInt16LE(at + 28), extra = list.readUInt16LE(at + 30), note = list.readUInt16LE(at + 32), name = list.toString("latin1", at + 46, at + 46 + long);
    const own = { full: list.readUInt32LE(at + 24), bytes: list.readUInt32LE(at + 20), start: list.readUInt32LE(at + 42) };
    for (let k = at + 46 + long, end = k + extra; k + 4 <= end; k += 4 + list.readUInt16LE(k + 2)) if (list.readUInt16LE(k) === 1) { let p = k + 4; for (const part of ["full", "bytes", "start"]) if (own[part] === 0xffffffff) { own[part] = Number(list.readBigUInt64LE(p)); p += 8; } }
    out.set(name.split("/").at(-1), own);
    at += 46 + long + extra + note;
  }
  return out;
}
const lists = new Map();
function listOf({ id, size }) {
  if (!lists.has(id)) lists.set(id, (async () => {
    const tail = await getBytes(address(id), { range: [size - 70_000, 70_000], tries: 6 }), at = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 6, 6]));
    if (at < 0) throw new Error("Edmonton's laser scan came back in another form.");
    return filesIn(await getBytes(address(id), { range: [Number(tail.readBigUInt64LE(at + 48)), Number(tail.readBigUInt64LE(at + 40))], tries: 6 }));
  })());
  return lists.get(id);
}

/** Turns one square's picture of heights every 20 cm into heights every meter in decimeters: the middle one of the 25 in each, so a wire or a bird doesn't count. */
export function meters(b, fine = FINE) {
  const at = b.readUInt32LE(4), tags = new Map(), side = fine / 5, out = new Int16Array(side * side).fill(EMPTY);
  for (let i = 0, count = b.readUInt16LE(at); i < count; i++) { const k = at + 2 + i * 12; tags.set(b.readUInt16LE(k), b.readUInt16LE(k + 2) === 3 ? b.readUInt16LE(k + 8) : b.readUInt32LE(k + 8)); }
  if (b.readUInt16LE(0) !== 0x4949 || tags.get(256) !== fine || tags.get(257) !== fine || tags.get(258) !== 32 || tags.get(259) !== 1 || tags.get(278) !== 1) throw new Error("Edmonton's laser scan came back in another form.");
  const starts = Array.from({ length: fine }, (_, y) => b.readUInt32LE(tags.get(273) + y * 4)), seen = [];
  for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) {
    seen.length = 0;
    for (let y = r * 5; y < r * 5 + 5; y++) for (let x = c * 5; x < c * 5 + 5; x++) { const v = b.readFloatLE(starts[y] + x * 4); if (v > 300 && v < 1200) seen.push(v); }
    if (seen.length > 5) out[r * side + c] = Math.round(seen.sort((p, q) => p - q)[seen.length >> 1] * 10);
  }
  return out;
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
/** One square, a height every meter. The big file isn't kept, only this. Null outside the city. */
async function square(layer, col, row) {
  const kind = LAYERS[layer], name = `${kind.name}_${String(col).padStart(3, "0")}_${String(row).padStart(3, "0")}.tif`, kept = join(cacheDir, `edmonton-2025-${name}.bin`);
  if (existsSync(kept)) { const b = readFileSync(kept); return new Int16Array(b.buffer, b.byteOffset, b.length / 2); }
  const file = (await listOf(kind)).get(name);
  if (!file) return null;
  let last;
  for (let i = 0; i < 6; i++) {
    try {
      // The name and a few notes stand before the picture.
      const r = await fetch(address(kind.id), { headers: { "User-Agent": AGENT, Range: `bytes=${file.start}-${file.start + file.bytes + 500}` }, signal: AbortSignal.timeout(200_000) });
      if (r.status !== 206) { await r.body?.cancel(); throw new Error(`data.edmonton.ca answered ${r.status}`); }
      const b = Buffer.from(await r.arrayBuffer()), from = 30 + b.readUInt16LE(26) + b.readUInt16LE(28), up = meters(inflateRawSync(b.subarray(from, from + file.bytes)));
      mkdirSync(cacheDir, { recursive: true });
      writeFileSync(kept, Buffer.from(up.buffer));
      return up;
    } catch (e) { last = e; await wait(4000 * (i + 1)); }
  }
  throw last;
}

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest. The grid is kept on disk. */
export async function heights(layer, center, half, moved = MOVED) {
  const n = half * 2, file = join(cacheDir, `edmonton-${createHash("sha256").update(JSON.stringify([layer, center, half, moved])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const out = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((center[0] * Math.PI) / 180), STEP = 100, W = Math.ceil(n / STEP) + 1;
  // The two grids are turned against each other, but hardly curved over 100 m, so only every 100 m is worked out in full.
  const knots = Array.from({ length: W * W }, (_, k) => toCity(center[0] + (half - Math.floor(k / W) * STEP - 0.5 - moved[1]) / METERS, center[1] + ((k % W) * STEP + 0.5 - half - moved[0]) / kx));
  const cells = new Map();
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
    const i = Math.floor(q / STEP), j = Math.floor(r / STEP), u = q / STEP - i, v = r / STEP - j, k = j * W + i, on = (m) => (knots[k][m] * (1 - u) + knots[k + 1][m] * u) * (1 - v) + (knots[k + W][m] * (1 - u) + knots[k + W + 1][m] * u) * v;
    const e = on(0) - WEST, f = on(1) - SOUTH, col = Math.floor(e / SIDE), row = Math.floor(f / SIDE), key = col * 1000 + row;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(r * n + q, (SIDE - 1 - Math.floor(f - row * SIDE)) * SIDE + Math.floor(e - col * SIDE));
  }
  const queue = [...cells];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job; (job = queue.pop()); ) { const up = await square(layer, Math.floor(job[0] / 1000), job[0] % 1000); if (up) for (let k = 0; k < job[1].length; k += 2) out[job[1][k]] = up[job[1][k + 1]]; }
  }));
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(out.buffer));
  return { up: out, n, half };
}

const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });
let kept;
/** What stands above the ground, in decimeters. */
function above(center, half) {
  const key = `${center} ${half}`;
  if (kept?.key !== key) kept = { key, got: (async () => { const low = await heights("ground", center, half), { up, n } = await heights("top", center, half); return { up: Int16Array.from(up, (v, k) => (v === EMPTY || low.up[k] === EMPTY ? EMPTY : Math.max(0, v - low.up[k]))), n, half, center }; })() };
  return kept.got;
}

async function ground(box, say = () => {}) {
  say("Reading bare ground from the City of Edmonton's laser scan...");
  const { center, half } = around(box), { up, n } = await heights("ground", center, half), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return (lat, lon) => {
    const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
    for (let j = r - 2; j <= r + 2; j += 2) for (let i = c - 2; i <= c + 2; i += 2) if (i >= 0 && j >= 0 && i < n && j < n && up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : undefined;
  };
}

const cornersOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean);
/** The scan is newer than nearly every height on the map, and saw every finished tower. So where a building or a section is much lower in it than the map says, the map's height and floors go: they belong to a plan, to a neighbor or to a typing mistake. */
export function overruled(things, { up, n, half, center }) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return things.filter(({ tags: t = {}, ...b }) => {
    const said = parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 3.2, ring = cornersOf(b).map((p) => [(p.lon - center[1]) * kx, (p.lat - center[0]) * METERS]), seen = [];
    if (said < 9 || ring.length < 3) return false;
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)) + 0.5; y < Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)) + 0.5; x < Math.max(...xs); x++) {
      const c = Math.floor(x + half), r = Math.floor(half - y);
      if (c < 0 || r < 0 || c >= n || r >= n || up[r * n + c] === EMPTY || !ring.reduce((s, [a, b], i) => { const [p, q] = ring[(i || ring.length) - 1]; return b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a ? !s : s; }, false)) continue;
      seen.push(up[r * n + c]);
    }
    const top = seen.sort((a, b) => a - b)[Math.floor(seen.length * 0.95)] / 10, low = parseFloat(t.min_height) || 0;
    if (seen.length < 40 || top > said * 0.87 || said - top < 4) return false;
    delete t.height; delete t["building:levels"];
    // A section has no other height to fall back on.
    if (t["building:part"] && top > low + 2) t.height = top.toFixed(1);
    return true;
  });
}

async function roofs(buildings, box, options) {
  const { drawn = [], say = () => {} } = options;
  say("Reading roofs from the City of Edmonton's laser scan...");
  const all = await above(options.center, around(box).half);
  overruled(buildings, all); overruled(drawn, all);
  remeasured(drawn, all);
  const back = trusted(buildings, all), fitted = lowered(buildings, fitRoofs(buildings, { ...all, drawn, say, paint: () => "", whose: "City's laser scan", newer: true, stepped: true }));
  back(fitted.sections);
  return { ...fitted, sections: withoutTrees(fitted.sections, buildings, all) };
}

/** How high raised roads stand. The map calls a few roads bridges that lie on solid ground, such as Emily Murphy Park Road, and there the ground's own height counts. The bare ground has no bridges in it, so under a real one it lies lower than what the scan saw first. */
async function bridges(box) {
  const { center, half } = around(box), kx = METERS * Math.cos((center[0] * Math.PI) / 180), ground = await heights("ground", center, half), top = await heights("top", center, half), at = decksIn(ground, top, { half, low: 0 });
  return (lat, lon, expected) => {
    const x = (lon - center[1]) * kx, y = (lat - center[0]) * METERS, seen = at(x, y, expected);
    return seen ?? onGround(ground, top, x, y);
  };
}
/** The ground's height where most of what is within 2 m of a spot lies on it, or null. */
export function onGround(ground, top, x, y) {
  const { n } = top, c = Math.floor(x + n / 2), r = Math.floor(n / 2 - y);
  if (!(c > 2 && r > 2 && c < n - 3 && r < n - 3)) return null;
  let flat = 0;
  for (let j = r - 2; j <= r + 2; j++) for (let i = c - 2; i <= c + 2; i++) { const k = j * n + i; if (top.up[k] !== EMPTY && ground.up[k] !== EMPTY && top.up[k] - ground.up[k] < 5) flat++; }
  return flat > 15 && ground.up[r * n + c] !== EMPTY ? ground.up[r * n + c] / 10 : null;
}

const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
const TREES = "https://data.edmonton.ca/resource/eecg-fc54.json";
/** The City's own list of the trees along its streets and in its parks, with the species of each. */
async function cityList() {
  const out = [];
  for (let at = 0; ; at += 50000) {
    const page = await getJson(`${TREES}?${new URLSearchParams({ $select: "species_botanical,latitude,longitude", $where: `within_box(geometry_point,${BOX[2]},${BOX[1]},${BOX[0]},${BOX[3]})`, $order: "id", $limit: 50000, $offset: at })}`);
    if (!Array.isArray(page)) throw new Error("Edmonton's list of trees came back in another form");
    for (const { species_botanical: name, latitude, longitude } of page) if (name && +latitude) out.push({ lat: +latitude, lon: +longitude, shape: speciesShape(name) });
    if (page.length < 50000) return out;
  }
}

const SCAN = { name: "City of Edmonton, 2025 Lidar, edited by OpenCities", ...LICENSE };
export default {
  box: BOX, mostTrees: 88000, ground, whole: true, step: 16, hilly: true, joins: true, roofs, bridges,
  source: { ...SCAN, url: "https://data.edmonton.ca/d/i85g-8mg6", name: "City of Edmonton, 2025 Lidar – Bare Earth, edited by OpenCities", used: "Bare ground, from the survey of June 2025" },
  trees: { source: { ...SCAN, url: "https://data.edmonton.ca/d/sz3i-y5ze", name: "City of Edmonton, 2025 Lidar – Full Feature, edited by OpenCities", used: "Heights and shapes of roofs, bridges, and positions and heights of trees, from the survey of June 2025" }, read: async (box) => { const { center, half } = around(box); return treesIn(await above(center, half), center, { most: 88000 }).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < 0.2 ? CONE : ROUND })); }, every: true },
  survey: { source: { name: "City of Edmonton, Trees", ...LICENSE, url: "https://data.edmonton.ca/d/eecg-fc54", used: "Species of the trees that the City looks after, matched to treetops" }, read: cityList },
};
