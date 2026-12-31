// Bruges, from Flanders' open data: the ground, the roofs and the treetops from a laser scan flown between 2013 and 2015, and the colors of roofs and leaves from summer photos.
// Each square kilometer is read by itself and kept on disk in whole decimeters, so a second build asks for nothing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { BRUSSELS_PHOTO, isLeaf, squaresIn, toGrid } from "./brussels.mjs";
import { roofParts } from "./gables.mjs";
import { area, boxOf, inside, METERS, project, tidy } from "./geo.mjs";
import { cells } from "./measure.mjs";
import { above, roofColor } from "./netherlands.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { fitRoofs, linesOf } from "./prague.mjs";
import { solemn } from "./sections.mjs";

/** The old town inside its ring canal and the suburbs around it, as [south, west, north, east]. */
export const BRUGES = [51.1785, 3.176, 51.2385, 3.2725];
export const EMPTY = -32768;
const KM = 1000, LICENSE = "Modellicentie Gratis Hergebruik Vlaanderen 1.0", CATALOG = "https://metadata.vlaanderen.be/srv/dut/catalog.search#/metadata/";
export const ROOFS_BY = { name: "Digitaal Hoogtemodel Vlaanderen II, surface model 1 m (2013 to 2015). Bron: Digitaal Vlaanderen, edited by OpenCities", license: LICENSE, url: `${CATALOG}0da2e5e4-6886-426b-bb82-c0ffe6faeff6`, used: "Heights and shapes of roofs" };
export const GROUND_BY = { ...ROOFS_BY, name: "Digitaal Hoogtemodel Vlaanderen II, terrain model 1 m (2013 to 2015). Bron: Digitaal Vlaanderen, edited by OpenCities", url: `${CATALOG}f52b1a13-86bc-4b64-8256-88cc0d1a8735`, used: "Ground heights" };
export const TREES_BY = { ...ROOFS_BY, used: "Positions and heights of trees" };
/** Flanders' summer photos of 2021, which Brussels uses too. */
export const BRUGES_PHOTO = { ...BRUSSELS_PHOTO, area: BRUGES };

const COVERAGE = { surface: "DHMVII_DSM_1m", ground: "DHMVII_DTM_1m" };
const heightsAt = (layer, [x, y]) => `https://geo.api.vlaanderen.be/DHMV/wcs?${new URLSearchParams({ service: "WCS", version: "1.0.0", request: "GetCoverage", coverage: COVERAGE[layer], CRS: "EPSG:31370", bbox: [x * KM, y * KM, (x + 1) * KM, (y + 1) * KM].join(), width: KM, height: KM, format: "GeoTIFF" })}`;
/** Whether a downloaded grid is all there: a TIFF with every one of its numbers. An error comes back as text, and a cut-off file is shorter. */
export const isWhole = (b) => b.length >= KM * KM * 4 && b.toString("latin1", 0, 2) === "II";

/** What `make` returns, a Buffer, from disk if it was made before. */
async function kept(name, make) {
  const folder = join(cacheDir, "bruges"), file = join(folder, name);
  if (existsSync(file)) return readFileSync(file);
  const made = await make();
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, made);
  return made;
}
/** Asks again when the server is busy, which it says now and then. */
async function patiently(ask) { for (let i = 0; ; i++) try { return await ask(); } catch (e) { if (i > 4) throw e; await new Promise((done) => setTimeout(done, 5000 * (i + 1))); } }
/** Does `work` for every item, a few at a time. */
async function each(items, many, work) { const left = [...items]; await Promise.all(Array.from({ length: many }, async () => { while (left.length) await work(left.shift()); })); }

/** The heights of one square of 1 km in decimeters above the sea, from the northwest. EMPTY where nothing was measured. */
async function square(layer, q) {
  const b = await kept(`${layer}-${q.join("_")}.gz`, async () => {
    const file = await patiently(() => getBytes(heightsAt(layer, q), { timeout: 120_000, whole: isWhole }));
    const { data, info } = await sharp(file, { limitInputPixels: false }).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
    if (info.width !== KM || info.height !== KM || info.channels !== 1) throw new Error("Flanders' heights came back in another form.");
    const up = new Float32Array(data.buffer, data.byteOffset, KM * KM), out = Int16Array.from(up, (v) => (v > -50 && v < 400 ? Math.round(v * 10) : EMPTY));
    return gzipSync(Buffer.from(out.buffer));
  });
  const raw = gunzipSync(b);
  return new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}

/** Calls `on(k, east, north)` for each square meter of a grid around a center, row by row from the northwest. Between two spots 100 m apart, Lambert's grid is as good as straight. */
export function everyMeter([lat, lon], half, on) {
  const n = half * 2, STEP = 100, kx = METERS * Math.cos((lat * Math.PI) / 180), corner = (c, r) => toGrid(lat + (half - r) / METERS, lon + (c - half) / kx);
  for (let r0 = 0; r0 < n; r0 += STEP) for (let c0 = 0; c0 < n; c0 += STEP) {
    const [a, b, d] = [corner(c0, r0), corner(c0 + STEP, r0), corner(c0, r0 + STEP)], right = [0, 1].map((k) => (b[k] - a[k]) / STEP), down = [0, 1].map((k) => (d[k] - a[k]) / STEP);
    for (let r = r0; r < Math.min(n, r0 + STEP); r++) for (let c = c0; c < Math.min(n, c0 + STEP); c++) { const i = c - c0 + 0.5, j = r - r0 + 0.5; on(r * n + c, a[0] + right[0] * i + down[0] * j, a[1] + right[1] * i + down[1] * j); }
  }
}
const around = ([lat, lon], half) => { const kx = METERS * Math.cos((lat * Math.PI) / 180), y = (half + 5) / METERS, x = (half + 5) / kx; return [lat - y, lon - x, lat + y, lon + x]; };
/** The heights of one layer around a center on a square meter grid, in decimeters above the sea. */
export async function heights(layer, center, half) {
  const got = new Map(), out = new Int16Array(half * half * 4).fill(EMPTY);
  await each(squaresIn(around(center, half)), 3, async (q) => got.set(q.join(), await square(layer, q)));
  let last = "", from;
  everyMeter(center, half, (k, e, n) => {
    const x = Math.floor(e / KM), y = Math.floor(n / KM), key = `${x},${y}`;
    if (key !== last) [last, from] = [key, got.get(key)];
    if (from) out[k] = from[(KM - 1 - Math.floor(n - y * KM)) * KM + Math.floor(e - x * KM)];
  });
  return out;
}

const PHOTO = (layer, [x, y]) => `https://geo.api.vlaanderen.be/OMZ/wms?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `OMZ${layer}21VL`, STYLES: "", CRS: "EPSG:31370", BBOX: [x * KM, y * KM, (x + 1) * KM, (y + 1) * KM].join(), WIDTH: KM, HEIGHT: KM, FORMAT: "image/jpeg" })}`;
/** Whether a downloaded picture is all there: a JPEG has two bytes of its own at its start and its end. */
export const isPicture = (b) => b[0] === 0xff && b[1] === 0xd8 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9;
/** The summer photo on the same grid, three numbers for each square meter: "RGB" has the colors, and "NIR" infrared, red and green. */
export async function photo(layer, center, half) {
  const got = new Map(), out = new Uint8Array(half * half * 12);
  await each(squaresIn(around(center, half)), 3, async (q) => got.set(q.join(), await sharp(await kept(`${layer}-${q.join("_")}.jpg`, () => patiently(() => getBytes(PHOTO(layer, q), { timeout: 90_000, whole: isPicture })))).removeAlpha().raw().toBuffer()));
  let last = "", from;
  everyMeter(center, half, (k, e, n) => {
    const x = Math.floor(e / KM), y = Math.floor(n / KM), key = `${x},${y}`;
    if (key !== last) [last, from] = [key, got.get(key)];
    const at = ((KM - 1 - Math.floor(n - y * KM)) * KM + Math.floor(e - x * KM)) * 3;
    if (from) for (let i = 0; i < 3; i++) out[k * 3 + i] = from[at + i];
  });
  return out;
}

const centerOf = ([s, w, n, e]) => [(s + n) / 2, (w + e) / 2].map((v) => Math.round(v * 1e6) / 1e6), halfOf = ([s, , n]) => Math.ceil(((n - s) * METERS) / 2) + 20;
const made = new Map(), once = (key, make) => made.get(key) ?? made.set(key, make()).get(key);
/** What stands above the ground around a center, in decimeters on a square meter grid. */
const standing = (center, half) => once(`up ${center} ${half}`, async () => above(await heights("surface", center, half), await heights("ground", center, half), half * 2));

/** The bare ground of a box in meters above the sea: the middle of the open ground around a spot, which says more than one square meter of it. */
export async function brugesGround(box) {
  const center = centerOf(box), half = halfOf(box) + 40, n = half * 2, up = await once(`ground ${center} ${half}`, () => heights("ground", center, half)), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return (lat, lon, near = 8) => {
    const c = Math.round((lon - center[1]) * kx + half), r = Math.round(half - (lat - center[0]) * METERS), seen = [];
    for (let j = Math.max(0, r - near); j <= Math.min(n - 1, r + near); j += 2) for (let i = Math.max(0, c - near); i <= Math.min(n - 1, c + near); i += 2) if (up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length > 4 ? seen.sort((a, b) => a - b)[seen.length >> 1] / 10 : undefined;
  };
}

/** The same number from 0 to 1 every time for one spot of a grid. */
const roll = (k) => { const x = Math.sin((k % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
/** Every treetop on a grid, as its number there: what stands above the ground, is bright in infrared light as leaves are, and is the highest within 3 m. */
export function treetops(up, leaf, n) {
  const tops = [];
  for (let r = 3; r + 3 < n; r++) for (let c = 3; c + 3 < n; c++) {
    const k = r * n + c, v = up[k];
    if (v < 35 || v > 380) continue;
    let top = true, green = 0;
    for (let j = -3; j <= 3 && top; j++) for (let i = -3; i <= 3; i++) { const q = k + j * n + i, o = up[q]; if (o > v || (o === v && (j < 0 || (!j && i < 0)))) { top = false; break; } if (Math.abs(i) < 3 && Math.abs(j) < 3 && isLeaf(leaf[q * 3], leaf[q * 3 + 1])) green++; }
    if (top && green >= 12) tops.push(k);
  }
  return tops;
}
/** Trees where the scan shows them, `most` in all: every one in the old town, and fewer farther out. */
export async function brugesTrees(box = BRUGES, { most = 60_000, whole = 1500 } = {}) {
  const center = centerOf(box), half = halfOf(box), n = half * 2, up = await standing(center, half), tops = treetops(up, await photo("NIR", center, half), n), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  const all = tops.map((k) => { const x = (k % n) + 0.5 - half, y = half - Math.floor(k / n) - 0.5; return { k, x, y, far: Math.max(1, Math.hypot(x, y) / whole) }; }), share = (t, by) => Math.min(1, by / t.far ** 3);
  let by = 60;
  while (by > 0.05 && all.reduce((s, t) => s + share(t, by), 0) > most) by *= 0.95;
  return all.filter((t) => roll(t.k) < share(t, by)).map(({ k, x, y }) => ({ lat: center[0] + y / METERS, lon: center[1] + x / kx, tall: Math.min(35, up[k] / 10), scanned: true }));
}

/** A roof with its ridge running back from the wall that faces `face`, a compass bearing, as houses with a gable on the street have. `spots` hold [east, north, height] in meters, and `ring` is in meters too. Null when the house has no such roof. */
export function ridgeBack(ring, spots, face) {
  const a = (face * Math.PI) / 180, side = [Math.cos(a), -Math.sin(a)], at = ring.map((p) => p[0] * side[0] + p[1] * side[1]), low = Math.min(...at), high = Math.max(...at), half = (high - low) / 2;
  if (half < 1.5 || half > 7 || spots.length < 12) return null;
  const rows = spots.map((q) => [1 - Math.abs(q[0] * side[0] + q[1] * side[1] - (low + high) / 2) / half, q[2]]), mean = (list) => { const s = list.map((q) => q[1]).sort((p, q) => p - q); return s[s.length >> 1]; };
  // The ridge is the middle fifth of the roof. The gutter follows from the slope between it and the outer parts.
  const top = rows.filter((q) => q[0] > 0.75), foot = rows.filter((q) => q[0] < 0.4);
  if (top.length < 3 || foot.length < 3) return null;
  const share = (list) => list.reduce((s, q) => s + q[0], 0) / list.length, rise = (mean(top) - mean(foot)) / (share(top) - share(foot)), ridge = mean(top) + rise * (1 - share(top));
  if (rise < half * 0.45 || rise > half * 2.4 || ridge - rise < 2) return null;
  // The viewer runs a ridge along the outline's longer side, unless `across` turns it.
  let long = 0, d = [1, 0];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > long) [long, d] = [l, [(q[0] - p[0]) / l, (q[1] - p[1]) / l]]; });
  const reach = (u) => { const s = ring.map((p) => p[0] * u[0] + p[1] * u[1]); return Math.max(...s) - Math.min(...s); }, along = reach(d) >= reach([-d[1], d[0]]) ? d : [-d[1], d[0]];
  return { kind: 3, turn: Math.abs(along[0] * side[0] + along[1] * side[1]) > 0.7 ? 1 : 0, eaves: ridge - rise, rise };
}

const WALLS = { w: ["#e9e6dd", "#efece4", "#e2ded3"], g: ["#b9b8b2", "#a9aaa6"], r: ["#a8604e", "#b87a68"], y: ["#dcc48d", "#d3b679"], b: ["#ddd0b6", "#d6c8ac"], v: ["#8d9b86"], p: ["#ddd6c6", "#d2c9b6", "#e3ddcf"], n: ["#c9c0ad"], m: ["#9a6a52", "#a87a5e", "#8d5f4b", "#b08a68"] };
/** The wall color of a house from the letter that the heritage inventory's words come down to. */
export const wallOf = (paint, id) => WALLS[paint]?.[id % WALLS[paint].length] ?? "";

/** Turns the round tops of slim turrets into pointed ones. On square meters a turret of a few meters is mostly wall, which the fit takes for a dome, and the old town's turrets end in a spire. */
export function pointed(sections, most = 7) {
  for (const s of sections) {
    if (s.tags?.["roof:shape"] !== "dome" || !s.geometry) continue;
    const lats = s.geometry.map((p) => p.lat);
    if ((Math.max(...lats) - Math.min(...lats)) * METERS < most) s.tags["roof:shape"] = "pyramidal";
  }
  return sections;
}

/**
 * Gives every building its measured roof, for `roofs` in the city's file. `facades` says, by map id, what the heritage inventory knows of a house: [ridge (1 back from the street, 2 along it), steps of its gable, paint, bearing of its front].
 * A house with wings is cut where the scan then fits better. `cast` evens out the photo, and `skip` lists buildings that are newer than the scan.
 */
export async function brugesRoofs(buildings, box, { center, drawn = [], say = () => {}, facades = {}, cast, skip = [] } = {}) {
  say("Reading roofs from Flanders' height model...");
  const { to } = project(center), half = halfOf(box), n = half * 2, up = await standing(center, half), colors = await photo("RGB", center, half);
  const paint = (spots) => roofColor(spots.map(([c, r]) => { const k = (r * n + c) * 3; return [colors[k], colors[k + 1], colors[k + 2]]; }), cast);
  const { added, sections } = fitRoofs(buildings.filter((b) => !skip.includes(b.type[0] + b.id)), { up, n, half, center, drawn, say, paint, whose: "scan", newer: true });
  return { added, sections: pointed(sections), cut: cutRoofs(buildings, { up, n, half, center, drawn, paint, facades, skip }, say) };
}

/** The second half of `brugesRoofs`: roofs in parts, ridges that the inventory knows and painted walls. */
export function cutRoofs(buildings, { up, n, half, center, drawn = [], paint, facades = {}, skip = [] }, say = () => {}) {
  const { to } = project(center), owner = new Int32Array(n * n), homes = [], sectioned = new Set(drawn.flatMap((p) => linesOf(p, "outer").map((l) => l.filter(Boolean).map(to)).filter((l) => l.length).map((l) => l[0].map((v) => Math.floor(v / 40)).join())));
  buildings.forEach((b, i) => { const ring = linesOf(b, "outer").map((l) => tidy(l.filter(Boolean).map(to))).filter(Boolean).sort((p, q) => area(q) - area(p))[0]; if (!ring) return; homes.push([b, ring, i + 1]); cells(ring, half, n, (k) => { owner[k] = i + 1; }); });
  /** Whether another building stands against a good part of an outline, so no roof slopes that way. */
  const inRow = (ring, own) => { let next = 0, all = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let s = 1; s < l; s += 2) { const x = p[0] + ((q[0] - p[0]) * s) / l + ((q[1] - p[1]) / l) * 3, y = p[1] + ((q[1] - p[1]) * s) / l - ((q[0] - p[0]) / l) * 3, c = Math.floor(x / 2 + half), r = Math.floor(half - y / 2), o = c >= 0 && r >= 0 && c < n && r < n ? owner[r * n + c] : 0; all++; if (o && o !== own && up[r * n + c] > 30) next++; } }); return next > all * 0.2; };
  let parted = 0, turned = 0, painted = 0;
  for (const [b, ring, own] of homes) {
    const t = b.tags ?? {}, id = b.type[0] + b.id, [ridge = 0, steps = 0, color = "", face = -1] = facades[id] ?? [], walls = t["building:colour"] || t["building:material"] ? "" : wallOf(color, b.id);
    if (walls) painted++;
    const plain = () => { if (!walls) return; if (b.official) { b.official.walls = walls; for (const p of b.official.pieces ?? []) p.walls = walls; } else t["building:colour"] = walls; };
    const [x0, y0, x1, y1] = boxOf(ring), wide = area(ring);
    let mapped = false;
    for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(y0 / 40); j <= Math.floor(y1 / 40); j++) if (sectioned.has(`${i},${j}`)) mapped = true;
    if (skip.includes(id) || mapped || solemn(t) || t["roof:shape"] || linesOf(b, "inner").length || wide < 24 || wide > 900 || /^(roof|carport|bridge|houseboat|greenhouse|garages?|shed)$/.test(t.building) || !(b.official || parseFloat(t.height) > 0)) { plain(); continue; }
    const spots = [], edge = [], meters = ring.map(([x, y]) => [x / 2, y / 2]);
    // The edge of an outline often shows the street or the neighbor's wall.
    cells(ring, half, n, (k, c, r) => { if (up[k] < 20) return; const q = [c + 0.5 - half, half - r - 0.5, up[k] / 10]; edge.push(q); if ([k - 1, k + 1, k - n, k + n].every((o) => owner[o] === own)) spots.push(q); });
    const use = spots.length >= 20 ? spots : edge, said = parseFloat(t.height), parts = use.length < 12 ? null : roofParts(meters, use, { typical: true, hips: !inRow(ring, own) });
    if (!parts?.length) { plain(); continue; }
    if (steps && face >= 0 && ridge !== 2) {
      // The part behind the front has its gable there.
      const a = (face * Math.PI) / 180, out = [Math.sin(a), Math.cos(a)], far = (p) => Math.max(...p.ring.map((q) => q[0] * out[0] + q[1] * out[1])), first = parts.reduce((p, q) => (far(q) > far(p) + 0.3 ? q : p));
      const back = ridgeBack(first.ring, first.spots, face);
      if (back) { Object.assign(first, back); turned++; }
    }
    const roofs = parts.filter((p) => p.eaves + p.rise >= 2 && p.ring.length >= 3).map((p) => ({ ring: [...p.ring, p.ring[0]], holes: [], eaves: Math.max(1.5, p.eaves), rise: Math.max(0.2, p.rise), shape: p.rise >= 0.7 ? p.kind : 0, across: p.turn, color: paint(p.spots.map(([x, y]) => [Math.floor(x + half), Math.floor(half - y)])) }));
    if (roofs.length !== parts.length) { plain(); continue; }
    const top = Math.max(...roofs.map((r) => r.eaves + r.rise));
    if (said > 0 && Math.abs(said - top) > Math.max(6, top * 0.3)) { plain(); continue; }
    const main = roofs.reduce((p, q) => (area(q.ring) > area(p.ring) ? q : p)), { ring: _, holes: __, ...whole } = main;
    b.official = { ...whole, church: false, lowered: true };
    if (roofs.length > 1) { b.official.pieces = roofs.map((r) => ({ ...r, lowered: true })); parted++; }
    t.height = top.toFixed(1);
    plain();
  }
  say(`${parted} houses have a roof in parts, ${turned} have a gable that the heritage inventory describes, and ${painted} have walls in the colors it names.`);
  return parted;
}
