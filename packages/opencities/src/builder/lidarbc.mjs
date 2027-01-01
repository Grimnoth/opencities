// British Columbia's laser scan from the air, which the province shares under the Open Government Licence – British Columbia: how high the land stands every meter, with and without what is on it.
// It is often years newer than the same town in Canada's national mosaic, but doesn't cover every town. Where it has nothing, the mosaic in `canada.mjs` fills in. `ca-victoria.mjs` shows how to use it.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { heights as mosaic, settled } from "./canada.mjs";
import { METERS, project, tidy } from "./geo.mjs";
import { cacheDir, getBytes, getJson } from "./net.mjs";
import { cells } from "./measure.mjs";
import { fitRoofs } from "./prague.mjs";
import { EMPTY, lowered, roughness, treesIn, unpack } from "./scotland.mjs";

export const LIDARBC = { name: "LidarBC, Province of British Columbia, edited by OpenCities", license: "Open Government Licence – British Columbia", url: "https://lidar.gov.bc.ca/", notice: "Contains information licensed under the Open Government Licence – British Columbia" };
const INDEX = "https://services6.arcgis.com/ubm4tcTYICKBpist/arcgis/rest/services/LiDAR_BC_S3_Public/FeatureServer";
/** The number of each layer's list of small tiles, 1:2,500. `ground` has buildings and trees taken off, and `top` is the highest thing the laser met. */
const LISTS = { ground: 5, top: 1 };

const A = 6378137, F = 1 / 298.257222101, K0 = 0.9996, E2 = F * (2 - F), EP = E2 / (1 - E2), RAD = Math.PI / 180;
/** A spot on the UTM grid (NAD83), in meters east and north. */
export function toUtm(lat, lon, zone) {
  const p = lat * RAD, s = Math.sin(p), c = Math.cos(p), n = A / Math.sqrt(1 - E2 * s * s), t = Math.tan(p) ** 2, q = EP * c * c, a = (lon - (zone * 6 - 183)) * RAD * c;
  const m = A * ((1 - E2 / 4 - (3 * E2 ** 2) / 64 - (5 * E2 ** 3) / 256) * p - ((3 * E2) / 8 + (3 * E2 ** 2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * p) + ((15 * E2 ** 2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * p) - ((35 * E2 ** 3) / 3072) * Math.sin(6 * p));
  return [500000 + K0 * n * (a + ((1 - t + q) * a ** 3) / 6 + ((5 - 18 * t + t * t + 72 * q - 58 * EP) * a ** 5) / 120), K0 * (m + n * Math.tan(p) * ((a * a) / 2 + ((5 - t + 9 * q + 4 * q * q) * a ** 4) / 24 + ((61 - 58 * t + t * t + 600 * q - 330 * EP) * a ** 6) / 720))];
}

/** One tile's heights in decimeters, row by row from the northwest, with the grid spot of its corner. */
export function readTile(b) {
  const at = b.readUInt32LE(4), tags = new Map();
  for (let i = 0, count = b.readUInt16LE(at); i < count; i++) { const k = at + 2 + i * 12, type = b.readUInt16LE(k + 2); tags.set(b.readUInt16LE(k), { type, count: b.readUInt32LE(k + 4), value: type === 3 ? b.readUInt16LE(k + 8) : b.readUInt32LE(k + 8), own: k + 8 }); }
  const is = (tag) => tags.get(tag)?.value, list = (tag) => { const { type, count, value, own } = tags.get(tag), wide = type === 3 ? 2 : 4, from = count * wide > 4 ? value : own; return Array.from({ length: count }, (_, i) => (type === 3 ? b.readUInt16LE(from + i * 2) : b.readUInt32LE(from + i * 4))); };
  if (b.readUInt16LE(0) !== 0x4949 || b.readUInt16LE(2) !== 42 || is(258) !== 32 || is(259) !== 5 || (is(317) ?? 1) !== 1 || is(339) !== 3 || !tags.has(273) || b.readDoubleLE(is(33550)) !== 1) throw new Error("British Columbia's laser scan came back in another form.");
  const wide = is(256), high = is(257), rows = is(278), starts = list(273), sizes = list(279), up = new Int16Array(wide * high).fill(EMPTY);
  starts.forEach((s, i) => {
    const raw = Buffer.alloc(Math.min(rows, high - i * rows) * wide * 4);
    unpack(b.subarray(s, s + sizes[i]), raw);
    for (let k = 0; k < raw.length / 4; k++) { const v = raw.readFloatLE(k * 4); if (v > -50 && v < 3200) up[i * rows * wide + k] = Math.round(v * 10); }
  });
  return { up, wide, high, west: b.readDoubleLE(is(33922) + 24), north: b.readDoubleLE(is(33922) + 32) };
}

/** One zone's tiles from the year `since` on. Older ones come first, so the newest is written last. */
export const inOrder = (tiles, { zone, since = 0 }) => tiles.filter((t) => t.projection === `utm${zone}` && t.year >= since).sort((a, b) => a.year - b.year || (a.maptile < b.maptile ? -1 : 1));

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest, from the newest tiles alone. The grid is kept on disk. */
export async function heights(layer, center, half, { moved = [0, 0], zone, since = 0 }) {
  const n = half * 2, file = join(cacheDir, `lidarbc-${createHash("sha256").update(JSON.stringify([layer, center, half, moved, zone, ...(since ? [since] : [])])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const kx = METERS * Math.cos(center[0] * RAD), high = half / METERS, wide = half / kx, out = new Int16Array(n * n).fill(EMPTY), STEP = 100, W = Math.ceil(n / STEP) + 1;
  const query = new URLSearchParams({ geometry: [center[1] - wide, center[0] - high, center[1] + wide, center[0] + high].map((v) => v.toFixed(5)).join(","), geometryType: "esriGeometryEnvelope", inSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields: "s3Url,year,maptile,projection", returnGeometry: "false", f: "json" });
  const { features, exceededTransferLimit } = await getJson(`${INDEX}/${LISTS[layer]}/query?${query}`);
  if (!features || exceededTransferLimit) throw new Error("LidarBC's list of tiles couldn't be read whole.");
  const tiles = inOrder(features.map((f) => f.attributes), { zone, since });
  // The two grids are turned against each other, but hardly curved over 100 m, so only every 100 m is worked out in full.
  const knots = Array.from({ length: W * W }, (_, k) => toUtm(center[0] + (half - Math.floor(k / W) * STEP - 0.5 - moved[1]) / METERS, center[1] + ((k % W) * STEP + 0.5 - half - moved[0]) / kx, zone));
  for (const t of tiles) {
    const { up, wide: tw, high: th, west, north } = readTile(await getBytes(t.s3Url, { tries: 6 }));
    for (let j = 0; j + 1 < W; j++) for (let i = 0; i + 1 < W; i++) {
      const [a, b, c, d] = [j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1].map((q) => knots[q]), es = [a, b, c, d].map((q) => q[0]), ns = [a, b, c, d].map((q) => q[1]);
      if (Math.max(...es) < west || Math.min(...es) > west + tw || Math.min(...ns) > north || Math.max(...ns) < north - th) continue;
      for (let r = j * STEP; r < Math.min(n, (j + 1) * STEP); r++) for (let q = i * STEP; q < Math.min(n, (i + 1) * STEP); q++) {
        const u = q / STEP - i, v = r / STEP - j, on = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v, x = Math.floor(on(0) - west), y = Math.floor(north - on(1));
        if (x >= 0 && y >= 0 && x < tw && y < th && up[y * tw + x] !== EMPTY) out[r * n + q] = up[y * tw + x];
      }
    }
  }
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(out.buffer));
  return { up: out, n, half };
}

/** Fills the holes in the newest ground `own` with the older `old`, both in decimeters. Where the older one was flown over a building pit, and something stands in `top` there now, the ground is drawn straight across from the hole's edges instead. A tower would otherwise be as much too tall as the pit was deep. */
export function filled(own, old, top, n, widest = 200) {
  const sum = new Float64Array(n * n), weight = new Float64Array(n * n);
  const across = (start, step) => {
    for (let i = 0, last = -1; i < n; i++) {
      if (own[start + i * step] === EMPTY) continue;
      if (last >= 0 && i - last > 1 && i - last <= widest) for (let q = last + 1; q < i; q++) {
        const k = start + q * step, u = (q - last) / (i - last), w = 1 / (i - last);
        sum[k] += w * (own[start + last * step] * (1 - u) + own[start + i * step] * u); weight[k] += w;
      }
      last = i;
    }
  };
  for (let i = 0; i < n; i++) { across(i * n, 1); across(i, n); }
  // Not `Int16Array.from`, which first makes a list too long for a map 10 km wide.
  const out = own.slice();
  for (let k = 0; k < out.length; k++) {
    if (out[k] !== EMPTY) continue;
    const level = weight[k] ? Math.round(sum[k] / weight[k]) : EMPTY;
    out[k] = level !== EMPTY && (old[k] === EMPTY || old[k] < level - 30) && top[k] !== EMPTY && top[k] > level + 20 ? level : old[k];
  }
  return out;
}

/** Some large flat roofs are in the scan as bare ground, and their buildings would then stand on mounds as high as themselves. So this empties every raised patch of `own` that is over 2.5 m above the older ground `old` and has walls around a third of it or more. New earth has slopes instead, and stays. Both are in decimeters. */
export function withoutRoofs(own, old, n, { rise = 25, wall = 15 } = {}) {
  const out = own.slice(), seen = new Uint8Array(n * n), high = (k) => own[k] !== EMPTY && old[k] !== EMPTY && own[k] - old[k] > rise;
  for (let first = 0; first < seen.length; first++) {
    if (seen[first] || !high(first)) continue;
    const patch = [first]; let edge = 0, walls = 0; seen[first] = 1;
    for (let q = 0; q < patch.length; q++) {
      const k = patch[q], x = k % n, y = (k - x) / n;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy, j = Y * n + X;
        if (X < 0 || Y < 0 || X >= n || Y >= n || seen[j]) continue;
        if (high(j)) { seen[j] = 1; patch.push(j); continue; }
        // Two meters out, because a wall often falls inside a square.
        const far = X + dx >= 0 && Y + dy >= 0 && X + dx < n && Y + dy < n ? j + dy * n + dx : j, level = own[far] !== EMPTY ? own[far] : own[j];
        if (level === EMPTY) continue;
        edge++; if (own[k] - level > wall) walls++;
      }
    }
    if (patch.length >= 20 && walls > edge * 0.33) for (const k of patch) out[k] = EMPTY;
  }
  return out;
}

/** A tree that hangs over a house looks like a spire to `fitRoofs`. Leaves are uneven, so this leaves out a spire that is as rough as a crown, except on a church and on a building with a name, where a real one is likely. */
export function withoutTrees(sections, buildings, { up, n, half, center }) {
  const { to } = project(center), known = new Set(buildings.filter((b) => b.tags?.name || b.tags?.amenity || /^(church|cathedral|chapel|civic|public|government|school|university)$/.test(b.tags?.building)).map((b) => b.id));
  return sections.filter((s) => {
    if (s.tags.min_height === undefined || known.has(Math.floor(s.id / 100))) return true;
    const ring = tidy(s.geometry.map(to)), rough = [];
    if (ring) cells(ring, half, n, (k) => rough.push(roughness(up, n, k)));
    return rough.length > 0 && rough.sort((x, y) => x - y)[rough.length >> 1] < 3.5;
  });
}

/** Mappers often give a section its floors, and the drawn height is then a typical one. Where the scan sees a flat, plain section over 2 m from that, its measured height takes over. A section with a roof shape of its own is left alone. */
export function remeasured(sections, { up, n, half, center }) {
  const { to } = project(center);
  for (const p of sections) {
    const t = p.tags ?? {}, said = parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 3.4;
    if (!said || (t["roof:shape"] && t["roof:shape"] !== "flat") || t["building:part"] === "no" || /^(roof|steps)$/.test(t["building:part"])) continue;
    const ring = tidy((p.geometry ?? p.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map(to)), seen = [];
    if (ring) cells(ring, half, n, (k) => { if (up[k] !== EMPTY) seen.push(up[k]); });
    if (seen.length < 40) continue;
    const middle = seen.sort((a, b) => a - b)[seen.length >> 1] / 10;
    // Far below the map's word, something taller than the scan saw may have been built since.
    if (Math.abs(middle - said) > 2 && middle > said * 0.6 && middle > (parseFloat(t.min_height) || (parseFloat(t["building:min_level"]) || 0) * 3.4) + 2) { t.height = middle.toFixed(1); delete t["building:levels"]; }
  }
}

/** A tower on a wide base has two heights, and `fitRoofs` compares the map's floors and height with the lower one. The tower then looks newer than the scan, and is drawn from its floors all the way across its base. So where the scan does see a roof about as high as the map says, this takes the map's word away first. Returns what gives the floors back afterward. */
export function trusted(buildings, { up, n, half, center }) {
  const { to } = project(center), hidden = [];
  for (const b of buildings) {
    const t = b.tags ?? {}, said = parseFloat(t.height) || 0, floors = parseFloat(t["building:levels"]) || 0;
    if (!said && !floors) continue;
    const ring = tidy((b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map(to)), seen = [];
    if (ring) cells(ring, half, n, (k) => { if (up[k] !== EMPTY) seen.push(up[k]); });
    if (seen.length < 40 || seen.sort((a, b) => a - b)[Math.floor(seen.length * 0.9)] / 10 < Math.max(said * 0.75, floors * 3 * 0.6)) continue;
    if (said && said < 12 && !floors) continue;
    hidden.push([t, floors ? t["building:levels"] : undefined]);
    delete t.height; delete t["building:levels"];
  }
  return (sections = []) => {
    for (const [t, floors] of hidden) if (floors !== undefined) t["building:levels"] = floors;
    // The base's height isn't the building's, so its page doesn't give it.
    const raised = new Set(sections.filter((s) => parseFloat(s.tags.height) > 0).map((s) => Math.floor(s.id / 100)));
    for (const b of buildings) if (raised.has(b.id)) b.middle = "rough";
  };
}

/** The bare ground, roofs and trees of one town, for `ground`, `roofs` and `trees.read` in its file. `zone` is its UTM zone, 7 to 11. `moved` is how many meters east and north OpenStreetMap lies there from this scan, and `mosaicMoved` the same for the national mosaic. `since` leaves out surveys from before that year, some of which come in another form. */
export function lidarbc({ zone, moved = [0, 0], mosaicMoved = moved, since }) {
  const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
  const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });
  const ground = (center, half) => once(`ground ${center} ${half}`, async () => {
    const own = await heights("ground", center, half, { moved, zone, since }), top = await heights("top", center, half, { moved, zone, since }), old = await mosaic("ground", center, half, mosaicMoved);
    return { up: filled(withoutRoofs(own.up, old.up, own.n), old.up, top.up, own.n), n: own.n, half };
  });
  /** What stands above the ground, in decimeters. The province's bare ground has holes under many large buildings, where its roofs are whole, so there the mosaic's ground is used. Both count from the same zero. */
  const above = (center, half) => once(`above ${center} ${half}`, async () => {
    const low = await ground(center, half), own = (await heights("top", center, half, { moved, zone, since })).up, all = (await mosaic("top", center, half, mosaicMoved)).up;
    const up = own.slice();
    for (let k = 0; k < up.length; k++) { const top = up[k] === EMPTY ? all[k] : up[k]; up[k] = top === EMPTY || low.up[k] === EMPTY ? EMPTY : Math.max(0, top - low.up[k]); }
    return { up, n: half * 2, half };
  });
  return {
    above,
    async ground(box, say = () => {}) {
      say("Reading bare ground from British Columbia's laser scan...");
      const { center, half } = around(box), { up, n } = await ground(center, half), kx = METERS * Math.cos(center[0] * RAD);
      return (lat, lon, world) => {
        const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
        for (let j = r - 2; j <= r + 2; j += 2) for (let i = c - 2; i <= c + 2; i += 2) if (i >= 0 && j >= 0 && i < n && j < n && up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
        return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : world < 20 ? null : undefined;
      };
    },
    /** The scan has no colors, so roofs keep the ones of the city's style. */
    async roofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
      say("Reading roofs from British Columbia's laser scan...");
      const grid = { ...(await above(center, around(box).half)), center };
      remeasured(drawn, grid);
      const back = trusted(buildings, grid), fitted = lowered(buildings, fitRoofs(buildings, { ...grid, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
      back(fitted.sections);
      return { ...fitted, sections: withoutTrees(fitted.sections, buildings, grid) };
    },
    settled: async (pieces, box, center) => settled(pieces, await above(center, around(box).half), center),
    trees: (options) => async (box) => { const { center, half } = around(box); return treesIn(await above(center, half), center, options); },
  };
}
