// Canada's laser scan from the air, which Natural Resources Canada shares under the Open Government Licence: how high the land stands every meter, with and without what is on it.
// Its mosaic joins the newest survey of each region, so any town that has been surveyed can use it. Give its file in `cities/` a `box`, and take what `canada` makes, as `ca-st-john-s.mjs` does.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { METERS } from "./geo.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { fitRoofs } from "./prague.mjs";
import { EMPTY, lowered, treesIn, unpack } from "./scotland.mjs";

export const HRDEM = { name: "Natural Resources Canada, High Resolution Digital Elevation Model Mosaic, edited by OpenCities", license: "OGL-Canada-2.0", url: "https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b", notice: "Contains information licensed under the Open Government Licence – Canada" };
/** Each file is a square of 500 km, stored in pieces of 512 by 512 heights at several sizes. */
export const SHEET = 500_000, PIECE = 512;
/** How many pieces side by side are asked for at once. Always the same ones, so maps that overlap share what was read. */
const ROW = 16;
const STORE = "https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-mosaic-1m";
/** `ground` has buildings and trees taken off, and is read every 2 m, which is plenty for bare land and a quarter of the bytes. `top` is the highest thing the laser met. */
const LAYERS = { ground: { kind: "dtm", size: 1 }, top: { kind: "dsm", size: 0 } };

const A = 6378137, F = 1 / 298.257222101, E = Math.sqrt(2 * F - F * F), RAD = Math.PI / 180;
const narrow = (p) => Math.cos(p) / Math.sqrt(1 - (E * Math.sin(p)) ** 2), cone = (p) => Math.tan(Math.PI / 4 - p / 2) / ((1 - E * Math.sin(p)) / (1 + E * Math.sin(p))) ** (E / 2);
const [P1, P2] = [49 * RAD, 77 * RAD], N = Math.log(narrow(P1) / narrow(P2)) / Math.log(cone(P1) / cone(P2)), K = (A * narrow(P1)) / (N * cone(P1) ** N), R0 = K * cone(P1) ** N;
/** A spot on the plane that the whole country is drawn on, Canada Atlas Lambert (EPSG:3979), in meters. */
export function toAtlas(lat, lon) {
  const r = K * cone(lat * RAD) ** N, turn = N * (lon + 95) * RAD;
  return [r * Math.sin(turn), R0 - r * Math.cos(turn)];
}

/** The name of the file that holds a spot, such as 11_4 for St. John's. Three files reach 50 km past their square, where the country's edge has no file of its own. */
export function sheetOf(east, north) {
  const name = `${Math.floor(east / SHEET) + 6}_${Math.floor(north / SHEET) + 3}`;
  return { "12_4": "11_4", "8_8": "7_8", "5_2": "5_3" }[name] ?? name;
}

/** Reads where each size of the picture keeps its pieces, from the start of one of these files: TIFFs too big for the usual kind, whose numbers are twice as long. */
export function sizesOf(b) {
  if (b.toString("latin1", 0, 2) !== "II" || b.readUInt16LE(2) !== 43) throw new Error("Canada's laser scan came back in another form.");
  const long = (at) => Number(b.readBigUInt64LE(at)), out = [];
  for (let at = long(8); at && at + 8 < b.length; ) {
    const tags = new Map(), count = long(at);
    if (at + 16 + count * 20 > b.length) break;
    for (let i = 0; i < count; i++) { const k = at + 8 + i * 20, type = b.readUInt16LE(k + 2); tags.set(b.readUInt16LE(k), type === 3 ? b.readUInt16LE(k + 12) : type === 16 ? long(k + 12) : b.readUInt32LE(k + 12)); }
    const is = (tag) => tags.get(tag), first = out[0], tie = is(33922);
    if (is(258) !== 32 || is(259) !== 5 || (is(317) ?? 1) !== 1 || is(322) !== PIECE || is(323) !== PIECE) throw new Error("Canada's laser scan came back in another form.");
    out.push({ wide: is(256), high: is(257), across: Math.ceil(is(256) / PIECE), starts: is(324), bytes: is(325), cell: first ? Math.round(first.wide / is(256)) : 1, west: first ? first.west : b.readDoubleLE(tie + 24), top: first ? first.top : b.readDoubleLE(tie + 32) });
    at = long(at + 8 + count * 20);
  }
  return out;
}
const files = new Map();
/** One of the files, or null where the country has none, as far out at sea. */
function openSheet(kind, name) {
  const url = `${STORE}/${name}-mosaic-1m-${kind}.tif`;
  if (!files.has(url)) files.set(url, getBytes(url, { range: [0, 32_768] }).then((b) => ({ url, sizes: sizesOf(b) }), (e) => { if (/answered 40[34]/.test(e.message)) return null; throw e; }));
  return files.get(url);
}

/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest. Only the pieces that the grid needs are asked for, and the grid is kept on disk. `moved` is how many meters east and north the map lies from the scan. */
export async function heights(layer, center, half, moved = [0, 0]) {
  const n = half * 2, file = join(cacheDir, `canada-${createHash("sha256").update(JSON.stringify([layer, center, half, moved])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const out = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((center[0] * Math.PI) / 180), STEP = 100, wide = Math.ceil(n / STEP) + 1, { kind, size } = LAYERS[layer];
  // The two grids are turned against each other, but hardly curved over 100 m, so only every 100 m is worked out in full.
  const knots = Array.from({ length: wide * wide }, (_, k) => toAtlas(center[0] + (half - Math.floor(k / wide) * STEP - 0.5 - moved[1]) / METERS, center[1] + ((k % wide) * STEP + 0.5 - half - moved[0]) / kx));
  // Which squares of 100 m need which row of pieces, so a row can be let go once it is used.
  const wanted = new Map();
  for (let j = 0; j + 1 < wide; j++) for (let i = 0; i + 1 < wide; i++) {
    const k = j * wide + i, four = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), [e0, e1, n0, n1] = [Math.min(...four.map((q) => q[0])), Math.max(...four.map((q) => q[0])), Math.min(...four.map((q) => q[1])), Math.max(...four.map((q) => q[1]))];
    for (const name of new Set([[e0, n0], [e0, n1], [e1, n0], [e1, n1]].map(([e, f]) => sheetOf(e, f)))) {
      const s = (await openSheet(kind, name))?.sizes[size];
      if (!s) continue;
      const span = PIECE * s.cell, clamp = (v, most) => Math.min(most, Math.max(0, Math.floor(v / span))), last = Math.ceil(s.high / PIECE) - 1, c0 = clamp(e0 - s.west, s.across - 1), c1 = clamp(e1 - s.west, s.across - 1);
      for (let r = clamp(s.top - n1, last); r <= clamp(s.top - n0, last); r++) for (let g = Math.floor(c0 / ROW); g <= Math.floor(c1 / ROW); g++) { const key = `${name} ${r} ${g}`, w = wanted.get(key) ?? { name, r, c0: g * ROW, c1: Math.min(s.across, (g + 1) * ROW) - 1, blocks: [] }; w.blocks.push(k); wanted.set(key, w); }
    }
  }
  const queue = [...wanted.values()];
  await Promise.all(Array.from({ length: 6 }, async () => {
    const raw = Buffer.alloc(PIECE * PIECE * 4);
    for (let job; (job = queue.pop()); ) {
      const { name, r, c0, c1, blocks } = job, { url, sizes } = await openSheet(kind, name), s = sizes[size], count = c1 - c0 + 1, first = r * s.across + c0;
      const [at, long] = await Promise.all([getBytes(url, { range: [s.starts + first * 8, count * 8], tries: 6 }), getBytes(url, { range: [s.bytes + first * 4, count * 4], tries: 6 })]);
      const starts = Array.from({ length: count }, (_, i) => Number(at.readBigUInt64LE(i * 8))), bytes = Array.from({ length: count }, (_, i) => long.readUInt32LE(i * 4)), full = starts.filter((_, i) => bytes[i]);
      // A piece with nothing in it isn't stored.
      if (!full.length) continue;
      const from = Math.min(...full), end = Math.max(...starts.map((v, i) => (bytes[i] ? v + bytes[i] : 0))), all = await getBytes(url, { range: [from, end - from], tries: 6 }), row = new Int16Array(count * PIECE * PIECE).fill(EMPTY);
      for (let c = 0; c < count; c++) {
        if (!bytes[c]) continue;
        unpack(all.subarray(starts[c] - from, starts[c] - from + bytes[c]), raw);
        for (let y = 0; y < PIECE; y++) for (let x = 0; x < PIECE; x++) { const v = raw.readFloatLE((y * PIECE + x) * 4); if (v > -50 && v < 3200) row[(y * count + c) * PIECE + x] = Math.round(v * 10); }
      }
      const lay = count * PIECE;
      for (const k of blocks) {
        const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), top = Math.floor(k / wide) * STEP, left = (k % wide) * STEP;
        for (let j = top; j < Math.min(n, top + STEP); j++) for (let i = left; i < Math.min(n, left + STEP); i++) {
          const u = (i - left) / STEP, v = (j - top) / STEP, on = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v;
          const e = (on(0) - s.west) / s.cell - c0 * PIECE, f = (s.top - on(1)) / s.cell - r * PIECE, x = Math.floor(e), y = Math.floor(f);
          if (x < 0 || x >= lay || y < 0 || y >= PIECE || row[y * lay + x] === EMPTY) continue;
          if (s.cell === 1) { out[j * n + i] = row[y * lay + x]; continue; }
          // Spots farther apart than the grid's are blended, or a slope would come out as steps.
          const x0 = Math.min(lay - 2, Math.max(0, Math.floor(e - 0.5))), y0 = Math.min(PIECE - 2, Math.max(0, Math.floor(f - 0.5))), p = Math.min(1, Math.max(0, e - 0.5 - x0)), q = Math.min(1, Math.max(0, f - 0.5 - y0));
          let sum = 0, share = 0;
          for (const [o, w] of [[y0 * lay + x0, (1 - p) * (1 - q)], [y0 * lay + x0 + 1, p * (1 - q)], [(y0 + 1) * lay + x0, (1 - p) * q], [(y0 + 1) * lay + x0 + 1, p * q]]) if (row[o] !== EMPTY) { sum += row[o] * w; share += w; }
          out[j * n + i] = share ? Math.round(sum / share) : row[y * lay + x];
        }
      }
    }
  }));
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(out.buffer));
  return { up: out, n, half };
}

/** The last grids, because the ground, the roofs and the trees are all read from the same ones. */
const kept = new Map();
const once = (...what) => { const key = JSON.stringify(what); if (!kept.has(key)) kept.set(key, heights(...what)); return kept.get(key); };
const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });

/** What stands above the ground on a square meter grid around a center, in decimeters. Where either grid has nothing, as over water, this has nothing. */
export function above(center, half, moved) {
  const key = JSON.stringify(["above", center, half, moved]);
  // A map 26 km wide has 700 million spots, so this writes over the grid it no longer needs.
  if (!kept.has(key)) kept.set(key, (async () => {
    const { up: ground } = await once("ground", center, half, moved), { up, n } = await heights("top", center, half, moved);
    for (let k = 0; k < up.length; k++) up[k] = up[k] === EMPTY || ground[k] === EMPTY ? EMPTY : Math.max(0, up[k] - ground[k]);
    return { up, n, half };
  })());
  return kept.get(key);
}

/** Moves outlines that were drawn from other photos onto the roofs in the scan. Every strip of photos has a shift of its own, so this finds one for each square of `cell` meters, up to `far` meters in any direction: the one that puts the most edges where a roof is high right inside and nothing stands right outside. A square with fewer than `least` houses takes the ones around it too, and then the whole map. */
export function settled(pieces, { up, n, half }, center, { cell = 1200, far = 4, least = 40 } = {}) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180), steps = far * 4 + 1, squares = new Map(), houses = new Map(), all = new Float64Array(steps * steps);
  const at = (x, y) => { const c = Math.floor(x + half), r = Math.floor(half - y), v = c >= 0 && r >= 0 && c < n && r < n ? up[r * n + c] : 0; return v === EMPTY ? 0 : v; };
  const keyed = pieces.map((q) => {
    const ring = q.ring.map(([lon, lat]) => [(lon - center[1]) * kx, (lat - center[0]) * METERS]), key = [Math.floor(ring[0][0] / cell), Math.floor(ring[0][1] / cell)], turn = Math.sign(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0));
    const fits = squares.get(key.join()) ?? squares.set(key.join(), new Float64Array(steps * steps)).get(key.join());
    houses.set(key.join(), (houses.get(key.join()) ?? 0) + 1);
    ring.forEach(([x, y], i) => {
      const [a, b] = ring[(i + 1) % ring.length], long = Math.hypot(a - x, b - y), out = [((b - y) / long) * turn * 1.2, (-(a - x) / long) * turn * 1.2];
      // The middle of a wall says more than its corners, which are often cut in photos.
      if (long >= 5) for (let t = 2; t < long - 1; t += 2) for (let j = 0; j < steps; j++) for (let k = 0; k < steps; k++) {
        const px = x + ((a - x) * t) / long + k / 2 - far, py = y + ((b - y) * t) / long + j / 2 - far, drop = at(px - out[0], py - out[1]) - at(px + out[0], py + out[1]);
        if (drop > 15 && drop < 200) { fits[j * steps + k]++; all[j * steps + k]++; }
      }
    });
    return { q, key };
  });
  const shifts = new Map();
  for (const name of squares.keys()) {
    const [i, j] = name.split(",").map(Number), near = houses.get(name) >= least ? [name] : [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => `${i + a},${j + b}`)).filter((k) => squares.has(k));
    const enough = near.reduce((s, k) => s + houses.get(k), 0) >= least, fit = Array.from(all, (v, k) => (enough ? near.reduce((s, q) => s + squares.get(q)[k], 0) : v)), best = Math.max(...fit);
    // Shifts within a meter of the true one often fit about as well, so this takes their middle.
    let east = 0, north = 0, count = 0;
    fit.forEach((v, k) => { if (v >= best * 0.98) { east += (k % steps) / 2 - far; north += Math.floor(k / steps) / 2 - far; count++; } });
    shifts.set(name, [east / count, north / count]);
  }
  return keyed.map(({ q, key }) => { const [east, north] = shifts.get(key.join()); return { ...q, ring: q.ring.map(([lon, lat]) => [lon + east / kx, lat + north / METERS]) }; });
}

/** The bare ground, roofs and trees of one town, for `ground`, `roofs` and `trees.read` in its file. `moved` is how many meters east and north OpenStreetMap lies there from the scan. The two use different fixes of the Earth, and streets were drawn from photos, so expect a meter or two: compare walls on the map with the edges of roofs in the scan. */
export const canada = ({ moved } = {}) => ({
  async ground(box, say = () => {}) {
    say("Reading bare ground from Canada's laser scan...");
    const { center, half } = around(box), { up, n } = await once("ground", center, half, moved), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
    return (lat, lon, world) => {
      const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
      for (let j = r - 2; j <= r + 2; j += 2) for (let i = c - 2; i <= c + 2; i += 2) if (i >= 0 && j >= 0 && i < n && j < n && up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
      // It has nothing out at sea, where the world's heights may still hold a bit of the cliff.
      return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : world < 20 ? null : undefined;
    };
  },
  /** The scan has no colors, so roofs keep the ones of the city's style. */
  async roofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
    say("Reading roofs from Canada's laser scan...");
    return lowered(buildings, fitRoofs(buildings, { ...(await above(center, around(box).half, moved)), center, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
  },
  /** Outlines from another source, such as `overturePieces`, moved to where OpenStreetMap would have them. */
  settled: async (pieces, box, center) => settled(pieces, await above(center, around(box).half, moved), center),
  trees: (options) => async (box) => { const { center, half } = around(box); return treesIn(await above(center, half, moved), center, options); },
});
