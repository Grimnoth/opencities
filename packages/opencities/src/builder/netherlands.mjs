// Buildings, heights, trees and photos that the Netherlands shares for the whole country.
// 3DBAG has the planes of every roof, by the number that each building has in the national register, which the map records as `ref:bag`. AHN is the laser scan they were made from, and the photo of summer has an infrared version that shows leaves.
// Any Dutch town can use it: give its file in `cities/` a `box`, and take the functions below, as `nl-amsterdam.mjs` does.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import proj4 from "proj4";
import sharp from "sharp";
import { area, boxOf, inside, METERS, middle, project, tidy } from "./geo.mjs";
import { cacheDir, getBytes, getJson } from "./net.mjs";
import { paintOf, spiresOf } from "./prague.mjs";
import { cells } from "./measure.mjs";
import { solemn } from "./sections.mjs";

export const BAG3D = { name: "3DBAG by tudelft3d and 3DGI, edited by OpenCities", license: "CC BY 4.0", url: "https://docs.3dbag.nl/en/copyright/" };
export const AHN = { name: "Actueel Hoogtebestand Nederland (AHN4), Rijkswaterstaat, edited by OpenCities", license: "CC0 1.0", url: "https://www.ahn.nl/" };
const YEAR = 2025, wms = (kind, layer, [w, s, e, n], size) => `https://service.pdok.nl/hwh/${kind}/wms/v1_0?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: layer, STYLES: "", CRS: "EPSG:4326", BBOX: [s, w, n, e].map((v) => v.toFixed(7)).join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/jpeg" })}`;
/** The whole country at 25 cm, taken when trees have leaves. The infrared one holds infrared, red and green in that order. The server gives at most 2,500 pixels, and the builder then asks for quarters. */
export const DUTCH_PHOTO = {
  leaves: true,
  at: (box, size, { infrared } = {}) => (infrared ? wms("luchtfotocir", `${YEAR}_ortho25IR`, box, size) : wms("luchtfotorgb", `${YEAR}_ortho25`, box, size)),
  source: { name: `Beeldmateriaal Nederland, Luchtfoto ${YEAR}, 25 cm, through PDOK`, license: "CC BY 4.0", url: "https://data.overheid.nl/dataset/80585-luchtfoto-beeldmateriaal-2025-25cm-rgb-open-data" },
};

/** The national grid (RD New), in meters. Good to about half a meter without its correction grid, which moves nothing in the west by more than 25 cm. */
const RD = proj4("WGS84", "+proj=sterea +lat_0=52.1561605555556 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.877402,4.0725 +units=m +no_defs");
/** [longitude, latitude] as [east, north], and back. */
export const toGrid = (q) => RD.forward([...q]);
export const fromGrid = (q) => RD.inverse([...q]);

const r1 = (v) => Math.round(v * 10) / 10, flatArea = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + (x - r[0][0]) * (b - r[0][1]) - (a - r[0][0]) * (y - r[0][1]); }, 0)) / 2;

/** What is kept of one file of 3DBAG (CityJSON): for each building its number, the ground beside it and the year of the scan, its levels (LoD 1.3) and its roof planes (LoD 2.2). Heights are in meters above the ground, outlines in meters on the national grid. A plane has its slope in degrees, and the compass direction that it faces. */
export function readTile(text) {
  const { CityObjects: all, vertices: v, transform: { scale: k, translate: t } } = JSON.parse(text), out = [];
  const spot = (i) => [v[i][0] * k[0] + t[0], v[i][1] * k[1] + t[1], v[i][2] * k[2] + t[2]];
  for (const [id, b] of Object.entries(all)) {
    if (b.type !== "Building") continue;
    const a = b.attributes ?? {}, ground = a.b3_h_maaiveld, one = { id: id.replace("NL.IMBAG.Pand.", ""), year: a.b3_pw_datum, levels: [], planes: [] };
    if (!Number.isFinite(ground)) continue;
    for (const g of [b, ...(b.children ?? []).map((c) => all[c])].flatMap((o) => o?.geometry ?? [])) {
      if (g.lod !== "1.3" && g.lod !== "2.2") continue;
      const shells = g.type === "Solid" ? g.boundaries : [g.boundaries], values = g.type === "Solid" ? g.semantics?.values : [g.semantics?.values];
      shells.forEach((shell, s) => shell.forEach((rings, i) => {
        const what = g.semantics?.surfaces[values?.[s]?.[i]];
        if (what?.type !== "RoofSurface") return;
        const corners = rings[0].map(spot), ring = corners.map(([x, y]) => [r1(x), r1(y)]), holes = rings.slice(1).map((r) => r.map(spot).map(([x, y]) => [r1(x), r1(y)])), size = flatArea(ring) - holes.reduce((n, h) => n + flatArea(h), 0);
        if (size < 1) return;
        const zs = corners.map((q) => q[2] - ground), kept = { ring, size: r1(size), lo: r1(Math.min(...zs)), hi: r1(Math.max(...zs)), ...(holes.length && { holes }) };
        if (g.lod === "1.3") one.levels.push({ ...kept, mid: r1((what.b3_h_dak_70p ?? corners[0][2]) - ground) });
        else one.planes.push({ ...kept, tilt: r1(what.b3_hellingshoek ?? 0), faces: Math.round(what.b3_azimut ?? 0) });
      }));
    }
    if (one.planes.length || one.levels.length) out.push(one);
  }
  return out;
}

/** Every measured building in a box of [south, west, north, east]. What is kept of each file stays on disk, because a file holds far more. */
export async function dutchBuildings([s, w, n, e], say = () => {}) {
  const [a, b, c, d] = boxOf([[w, s], [e, s], [e, n], [w, n]].map(toGrid));
  const { features } = await getJson(`https://data.3dbag.nl/api/BAG3D/wfs?${new URLSearchParams({ service: "WFS", version: "2.0.0", request: "GetFeature", typeNames: "BAG3D:tiles", outputFormat: "application/json", bbox: `${[a, b, c, d].map(Math.round).join(",")},urn:ogc:def:crs:EPSG::28992` })}`);
  const urls = features.map((f) => f.properties.cj_download).filter(Boolean), out = [];
  say(`Reading roofs from 3DBAG, ${urls.length} files...`);
  mkdirSync(cacheDir, { recursive: true });
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let url; (url = urls.pop()); ) {
      const file = join(cacheDir, `3dbag-${createHash("sha256").update(`2 ${url}`).digest("hex").slice(0, 24)}.json.gz`);
      let got = existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file))) : null;
      if (!got) { got = readTile(gunzipSync(await getBytes(url)).toString("utf8")); writeFileSync(file, gzipSync(JSON.stringify(got))); }
      out.push(...got);
    }
  }));
  return out;
}

const FLAT = 13, turnOf = (a, b) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };
/** The value that `share` of the weight lies below. */
const weighed = (list, share) => { const s = [...list].sort((a, b) => a[0] - b[0]), all = s.reduce((n, q) => n + q[1], 0); let sum = 0; for (const [v, w] of s) { sum += w; if (sum >= all * share) return v; } return s.at(-1)?.[0] ?? 0; };

/**
 * How a roof stands, from its planes: `top` in meters, how much of that is roof, and its shape as in `ROOFS`: 0 flat, 1 sloping on all sides, 3 a gable, 5 steep sides around a flat top. `across` is 1 when a gable's ridge runs along the shorter side.
 * `ring` is the outline in meters. The slopes of dormers and lift shafts are small, so they count for little.
 */
export function roofOf(planes, ring) {
  const all = planes.reduce((s, p) => s + p.size, 0), flat = planes.filter((p) => p.tilt < FLAT), steep = planes.filter((p) => p.tilt >= FLAT && p.tilt < 80), sloped = steep.reduce((s, p) => s + p.size, 0);
  if (!all) return null;
  /** The level that most of the flat roof lies at. */
  const level = () => { let best = 0, at = 0; for (const p of flat) { const m = (p.lo + p.hi) / 2, near = flat.filter((q) => Math.abs((q.lo + q.hi) / 2 - m) < 0.8), size = near.reduce((s, q) => s + q.size, 0); if (size > best) [best, at] = [size, weighed(near.map((q) => [(q.lo + q.hi) / 2, q.size]), 0.5)]; } return at; };
  if (sloped < all * 0.2) return { top: level(), rise: 0, kind: 0, across: 0 };
  const eaves = weighed(steep.map((p) => [p.lo, p.size]), 0.3), top = Math.max(weighed(steep.map((p) => [p.hi, p.size]), 0.7), eaves), rise = top - eaves;
  if (rise < 1) return { top: flat.length && sloped < all * 0.5 ? level() : top, rise: 0, kind: 0, across: 0 };
  // Steep sides that stop at a deck, as on most houses from the 1800s.
  if (sloped < all * 0.62) { const deck = level(); return deck > eaves - 0.5 && deck < top + 1.5 ? { top: Math.max(deck, eaves + 1), rise: Math.min(6, Math.max(1, deck - eaves)), kind: 5, across: 0 } : { top: deck, rise: 0, kind: 0, across: 0 }; }
  // Which way most of it falls, counting both sides of a ridge as one.
  let turn = 0, most = 0;
  for (const p of steep) { const size = steep.filter((q) => turnOf(q.faces, p.faces) < 25).reduce((s, q) => s + q.size, 0); if (size > most) [most, turn] = [size, p.faces]; }
  let along = 0, heading = 0;
  ring.forEach(([x, y], i) => { const [u, v] = ring[(i + 1) % ring.length], d = Math.hypot(u - x, v - y); if (d > along) [along, heading] = [d, (Math.atan2(u - x, v - y) * 180) / Math.PI]; });
  const wide = (deg) => { const a = (deg * Math.PI) / 180, on = ring.map(([x, y]) => x * Math.sin(a) + y * Math.cos(a)); return Math.max(...on) - Math.min(...on); }, long = wide(heading), short = wide(heading + 90), plain = ring.length <= 8 && flatArea(ring) > long * short * 0.72;
  if (!plain) return { top, rise: Math.min(rise, 9), kind: 5, across: 0 };
  if (most < sloped * 0.7) return { top, rise, kind: 1, across: 0 };
  // The ridge runs square to the way the roof falls. The site puts it along the longer side unless `across` says otherwise.
  const ridge = turn + 90, lengthwise = turnOf(ridge, heading) < 45, longer = long >= short;
  return { top, rise, kind: 3, across: lengthwise === longer ? 0 : 1 };
}

/** The levels and planes of a record that lie on one outline, both on the national grid. A plane can be larger than the outline, so the outline's own middle counts too. */
export function partOf(record, ring) {
  const c = middle(ring), on = (p) => inside(middle(p.ring), ring) || inside(c, p.ring), planes = record.planes.filter(on);
  return planes.length ? { ...record, planes, levels: record.levels.filter(on) } : null;
}

const SHAPE = { 1: "hipped", 3: "gabled" };
const linesOf = (b) => (b.geometry ? [b.geometry] : (b.members ?? []).filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry));
const EMPTY = -32768;

/** Asks for a square around the center in pieces, four at a time, and hands each on with the row and column it starts at. */
async function inPieces([lat0, lon0], half, address, on, PIECE = 2048) {
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), n = half * 2, jobs = [];
  for (let top = 0; top < n; top += PIECE) for (let left = 0; left < n; left += PIECE) jobs.push([top, left]);
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let job; (job = jobs.pop()); ) {
      const [top, left] = job, x = left - half, y = half - top;
      await on(await sharp(await getBytes(address([lon0 + x / kx, lat0 + (y - PIECE) / METERS, lon0 + (x + PIECE) / kx, lat0 + y / METERS], PIECE), { timeout: 90_000 })).removeAlpha().raw().toBuffer(), top, left, PIECE);
    }
  }));
}

/** The photo on a square meter grid around a center, three numbers to a spot. */
async function photoGrid(center, half, infrared) {
  const n = half * 2, out = new Uint8Array(n * n * 3);
  await inPieces(center, half, (box, size) => DUTCH_PHOTO.at(box, size, { infrared }), (data, top, left, size) => { for (let r = 0; r < Math.min(size, n - top); r++) { const row = r * size * 3; out.set(data.subarray(row, row + Math.min(size, n - left) * 3), ((top + r) * n + left) * 3); } });
  return out;
}

const SIDE = 2000;
/** One layer of the laser scan on a square meter grid around a center, in decimeters above the sea, row by row from the northwest. `dsm` is the highest thing the laser met, and `dtm` the bare ground, which is empty under buildings. */
export async function heights(layer, center, half) {
  const n = half * 2, file = join(cacheDir, `ahn-${createHash("sha256").update(JSON.stringify([layer, center, half])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return new Int16Array(b.buffer, b.byteOffset, n * n); }
  const out = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((center[0] * Math.PI) / 180), STEP = 100, wide = Math.ceil(n / STEP) + 1;
  // The two grids are turned against each other a little, and hardly curved over 100 m, so only every 100 m is worked out in full.
  const knots = Array.from({ length: wide * wide }, (_, k) => toGrid([center[1] + ((k % wide) * STEP + 0.5 - half) / kx, center[0] + (half - Math.floor(k / wide) * STEP - 0.5) / METERS])), wanted = new Map();
  for (let j = 0; j + 1 < wide; j++) for (let i = 0; i + 1 < wide; i++) { const k = j * wide + i; for (const q of [k, k + 1, k + wide, k + wide + 1]) { const key = knots[q].map((v) => Math.floor(v / SIDE) * SIDE).join(","); wanted.set(key, (wanted.get(key) ?? new Set()).add(k)); } }
  const queue = [...wanted];
  await Promise.all([0, 1, 2].map(async () => {
    for (let job; (job = queue.pop()); ) {
      const [key, blocks] = job, [e0, f0] = key.split(",").map(Number);
      const tif = await getBytes(`https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&version=2.0.1&request=GetCoverage&coverageId=${layer}_05m&format=image/tiff&subset=x(${e0},${e0 + SIDE})&subset=y(${f0},${f0 + SIDE})&scalesize=x(${SIDE}),y(${SIDE})`, { timeout: 300_000 });
      const { data, info } = await sharp(tif).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
      if (info.width !== SIDE || info.height !== SIDE || info.channels !== 1) throw new Error("The laser scan of the Netherlands came back in another form.");
      const up = new Float32Array(data.buffer, data.byteOffset, SIDE * SIDE);
      for (const k of blocks) {
        const [a, b, c, d] = [k, k + 1, k + wide, k + wide + 1].map((q) => knots[q]), top = Math.floor(k / wide) * STEP, left = (k % wide) * STEP;
        for (let r = top; r < Math.min(n, top + STEP); r++) for (let q = left; q < Math.min(n, left + STEP); q++) {
          const u = (q - left) / STEP, v = (r - top) / STEP, at = (m) => (a[m] * (1 - u) + b[m] * u) * (1 - v) + (c[m] * (1 - u) + d[m] * u) * v, x = Math.floor(at(0) - e0), y = Math.floor(f0 + SIDE - at(1));
          if (x >= 0 && x < SIDE && y >= 0 && y < SIDE) { const m = up[y * SIDE + x]; if (m > -20 && m < 400) out[r * n + q] = Math.round(m * 10); }
        }
      }
    }
  }));
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(out.buffer));
  return out;
}

/** What stands above the ground, in decimeters. The scan has no ground under buildings and water, so there it is the middle of the nearest open ground. */
export function above(top, ground, n, CELL = 32) {
  const across = Math.ceil(n / CELL), level = new Float64Array(across * across).fill(NaN), up = new Int16Array(n * n).fill(EMPTY);
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) { const seen = []; for (let r = j * CELL; r < Math.min(n, (j + 1) * CELL); r += 2) for (let c = i * CELL; c < Math.min(n, (i + 1) * CELL); c += 2) { const v = ground[r * n + c]; if (v !== EMPTY) seen.push(v); } if (seen.length > 5) level[j * across + i] = seen.sort((a, b) => a - b)[seen.length >> 1]; }
  for (let again = 0; again < across && level.some(Number.isNaN); again++) { const next = level.slice(); for (let k = 0; k < level.length; k++) if (Number.isNaN(level[k])) { const i = k % across, near = [i ? k - 1 : -1, i + 1 < across ? k + 1 : -1, k - across, k + across].filter((q) => q >= 0 && q < level.length && !Number.isNaN(level[q])).map((q) => level[q]); if (near.length) next[k] = near.reduce((s, v) => s + v, 0) / near.length; } level.set(next); }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const k = r * n + c, v = top[k]; if (v === EMPTY) continue; const g = ground[k] !== EMPTY ? ground[k] : level[Math.floor(r / CELL) * across + Math.floor(c / CELL)] || 0; up[k] = Math.max(0, v - Math.round(g)); }
  return up;
}

/** A roof's color from its mean in the photo. The photo is a little green in the shade and moss grows on flat roofs, so only a clear blue-green is copper. */
export function colorOf([r, g, b]) { const copper = g > r * 1.18 && b > r * 1.08, m = (r + g + b) / 3; return paintOf(!copper && g > r * 1.06 ? [m, m, m] : [r, g, b]); }

/** The color of a roof from its spots in the photo: its sunny clay where there is enough of it, or else its sunny half. `cast` evens out a photo that is too green or blue. */
export function roofColor(spots, cast = [1, 1, 1]) {
  const seen = spots.map((q) => q.map((v, i) => v * cast[i])).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]), clay = seen.filter(([r, g, b]) => r > g * 1.12 && r > b * 1.18), sunny = clay.length > seen.length * 0.35 ? clay.slice(clay.length >> 1) : seen.slice(seen.length >> 1);
  return sunny.length ? colorOf([0, 1, 2].map((k) => sunny.reduce((s, q) => s + q[k], 0) / sunny.length)) : "";
}

/** The gray of a roof that the map calls tiled or copper, from its color in the photo, or null when that is clay after all. `sure` says someone looked and saw no clay or copper there. */
export function grayOf(seen, sure = false) { const other = /^#(7d4a3a|94553f|a65f45|b56b4e|6f9484|86aa98)$/.test(seen); return !seen || (other && !sure) ? null : other ? "#565a5e" : seen; }

const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
const halfOfBox = ([s, , n]) => Math.ceil(((n - s) * METERS) / 2) + 20, centerOf = ([s, w, n, e]) => [(s + n) / 2, (w + e) / 2].map((v) => Math.round(v * 1e6) / 1e6);
/** What stands above the ground around a center, on a square meter grid. */
export const standing = (center, half) => once(`up ${center} ${half}`, async () => above(await heights("dsm", center, half), await heights("dtm", center, half), half * 2));

/** Trees at the tops of their crowns: what stands above the ground and reflects infrared light as leaves do. The builder leaves out any on a building of the map. `most` stay, fewer of them farther from the center. */
export async function dutchTrees(box, { most = 38000 } = {}) {
  const center = centerOf(box), half = halfOfBox(box), n = half * 2, up = await standing(center, half), photo = await photoGrid(center, half, true), kx = METERS * Math.cos((center[0] * Math.PI) / 180), tops = [];
  const leafy = (k) => { const a = photo[k * 3], b = photo[k * 3 + 1]; return a > 70 && a > b * 1.35; };
  const roll = (k) => { const x = Math.sin((k % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
  for (let r = 3; r + 3 < n; r++) for (let c = 3; c + 3 < n; c++) {
    const k = r * n + c, v = up[k];
    if (v < 35 || v > 380) continue;
    let top = true, green = 0;
    for (let j = -3; j <= 3 && top; j++) for (let i = -3; i <= 3; i++) { const q = k + j * n + i, o = up[q]; if (o > v || (o === v && (j < 0 || (!j && i < 0)))) { top = false; break; } if (Math.abs(i) < 3 && Math.abs(j) < 3 && leafy(q)) green++; }
    if (top && green >= 12) tops.push({ x: c + 0.5 - half, y: half - r - 0.5, tall: Math.min(30, v / 10), lot: roll(k) });
  }
  const share = (t, by) => Math.min(1, by * (1.25 - Math.min(1, Math.hypot(t.x, t.y) / half)));
  let by = 4;
  while (by > 0.02 && tops.reduce((s, t) => s + share(t, by), 0) > most) by *= 0.95;
  return tops.filter((t) => t.lot < share(t, by)).map(({ x, y, tall }) => ({ lat: center[0] + y / METERS, lon: center[1] + x / kx, tall, scanned: true }));
}

/** How far the roof of a boat stands above `water`, in meters, or null when the scan saw none there, or a tree over it. `spots` are decimeters above the sea. The water is the same for every boat of a town, because the ground beside a canal is the quay. */
export function boatOf(spots, water) {
  const seen = spots.filter((v) => v !== EMPTY).sort((a, b) => a - b), v = seen[seen.length >> 1] / 10 - water;
  return seen.length > spots.length * 0.4 && v >= 1 && v <= 6 ? v : null;
}
/** Takes off the year 1005, which mappers copied from the register. It stands for a year nobody knows: hundreds of buildings have it, even a zoo's butterfly house. */
export function forgetYear(t) { if (t.start_date === "1005") delete t.start_date; return t; }
/** Usual colors of houseboats, because no source records them: dark timber, gray, white and green. */
const HULLS = ["#5a4a3e", "#74787a", "#d9d6cc", "#474c50", "#566256", "#8b7a66"];

/** Whether a height on the map came from 3DBAG or its scan already. */
const same = (t) => /3dbag|ahn/i.test(`${t["source:height"] ?? ""} ${t["height:source"] ?? ""}`);

/**
 * Gives every building its measured roof, for `roofs` in a city's file: by its number in the register, or else by where it stands. A building that steps by 3 m or more is drawn in its levels, each with a roof of its own: within `near` meters of a spot in `focus`, or when it is large.
 * `gray` lists buildings whose copper on the map is gray in the photo. `cast` is what to multiply the photo's red, green and blue by, where clay roofs come out gray. `water` is how high the canals stand above the sea, to measure the boats in them. Churches also get the towers and spires that the scan saw.
 */
export async function dutchRoofs(buildings, box, { center, drawn = [], say = () => {}, focus = [], near = 0, large = 500, wall, water = 0, gray = [], cast } = {}) {
  const known = await dutchBuildings(box, say), byNumber = new Map(known.map((q) => [q.id, q])), { to, from } = project(center), half = halfOfBox(box), n = half * 2;
  const photo = await photoGrid(center, half, false), up = await standing(centerOf(box), half), bare = await heights("dsm", centerOf(box), half);
  // Roof planes by where they stand, for buildings without a number.
  const CELL = 40, grid = new Map(), local = (q) => { const [lon, lat] = fromGrid(q); return to({ lat, lon }); };
  for (const b of known) for (const p of b.levels) { const c = middle(p.ring), k = `${Math.floor(c[0] / CELL)},${Math.floor(c[1] / CELL)}`; (grid.get(k) ?? grid.set(k, []).get(k)).push([b, p]); }
  const under = ([e, f]) => { const x = Math.floor(e / CELL), y = Math.floor(f / CELL); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const [b, p] of grid.get(`${x + i},${y + j}`) ?? []) if (inside([e, f], p.ring)) return b; return null; };
  const paint = (spots) => roofColor(spots.map(([c, r]) => { const k = (r * n + c) * 3; return [photo[k], photo[k + 1], photo[k + 2]]; }), cast);
  const spotsIn = (ring) => { const out = []; cells(ring, half, n, (k, c, r) => out.push([c, r, up[k]])); return out; };
  // Buildings that the map already draws in sections keep those.
  const parts = new Map();
  for (const p of drawn) for (const line of linesOf(p)) { const at = line.filter(Boolean).map(to); if (at.length) { const q = middle(at), k = `${Math.floor(q[0] / 100)},${Math.floor(q[1] / 100)}`; (parts.get(k) ?? parts.set(k, []).get(k)).push(q); } }
  // Mappers write "roof_tiles" for slate too, which would turn a gray church orange. Where the photo shows no clay, its own color wins.
  const slates = buildings.filter((b) => gray.includes(b.type[0] + b.id)).map((b) => linesOf(b).map((l) => l.filter(Boolean).map(to))).flat(), repainted = new Set();
  for (const p of drawn) {
    const t = p.tags ?? {}, ring = tidy(linesOf(p)[0]?.filter(Boolean).map(to) ?? []);
    if (!ring || t["roof:colour"] || !/^(roof_tiles|tiles|copper)$/.test(t["roof:material"])) continue;
    const listed = slates.some((r) => inside(middle(ring), r)), seen = t["roof:material"] !== "copper" || listed ? paint(spotsIn(ring)) : "";
    const color = grayOf(seen, listed);
    if (color) { t["roof:colour"] = color; repainted.add(p); }
    // A spire can be mapped as copper all the way down.
    if (color && listed && t["building:material"] === "copper") t["building:colour"] ??= color;
  }
  if (repainted.size) say(`${repainted.size} sections that the map calls tiled or copper are gray in the photo.`);
  const sectioned = (ring) => { const [a, b, c, d] = boxOf(ring).map((v) => Math.floor(v / 100)); for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) if (parts.get(`${i},${j}`)?.some((q) => inside(q, ring))) return true; return false; };
  const spots = focus.map(([lat, lon]) => to({ lat, lon })), close = (q) => spots.some((s) => Math.hypot(q[0] - s[0], q[1] - s[1]) < near * 2);
  const sections = [], differ = [], corrected = [], section = (b, k, ring, tags) => sections.push({ type: "way", id: b.id * 100 + k, tags: { "building:part": "yes", ...tags }, geometry: [...ring, ring[0]].map(from) });
  for (const b of buildings) forgetYear(b.tags ?? {});
  const afloat = [];
  let added = 0, matched = 0, stepped = 0;
  for (const b of buildings) {
    const t = (b.tags ??= {}), ring = linesOf(b).map((l) => tidy(l.filter(Boolean).map(to))).filter(Boolean).sort((p, q) => area(q) - area(p))[0];
    if (ring && /^(boat|houseboat|ship)$/.test(t.building)) { afloat.push([b, boatOf(spotsIn(ring).map(([c, r]) => bare[r * n + c]), water)]); continue; }
    if (!ring || /^(roof|carport|bridge|houseboat|static_caravan|greenhouse)$/.test(t.building)) continue;
    const c = middle(ring), { lat, lon } = from(c), covers = (q) => q && q.planes.reduce((s, p) => s + p.size, 0) > area(ring) * 0.4, number = byNumber.get(String(t["ref:bag"] ?? "").padStart(16, "0")), whole = [number, under(toGrid([lon, lat]))].find(covers);
    // A number can be on the wrong building, or stand for one piece of it.
    if (!whole) continue;
    // One record can hold a whole complex that the map draws as many buildings, so each takes the part above it.
    const own = whole.planes.reduce((s, p) => s + p.size, 0) > area(ring) * 1.6 ? partOf(whole, ring.map((q) => { const { lat, lon } = from(q); return toGrid([lon, lat]); })) : whole;
    if (!own) continue;
    matched++;
    const outline = ring.map(([x, y]) => [x / 2, y / 2]), roof = roofOf(own.planes, outline), church = solemn(t);
    if (!roof || roof.top < 2) continue;
    if (same(t)) delete t.height;
    // A number that fits means the scan saw this very building, so a much lower height on the map is a mistake. A higher one can be a tower that is newer than the scan, so it stays.
    if (whole === number && parseFloat(t.height) < roof.top - Math.max(4, roof.top * 0.3)) { corrected.push(`${b.type[0]}${b.id} ${t["name:en"] ?? t.name ?? ""} (${t.height} to ${roof.top.toFixed(1)} m)`); delete t.height; }
    const said = parseFloat(t.height), tall = Math.max(...own.planes.map((p) => p.hi));
    if (said > 0 && (said < roof.top - Math.max(8, roof.top * 0.3) || said > tall + Math.max(8, tall * 0.3))) differ.push([Math.abs(said - roof.top), `${b.type[0]}${b.id} ${t["name:en"] ?? t.name ?? ""} (map ${said} m, scan ${roof.top.toFixed(1)} to ${tall.toFixed(1)} m)`]);
    if (!(said > 0)) added++;
    const sections_ = sectioned(ring), walls = wall?.(t);
    // Its levels, when they differ enough to be seen.
    const size = area(ring), big = own.levels.filter((l) => l.size >= Math.max(12, (size * 0.06))), steps = big.length > 1 && Math.max(...big.map((l) => l.mid)) - Math.min(...big.map((l) => l.mid)) > 3;
    if (!sections_ && !church && !(said > roof.top + 6) && steps && (size > large || close(c))) {
      let k = 0;
      for (const l of own.levels) {
        if (l.size < 6 || l.mid < 2) continue;
        const at = tidy(l.ring.map(local)), mine = own.planes.filter((p) => { const q = middle(p.ring); return inside(q, l.ring); });
        if (!at || area(at) < 5) continue;
        const own_ = mine.length ? roofOf(mine, l.ring) : null, shaped = own_ && own_.rise >= 1 && SHAPE[own_.kind], top = shaped ? own_.top : own_ && own_.kind === 0 ? own_.top : l.mid;
        if (!(top >= 2)) continue;
        section(b, k++, at, { height: top.toFixed(1), ...(walls && { "building:colour": walls }), ...(shaped && { "roof:shape": shaped, "roof:height": Math.min(own_.rise, top - 1).toFixed(1), ...(own_.across && { "roof:orientation": "across" }), "roof:colour": paint(spotsIn(at)) }) });
      }
      if (k > 1) { stepped++; if (!(said > 0)) t.height = Math.max(...big.map((l) => l.mid)).toFixed(1); continue; }
      sections.length -= k;
    }
    if (roof.rise >= 1 && size >= 24) {
      b.official = { eaves: roof.top - roof.rise, rise: roof.rise, shape: roof.kind, across: roof.across, color: paint(spotsIn(ring)), church, lowered: true, ...(walls && { walls }) };
      if (!sections_) { delete t["roof:shape"]; delete t["roof:height"]; }
      if (!(said > 0) && !church) t.height = roof.top.toFixed(1);
    } else if (!(said > 0)) t.height = roof.top.toFixed(1);
    if (sections_ || !(church || /tower/.test(`${t.man_made} ${t.building} ${t.historic}`))) continue;
    let long = 0, turn = 0, k = 0;
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > long) [long, turn] = [d, Math.atan2(q[1] - p[1], q[0] - p[0])]; });
    for (const s of spiresOf(spotsIn(ring).filter((q) => q[2] !== EMPTY), (roof.top + 3) * 10, 400)) {
      const w = Math.sqrt(s.size), x = (s.c - half) * 2, y = (half - s.r) * 2, far = w * Math.SQRT2;
      section(b, k++, [0, 1, 2, 3].map((i) => { const a = turn + ((i + 0.5) / 4) * 2 * Math.PI; return [Math.round(x + Math.cos(a) * far), Math.round(y + Math.sin(a) * far)]; }), { height: s.top.toFixed(1), min_height: Math.max(0, roof.top - roof.rise - 1).toFixed(1), ...(s.shape !== "flat" && { "roof:shape": s.shape, "roof:height": s.rise.toFixed(1) }), "roof:colour": paint(s.spots) });
    }
  }
  // Boats lie low. The ones that the scan missed, or that have sailed since, are as high as the middle one.
  const highs = afloat.map(([, v]) => v).filter(Boolean).sort((a, b) => a - b), usual = highs[highs.length >> 1] ?? 3;
  for (const [{ id, tags: t }, v] of afloat) { if (same(t) || !(parseFloat(t.height) > 0)) t.height = (v ?? usual).toFixed(1); t["building:colour"] ??= HULLS[id % HULLS.length]; }
  if (afloat.length) say(`${afloat.length} boats, ${highs.length} of them measured, ${usual.toFixed(1)} m high in the middle.`);
  say(`${matched} of ${buildings.length} buildings are in 3DBAG, and ${stepped} are drawn in their levels.`);
  if (corrected.length) say(`${corrected.length} heights on the map were far too low, and the scan's are used instead: ${corrected.slice(0, 40).join(", ")}`);
  if (differ.length) say(`${differ.length} heights on the map are far from the scan's, so check these by hand: ${differ.sort((a, b) => b[0] - a[0]).slice(0, 40).map(([, d]) => d).join(", ")}`);
  return { added, sections };
}
