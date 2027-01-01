// Ground heights and aerial photos from free public services.
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { AUCKLAND, AUCKLAND_PHOTO, aucklandPhoto } from "./auckland.mjs";
import { bareGround, levelWater } from "./bare.mjs";
import { BAVARIA_PHOTO, ROSENHEIM } from "./bavaria.mjs";
import { BERN_PHOTO } from "./bern.mjs";
import { BERLIN_PHOTO } from "./berlin.mjs";
import { BRUGES_PHOTO } from "./bruges.mjs";
import { BRUSSELS_PHOTO } from "./brussels.mjs";
import { MUNICH_PHOTO } from "./munich.mjs";
import { SAO_PAULO_PHOTO } from "./cbers.mjs";
import { DALLAS, DALLAS_DAY, DALLAS_PHOTO, dallasPhoto } from "./dallas.mjs";
import { CANYON, CANYON_CURVE, CANYON_DAY, CANYON_PHOTO, canyonPhoto } from "./canyon.mjs";
import { capePhoto } from "./capetown.mjs";
import { shadeUnderTrees } from "./icgc.mjs";
import { BELFAST, BELFAST_PHOTO, belfastPhoto } from "./belfast.mjs";
import { COLOGNE_PHOTO } from "./cologne.mjs";
import { DUBLIN, DUBLIN_PHOTO, dublinPhoto } from "./dublin.mjs";
import { MELBOURNE, MELBOURNE_PHOTO, melbournePhoto } from "./melbourne.mjs";
import { METERS } from "./geo.mjs";
import { FUJI, FUJI_PHOTO, fujiPhoto } from "./japan.mjs";
import { KYOTO, KYOTO_PHOTO, kyotoPhoto, photoOn } from "./kyoto.mjs";
import { HACHIJO, HACHIJO_PHOTO, hachijoPhoto } from "./hachijo.mjs";
import { HAMILTON_PHOTO } from "./hamilton.mjs";
import { SAINT_MARTIN, SAINT_MARTIN_PHOTO, saintMartinPhoto } from "./saintmartin.mjs";
import { SACHSEN_PHOTO } from "./sachsen.mjs";
import { paintLawns } from "./lawns.mjs";
import { getBytes } from "./net.mjs";
import { MILFORD, milfordPhoto, PHOTO } from "./newzealand.mjs";
import { PUNALUR, PUNALUR_PHOTO, punalurPhoto } from "./punalur.mjs";
import { VIRGINIA, virginiaPhoto } from "./virginia.mjs";
import { MUNNAR, MUNNAR_PHOTO, munnarPhoto } from "./munnar.mjs";
import { sentinelCredit, sentinelPhoto } from "./sentinel.mjs";
import { NRW_PHOTO, nrwPaths } from "./nrw.mjs";
import { DUTCH_PHOTO } from "./netherlands.mjs";
import { PRAGUE_PHOTO } from "./prague.mjs";
import { VIENNA_PHOTO } from "./austria.mjs";
import { saxonPhotos } from "./saxony.mjs";
import { PHOTO as SWISS_PHOTO, swissPhotos } from "./switzerland.mjs";
import { HESSEN_PHOTO } from "./hessen.mjs";
import { FLORENCE_PHOTO } from "./florence.mjs";
import { FRANKFURT_PHOTO } from "./frankfurt.mjs";
import { HOLSTEIN_PHOTO } from "./schleswigholstein.mjs";
import { TURKU_PHOTO } from "./turku.mjs";
import { YOKOHAMA, YOKOHAMA_PHOTO, yokohamaPhoto } from "./yokohama.mjs";

/** The US survey's elevation service. It answers with the best it has, which is a 1 meter laser scan in many parks. */
const SURVEY = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage";

/** Whether a grid of heights is complete and could be real. */
export const believable = (up, count) => up.length === count && up.every((v) => Number.isFinite(v) && v > -430 && v < 9000);

/** Heights in meters from the US survey, row by row from the northwest. */
async function surveyed([lat0, lon0], half, across) {
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), edge = half + half / (across - 1), MOST = 1500, up = new Float32Array(across * across);
  // Each height is the middle of a pixel, so the picture reaches half a pixel further than the grid.
  const cell = (2 * edge) / across;
  for (let top = 0; top < across; top += MOST) for (let left = 0; left < across; left += MOST) {
    const w = Math.min(MOST, across - left), h = Math.min(MOST, across - top);
    const box = [lon0 + (left * cell - edge) / kx, lat0 + (edge - (top + h) * cell) / METERS, lon0 + ((left + w) * cell - edge) / kx, lat0 + (edge - top * cell) / METERS];
    const ask = new URLSearchParams({ bbox: box.join(","), bboxSR: "4326", imageSR: "4326", size: `${w},${h}`, adjustAspectRatio: "false", format: "tiff", pixelType: "F32", interpolation: "RSP_BilinearInterpolation", f: "image" });
    const { data, info } = await sharp(await getBytes(`${SURVEY}?${ask}`, { timeout: 90_000 })).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
    if (info.width !== w || info.height !== h || info.channels !== 1) throw new Error("The elevation picture came back in another form.");
    const read = new DataView(data.buffer, data.byteOffset, data.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) up[(top + y) * across + left + x] = read.getFloat32((y * w + x) * 4, true);
  }
  if (!believable(up, across * across)) throw new Error("The elevation picture has holes.");
  return up;
}

/** Heights in meters from open terrain tiles, which cover the whole world but blur cliffs. */
export async function tiled([lat0, lon0], half, across, z = 13) {
  const cos = Math.cos((lat0 * Math.PI) / 180), kx = METERS * cos, n = 2 ** z;
  const px = (lon) => ((lon + 180) / 360) * n * 256, py = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n * 256;
  const tiles = new Map(), cell = (2 * half) / (across - 1);
  const spots = [];
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) spots.push([px(lon0 + (i * cell - half) / kx) - 0.5, py(lat0 - (j * cell - half) / METERS) - 0.5]);
  const wanted = new Set(spots.flatMap(([x, y]) => [0, 1].flatMap((a) => [0, 1].map((b) => `${Math.floor((x + a) / 256)}/${Math.floor((y + b) / 256)}`))));
  const queue = [...wanted];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let t; (t = queue.pop()); ) tiles.set(t, await sharp(await getBytes(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${t}.png`)).removeAlpha().raw().toBuffer());
  }));
  const read = (x, y) => { const t = tiles.get(`${Math.floor(x / 256)}/${Math.floor(y / 256)}`), k = ((y % 256) * 256 + (x % 256)) * 3; return t[k] * 256 + t[k + 1] + t[k + 2] / 256 - 32768; };
  return spots.map(([x, y]) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (read(i, j) * (1 - u) + read(i + 1, j) * u) * (1 - v) + (read(i, j + 1) * (1 - u) + read(i + 1, j + 1) * u) * v; });
}

/** Heights in meters above the sea on a square grid: from the US survey in the US, and from the world's terrain tiles elsewhere. The two differ a little, so one never stands in for the other. */
export const worldHeights = (center, half, across, { us = false } = {}) => (us ? surveyed : tiled)(center, half, across);

/** Heights as whole decimeters above `low`, each written as the change from the one before it. */
export function stepsOf(up, low) {
  let before = 0;
  return Array.from(up, (v) => { const d = Math.round((v - low) * 10), s = d - before; before = d; return s; });
}

/** The most heights along one side of the grid. A wide map spaces them further apart, because twice as wide would take four times the memory. */
const ALONG = 841;
export const stepFor = (half, step) => Math.max(step, Math.ceil((2 * half) / (ALONG - 1)));

/** How far around a summit the ground is raised with it, and the largest difference that is still blur and not a mistake on the map, in meters. */
const SHOULDER = 600, BLUR = 150;
/** The world's heights cut the tips off sharp mountains: Everest came out 98 m too low. This raises the ground around each named peak until its top is as high as the map says. Only ever up. Where two peaks are close, the larger rise counts, never both. */
export function raisePeaks(up, across, half, [lat0, lon0], peaks) {
  const cell = (2 * half) / (across - 1), kx = METERS * Math.cos((lat0 * Math.PI) / 180), rise = new Float32Array(across * across);
  const around = (c, r, far, on) => { for (let j = Math.max(0, Math.ceil(r - far)); j <= Math.min(across - 1, r + far); j++) for (let i = Math.max(0, Math.ceil(c - far)); i <= Math.min(across - 1, c + far); i++) { const d = Math.hypot(i - c, j - r); if (d <= far) on(j * across + i, d * cell); } };
  for (const { lat, lon, height } of peaks) {
    const c = ((lon - lon0) * kx + half) / cell, r = (half - (lat - lat0) * METERS) / cell;
    let top = -1;
    around(c, r, BLUR / cell, (k) => { if (top < 0 || up[k] > up[top]) top = k; });
    const more = top < 0 ? 0 : height - up[top];
    if (!(more > 0 && more <= BLUR)) continue;
    around(top % across, Math.floor(top / across), SHOULDER / cell, (k, d) => { const t = 1 - d / SHOULDER; rise[k] = Math.max(rise[k], more * t * t * (3 - 2 * t)); });
  }
  return Array.from(up, (v, k) => v + rise[k]);
}

/** Real ground heights on a square grid. `known` gives the bare ground where a city publishes it: null over water, and undefined where the world's heights should stay. It is also told the world's height, to blend the two. Flat places return null, which draws sharper streets, with the heights in `flat`, so the map can still say how high it is. `keep` keeps low hills, such as Mumbai's island; `forceFlat` levels a wide coastal plain whose coarse heights would blur the streets. With `survey`, the US survey is asked first. With `islands`, the `lakes` are levelled around them. `peaks` are summits with a recorded height, for the world's heights only, unless `raise` is on. `level` says that the lowest ground is one even level, which is then drawn as sharply as a flat map. `settle` puts a few surveyed levels into the grid. */
export async function hillsFor(center, half, step = 32, { survey = false, keep = false, forceFlat = false, known = null, tall = null, lakes = [], islands = null, peaks = [], raise = false, level = false, settle = null, say = () => {} } = {}) {
  const across = Math.round((2 * half) / step) + 1;
  let up = survey ? await surveyed(center, half, across).catch((e) => (say(`The US survey's ground heights couldn't be read, so coarser ones are used: ${e.message}`), null)) : null;
  const sharpest = Boolean(up);
  up = up ?? (await tiled(center, half, across));
  if (known) { const cell = (2 * half) / (across - 1), kx = METERS * Math.cos((center[0] * Math.PI) / 180); up = Array.from(up, (v, k) => { const z = known(center[0] - (Math.floor(k / across) * cell - half) / METERS, center[1] + ((k % across) * cell - half) / kx, v); return z === undefined ? v : z ?? Math.min(v, 2); }); }
  if (tall && !known) up = levelWater(bareGround(up, across, half, center, tall), across, half, center, lakes);
  if (islands && !known) up = levelWater(up, across, half, center, lakes, islands);
  // Even a survey's bare ground can keep a ship that lay at the quay.
  if (known && lakes.length) up = levelWater(up, across, half, center, lakes);
  if (peaks.length && !sharpest && (!known || raise)) up = raisePeaks(up, across, half, center, peaks);
  if (settle) up = settle(up, across, half, center);
  up = Array.from(up, (v) => Math.max(v, -5));
  const sorted = [...up].sort((a, b) => a - b), low = sorted[0], relief = sorted[Math.floor(up.length * 0.98)] - sorted[Math.floor(up.length * 0.02)];
  if (forceFlat || (relief < 25 && !keep)) return { hills: null, relief, flat: { up, half, across } };
  return { relief, survey: sharpest, hills: { half, across, low: Math.round(low * 10) / 10, ...(level && { level }), steps: stepsOf(up, low) } };
}

/** Sinks the coarse country around a map wherever the coastline says there is sea, because those heights blur the shore. `onLand` takes half meters, and gives null where it can't tell. With `level`, ground there at the height of the sea is the sea. It would stand above the water around a map with ground below the sea, such as Trapani's salt pans. */
export function sinkSea(beyond, low, onLand, level = false) {
  const { half, across, steps } = beyond, cell = (2 * half) / (across - 1);
  let sum = 0;
  const up = steps.map((s, k) => { sum += s; const v = low + sum / 10, land = onLand([((k % across) * cell - half) * 2, (half - Math.floor(k / across) * cell) * 2]); return land === null ? (level && Math.abs(v) < 0.3 ? -6 : v) : land ? Math.max(v, 1.5) : Math.min(v, -6); });
  return { ...beyond, steps: stepsOf(up, low) };
}

/** Takes out single wrong heights, such as 884 m on the flat coast across from Edinburgh. No real peak stands 400 m above all the ground a step away from it. */
export function noSpikes(up, across) {
  return up.map((v, k) => { const c = k % across, around = [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => (i || j) && c + i >= 0 && c + i < across ? up[k + j * across + i] : undefined)).filter((n) => n !== undefined); return v > Math.max(...around) + 400 ? around.sort((a, b) => a - b)[around.length >> 1] : v; });
}

/** The country around a mountain map, seen but never visited: coarse heights that line up with the map's edge, above the same `low`. */
export async function beyondFor(center, hills, { reach = Math.max(20_000, hills.half + 12_000), step = 210, zoom = 11 } = {}) {
  const inner = Math.round((2 * hills.half) / step), cell = (2 * hills.half) / inner, ring = Math.ceil((reach - hills.half) / cell), across = inner + 2 * ring + 1, half = hills.half + ring * cell;
  return { half, across, ring, steps: stepsOf(noSpikes(await tiled(center, half, across, zoom), across), hills.low) };
}

/** Paints the large lakes of the country beyond the edge in the map's own water color. From space a deep lake is nearly black, so the water would change color along a straight line where the map ends. A lake is where the coarse ground is level over `least` square meters or more, and its shore follows the dark blue pixels nearby. `rgb` is a square photo, `size` pixels wide, of the same ground as `beyond`. */
export function blueLakes(rgb, size, { half, across, steps }, { color = [61, 98, 120], least = 4e6, dark = 75 } = {}) {
  let sum = 0; const up = steps.map((s) => (sum += s)), cell = (2 * half) / (across - 1), level = new Uint8Array(across * across), lake = new Uint8Array(across * across);
  const around = [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => j * across + i)), inner = (k) => k % across > 0 && k % across < across - 1 && k >= across && k < across * (across - 1);
  for (let k = 0; k < up.length; k++) level[k] = inner(k) && around.every((d) => Math.abs(up[k + d] - up[k]) <= 3) ? 1 : 0;
  for (let first = 0; first < level.length; first++) {
    if (level[first] !== 1) continue;
    const patch = [first]; level[first] = 2;
    for (let q = 0; q < patch.length; q++) for (const d of around) if (level[patch[q] + d] === 1) { level[patch[q] + d] = 2; patch.push(patch[q] + d); }
    if (patch.length * cell * cell < least) continue;
    // 2 is open water, and 1 is near the shore, where the photo decides.
    for (const k of patch) { lake[k] = 2; for (const d of around) for (const e of around) if (!lake[k + d + e] && Math.abs(up[k + d + e] - up[k]) < 600) lake[k + d + e] = 1; }
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const kind = lake[Math.round(((y + 0.5) / size) * (across - 1)) * across + Math.round(((x + 0.5) / size) * (across - 1))], q = (y * size + x) * 3;
    if (kind === 2 || (kind === 1 && rgb[q + 2] > rgb[q + 1] * 0.85 && (rgb[q] + rgb[q + 1] + rgb[q + 2]) / 3 < dark)) for (let c = 0; c < 3; c++) rgb[q + c] = color[c];
  }
  return rgb;
}

/** Evens out the color between flights, and takes the blue out of deep shade. A mountain photo is stitched from days with different light. `across` is how much of the far photo's width this one covers, and the last pair how far its middle is from the far photo's, east and south, in the same measure. */
export function toneOf(small, n) {
  const at = (k, c) => small[k * 3 + c] + 1, mean = [0, 2].map((c) => { let s = 0; for (let k = 0; k < n * n; k++) s += at(k, c) / at(k, 1); return s / (n * n); });
  const gain = [0, 2].map((c, i) => Float32Array.from({ length: n * n }, (_, k) => Math.min(1.18, Math.max(0.85, (mean[i] / (at(k, c) / at(k, 1))) ** 0.5))));
  return (rgb, size, across, [east, south] = [0, 0]) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [u, v] = [[x, east], [y, south]].map(([p, off]) => Math.min(n - 1.001, Math.max(0, (((p + 0.5) / size - 0.5) * across + off + 0.5) * n - 0.5))), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i, q = (y * size + x) * 3;
      const [gr, gb] = gain.map((g) => (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + n] * (1 - a) + g[k + n + 1] * a) * b);
      let r = rgb[q] * gr, bl = rgb[q + 2] * gb;
      const g = rgb[q + 1], dark = Math.min(1, Math.max(0, (105 - (r + g + bl) / 3) / 55)) * 0.85;
      r += (Math.max(r, g * 0.88) - r) * dark;
      bl += (Math.min(bl, g * 0.8) - bl) * dark;
      rgb[q] = Math.min(255, r); rgb[q + 2] = Math.min(255, bl);
    }
    return rgb;
  };
}

/** One day's pictures from the Sentinel-2 satellites, as kept by Microsoft's Planetary Computer: a layer for each of the satellite's own tiles. The curve keeps detail in both sunlit snow and dark rock, which the ready-made color picture burns out. `reproject` blends the satellite's 10 m squares into each other, because without it they lie on the ground like tiles. */
const satellite = (items, { range = "1000,12500", gamma = 1.9, bands = ["B04", "B03", "B02"] } = {}) => (box, size) => items.map((item) => `https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box.map((v) => v.toFixed(6)).join(",")}/${size}x${size}.png?${new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", item], ...bands.map((b) => ["assets", b]), ["rescale", range], ["nodata", "0"], ["resampling", "bilinear"], ["reproject", "bilinear"], ["color_formula", `Gamma RGB ${gamma}`]])}`);

/** One clear day from Sentinel-2 as a place's own photo, where no open aerial photo exists. The picture is made bright for looking at land from space. `deep` above 1 darkens its rock and soil and keeps its white houses white, and `saturation` below 1 calms its colors. */
const oneDay = (name, { deep = 1, saturation = 1, most = 1 } = {}) => async ([w, s, e, n], size) => {
  const picture = await (await sentinelPhoto(name, [(s + n) / 2, (w + e) / 2], ((n - s) / 2) * METERS, size)).raw().toBuffer(), curve = Uint8Array.from({ length: 256 }, (_, i) => Math.round(255 * most * (i / 255) ** deep));
  return sharp(picture.map((v) => curve[v]), { raw: { width: size, height: size, channels: 3 } }).modulate({ saturation }).png({ compressionLevel: 1 }).toBuffer();
};
/** Where open aerial photos come from, by country. `box` is for a photo of one city only, `[south, west, north, east]`, `area` is the same for photos that need no filling or brightening, `leaves` is for photos that show treetops, by infrared light or by sharp ones taken in summer, and `snowy` keeps the photo's own light, because evening it out turns snow gray and its shade yellow. Each answers with the address of one square photo between two corners, [west, south, east, north], or with several to lay over each other. With `read` it makes the photo itself instead, also of the country past the map's edge. */
export const PHOTOS = {
  saoPaulo: SAO_PAULO_PHOTO,
  us: {
    leaves: true,
    at: (box, size) => `https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?${new URLSearchParams({ bbox: box.join(","), bboxSR: "4326", imageSR: "4326", size: `${size},${size}`, adjustAspectRatio: "false", format: "jpg", compressionQuality: "92", interpolation: "RSP_BilinearInterpolation", f: "image" })}`,
    source: { name: "USDA NAIP through USGS", license: "Public domain", url: "https://www.usgs.gov/centers/eros/science/usgs-eros-archive-aerial-photography-national-agriculture-imagery-program-naip" },
  },
  // Only around the Grand Canyon, where low sun hides the red walls in the photo above. Treetops still come from its infrared.
  canyon: { country: "us", area: CANYON, leaves: true, snowy: true, read: (box, size) => canyonPhoto(box, size, { space: satellite(CANYON_DAY, CANYON_CURVE), air: PHOTOS.us.at }), source: CANYON_PHOTO },
  // Only around Las Vegas, where the survey's photo was taken through haze. Its darkest shade reads 62, 76 and 86 in red, green and blue, and its white roofs about 219 in all three.
  // Taking most of that veil off again brings the desert's own color back. `sharp` keeps more detail in the widest photo, because the streets of houses reach the edge.
  vegas: { country: "us", area: [35.9, -115.42, 36.36, -114.88], leaves: true, sharp: true, read: async (box, size) => clearHaze(await getBytes(PHOTOS.us.at(box, size), { timeout: 90_000 }), [50, 64, 75], 219), get source() { return PHOTOS.us.source; } },
  // Only around Idukki, for the forest and the lake behind the dams. November 23, 2026 had no clouds here, and the hills were green after the monsoon. The last tile covers the whole map, and the others the country around it.
  idukki: {
    country: "in", area: [9.7525, 76.875, 9.93, 77.055], roads: { strength: 1 },
    at: satellite(["PFL", "PFM", "PGM", "PGL"].map((tile) => `S2C_MSIL2A_20261123T051121_R019_T43${tile}_20261123T095510`), { range: "1000,3600", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Munnar, whose tea estates and forest no open photo shows in more detail. The satellite's own light stays, because evening it out turns dark forest gray.
  munnar: { country: "in", area: MUNNAR, snowy: true, fine: true, read: munnarPhoto, source: MUNNAR_PHOTO },
  // Only around Santorini, whose cliffs need a photo to be drawn as rock. June 15, 2026 had no cloud over the island, and the sun stood 70 degrees high, so the walls of the caldera have little shade.
  santorini: { country: "gr", area: [36.3, 25.28, 36.56, 25.56], snowy: true, fine: true, read: oneDay("S2C_35SLA_20260615_0_L2A", { deep: 2.6, saturation: 0.4, most: 0.74 }), source: sentinelCredit(2026) },
  // Only around Arlington, Tysons and Alexandria, where a low autumn sun left long blue shade.
  virginia: { country: "us", area: VIRGINIA, leaves: true, read: (box, size) => virginiaPhoto(box, size, PHOTOS.us.at), get source() { return PHOTOS.us.source; } },
  // Only around Dallas, where the photo above was taken in a drought.
  dallas: { country: "us", area: DALLAS, leaves: true, read: (box, size) => dallasPhoto(box, size, { space: satellite(DALLAS_DAY, { range: "1000,6000", gamma: 1, bands: ["B08", "B04", "B03"] }), air: PHOTOS.us.at }), source: DALLAS_PHOTO },
  // `year` picks an older photo, because the newest may show a building site or a passing event.
  fr: {
    leaves: true,
    at: ([w, s, e, n], size, { year = "", infrared } = {}) => `https://data.geopf.fr/wms-r/wms?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `ORTHOIMAGERY.ORTHOPHOTOS${infrared ? `.IRC${year && `.${year}`}` : year}`, STYLES: "", CRS: "EPSG:4326", BBOX: [s, w, n, e].join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/jpeg" })}`,
    source: { name: "IGN, BD ORTHO", license: "Licence Ouverte 2.0", url: "https://geoservices.ign.fr/bdortho" },
  },
  // The city of Rio de Janeiro's own, in which buildings don't lean. The open sea has no photo, and comes back see-through.
  br: {
    box: [-23.09, -43.8, -22.74, -43.09],
    at: (box, size) => `https://pgeo3.rio.rj.gov.br/arcgis/rest/services/Imagens/Mosaico_2024/ImageServer/exportImage?${new URLSearchParams({ bbox: box.join(","), bboxSR: "4326", imageSR: "4326", size: `${size},${size}`, adjustAspectRatio: "false", format: "png32", noData: "255,255,255", noDataInterpretation: "esriNoDataMatchAll", interpolation: "RSP_BilinearInterpolation", f: "image" })}`,
    source: { name: "Instituto Pereira Passos, Prefeitura da Cidade do Rio de Janeiro, Mosaico 2024", license: "CC BY 4.0", url: "https://www.arcgis.com/home/item.html?id=64ca106e893945ce9657af09cc7c34f5" },
  },
  // Mainland Portugal, from the spring and summer of 2025. The photos end a little way out to sea, and come back see-through there. The agency's other server, cartografia.dgterritorio.gov.pt, paints that part white.
  pt: {
    box: [36.9, -9.55, 42.16, -6.18], leaves: true, cast: [1.03, 1, 0.95],
    at: ([w, s, e, n], size, { infrared } = {}) => `https://geo.dgterritorio.gov.pt/wms/ortos2025?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `Ortos2025-${infrared ? "IRG" : "RGB"}`, STYLES: "", CRS: "EPSG:4326", BBOX: [s, w, n, e].join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/png", TRANSPARENT: "TRUE" })}`,
    source: { name: "Direção-Geral do Território, Ortofotos 25 cm, Portugal Continental, 2025", license: "CC BY 4.0", url: "https://dados.gov.pt/pt/datasets/ortofotos-25-cm-portugal-continental-2025/" },
  },
  // Only around Barcelona. Its roofs and trees fill the whole middle photo, which takes three times as many bytes as elsewhere, so that one is saved smaller. `under` changes a photo with something else that is known about its ground. The photos end a little way out to sea, and come back see-through there.
  barcelona: {
    country: "es", area: [41.32, 2.08, 41.4275, 2.25], box: [41.32, 2.08, 41.46, 2.25], cast: [0.87, 0.89, 0.88], midSize: [2560, 1536], roads: true, under: shadeUnderTrees,
    at: ([w, s, e, n], size, { infrared } = {}) => `https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetMap", LAYERS: `ortofoto_25cm_${infrared ? "infraroig" : "color"}_2025`, STYLES: "", SRS: "EPSG:4326", BBOX: [w, s, e, n].join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/png", TRANSPARENT: "TRUE" })}`,
    source: { name: "Institut Cartogràfic i Geològic de Catalunya (ICGC), Orthophoto of Catalonia 25 cm, 2025", license: "CC BY 4.0", url: "https://www.icgc.cat/en/Geoinformation-and-Maps/Online-services-Geoservices/WMS-Orthoimages/WMS-Territorial-Orthophoto" },
  },
  // Only around Calpe, from Spain's national photos. They end a few kilometers out to sea, and come back see-through there.
  calpe: {
    country: "es", area: [38.6, 0.01, 38.68, 0.11], box: [38.6, 0.01, 38.68, 0.11], cast: [1.03, 1, 0.95],
    at: ([w, s, e, n], size) => `https://www.ign.es/wms-inspire/pnoa-ma?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "OI.OrthoimageCoverage", STYLES: "", CRS: "EPSG:4326", BBOX: [s, w, n, e].join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/png", TRANSPARENT: "TRUE" })}`,
    source: { name: "Instituto Geográfico Nacional, PNOA, CC BY 4.0 scne.es", license: "CC BY 4.0", url: "https://pnoa.ign.es/" },
  },
  // Only around Terrassa, from the summer of 2025.
  terrassa: {
    country: "es", area: [41.5, 1.94, 41.63, 2.079],
    at: (box, size) => `https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetMap", LAYERS: "ortofoto_25cm_color_2025", STYLES: "", SRS: "EPSG:4326", BBOX: box.join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/jpeg" })}`,
    source: { name: "Institut Cartogràfic i Geològic de Catalunya (ICGC), orthophoto 25 cm, 2025", license: "CC BY 4.0", url: "https://www.icgc.cat/en/Geoinformation-and-Maps/Online-services-Geoservices/WMS-Orthoimages/WMS-Territorial-Orthophoto" },
  },
  // Only around Badalona, from the newest flight over Catalonia. The photos end about 2 km out to sea, and come back see-through there.
  es: {
    box: [41.4275, 2.19, 41.51, 2.3], cast: [0.96, 1.01, 0.98],
    at: ([w, s, e, n], size) => `https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: "ortofoto_color_vigent", STYLES: "", CRS: "EPSG:4326", BBOX: [s, w, n, e].join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/png", TRANSPARENT: "TRUE" })}`,
    source: { name: "Institut Cartogràfic i Geològic de Catalunya (ICGC), Ortofoto Territorial", license: "CC BY 4.0", url: "https://www.icgc.cat/ca/Geoinformacio-i-mapes/Dades-i-productes/Imatge/Ortofoto-Territorial" },
  },
  // Only around Mount Fuji.
  jp: { area: FUJI, snowy: true, read: fujiPhoto, source: FUJI_PHOTO },
  // Only around Kyoto.
  kyoto: { country: "jp", area: KYOTO, fine: true, read: kyotoPhoto, source: KYOTO_PHOTO },
  // Osaka lies in the same satellite picture, and its aerial photos have the same kind of seams. They run just past the map's south and east edges.
  osaka: { country: "jp", area: [34.58, 135.36, 34.78, 135.6], fine: true, read: kyotoPhoto, source: KYOTO_PHOTO },
  // Only around Yokohama.
  yokohama: { country: "jp", area: YOKOHAMA, fine: true, read: yokohamaPhoto, source: YOKOHAMA_PHOTO },
  // Kobe is in that picture too.
  kobe: { country: "jp", area: [34.6, 135.1, 34.78, 135.3], fine: true, read: kyotoPhoto, source: KYOTO_PHOTO },
  // Hiroshima and Sapporo, made the same way. Neither day had a cloud over its city, and the woods were in full leaf.
  hiroshima: { country: "jp", area: [34.3, 132.34, 34.49, 132.57], fine: true, read: photoOn("S2A_MSIL2A_20240510T015651_R060_T53SKU_20240510T051405"), source: KYOTO_PHOTO },
  sapporo: { country: "jp", area: [42.98, 141.24, 43.145, 141.47], fine: true, read: photoOn("S2A_MSIL2A_20240908T012701_R074_T54TWN_20240908T043648"), source: KYOTO_PHOTO },
  // Only around Hachijō.
  hachijo: { country: "jp", area: HACHIJO, fine: true, read: hachijoPhoto, source: HACHIJO_PHOTO },
  saintMartin: { country: "mf", area: SAINT_MARTIN, fine: true, read: saintMartinPhoto, source: SAINT_MARTIN_PHOTO },
  // Only around Khao Yai National Park, for the rainforest and its grasslands. December 1, 2024 had no clouds, and the grass was still green after the rains. Forest is dark, so the curve is brighter than Everest's.
  th: {
    area: [14.2, 101.2, 14.56, 101.6],
    at: satellite(["S2B_MSIL2A_20241201T034029_R061_T47PQS_20241201T063331", "S2B_MSIL2A_20241201T034029_R061_T47PQR_20241201T063331"], { range: "1000,3600", gamma: 1.4 }),
    source: { name: "Contains modified Copernicus Sentinel data 2024", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Vagamon, for its meadows, tea gardens and forest. December 14, 2023 was clear, soon after the rains.
  vagamon: {
    country: "in", area: [9.6, 76.84, 9.75, 76.985],
    at: satellite(["S2B_MSIL2A_20231214T051219_R019_T43PGL_20231214T094126"], { range: "1000,3600", gamma: 1.4 }),
    source: { name: "Contains modified Copernicus Sentinel data 2023", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Hamilton, from the city council's own photos.
  hamilton: HAMILTON_PHOTO,
  // Around Milford Sound.
  nz: { box: MILFORD, leaves: true, read: milfordPhoto, source: PHOTO },
  // Only around Auckland.
  auckland: { country: "nz", area: AUCKLAND, fine: true, read: aucklandPhoto, source: AUCKLAND_PHOTO },
  // Only around Cologne, whose own photos were taken in summer.
  cologne: COLOGNE_PHOTO,
  // Only around Herborn and Dillenburg. It comes before North Rhine-Westphalia, because that state's box reaches across the border.
  frankfurt: FRANKFURT_PHOTO,
  hessen: HESSEN_PHOTO,
  // North Rhine-Westphalia. Its server refuses connections from many data centers, so read the photos from a computer at home. The widest one gets more pixels, because villages and castles lie far from the middle of a country town.
  nrw: {
    country: "de", area: [50.32, 5.86, 52.54, 9.47], fine: true, roads: true,
    ...NRW_PHOTO,
    paths: nrwPaths, pathsSource: { name: "Geobasis NRW, land register (ALKIS)", license: "Datenlizenz Deutschland Zero 2.0", url: "https://ckan.open.nrw.de/dataset/alkis-nw-grundrissdaten-geo-nrw", used: "Paths painted into the aerial photos" },
  },
  // Only around Budapest, for the color of its hills, parks and the island. A pixel is 10 m, so the style shows little of it in the streets. June 22, 2025 had no clouds.
  hu: {
    area: [47.35, 18.92, 47.62, 19.33],
    at: satellite(["S2C_MSIL2A_20250622T094051_R036_T34TCT_20250622T124416"], { range: "1000,5000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2025", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Dublin's center from a plane, and the rest from a satellite. June 4, 2023 had no clouds over the city.
  ie: { area: DUBLIN, read: dublinPhoto(satellite(["S2B_MSIL2A_20230604T114349_R123_T29UPV_20240926T153613"], { range: "1000,5000", gamma: 1.6 })), source: DUBLIN_PHOTO },
  // Melbourne's center from a plane, and the suburbs around it from a satellite. October 8, 2026 had no clouds, and the grass was green.
  melbourne: { country: "au", area: MELBOURNE, fine: true, read: melbournePhoto(satellite(["S2C_MSIL2A_20261008T001111_R073_T55HCU_20261008T034103"], { range: "1000,5000", gamma: 1.6 })), source: MELBOURNE_PHOTO },
  // Brisbane from a satellite, because Queensland's own aerial photos may not be used commercially. April 8, 2026 had no clouds, and the hills were green after the summer rain. The city lies on two of the satellite's tiles.
  brisbane: {
    country: "au", area: [-27.62, 152.86, -27.32, 153.2],
    at: satellite(["S2C_MSIL2A_20260408T000241_R030_T56JMQ_20260408T022510", "S2C_MSIL2A_20260408T000241_R030_T56JNQ_20260408T022510"], { range: "1000,5000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // The whole country, in summer.
  nl: DUTCH_PHOTO,
  // Only Turku's own.
  fi: TURKU_PHOTO,
  // Only around Geisenfeld so far. Bavaria shares its photos for the whole state.
  de: BAVARIA_PHOTO,
  // Only around Brussels.
  be: BRUSSELS_PHOTO,
  // The same photos, only around Bruges.
  bruges: BRUGES_PHOTO,
  // Only around Munich, from the same survey, one square of it at a time.
  munich: MUNICH_PHOTO,
  // Only around Rosenheim, from the same survey.
  rosenheim: { ...BAVARIA_PHOTO, country: "de", area: ROSENHEIM },
  // Only around Bern.
  bern: BERN_PHOTO,
  // Only around Berlin, whose own photos were taken in summer.
  berlin: BERLIN_PHOTO,
  // Only around Dresden so far. Saxony shares its photos for the whole state, and the newest ones here have leaves on the trees.
  dresden: saxonPhotos([51.0, 13.66, 51.1, 13.85], "May 2026"),
  // Only Vienna's own.
  at: VIENNA_PHOTO,
  // Only around Florence, from the summer in which the city was scanned.
  florence: FLORENCE_PHOTO,
  // Only around Zurich so far. The survey shares its photos for the whole country, but each region was flown in another month, and the ones of May 2022 have leaves here. May 30, 2025 had no clouds over the hills around it.
  ch: {
    area: [47.3, 8.43, 47.45, 8.65],
    read: swissPhotos(satellite(["S2B_MSIL2A_20250530T101559_R065_T32TMT_20250530T130924"], { range: "1000,5000", gamma: 1.6 }), { before: 2022 }),
    source: { ...SWISS_PHOTO, name: `${SWISS_PHOTO.name}. Beyond the map, contains modified Copernicus Sentinel data 2025`, license: `${SWISS_PHOTO.license}; Copernicus Sentinel data terms (free, full and open)` },
  },
  // Only Prague's own.
  cz: PRAGUE_PHOTO,
  // Only around Wedel, near Hamburg.
  wedel: HOLSTEIN_PHOTO,
  // Only around Squamish, for the forests, the granite and the green water of Howe Sound. August 12, 2025 had no clouds.
  squamish: {
    country: "ca", area: [49.6, -123.32, 49.83, -122.97], snowy: true,
    at: satellite(["S2C_MSIL2A_20250812T190931_R056_T10UDA_20250813T002416", "S2C_MSIL2A_20250812T190931_R056_T10UEA_20250813T002416"], { range: "1000,5000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2025", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Freiberg so far. Saxony shares its photos for the whole state.
  sachsen: SACHSEN_PHOTO,
  // Only around Everest. A pixel is 10 m, which is enough for mountains and far too coarse for a city. March 18, 2022 had no clouds, short shadows and little fresh snow.
  np: {
    area: [27.75, 86.6, 28.25, 87.15], snowy: true,
    at: satellite(["S2B_MSIL2A_20220318T044659_R076_T45RVL_20240525T223128", "S2B_MSIL2A_20220318T044659_R076_T45RVM_20240525T223128"]),
    source: { name: "Contains modified Copernicus Sentinel data 2022", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Whistler, for the forests, the ski runs and the bare summits. August 22, 2025 had no clouds and little snow.
  whistler: {
    country: "ca", area: [49.98, -123.13, 50.23, -122.77], snowy: true,
    at: satellite(["S2C_MSIL2A_20250822T190931_R056_T10UDA_20250822T235612", "S2C_MSIL2A_20250822T190931_R056_T10UEA_20250822T235612"], { range: "1000,5000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2025", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Cape Town, for the mountain and the coast. January 14, 2026 had no clouds, and little of the cliffs was in the shade.
  za: {
    area: [-34.02, 18.33, -33.85, 18.52],
    read: (box, size) => capePhoto(box, size, satellite(["S2C_MSIL2A_20260114T082311_R121_T34HBH_20260114T115510"], { range: "1000,5000", gamma: 1.6 })),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Kelowna, for the dry hills, the orchards and the lake. August 24, 2025 had no clouds.
  kelowna: {
    country: "ca", area: [49.78, -119.68, 49.99, -119.31], snowy: true,
    at: satellite(["S2B_MSIL2A_20250824T185919_R013_T10UGA_20250824T224700", "S2B_MSIL2A_20250824T185919_R013_T11ULR_20250824T224700"], { range: "1000,5000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2025", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Bariloche, for the forests and mountains. January 9, 2026 had no clouds, and little snow was left. The curve is brighter than Everest's, because little here is white.
  ar: {
    area: [-41.2, -71.4, -41.07, -71.22],
    at: satellite(["S2C_MSIL2A_20260109T142721_R053_T19GBQ_20260109T180225", "S2C_MSIL2A_20260109T142721_R053_T19GCQ_20260109T180225"], { range: "1000,5000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Fernie, for the forests and the limestone ridges. August 23, 2025 had no clouds, and the snow was gone.
  fernie: {
    country: "ca", area: [49.38, -115.24, 49.6, -114.9], snowy: true,
    at: satellite(["S2C_MSIL2A_20250823T183941_R070_T11UPQ_20250824T000120", "S2C_MSIL2A_20250823T183941_R070_T11UPR_20250824T000120"], { range: "1000,5000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2025", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Banff, for the forests and the bare limestone. August 23, 2024 had no clouds, the lakes were turquoise and almost no snow was left. The curve is darker than Bariloche's, because the rock is pale.
  banff: {
    country: "ca", area: [51.0, -115.85, 51.37, -115.24], snowy: true,
    at: satellite(["S2B_MSIL2A_20240823T183919_R070_T11UNS_20240824T000559", "S2B_MSIL2A_20240823T183919_R070_T11UPS_20240824T000559"], { range: "1000,7000", gamma: 1.7 }),
    source: { name: "Contains modified Copernicus Sentinel data 2024", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Abisko, for the birch woods, the bare fells and the lake. July 27, 2019 had no clouds, a high sun and little snow left. Pictures from before 2022 start at 0, not at 1000. A pixel is as wide as the main road, so the roads are painted in.
  abisko: {
    country: "se", area: [68.2, 18.4, 68.5, 19.3], snowy: true, roads: { color: "#47494c", strength: 0.85 },
    at: satellite(["S2B_MSIL2A_20190727T104029_R008_T33WXS_20201106T033138", "S2B_MSIL2A_20190727T104029_R008_T33WXR_20201106T033134"], { range: "0,2900", gamma: 1.85 }),
    source: { name: "Contains modified Copernicus Sentinel data 2019", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Torres del Paine, for the granite, the glaciers and the turquoise lakes. December 18, 2021 had no clouds over the map and short shadows. Pictures from before 2022 start at 0, not at 1000.
  paine: {
    country: "cl", area: [-51.13, -73.24, -50.91, -72.89], snowy: true,
    at: satellite(["S2A_MSIL2A_20211218T141741_R010_T18FXJ_20211219T011607"], { range: "0,6500", gamma: 1.8 }),
    source: { name: "Contains modified Copernicus Sentinel data 2021", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Lagos, for the color of the ground. May 5, 2023 had almost no clouds here and none of the dust that the dry season brings.
  ng: {
    area: [6.35, 3.28, 6.6, 3.55],
    at: satellite(["S2B_MSIL2A_20230505T100029_R122_T31NEH_20240809T164143"], { range: "1000,4000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2023", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around the central Lake District, where a satellite photo shows the fells well enough. July 12, 2025 had no clouds, and the bracken and grass were green. In May they were still brown.
  gb: {
    area: [54.25, -3.45, 54.56, -2.92],
    at: satellite(["S2C_MSIL2A_20250712T112141_R037_T30UVF_20250712T145316"], { range: "1000,4000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2025", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Around Edinburgh, for the grass and rock of Arthur's Seat and the hills beyond the city. June 25, 2026 had no clouds over any of it.
  edinburgh: {
    country: "gb", area: [55.88, -3.33, 56.02, -3.05],
    at: satellite(["S2B_MSIL2A_20260625T113319_R080_T30UVG_20260625T141327", "S2B_MSIL2A_20260625T113319_R080_T30VVH_20260625T141327"], { range: "1000,4000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Around Lincoln, for the fields and woods on the hill and in the fen below it. May 25, 2026 had no clouds over it, and the fields were green.
  lincoln: {
    country: "gb", area: [53.165, -0.66, 53.295, -0.42],
    at: satellite(["S2C_MSIL2A_20260525T110621_R137_T30UXE_20260525T144513"], { range: "1000,4000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Around Durham, for the fields and woods along the Wear. May 13, 2025 had no clouds over it, and the fields were green. In a dry July they are brown.
  durham: {
    country: "gb", area: [54.7, -1.7, 54.86, -1.44],
    at: satellite(["S2C_MSIL2A_20250513T112131_R037_T30UWF_20250513T135636"], { range: "1000,4000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2025", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Around Bath, for the fields and hanging woods on the hills around it. June 24, 2026 had no clouds over any of it.
  bath: {
    country: "gb", area: [51.33, -2.45, 51.44, -2.27],
    at: satellite(["S2C_MSIL2A_20260624T110621_R137_T30UWC_20260624T144908", "S2C_MSIL2A_20260624T110621_R137_T30UWB_20260624T144908"], { range: "1000,4000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Around Bromsgrove, for the fields and woods between the town and the Lickey Hills. May 13, 2025 had no clouds over it, and the fields were green. The curve is darker than Lincoln's, because the town's pale roofs and car parks turned white.
  bromsgrove: {
    country: "gb", area: [52.293, -2.122, 52.3699, -1.996],
    at: satellite(["S2C_MSIL2A_20250513T112131_R037_T30UWD_20250513T135636"], { range: "1000,5500", gamma: 1.7 }),
    source: { name: "Contains modified Copernicus Sentinel data 2025", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Around Valdivia, for the wetlands, the meadows and the wooded hills. December 3, 2026 had no clouds over any of it, and it is the day that says how green the city is.
  cl: {
    area: [-39.95, -73.4, -39.7, -73.1], lawns: true,
    at: satellite(["S2B_MSIL2A_20261203T143649_R096_T18GXA_20261203T180636"], { range: "1000,4000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Belfast's river and docks from a plane, and the rest from a satellite. June 27, 2019 had no clouds, and the hills were green.
  belfast: { country: "gb", area: BELFAST, read: belfastPhoto(satellite(["S2A_MSIL2A_20190627T113321_R080_T30UUF_20201006T065812"], { range: "1,3000", gamma: 1.6 })), source: BELFAST_PHOTO },
  // Only around Marrakech, for the color of its gardens and palm groves. March 16, 2026 had no clouds, and the winter rains had turned the ground green.
  ma: {
    area: [31.55, -8.09, 31.7, -7.9],
    at: satellite(["S2C_MSIL2A_20260316T110821_R137_T29SNR_20260316T143717"], { range: "1000,5000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2026", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Kalpetta in Wayanad, for the tea estates, the forests and the grass on Chembra Peak. December 27, 2023 had no clouds, and the hills were green after the monsoon. Read places/in/wayanad/LESSONS.md before choosing a newer day.
  wayanad: {
    country: "in", area: [11.49, 76.0, 11.68, 76.19], roads: { strength: 1 },
    at: satellite(["S2B_MSIL2A_20231227T052229_R062_T43PFN_20231227T091447", "S2B_MSIL2A_20231227T052229_R062_T43PFP_20231227T091307", "S2B_MSIL2A_20231227T052229_R062_T43PEN_20231227T091305", "S2B_MSIL2A_20231227T052229_R062_T43PEP_20231227T091449"], { range: "1000,4000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2023", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Athirappilly, for the rainforest along the Chalakudy River. December 24, 2023 had no clouds here, and the hills were green after the monsoon.
  athirappilly: {
    country: "in", area: [10.19, 76.43, 10.41, 76.655], roads: { strength: 1 },
    at: satellite(["S2B_MSIL2A_20231224T051229_R019_T43PFM_20231224T091844"], { range: "1000,3600", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2023", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Nilambur, for the teak forests and the sandbanks of the Chaliyar. November 28, 2018 had no clouds, and the forests were green after the monsoon. Read places/in/nilambur/LESSONS.md before choosing a newer day.
  nilambur: {
    country: "in", area: [11.2, 76.1, 11.42, 76.35], roads: { strength: 1 },
    at: satellite(["S2A_MSIL2A_20181128T052141_R062_T43PFN_20201008T222022"], { range: "0,2600", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2018", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
  // Only around Punalur and Thenmala in Kerala, for the forest hills and the lake.
  punalur: { country: "in", area: PUNALUR, roads: { strength: 1 }, read: punalurPhoto, source: PUNALUR_PHOTO },
  // Only around Exmoor. June 23, 2020 had no clouds, the fields were green and the heather was dark. In a dry August the fields are brown.
  exmoor: {
    country: "gb", area: [51.0, -3.9, 51.3, -3.4],
    at: satellite(["S2B_MSIL2A_20200623T112119_R037_T30UVB_20200823T204415"], { range: "1,3000", gamma: 1.6 }),
    source: { name: "Contains modified Copernicus Sentinel data 2020", license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" },
  },
};

/** Takes an even haze out of a photo: `veil` is what it added to red, green and blue, and `white` stays as it is. */
export async function clearHaze(photo, veil, white) {
  const gain = veil.map((v) => white / (white - v));
  return sharp(photo).removeAlpha().linear(gain, veil.map((v, c) => -v * gain[c])).png({ compressionLevel: 1 }).toBuffer();
}

/** Paints roads into a photo that spans `half` meters to each side of `middle`, so they stay clear under trees and where a pixel is as wide as a lane. Each road is its width in meters and then its points in half meters east and north of the map's center, as in `scene.json`. `paths` are areas, each a list of rings of such points, and go under the roads. A country asks for it with `roads` in `PHOTOS`: true, or its own `color` and `strength`. */
export async function paintRoads(photo, roads, { half, middle: [mx, my] = [0, 0], color = "#6d6d6e", strength = 0.75, paths = [], pathColor = "#b8b0a2", pathStrength = 0.55 }) {
  const { width: size } = await sharp(photo).metadata(), k = size / (2 * half), n = (v) => Math.round(v * 10) / 10, lines = new Map();
  /** The line through some points, or nothing when all of it lies outside the photo. */
  const drawn = (at, room = 0) => {
    const xs = at.filter((_, i) => i % 2 === 0).map((x) => (x / 2 - mx + half) * k), ys = at.filter((_, i) => i % 2).map((y) => (half + my - y / 2) * k);
    return Math.max(...xs) < -room || Math.min(...xs) > size + room || Math.max(...ys) < -room || Math.min(...ys) > size + room ? "" : `M${xs.map((x, i) => `${n(x)} ${n(ys[i])}`).join("L")}`;
  };
  for (const [width, ...at] of roads) { const d = drawn(at, width * k); if (d) lines.set(width, (lines.get(width) ?? "") + d); }
  const areas = paths.map((rings) => rings.map((r) => drawn(r)).filter(Boolean).map((d) => `${d}Z`).join("")).filter(Boolean);
  if (!lines.size && !areas.length) return photo;
  // Drawn solid and made see-through together, so crossings aren't darker than the roads.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><g fill="${pathColor}" fill-rule="evenodd" opacity="${pathStrength}">${areas.map((d) => `<path d="${d}"/>`).join("")}</g><g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" opacity="${strength}">${[...lines].map(([width, d]) => `<path stroke-width="${n(Math.max(1.2, width * k))}" d="${d}"/>`).join("")}</g></svg>`;
  return sharp(photo).composite([{ input: Buffer.from(svg) }]).removeAlpha().png({ compressionLevel: 1 }).toBuffer();
}

/** Gets one square photo. */
const photoOf = async (country, box, size, options, net) => {
  const from = PHOTOS[country], photo = await (from.read ? from.read(box, size) : photoFrom(from.at(box, size, options), net));
  return from.under ? from.under(photo, box, size) : photo;
};
/** Whether the photos are one city's own, which end at its border and have gaps to fill. */
export const endsAtBorder = (from) => Boolean(from?.box && !from.read);

/** Which photos a spot uses: its country's, unless a smaller area in that country has its own. */
export const photoKey = (country, [lat, lon]) => Object.keys(PHOTOS).find((k) => { const { country: of, area: [s, w, n, e] = [] } = PHOTOS[k]; return of === country && lat > s && lat < n && lon > w && lon < e; }) ?? country;
/** The open photos that cover a spot, or null. */
export function photosAt(country, [lat, lon]) {
  const from = PHOTOS[photoKey(country, [lat, lon])], [s, w, n, e] = from?.box ?? from?.area ?? [-90, -180, 90, 180];
  return from && lat > s && lat < n && lon > w && lon < e ? from : null;
}

/** One photo, from one address or from several layers. */
async function photoFrom(address, options) {
  if (!Array.isArray(address)) return getBytes(address, options);
  const layers = await Promise.all(address.map((a) => getBytes(a, options))), { width, height } = await sharp(layers[0]).metadata();
  return sharp({ create: { width, height, channels: 4, background: "#0000" } }).composite(layers.map((input) => ({ input }))).png({ compressionLevel: 1 }).toBuffer();
}

/** Brightens deep shade, and holds back sand and white roofs, which would burn out. Takes and gives a brightness from 0 to 255. */
export const evenLight = (l) => (l < 90 ? 34 + l * 0.86 : l < 170 ? 111.4 + (l - 90) * 1.05 : 195.4 + (l - 170) * 0.5);

/** Fills the parts of a photo that were never taken: deep water, or plain country where `onLand` says there is land. Evens out the light in the rest, and multiplies red, green and blue by `cast`, which takes the yellow out of Rio's photos unless another is given. Deep shade has no color of its own, so it turns green where `wooded` says there are trees and gray elsewhere. The spots are given from 0 to 1, from the left and the top. */
export async function fillGaps(photo, { onLand = () => false, wooded = () => false, sea = [58, 82, 88], land = [112, 118, 94], cast = [0.99, 0.97, 1.1] } = {}) {
  const { data, info } = await sharp(photo).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width, height } = info, out = Buffer.alloc(width * height * 3), STEP = 8, known = new Map();
  /** What a small square is: whether it is land or wooded, and how to fill a gap in it. The server also leaves out pure white, so a small gap on land is a white roof. */
  const square = (x, y) => {
    const c = Math.floor(x / STEP), r = Math.floor(y / STEP), k = r * 10000 + c;
    if (!known.has(k)) {
      const spot = [((c + 0.5) * STEP) / width, ((r + 0.5) * STEP) / height], dry = onLand(...spot);
      let seen = 0, all = 0;
      for (let b = Math.max(0, (r - 1) * STEP); b < Math.min(height, (r + 2) * STEP); b++) for (let a = Math.max(0, (c - 1) * STEP); a < Math.min(width, (c + 2) * STEP); a++) { all++; if (data[(b * width + a) * 4 + 3] > 127) seen++; }
      known.set(k, { fill: !dry ? sea : seen > all * 0.4 ? [236, 234, 230] : land, shade: wooded(...spot) ? [0.84, 1.1, 0.8] : [1, 1, 1.02] });
    }
    return known.get(k);
  };
  for (let y = 0, i = 0, k = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4, k += 3) {
    const { fill, shade } = square(x, y);
    if (data[i + 3] <= 127) { for (let c = 0; c < 3; c++) out[k + c] = fill[c]; continue; }
    const l = (data[i] + data[i + 1] + data[i + 2]) / 3, to = evenLight(l), own = Math.min(1, Math.max(0, (l - 25) / 60)), blue = l < 150 ? cast[2] : cast[2] + (Math.min(1, cast[2]) - cast[2]) * Math.min(1, (l - 150) / 50);
    for (let c = 0; c < 3; c++) out[k + c] = Math.min(255, to * (own * (data[i + c] / Math.max(l, 1)) * [cast[0], cast[1], blue][c] + (1 - own) * shade[c]));
  }
  return sharp(out, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}

/** How far the ground past the border of a city that draws only its own buildings is blurred, in meters. */
const SOFT = 16;

/** Blurs what lies outside a city's border, with its `rings` in pixels, so a map that draws only the city's own buildings spends its photo's bytes on the city. The photo stays sharp for `edge` pixels past the border. */
export async function softOutside(png, rings, { blur, edge }) {
  // Without its own transparency first: sharp would otherwise drop the border's again.
  const plain = await sharp(png).removeAlpha().png({ compressionLevel: 1 }).toBuffer(), { width, height } = await sharp(plain).metadata(), path = rings.map((r) => `M${r.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join("L")}Z`).join("");
  const city = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%"/><path d="${path}" fill="#fff" fill-rule="evenodd" stroke="#fff" stroke-width="${edge * 2}"/></svg>`)).blur(Math.max(1, edge / 3)).extractChannel(0).toBuffer();
  const cut = await sharp(plain).joinChannel(city).png({ compressionLevel: 1 }).toBuffer(), soft = await sharp(plain).blur(blur).png({ compressionLevel: 1 }).toBuffer();
  return sharp(await sharp(soft).composite([{ input: cut }]).png({ compressionLevel: 1 }).toBuffer()).removeAlpha().png({ compressionLevel: 1 }).toBuffer();
}

/** Aerial photos of the ground, where a country shares them openly. `border` holds the rings of [lat, lon] of a city that draws only its own buildings. A photo's `plan` can set how far each of the three reaches, its sizes in pixels and how tightly it is packed. `at` can move the middle of the `near` and `mid` photos to another spot, as [lat, lon]. `closer` holds the sizes of a sharper `near` photo, for computers and phones. */
export async function photosFor([lat0, lon0], reach, folder, { country = "us", year, beyond = null, onLand, wooded, at = {}, roads = [], paths = [], border = null, closer = null, lakes = false, lawns = null } = {}) {
  const plan = PHOTOS[country].plan?.(reach);
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), widths = plan?.widths ?? [reach * 0.2, reach * 0.46, reach * 1.05].map(Math.round);
  // Meters east and north of the map's center.
  const middles = ["near", "mid", "far"].map((name) => (at[name] ? [(at[name][1] - lon0) * kx, (at[name][0] - lat0) * METERS] : [0, 0]));
  const { snowy = false, sharp: fine = false } = PHOTOS[country];
  let brighter = 1;
  const shots = await Promise.all(["near", "mid", "far"].map(async (name, k) => {
    // The widest photo of a large map needs more detail.
    const wide = plan ? plan.sizes[k] > 2048 : PHOTOS[country].fine || (name === "near" && Boolean(closer)) || (name === "far" && (reach > 6000 || country === "fr" || fine)) || (name === "mid" && Boolean(beyond)), size = wide ? 4096 : 2048;
    // x and y count pieces from the left and the top, when the photo is asked for in several.
    const w = widths[k], [mx, my] = middles[k], ask = (net, size, across = 1, x = 0, y = 0) => photoOf(country, [lon0 + (mx - w + (2 * w * x) / across) / kx, lat0 + (my + w - (2 * w * (y + 1)) / across) / METERS, lon0 + (mx - w + (2 * w * (x + 1)) / across) / kx, lat0 + (my + w - (2 * w * y) / across) / METERS], size, { year }, net);
    const get = (tries, ...what) => ask({ timeout: 45_000, tries }, ...what);
    // A large photo can be slow, so it is asked for again in quarters, and then at half the size.
    const quarters = async () => {
      const at = [[0, 0], [1, 0], [0, 1], [1, 1]], pieces = [];
      for (const [x, y] of at) pieces.push({ input: await get(3, size / 2, 2, x, y), left: (x * size) / 2, top: (y * size) / 2 });
      return sharp({ create: { width: size, height: size, channels: 4, background: "#0000" } }).composite(pieces).png().toBuffer();
    };
    const got = await (wide ? quarters() : get(1, size).catch(quarters).catch(() => get(2, size))).catch(() => get(3, size / 2)), own = endsAtBorder(PHOTOS[country]), photo = sharp(own ? await fillGaps(got, { cast: PHOTOS[country].cast, onLand: onLand && ((u, v) => onLand([((u * 2 - 1) * w + mx) * 2, ((1 - v * 2) * w + my) * 2])), wooded: wooded && ((u, v) => wooded([((u * 2 - 1) * w + mx) * 2, ((1 - v * 2) * w + my) * 2])) }) : got);
    const { channels } = await photo.stats();
    if (channels[0].stdev < 3) throw new Error("The photo came back blank.");
    // Photos are darker and bluer than the scene's afternoon light.
    const lift = own || snowy ? 1 : Math.min(1.25, 118 / ((channels[0].mean + channels[1].mean + channels[2].mean) / 3));
    if (name === "far") brighter = lift;
    const lit = own || snowy ? photo : photo.linear([lift * 1.03, lift, lift * 0.95], [4, 3, 0]);
    let plain = await lit.removeAlpha().png({ compressionLevel: 1 }).toBuffer();
    if (border) { const px = (await sharp(plain).metadata()).width / (2 * w); plain = await softOutside(plain, border.map((r) => r.map(([lat, lon]) => [((lon - lon0) * kx - mx + w) * px, (w - (lat - lat0) * METERS + my) * px])), { blur: SOFT * px, edge: 100 * px }); }
    // `lawns` is the scene and the color of its lawns.
    if (PHOTOS[country].lawns && lawns?.color) return { name, wide, lit: await paintLawns(plain, lawns.scene, { half: w, middle: [mx, my], color: lawns.color }) };
    return { name, wide, lit: PHOTOS[country].roads ? await paintRoads(plain, roads, { half: w, middle: [mx, my], paths, ...PHOTOS[country].roads }) : plain };
  }));
  const EVEN = 40, raw = (b, size) => (size ? sharp(b).resize(size, size, { fit: "fill" }) : sharp(b)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const tone = beyond && !snowy && toneOf((await raw(shots[2].lit, EVEN)).data, EVEN);
  const toned = async (png, across, even, off) => { const { data, info } = await raw(png); return sharp(even(data, info.width, across, off), { raw: { width: info.width, height: info.height, channels: 3 } }); };
  const saved = await Promise.all(shots.map(async ({ name, wide, lit: png }, k) => {
    const lit = tone ? await toned(png, widths[k] / widths[2], tone, [middles[k][0] / (2 * widths[2]), -middles[k][1] / (2 * widths[2])]) : sharp(png);
    const [full, small] = plan ? [plan.sizes[k], plan.small[k]] : (name === "far" && PHOTOS[country].farSize) || (name === "mid" && PHOTOS[country].midSize) || (name === "near" && closer) || [3584, wide ? 2048 : 1024];
    return [name, await lit.clone().resize({ width: full, withoutEnlargement: true }).webp({ quality: plan?.quality[k] ?? (wide ? 60 : 68), effort: plan ? 6 : 4 }).toBuffer(), await lit.clone().resize({ width: small, withoutEnlargement: true }).webp({ quality: 66 }).toBuffer()];
  }));
  if (beyond && !endsAtBorder(PHOTOS[country])) {
    // As bright as the far photo, so the map's edge doesn't show.
    const w = beyond.half, box = [lon0 - w / kx, lat0 - w / METERS, lon0 + w / kx, lat0 + w / METERS];
    const taken = await photoOf(country, box, 2048, { year }, { timeout: 90_000 }), plain = snowy ? await sharp(taken).removeAlpha().png().toBuffer() : await sharp(taken).linear([brighter * 1.03, brighter, brighter * 0.95], [4, 3, 0]).png().toBuffer(), even = snowy ? plain : await (await toned(plain, 1, toneOf((await raw(plain, EVEN)).data, EVEN))).png().toBuffer();
    let wide = even;
    if (lakes) { const { data, info } = await raw(even); wide = await sharp(blueLakes(data, info.width, beyond), { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer(); }
    writeFileSync(`${folder}/beyond.webp`, await sharp(wide).webp({ quality: 60 }).toBuffer());
    writeFileSync(`${folder}/beyond-small.webp`, await sharp(wide).resize(1024).webp({ quality: 60 }).toBuffer());
  }
  // Saved together, so a place never ends up with only some of its photos.
  for (const [name, large, small] of saved) { writeFileSync(`${folder}/${name}.webp`, large); writeFileSync(`${folder}/${name}-small.webp`, small); }
  return widths;
}
