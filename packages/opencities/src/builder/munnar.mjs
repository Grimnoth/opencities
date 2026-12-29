// Munnar's hills: tea estates between dark patches of forest, below open grass. No open photo of them is sharper than a satellite's, which sees 10 m.
// One clear day gives the color, and says where tea grows and where trees stand. The picking paths between the bushes are drawn, because the satellite can't see them.
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { townGround } from "./gedtm.mjs";
import { METERS, simplify } from "./geo.mjs";
import { outlinesOf } from "./landcover.mjs";
import { getBytes } from "./net.mjs";
import { overturePieces } from "./overture.mjs";

/** From the gap road to Anamudi, and from Pallivasal to Mattupetty, [south, west, north, east]. */
export const MUNNAR = [10.03, 76.99, 10.2, 77.18];
/** February 7, 2024: no clouds, tea in fresh leaf, and the grass on the high hills dry and pale. */
const DAY = "S2A_MSIL2A_20240207T051001_R019_T43PGM_20240207T101743";
export const MUNNAR_PHOTO = {
  name: "Contains modified Copernicus Sentinel data 2024, edited by OpenCities, with typical picking paths drawn in the tea",
  license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice",
};

/** Three of the satellite's bands over a box of [west, south, east, north], as numbers from 0 to 255 for 0 to `most` of the light. */
async function bands(box, size, names, most = 6000, gamma) {
  const ask = new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", DAY], ...names.map((b) => ["assets", b]), ["rescale", `1000,${most}`], ["nodata", "0"], ["resampling", "bilinear"], ["reproject", "bilinear"], ...(gamma ? [["color_formula", `Gamma RGB ${gamma}`]] : [])]);
  return sharp(await getBytes(`https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box.map((v) => v.toFixed(6)).join(",")}/${size}x${size}.png?${ask}`, { timeout: 90_000 })).removeAlpha().raw().toBuffer();
}

/** Tells tea from trees by six bands: near infrared, red, green, short infrared, red edge and blue. It was fitted to the tea and the woods that OpenStreetMap has here, and agrees with nine in ten of their spots. */
const TEA = [-5.95, 5.02, 16.34, 12.37, -1.15, -18.7], FROM = 7.98;
/** What grows at each spot of a square picture: above 0 is tea and below 0 is forest, from -1 to 1. Bare, grassy, built and wet ground is 0. */
export async function growth(box, size) {
  const [a, b] = await Promise.all([bands(box, size, ["B08", "B04", "B03"]), bands(box, size, ["B11", "B05", "B02"])]), out = Buffer.alloc(size * size);
  const log = Float32Array.from({ length: 256 }, (_, v) => Math.log(Math.max(0.005, v / 510)));
  for (let k = 0; k < size * size; k++) {
    const i = k * 3, near = a[i], red = a[i + 1];
    const v = FROM + TEA[0] * log[near] + TEA[1] * log[red] + TEA[2] * log[a[i + 2]] + TEA[3] * log[b[i]] + TEA[4] * log[b[i + 1]] + TEA[5] * log[b[i + 2]];
    out[k] = near < 51 || (near - red) / (near + red) < 0.62 ? 128 : 128 + 127 * Math.max(-1, Math.min(1, v / 2));
  }
  return sharp(out, { raw: { width: size, height: size, channels: 1 } }).blur(1.4).extractChannel(0).raw().toBuffer();
}

/** A steady number from 0 to 1 for a whole square. */
const dice = (i, j, salt = 0) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(salt, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Soft hills of noise from 0 to 1. */
const drift = (x, y, salt) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (dice(i, j, salt) * (1 - a) + dice(i + 1, j, salt) * a) * (1 - b) + (dice(i, j + 1, salt) * (1 - a) + dice(i + 1, j + 1, salt) * a) * b; };
const step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far apart the picking paths are and how wide each is, in meters. */
const APART = 11, PATH = 1.2;
/** Bushes grow together into clumps about this wide, with a dark gap around each. */
const CLUMP = 3.6;
/** How far a spot is from the gap between two clumps, in meters. */
function clump(x, y) {
  const a = x / CLUMP, b = y / CLUMP, i = Math.floor(a), j = Math.floor(b);
  let one = 9, two = 9;
  for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const d = Math.hypot(i + p + 0.15 + 0.7 * dice(i + p, j + q, 11) - a, j + q + 0.15 + 0.7 * dice(i + p, j + q, 12) - b); if (d < one) { two = one; one = d; } else if (d < two) two = d; }
  return ((two - one) * CLUMP) / 2;
}

/** Heights and their slope anywhere in a square, from a coarse grid through a smooth curve, so the paths bend without corners. */
async function slopes([w, s, e, n]) {
  // Asked for here, because ground.mjs reads this file for its photo.
  const { worldHeights } = await import("./ground.mjs");
  const lat = (s + n) / 2, half = ((n - s) * METERS) / 2 + 90, across = Math.max(8, Math.ceil((2 * half) / 30) + 1), up = await worldHeights([lat, (w + e) / 2], half, across), cell = (2 * half) / (across - 1);
  const bend = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
  const lean = (t) => [-((1 - t) ** 2) / 2, (3 * t * t - 4 * t) / 2, (-3 * t * t + 2 * t + 1) / 2, (t * t) / 2];
  return (east, south) => {
    const c = Math.min(across - 3.001, Math.max(1, (east + 90) / cell)), r = Math.min(across - 3.001, Math.max(1, (south + 90) / cell)), i = Math.floor(c), j = Math.floor(r), a = bend(c - i), b = bend(r - j), da = lean(c - i), db = lean(r - j);
    let z = 0, dx = 0, dy = 0;
    for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) { const v = up[(j + q - 1) * across + i + p - 1]; z += v * a[p] * b[q]; dx += v * da[p] * b[q]; dy += v * a[p] * db[q]; }
    return [z, dx / cell, dy / cell];
  };
}

/** How much red a spot of the photo may have, for each part of green. */
const REDDEST = 1.22;

/** One square photo between two corners, [west, south, east, north]. */
export async function munnarPhoto(box, size) {
  const wide = (box[3] - box[1]) * METERS, pixel = wide / size, small = Math.max(256, Math.min(2048, Math.ceil(wide / 8))), full = { width: size, height: size, fit: "fill", kernel: "cubic" };
  const base = await sharp(await bands(box, small, ["B04", "B03", "B02"], 3300, 1.5), { raw: { width: small, height: small, channels: 3 } }).resize(full).raw().toBuffer();
  // From far away the paths are finer than a pixel, but the tea keeps the same tone, so the photos meet without a step.
  const near = pixel < 2.5;
  const grown = await sharp(await growth(box, small), { raw: { width: small, height: small, channels: 1 } }).resize(full).extractChannel(0).raw().toBuffer(), at = near ? await slopes(box) : () => [0, 0, 0];
  // The ground is read every fourth pixel and is straight between them.
  const COARSE = 4, n = Math.ceil(size / COARSE) + 1, land = new Float32Array(n * n * 2), sharpness = near ? Math.min(1, 1.1 / pixel) : 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * COARSE * pixel, y = j * COARSE * pixel, [z, dx, dy] = at(x, y);
    // Level ground gets straight rows, and a little unevenness keeps the paths from looking ruled.
    const k = (j * n + i) * 2; land[k] = z + 0.05 * x + 0.03 * y + 1.6 * drift(x / 45, y / 45, 3); land[k + 1] = Math.max(0.05, Math.hypot(dx + 0.05, dy + 0.03));
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const k = y * size + x, tea = step(140, 185, grown[k]), wood = step(116, 70, grown[k]);
    // At 10 m a pixel, one red metal roof spreads over its whole street, so strong reds are toned down to the color of bare soil.
    const g = base[k * 3 + 1]; if (base[k * 3] > g * REDDEST) base[k * 3] = g * REDDEST + (base[k * 3] - g * REDDEST) * 0.15;
    if (!tea && !wood) continue;
    const i = Math.floor(x / COARSE), j = Math.floor(y / COARSE), u = x / COARSE - i, v = y / COARSE - j, c = (j * n + i) * 2, read = (o) => (land[c + o] * (1 - u) + land[c + 2 + o] * u) * (1 - v) + (land[c + 2 * n + o] * (1 - u) + land[c + 2 * n + 2 + o] * u) * v;
    const east = x * pixel, south = y * pixel;
    let by = 1, warm = 0;
    if (tea) {
      // The paths follow the slope at even heights. On steeper ground every second one is left out, a little at a time, so they stay about as far apart.
      const slope = read(1), z = read(0) + slope * 2.6 * (drift(east / 7, south / 7, 13) - 0.5), fit = Math.log2(APART * slope), whole = Math.floor(fit), part = fit - whole, gap = 2 ** whole;
      const line = (every) => 1 - step(PATH * 0.35, PATH * 0.35 + Math.max(0.6, pixel), (Math.abs(z / every - Math.round(z / every)) * every) / slope);
      const path = Math.max(line(gap * 2), line(gap) * (1 - step(0.15, 0.75, part))) * (0.35 + 0.65 * step(0.25, 0.6, drift(east / 18, south / 18, 14))), dark = 1 - step(0.1, 0.1 + Math.max(0.5, pixel * 0.7), clump(east, south));
      // Each field was last picked or pruned at another time.
      const a = east / 85 + 1.3 * drift(east / 50, south / 50, 5), b = south / 85 + 1.3 * drift(east / 50, south / 50, 6), field = dice(Math.floor(a), Math.floor(b), 7) - 0.5;
      const bush = dice(Math.floor(east / 1.5), Math.floor(south / 1.5), 8) - 0.5;
      by += tea * (0.09 + 0.12 * field + (0.11 + 0.12 * bush - 0.34 * path - 0.2 * dark) * sharpness); warm = tea * (0.05 + 0.1 * field);
    } else by += wood * (0.5 * (drift(east / 5, south / 5, 9) - 0.5) + 0.3 * (drift(east / 12, south / 12, 10) - 0.5)) * sharpness;
    const q = k * 3;
    base[q] = Math.min(255, base[q] * by * (1 + 1.6 * warm)); base[q + 1] = Math.min(255, base[q + 1] * by * (1 + warm)); base[q + 2] = Math.min(255, base[q + 2] * by * (1 - warm));
  }
  return sharp(base, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}

/** The forest between the estates, which the map only has in part, in the form OpenStreetMap gives it. `rock` says where the ground is a bare wall. */
export async function munnarWoods([s, w, n, e], say = () => {}, rock = () => false) {
  say("Reading where forest stands from the satellite...");
  const size = Math.ceil(((n - s) * METERS) / 25), grown = await growth([w, s, e, n], size), marked = [], lat = (y) => n - (y / size) * (n - s), lon = (x) => w + (x / size) * (e - w);
  for (let k = 0; k < size * size; k++) { const x = k % size, y = Math.floor(k / size); if (grown[k] < 104 && !rock(lat(y + 0.5), lon(x + 0.5))) marked.push(k); }
  return outlinesOf(marked, size, size, { least: 8, clearing: 4 }).map((r) => simplify([...r, r[0]], 0.7)).filter((r) => r.length > 3).map((r, i) => ({ type: "way", id: `munnar-wood-${i}`, tags: { natural: "wood" }, geometry: r.map(([x, y]) => ({ lat: lat(y), lon: lon(x) })) }));
}

/** The upstream edge of Mattupetty Dam's top, from its northwest end to its southeast end, by OpenStreetMap's way 44141031. */
const DAM = [[10.1067977, 77.1233205], [10.1058544, 77.1246661]];
/** How far the dam reaches into the hillside past each end, and how far down the valley its blur goes, in meters. */
const ENDS = 28, BLUR = 95;
/** The ground at the foot of the wall, in meters above the sea, measured from two photos on Wikimedia Commons. */
const BED = 1559.9;
/** The lake's level in the open heights, in meters above the sea. */
const LAKE = 1582;

/** Where a spot lies from the dam's northwest end, in meters along it and down the valley. `turn` gives the way along it as east and north. */
function damSpot(lat, lon) {
  const [[lat0, lon0], [lat1, lon1]] = DAM, kx = METERS * Math.cos((lat0 * Math.PI) / 180), east = (lon1 - lon0) * kx, north = (lat1 - lat0) * METERS, long = Math.hypot(east, north), [ux, uy] = [east / long, north / long];
  const x = (lon - lon0) * kx, y = (lat - lat0) * METERS;
  return { at: x * ux + y * uy, down: x * uy - y * ux, long, turn: [ux, uy], kx };
}

/** The road over Mattupetty Dam, by its OpenStreetMap way. The map's line runs 4 m to one side, over the edge of the wall, so this one goes down the middle and still meets the streets at both ends. Its height is on the electricity board's sign at the dam, and it lies just above the 3D model's own road. */
export const MUNNAR_ROADS = { 289022441: Object.assign([[-1.4, 7.5], [10, 4.65], [168, 4.65], [180.6, 10.2]].map(([at, down]) => [...damPoint(at, down), 1600.4]), { width: 7 }) };

/** The spot this far along the dam and down the valley, as latitude and longitude. */
function damPoint(at, down) {
  const [lat, lon] = DAM[0], { turn: [ux, uy], kx } = damSpot(lat, lon);
  return [lat + (at * uy - down * ux) / METERS, lon + (at * ux + down * uy) / kx];
}

/** The streets that come onto the dam at its northwest and its southeast end, along the map's own lines: meters along the dam, meters down the valley, and an estimated height above the sea. */
const STREETS = [
  [[-1.4, 7.5, 1600.2], [-10.8, 10.2, 1600.2], [-16, 17.5, 1600], [-18.3, 38.6, 1598.5], [-26.6, 65.5, 1596.8], [-29.6, 78.4, 1596], [-39.9, 94.4, 1594.9], [-45.8, 101.9, 1594.4]],
  [[-10.8, 10.2, 1600.2], [-43.3, -6, 1599], [-87.2, -30.3, 1596], [-131.2, -54.6, 1592.5]],
  [[180.6, 10.2, 1600.2], [190.5, 5.9, 1600.6], [199, 1.7, 1601.2], [209.5, -4.4, 1602], [216.3, -10.5, 1602.6], [233.5, -31.3, 1603.8], [242, -43.3, 1604.5], [261.4, -60.5, 1604.5]],
];

/** Lays the hillside beside those streets level with them. Heights 30 m apart put the streets up to 14 m too low or too high next to the dam, so nobody could walk onto it. This comes after the lake is made level, because the shore is only a few meters away. */
export function munnarStreets(up, across, half, [lat0, lon0]) {
  const cell = (2 * half) / (across - 1), kx = METERS * Math.cos((lat0 * Math.PI) / 180);
  return Array.from(up, (z, k) => {
    const { at, down } = damSpot(lat0 + (half - Math.floor(k / across) * cell) / METERS, lon0 + ((k % across) * cell - half) / kx);
    if (at < -190 || at > 320 || Math.abs(down) > 160) return z;
    let off = Infinity, high = z;
    for (const line of STREETS) for (let i = 1; i < line.length; i++) {
      const [[a, b, c], [d, e, f]] = [line[i - 1], line[i]], s = Math.max(0, Math.min(1, ((at - a) * (d - a) + (down - b) * (e - b)) / ((d - a) ** 2 + (e - b) ** 2))), far = Math.hypot(a + (d - a) * s - at, b + (e - b) * s - down);
      if (far < off) [off, high] = [far, c + (f - c) * s];
    }
    // The wall between them keeps its valley and its lake.
    const share = (1 - step(14, at < 90 ? 34 : 50, off)) * (at < 90 ? 1 - step(2, 22, at) : step(150, 172, at));
    return z + (high - z) * share;
  });
}

/** The middles of Overture's outlines that stand on a road or in water of this map, as [latitude, longitude]. */
const MISPLACED = new Set(JSON.parse(readFileSync(new URL("./cities/data/in-munnar-misplaced.json", import.meta.url), "utf8")).map(String));
const misplaced = (ring) => MISPLACED.has(String([1, 0].map((k) => Number((ring.reduce((sum, q) => sum + q[k], 0) / ring.length).toFixed(6)))));

/** Overture's houses, without those on a road, and without the powerhouse and the valve house at the foot of the dam. The dam's 3D model has both. */
export async function munnarHouses(box, say) {
  return (await overturePieces(box, say)).filter(({ ring }) => { if (misplaced(ring)) return false; const [lon, lat] = [0, 1].map((k) => ring.reduce((sum, q) => sum + q[k], 0) / ring.length), { at, down } = damSpot(lat, lon); return !(at > 60 && at < 110 && down > 25 && down < 60); });
}

/** The middle of CSI Christ Church, by OpenStreetMap's way 1597414133. Photos show the church and the yard before it on one level, cut into the hillside. */
const CHURCH = [10.0809216, 77.061616], YARD = { west: -27, east: 12, south: -24, north: 11, blur: 14 };

/** How far a spot belongs to the church's level yard, from 0 to 1. */
function inYard(lat, lon) {
  const x = (lon - CHURCH[1]) * METERS * Math.cos((CHURCH[0] * Math.PI) / 180), y = (lat - CHURCH[0]) * METERS;
  return 1 - step(0, YARD.blur, Math.hypot(Math.max(0, YARD.west - x, x - YARD.east), Math.max(0, YARD.south - y, y - YARD.north)));
}

/** Bare ground, with the church's yard made level, and the valley put back below Mattupetty Dam. Heights 30 m apart spread its wall into a bank 150 m wide, which buried the lower side. The wall itself is a 3D model. */
export async function munnarGround(box, say, ways) {
  const ground = await townGround(box, say, ways), yard = ground(...CHURCH);
  return (lat, lon) => {
    const level = inYard(lat, lon), z = ground(lat, lon), { at, down, long, turn: [ux, uy], kx } = damSpot(lat, lon);
    if (z !== null && level > 0) return z + (yard - z) * level;
    if (z === null || down < -45 || down > BLUR || at < 0 || at > long) return z;
    // The gates' water lands in the bottom of the valley, so the ground below them, from 100 to 155 m along the dam, is taken from there.
    const back = (at > 155 ? 55 * (1 - step(155, long, at)) : Math.max(0, at - 100)) * (1 - step(60, BLUR, down));
    // The lake reaches into the wall, which is 17 m thick at that level. Below it, the ground stays as low as the valley further down.
    const low = down < 9 ? LAKE : ground(lat + (-ux * (BLUR - down) - uy * back) / METERS, lon + (uy * (BLUR - down) - ux * back) / kx), far = down < 9 ? low : low + Math.max(0, BED - low) * (1 - step(60, BLUR, down)), share = step(0, ENDS, Math.min(at, long - at));
    return z + (Math.min(z, far) - z) * share;
  };
}
