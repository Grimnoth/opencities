// England's laser scan from the air, which the Environment Agency shares under the Open Government Licence: how high each square meter stands, with and without buildings.
// Any town in England can use it. Give its file in `cities/` a `box`, and take the functions below, as `gb-liverpool.mjs` does.
import { inflateSync } from "node:zlib";
import { createLazPerf } from "laz-perf";
import sharp from "sharp";
import { METERS } from "./geo.mjs";
import { getBytes, getJson } from "./net.mjs";
import { filesIn } from "./poland.mjs";
import { fitRoofs } from "./prague.mjs";

export const EA = { name: "Environment Agency, LIDAR Composite 1 m (2022), edited by OpenCities", license: "OGL-UK-3.0", url: "https://environment.data.gov.uk/survey", notice: "© Environment Agency copyright and/or database right 2022. All rights reserved." };
export const EMPTY = -32768, TILE = 5000, YEAR = 2022;

/** Each file is a square of 5 km, named after its southwest corner on the National Grid. `last` is where the laser's last echo came from, which is the roof and not the leaves over it, `first` is the top of whatever stands there, and `ground` has buildings and trees taken off. */
const LAYERS = { ground: "lidar_composite_dtm", last: "lidar_composite_last_return_dsm", first: "lidar_composite_first_return_dsm" };
const COMPOSITE = { layers: LAYERS, year: YEAR };
/** The composite with a newer flight on top in some squares, as in { SP0585: 2024 }. */
export const withPoints = (points) => ({ ...COMPOSITE, points });
/** One year's flight of the National LIDAR Programme, which can be years newer than what the composite holds there, so it has more of the new buildings. A square that wasn't flown that year comes from the composite. */
export const flight = (year) => ({ year, layers: { ground: "national_lidar_programme_dtm", last: "national_lidar_programme_dsm", first: "national_lidar_programme_first_return_dsm" }, source: { ...EA, name: `Environment Agency, National LIDAR Programme 1 m (${year}), edited by OpenCities`, notice: EA.notice.replace("2022", year) } });
/** The squares of a flight around a center that hold all three layers, so the ground and the roofs of a square always come from the same scan. */
async function flownIn(scan, center, half) {
  const dy = (half + 100) / METERS, dx = dy / Math.cos((center[0] * Math.PI) / 180), [s, w, n, e] = [center[0] - dy, center[1] - dx, center[0] + dy, center[1] + dx], seen = new Map();
  const body = JSON.stringify({ type: "Polygon", coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] }), { results } = await getJson("https://environment.data.gov.uk/tiles/collections/survey/search", { body, type: "application/geo+json" });
  for (const q of results) if (q.year.id === String(scan.year) && q.resolution.id === "1" && Object.values(scan.layers).includes(q.product.id)) seen.set(q.tile.id, (seen.get(q.tile.id) ?? new Set()).add(q.product.id));
  return new Set([...seen].filter(([, kinds]) => kinds.size === Object.keys(scan.layers).length).map(([name]) => name));
}
const fileOf = (layer, name, scan) => `https://environment.data.gov.uk/tiles/collections/survey/${scan.layers[layer]}/${scan.year}/1/${name}`;

/** The name of the 5 km square that holds a spot on the National Grid, such as SJ3090. */
export function squareOf(east, north) {
  const e = Math.floor(east / 100000), n = Math.floor(north / 100000), letter = (k) => String.fromCharCode(65 + k + (k > 7 ? 1 : 0)), two = (v) => String(Math.floor((v % 100000) / TILE) * 5).padStart(2, "0");
  return letter(19 - n - ((19 - n) % 5) + Math.floor((e + 10) / 5)) + letter((((19 - n) * 5) % 25) + (e % 5)) + two(east) + two(north);
}

/** Meters east and north on the National Grid, from latitude and longitude on its own old model of the Earth. */
export function toGrid(lat, lon) {
  const A = 6377563.396, B = 6356256.909, F0 = 0.9996012717, E2 = 1 - B ** 2 / A ** 2, N = (A - B) / (A + B), rad = Math.PI / 180, p = lat * rad, p0 = 49 * rad, d = (lon + 2) * rad;
  const s = Math.sin(p), c = Math.cos(p), t = Math.tan(p) ** 2, v = (A * F0) / Math.sqrt(1 - E2 * s * s), r = (v * (1 - E2)) / (1 - E2 * s * s), h = v / r - 1;
  const M = B * F0 * ((1 + N + 1.25 * N ** 2 + 1.25 * N ** 3) * (p - p0) - (3 * N + 3 * N ** 2 + 2.625 * N ** 3) * Math.sin(p - p0) * Math.cos(p + p0) + 1.875 * (N ** 2 + N ** 3) * Math.sin(2 * (p - p0)) * Math.cos(2 * (p + p0)) - (35 / 24) * N ** 3 * Math.sin(3 * (p - p0)) * Math.cos(3 * (p + p0)));
  return [
    400000 + v * c * d + (v / 6) * c ** 3 * (v / r - t) * d ** 3 + (v / 120) * c ** 5 * (5 - 18 * t + t ** 2 + 14 * h - 58 * t * h) * d ** 5,
    -100000 + M + (v / 2) * s * c * d ** 2 + (v / 24) * s * c ** 3 * (5 - t + 9 * h) * d ** 4 + (v / 720) * s * c ** 5 * (61 - 58 * t + t ** 2) * d ** 6,
  ];
}

/** How far the old model of the Earth is from today's, in arc seconds, by Ordnance Survey's OSTN15. A plain formula would be up to 5 m off. The file is a picture with a layer for latitude and one for longitude, in squares of 256. */
async function shifts() {
  const b = await getBytes("https://cdn.proj.org/uk_os_OSTN15_NTv2_OSGBtoETRS.tif"), W = 661, H = 1441, S = 256, tags = new Map();
  if (b.readUInt16LE(0) !== 0x4949) throw new Error("Ordnance Survey's grid came back in another form.");
  for (let i = 0, at = b.readUInt32LE(4), count = b.readUInt16LE(at); i < count; i++) { const k = at + 2 + i * 12; tags.set(b.readUInt16LE(k), [b.readUInt32LE(k + 4), b.readUInt32LE(k + 8)]); }
  const list = (tag) => { const [n, at] = tags.get(tag); return Array.from({ length: n }, (_, i) => b.readUInt32LE(at + i * 4)); }, starts = list(324), sizes = list(325), across = Math.ceil(W / S), down = Math.ceil(H / S);
  return [0, 1].map((layer) => {
    const out = new Float32Array(W * H);
    for (let q = 0; q < across * down; q++) {
      const k = layer * across * down + q, raw = inflateSync(b.subarray(starts[k], starts[k] + sizes[k])), x0 = (q % across) * S, y0 = Math.floor(q / across) * S, four = Buffer.alloc(4);
      for (let y = 0; y < S && y0 + y < H; y++) {
        // Each row holds the first byte of every number, then the second and so on, and each byte is the change from the one before it.
        const row = raw.subarray(y * S * 4, (y + 1) * S * 4);
        for (let i = 1; i < row.length; i++) row[i] = (row[i] + row[i - 1]) & 255;
        for (let x = 0; x < S && x0 + x < W; x++) { for (let i = 0; i < 4; i++) four[i] = row[i * S + x]; out[(y0 + y) * W + x0 + x] = four.readFloatBE(0); }
      }
    }
    return (lat, lon) => {
      const c = (lon + 9) * 60, r = (61 - lat) * 120, i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = j * W + i;
      return (out[k] * (1 - u) + out[k + 1] * u) * (1 - v) + (out[k + W] * (1 - u) + out[k + W + 1] * u) * v;
    };
  });
}

/** Turns today's latitude and longitude into meters on the National Grid, to within a few centimeters. */
export async function gridder() {
  const [north, east] = await shifts();
  return (lat, lon) => {
    let a = lat, o = lon;
    for (let i = 0; i < 3; i++) [a, o] = [lat - north(a, o) / 3600, lon - east(a, o) / 3600];
    return toGrid(a, o);
  };
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const isZip = (b) => { try { return filesIn(b).some((f) => /\.tiff?$/i.test(f.name)); } catch { return false; } };
/** One file's heights in decimeters above the sea, row by row from the northwest, or null when there is none. The server often cuts a file off, and now and then says that one doesn't exist when it does, so it is asked a few times. */
async function readTile(layer, name, scan) {
  let zip;
  for (let i = 0; !zip; i++) {
    try { zip = await getBytes(fileOf(layer, name, scan), { timeout: 600_000, tries: 8, whole: isZip }); }
    catch (e) { if (!/answered 404/.test(e.message)) throw e; if (i === 3) return null; await pause(15_000 * (i + 1)); }
  }
  const tif = filesIn(zip).find((f) => /\.tiff?$/i.test(f.name));
  const { data, info } = await sharp(tif.read()).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
  if (info.width !== TILE || info.height !== TILE || info.channels !== 1) throw new Error("The Environment Agency's heights came back in another form.");
  const up = new Float32Array(data.buffer, data.byteOffset, TILE * TILE), out = new Int16Array(TILE * TILE).fill(EMPTY);
  for (let k = 0; k < out.length; k++) if (up[k] > -50 && up[k] < 1400) out[k] = Math.round(up[k] * 10);
  return out;
}

/** What a newer flight saw over one 5 km square: the highest point on each square meter, as `readTile` gives it, and empty where the flight didn't go. The agency shares such flights only as single points, in files of 1 km. A city names the ones it needs in `points`, for buildings finished since the composite. */
async function readFlight(layer, name, year) {
  const zip = await getBytes(`https://environment.data.gov.uk/tiles/collections/survey/lidar_point_cloud/${year}/NaN/${name}`, { timeout: 1_800_000, tries: 12, whole: (b) => { try { return filesIn(b).length > 0; } catch { return false; } } });
  const L = await createLazPerf(), out = new Int16Array(TILE * TILE).fill(EMPTY);
  for (const f of filesIn(zip)) {
    if (!/\.laz$/i.test(f.name)) continue;
    const file = f.read(), at = L._malloc(file.length), laz = new L.LASZip();
    L.HEAPU8.set(file, at);
    laz.open(at, file.length);
    const [sx, sy, sz] = [131, 139, 147].map((o) => file.readDoubleLE(o)), [ox, oy, oz] = [155, 163, 171].map((o) => file.readDoubleLE(o)), count = laz.getCount(), point = L._malloc(laz.getPointLength());
    if (laz.getPointFormat() < 6) throw new Error("The Environment Agency's points came back in another form.");
    for (let i = 0; i < count; i++) {
      laz.getPoint(point);
      // Which echo this is, of how many, and then its kind, of which 7 and 18 are noise.
      const b = L.HEAPU8, echo = b[point + 14] & 15, echoes = b[point + 14] >> 4, kind = b[point + 16];
      if (kind === 7 || kind === 18 || (layer === "first" ? echo !== 1 : echo !== echoes)) continue;
      const v = new Int32Array(b.buffer, point, 3), e = Math.floor(v[0] * sx + ox) % TILE, n = Math.floor(v[1] * sy + oy) % TILE, k = (TILE - 1 - n) * TILE + e, up = Math.round((v[2] * sz + oz) * 10);
      if (up > out[k]) out[k] = up;
    }
    laz.delete(); L._free(point); L._free(at);
  }
  return out;
}

/** Heights in decimeters above the sea on a square grid around a center, a spot every `cell` meters, row by row from the northwest. Squares that lie wholly at sea don't exist, and stay empty. `scan` is the composite of all years, one `flight`, or the composite `withPoints`. */
export async function heights(layer, center, half, cell, scan = COMPOSITE) {
  const n = Math.round((2 * half) / cell), out = new Int16Array(n * n).fill(EMPTY), grid = await gridder(), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  // The two grids are turned against each other by a degree or so, and hardly curved over 200 m, so only every 200 m is worked out in full.
  const STEP = Math.round(200 / cell), wide = Math.ceil(n / STEP) + 1, knots = Array.from({ length: wide * wide }, (_, k) => grid(center[0] + (half - (Math.floor(k / wide) * STEP + 0.5) * cell) / METERS, center[1] + (((k % wide) * STEP + 0.5) * cell - half) / kx));
  const wanted = new Map(), corners = new Map();
  for (let j = 0; j + 1 < wide; j++) for (let i = 0; i + 1 < wide; i++) { const k = j * wide + i; for (const q of [k, k + 1, k + wide, k + wide + 1]) { const name = squareOf(...knots[q]); if (!wanted.has(name)) { wanted.set(name, new Set()); corners.set(name, knots[q].map((v) => Math.floor(v / TILE) * TILE)); } wanted.get(name).add(k); } }
  const queue = [...wanted], flown = scan.layers === LAYERS ? null : await flownIn(scan, center, half);
  await Promise.all([0, 1, 2].map(async () => {
    for (let job; (job = queue.pop()); ) {
      const [name, blocks] = job, up = await readTile(layer, name, flown && !flown.has(name) ? COMPOSITE : scan);
      if (!up) continue;
      if (scan.points?.[name] && layer !== "ground") (await readFlight(layer, name, scan.points[name])).forEach((v, k) => { if (v !== EMPTY) up[k] = v; });
      const [e0, f0] = corners.get(name);
      for (const k of blocks) {
        const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), top = Math.floor(k / wide) * STEP, left = (k % wide) * STEP;
        for (let r = top; r < Math.min(n, top + STEP); r++) for (let q = left; q < Math.min(n, left + STEP); q++) {
          const u = (q - left) / STEP, v = (r - top) / STEP, at = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v, e = Math.floor(at(0)) - e0, f = Math.floor(at(1)) - f0;
          if (e >= 0 && e < TILE && f >= 0 && f < TILE) out[r * n + q] = up[(TILE - 1 - f) * TILE + e];
        }
      }
    }
  }));
  return { up: out, n, half, cell };
}

/** The last grids at 1 m, because roofs and trees are read from the same ones. */
const kept = new Map();
const once = (layer, center, half, scan) => { const key = `${scan.layers[layer]} ${scan.year} ${JSON.stringify(scan.points)} ${center} ${half}`; if (!kept.has(key)) kept.set(key, heights(layer, center, half, 1, scan)); return kept.get(key); };

const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) });

/** The bare ground, for `ground` in a city's file: the middle of nine spots, or undefined where the survey has nothing. */
export async function englandGround(box, say = () => {}, ways, { areas = false, scan = COMPOSITE } = {}) {
  say("Reading bare ground from the Environment Agency's laser scan...");
  const { center, half } = around(box), CELL = 4, reach = half + 40, { up, n } = await heights("ground", center, reach, CELL, scan), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  if (areas) fillAreas(up, (await heights("last", center, reach, CELL, scan)).up, n);
  return (lat, lon) => {
    const c = Math.floor(((lon - center[1]) * kx + reach) / CELL), r = Math.floor((reach - (lat - center[0]) * METERS) / CELL), seen = [];
    for (let j = Math.max(0, r - 1); j <= Math.min(n - 1, r + 1); j++) for (let i = Math.max(0, c - 1); i <= Math.min(n - 1, c + 1); i++) if (up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : undefined;
  };
}

/** Terraced houses in towns such as Bath have a basement, with a narrow yard dug out between them and the pavement. The scan shows that yard and the ground under the house at the basement's level, up to 3 m too low for the street. This fills both up to the ground around them. It only fills hollows, so a slope keeps its shape, and it changes nothing more than 8 m from a house. */
export const englandStreets = (box, say, ways) => englandGround(box, say, ways, { areas: true });

/** The same for `roofs`, so a house's height counts from the street and not from its basement. */
export const englandStreetRoofs = (buildings, box, options) => englandRoofs(buildings, box, { ...options, areas: true });
async function fromStreet({ up, n }, center, half, scan) {
  const CELL = 4, { up: bare, n: wide } = await heights("ground", center, half, CELL, scan), street = bare.slice(); fillAreas(street, (await heights("last", center, half, CELL, scan)).up, wide);
  return { up: up.map((v, k) => { if (v === EMPTY) return v; const c = Math.min(wide - 1, Math.floor(Math.floor(k / n) / CELL)) * wide + Math.min(wide - 1, Math.floor((k % n) / CELL)); return Math.max(0, v - street[c] + bare[c]); }), n, half };
}

/** Fills hollows in a grid of heights: up to about 16 m wide beside a building, and 40 m wide under one. */
export function fillAreas(up, last, n) {
  const built = Uint8Array.from(up, (v, k) => (v !== EMPTY && last[k] !== EMPTY && last[k] - v > 30 ? 1 : 0));
  // The highest, or with `sign` -1 the lowest, value within `r` cells, along rows and then along columns.
  const most = (from, r, sign) => { let now = from; for (const [step, row] of [[1, n], [n, 1]]) { const out = new Int16Array(now.length); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { let v = EMPTY; for (let q = Math.max(0, b - r); q <= Math.min(n - 1, b + r); q++) { const w = now[a * row + q * step]; if (w !== EMPTY && (v === EMPTY || w * sign > v * sign)) v = w; } out[a * row + b * step] = v; } now = out; } return now; };
  const filled = (r) => most(most(up, r, 1), r, -1), beside = most(Int16Array.from(built), 2, 1), narrow = filled(2), wide = filled(5);
  for (let k = 0; k < up.length; k++) if (beside[k] === 1 && up[k] !== EMPTY) up[k] = Math.max(up[k], built[k] ? wide[k] : narrow[k]);
}

/** Bare ground at 1 m around a spot, for `finer` in a city's file: meters above the sea, by meters east and north of the spot. */
export async function englandFine(center, half) {
  const { up, n } = await heights("ground", center, Math.ceil(half), 1), wide = Math.ceil(half);
  return (x, y) => { const c = Math.floor(x + wide), r = Math.floor(wide - y), v = c < 0 || r < 0 || c >= n || r >= n ? EMPTY : up[r * n + c]; return v === EMPTY ? undefined : v / 10; };
}

/** What stands above the ground on a square meter grid around a center, in decimeters, for the roofs here and for a script that shapes one landmark. `layer` is "last" or "first". */
export async function above(layer, center, half, scan = COMPOSITE) {
  const [ground, all] = await Promise.all([once("ground", center, half, scan), once(layer, center, half, scan)]), up = new Int16Array(all.up.length).fill(EMPTY);
  // Written out, because `from` makes a list of 150 million numbers first.
  for (let k = 0; k < up.length; k++) if (all.up[k] !== EMPTY && ground.up[k] !== EMPTY) up[k] = Math.max(0, all.up[k] - ground.up[k]);
  return { up, n: all.n, half };
}

/** Every roof's gutter, ridge and shape, for `roofs` in a city's file. The scan has no colors, so roofs keep the ones of the city's style. */
export async function englandRoofs(buildings, box, { center, drawn = [], say = () => {}, areas = false, scan } = {}) {
  say("Reading roofs from the Environment Agency's laser scan...");
  const half = around(box).half, tall = await above("last", center, half, scan);
  return fitRoofs(buildings, { ...(areas ? await fromStreet(tall, center, half, scan) : tall), center, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true });
}

/** How high raised roads and railways stand, for `bridges` in a city's file. The answer takes a spot and the height that was expected there, both heights in meters above the sea. It is null where the scan shows no bridge, such as one that is newer. It can also see a gap between two bridges, or the road above, which `doubt` says. A city that checks the answers itself wraps them in its own function without it, as `gb-durham.mjs` does. Anything more than `tallest` meters above the ground is taken for a building, so a city with higher bridges says how high they are. With `every`, streets that cross only a railway in a cutting are measured too. */
export async function englandDecks(box, say = () => {}, { scan = COMPOSITE, tallest, every = false } = {}) {
  say("Reading the heights of raised roads from the Environment Agency's laser scan...");
  const { center, half } = around(box), [ground, last] = await Promise.all([once("ground", center, half, scan), once("last", center, half, scan)]), kx = METERS * Math.cos((center[0] * Math.PI) / 180), at = decksIn(ground, last, { half, low: 0, tallest });
  // Many points lie right on the edge between two spots of the grid, so tiny errors are rounded off.
  const even = (v) => Math.round(v * 1e5) / 1e5;
  return Object.assign((lat, lon, expected) => at(even((lon - center[1]) * kx), even((lat - center[0]) * METERS), expected), { doubt: true, every });
}

/** The same from two grids of a point every meter, in decimeters above the sea: the ground, and what the laser hit last. It takes meters east and north, and its heights are above `low`. */
export function decksIn(ground, last, { half, low, tallest = 30 }) {
  const n = last.n;
  return (east, north, expected) => {
    const c = Math.floor(east + half), r = Math.floor(half - north), seen = [], under = ground.up[r * n + c];
    if (!(c > 2 && r > 2 && c < n - 2 && r < n - 2) || under === EMPTY) return null;
    // A line on the map can be a meter or two beside its bridge, so the higher half of what is around it counts.
    for (let j = r - 2; j <= r + 2; j++) for (let i = c - 2; i <= c + 2; i++) if (last.up[j * n + i] !== EMPTY) seen.push(last.up[j * n + i]);
    if (seen.length < 12) return null;
    const up = seen.sort((a, b) => a - b)[Math.floor(seen.length * 0.6)], over = (up - under) / 10;
    // Nothing stands there, or a tall building does.
    return (over < 2 && expected - (under / 10 - low) > 4) || over > tallest ? null : up / 10 - low;
  };
}

/** Trees at the tops of their crowns, for `trees.read` in a city's file. The laser goes through a crown and not through a roof, so a spot counts as leaves where its first echo is well above its last. `most` trees stay, fewer of them farther from the center. */
export async function englandTrees(box, { most = 38000, scan } = {}) {
  const { center, half } = around(box), { up, n } = await above("first", center, half, scan), last = (await above("last", center, half, scan)).up, kx = METERS * Math.cos((center[0] * Math.PI) / 180), tops = [];
  const roll = (k) => { const x = Math.sin((k % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
  for (let r = 3; r + 3 < n; r++) for (let c = 3; c + 3 < n; c++) {
    const k = r * n + c, v = up[k];
    if (v < 35 || v > 350) continue;
    let top = true, leaves = 0, low = v;
    for (let j = -3; j <= 3 && top; j++) for (let i = -3; i <= 3; i++) { const q = k + j * n + i, o = up[q]; if (o > v || (o === v && (j < 0 || (!j && i < 0)))) { top = false; break; } if (o !== EMPTY && o < low) low = o; if (Math.abs(i) < 3 && Math.abs(j) < 3 && o !== EMPTY && last[q] !== EMPTY && o > 20 && o - last[q] > 12) leaves++; }
    // Along the edge of a roof the two echoes differ too, but only in a line. Over a river at high tide they differ everywhere, but the water is flat: 80,000 such spots on the Mersey.
    if (top && leaves >= 9 && v - low >= 10) tops.push({ x: c + 0.5 - half, y: half - r - 0.5, tall: Math.min(28, v / 10), lot: roll(k) });
  }
  const share = (t, by) => Math.min(1, by * (1.25 - Math.min(1, Math.hypot(t.x, t.y) / half)));
  let by = 4;
  while (by > 0.02 && tops.reduce((s, t) => s + share(t, by), 0) > most) by *= 0.95;
  return tops.filter((t) => t.lot < share(t, by)).map(({ x, y, tall }) => ({ lat: center[0] + y / METERS, lon: center[1] + x / kx, tall, scanned: true }));
}
