// Florence's laser scan of June 27, 2023 and its list of public trees, which the city shares under CC BY 4.0, and the aerial photo that the Tuscany region took in the same summer, also under CC BY 4.0.
// The scan is two zip files of 1 GB, one for the bare ground and one for the top of whatever stands on it. Each holds 485 text files with a height every half meter, on squares of 500 m of the UTM 32 grid. Only the squares a map needs are downloaded.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { area, boxOf, fromMercator, METERS, project, tidy } from "./geo.mjs";
import { listed } from "./hessen.mjs";
import { inflate64 } from "./inflate64.mjs";
import { cells } from "./measure.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { speciesShape } from "./plants.mjs";
import { EMPTY, fitPhotoRoofs, linesOf } from "./prague.mjs";
import { around, groundAt, treesIn } from "./scotland.mjs";
import { solemn } from "./sections.mjs";
import { isUndrawn } from "./undrawn.mjs";

export const FLORENCE = [43.7, 11.14, 43.85, 11.36];
const LICENSE = "CC BY 4.0", CITY = "Comune di Firenze";
export const GROUND = { name: `${CITY}, DTM 2023, laser scan of June 27, 2023, edited by OpenCities`, license: LICENSE, url: "https://opendata.comune.fi.it/page_dataset_show?id=dtm-lidar-2023" };
export const SURFACE = { name: `${CITY}, DSM 2023, laser scan of June 27, 2023, edited by OpenCities`, license: LICENSE, url: "https://opendata.comune.fi.it/page_dataset_show?id=dsm-lidar-2023" };
export const TREES = { name: `${CITY}, Alberi pubblici, edited by OpenCities`, license: LICENSE, url: "https://dati.toscana.it/dataset/42cd1073-521f-4040-9491-e993d03663a4" };

/** Each file, how long it is, and its list of squares, which stands at its end. */
const FILES = { ground: ["https://datigis.comune.fi.it/grid/MDT_LIDAR_2023_ASCII.zip", 922675701], top: ["https://datigis.comune.fi.it/grid/MDS_LIDAR_2023_ASCII.zip", 1038346174] };
const TAIL = 65536, SIDE = 500;

/** The UTM 32 grid, in meters east and north, as [longitude, latitude], and the other way around. */
export const fromGrid = (east, north) => fromMercator(east - 500000, north, 9, 0.9996);
export function toGrid(lat, lon) {
  let east = 681500, north = 4849000;
  for (let i = 0; i < 6; i++) { const [x, y] = fromGrid(east, north); east += (lon - x) * METERS * Math.cos((lat * Math.PI) / 180); north += (lat - y) * METERS; }
  return [east, north];
}

/** The numbers in one text file, with the middle of its lowest left square and how far apart they are. */
export function readGrid(text) {
  const head = {};
  let at = 0;
  for (let i = 0; i < 6; i++) { const end = text.indexOf(10, at), [name, value] = text.toString("latin1", at, end).trim().split(/\s+/); head[name.toUpperCase()] = Number(value); at = end + 1; }
  const { NCOLS: cols, NROWS: rows, CELLSIZE: cell, XLLCENTER: east, YLLCENTER: north } = head;
  if (!(cols > 0 && rows > 0 && cell > 0 && east > 0 && north > 0)) throw new Error("Florence's laser scan came back in another form.");
  const up = new Float32Array(cols * rows);
  for (let k = 0; k < up.length; k++) {
    while (text[at] <= 32) at++;
    let v = 0, sign = 1, part = 0;
    for (; at < text.length && text[at] > 32; at++) { const c = text[at]; if (c === 45) sign = -1; else if (c === 46) part = 1; else { v = v * 10 + c - 48; part *= 10; } }
    up[k] = (sign * v) / (part || 1);
  }
  return { cols, rows, cell, east, north, up };
}

/** A piece of one of the city's large files, which is kept only when all of it arrived. */
const pieceOf = (url, from, long, timeout) => getBytes(url, { range: [from, long], timeout, whole: (b) => b.length === long });

/** Heights above the sea on a square meter grid around a center, in decimeters, row by row from the northwest. Of the four heights in each square meter the highest counts, so thin towers stay. Kept on disk. */
async function heights(layer, [lat0, lon0], half) {
  const n = half * 2, file = join(cacheDir, `florence-${createHash("sha256").update(JSON.stringify([layer, lat0, lon0, half])).digest("hex").slice(0, 20)}`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const up = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((lat0 * Math.PI) / 180), [url, long] = FILES[layer];
  const spot = (east, north) => { const [lon, lat] = fromGrid(east, north); return [(lon - lon0) * kx + half, half - (lat - lat0) * METERS]; };
  const jobs = listed(await pieceOf(url, long - TAIL, TAIL, 120_000)).filter(({ name }) => {
    const [, e, s] = /(\d{6})_(\d{7})\.ASC$/i.exec(name)?.map(Number) ?? [];
    const [x0, y0, x1, y1] = e ? boxOf([[e, s], [e + SIDE, s], [e, s + SIDE], [e + SIDE, s + SIDE]].map((q) => spot(...q))) : [n];
    return x0 < n && x1 > 0 && y0 < n && y1 > 0;
  });
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let f; (f = jobs.pop()); ) {
      // The name is written again before the file, with a length of its own.
      const got = await pieceOf(url, f.from, 30 + f.name.length + 64 + f.size, 300_000), start = 30 + got.readUInt16LE(26) + got.readUInt16LE(28);
      const { cols, rows, cell, east, north, up: from } = readGrid(inflate64(got.subarray(start, start + f.size), got.readUInt32LE(22)));
      // Straight lines between a square's corners are right to within a centimeter.
      const [a, b, c, d] = [[0, 0], [cols - 1, 0], [0, rows - 1], [cols - 1, rows - 1]].map(([i, j]) => spot(east + i * cell, north + j * cell));
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const h = from[r * cols + q];
        if (!(h > 0 && h < 900)) continue;
        const u = q / (cols - 1), v = 1 - r / (rows - 1), x = Math.floor((a[0] * (1 - u) + b[0] * u) * (1 - v) + (c[0] * (1 - u) + d[0] * u) * v), y = Math.floor((a[1] * (1 - u) + b[1] * u) * (1 - v) + (c[1] * (1 - u) + d[1] * u) * v);
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const k = y * n + x, m = Math.round(h * 10);
        if (m > up[k]) up[k] = m;
      }
    }
  }));
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(up.buffer));
  return { up, n, half };
}
/** The last grids, because the ground, the roofs and the trees are all read from the same ones. */
const kept = new Map();
export const levels = (layer, center, half) => { const key = `${layer} ${center} ${half}`; if (!kept.has(key)) kept.set(key, heights(layer, center, half)); return kept.get(key); };

/** What stands above the ground on a square meter grid around a center, in decimeters. */
export async function above(center, half) {
  const [ground, top] = await Promise.all([levels("ground", center, half), levels("top", center, half)]), up = new Int16Array(top.up.length).fill(EMPTY);
  for (let k = 0; k < up.length; k++) if (top.up[k] !== EMPTY && ground.up[k] !== EMPTY) up[k] = Math.max(0, top.up[k] - ground.up[k]);
  return { up, n: top.n, half };
}

/** The region's photo service. It writes whose photo it is up the left edge of every picture, so each is asked for a little wider to the west, and the edge is left out. The same words stand in the credit instead. */
const PHOTO = "https://www502.regione.toscana.it/ows_ofc/com.rt.wms.RTmap/wms", EDGE = 24;
export const FLORENCE_PHOTO = {
  country: "it", area: FLORENCE, read: async (box, size) => warmShade(await florencePhoto(box, size)),
  source: { name: "Regione Toscana, Ortofoto anno 2023. Fonte dei dati: Regione Toscana - Base Informativa Territoriale regionale, art. 55 della L.R. 65/2014. Edited by OpenCities", license: LICENSE, url: "https://www502.regione.toscana.it/geoscopio/geometa/html/r_toscan_66ca3807-815a-4bd1-b626-98ca240d72a2.htm" },
};
/** The region's photo of a box of [west, south, east, north], taken between June 27 and September 8, 2023. */
export async function florencePhoto([w, s, e, n], size, { infrared } = {}) {
  const more = ((e - w) / size) * EDGE;
  const got = await getBytes(`${PHOTO}?${new URLSearchParams({ map: "owsofc_rt", SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `rt_ofc.5k23.32bit${infrared ? ".nir" : ""}`, STYLES: "", CRS: "EPSG:4326", BBOX: [s, w - more, n, e].join(","), WIDTH: size + EDGE, HEIGHT: size, FORMAT: "image/jpeg" })}`, { timeout: 90_000 });
  return sharp(got).extract({ left: EDGE, top: 0, width: size, height: size }).png({ compressionLevel: 1 }).toBuffer();
}

/** Only the sky lights the shade, so narrow streets came out deep blue in the photo. Its shade gets the color of the ground back and a little more light, and whatever lies in the sun stays as it was. */
export async function warmShade(photo) {
  const { data, info } = await sharp(photo).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const light = (data[i] + data[i + 1] + data[i + 2]) / 3, shade = Math.min(1, Math.max(0, (125 - light) / 75));
    if (!shade) continue;
    const own = [data[i] * (1 + 0.3 * shade), data[i + 1] * (1 + 0.14 * shade), data[i + 2] * (1 - 0.3 * shade)], more = (light + 32 * shade) / ((own[0] + own[1] + own[2]) / 3 || 1);
    for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, own[c] * more);
  }
  return sharp(data, { raw: info }).png({ compressionLevel: 1 }).toBuffer();
}

/** The photo on the same square meter grid as the heights: red, green and blue of each spot, or with `infrared` how brightly it shines there, three times. */
async function colors([lat0, lon0], half, options) {
  const n = half * 2, MOST = 1024, photo = new Uint8Array(n * n * 3), kx = METERS * Math.cos((lat0 * Math.PI) / 180), jobs = [];
  for (let top = 0; top < n; top += MOST) for (let left = 0; left < n; left += MOST) jobs.push([top, left]);
  await Promise.all([0, 1, 2].map(async () => {
    for (let job; (job = jobs.pop()); ) {
      const [top, left] = job, x = left - half, y = half - top;
      const data = await sharp(await florencePhoto([lon0 + x / kx, lat0 + (y - MOST) / METERS, lon0 + (x + MOST) / kx, lat0 + y / METERS], MOST, options)).removeAlpha().toColourspace("srgb").raw().toBuffer();
      for (let r = 0; r < Math.min(MOST, n - top); r++) { const row = r * MOST * 3; photo.set(data.subarray(row, row + Math.min(MOST, n - left) * 3), ((top + r) * n + left) * 3); }
    }
  }));
  return photo;
}

/** The bare ground, for `ground` in the city's file. The scan ends at the city's border, and beyond it the world's own heights are used. */
export async function florenceGround(box, say = () => {}) {
  say("Reading bare ground from Florence's laser scan...");
  const { center, half } = around(box);
  return groundAt(await levels("ground", center, half), center);
}

/** The bare ground around one spot, for `finer.read` in the city's file: the height at a point x meters east and y meters north of it. */
export async function florenceFine(center, half) {
  const { up, n } = await levels("ground", center, Math.ceil(half));
  return (x, y) => { const c = Math.floor(x + n / 2), r = Math.floor(n / 2 - y), v = c >= 0 && r >= 0 && c < n && r < n ? up[r * n + c] : EMPTY; return v === EMPTY ? undefined : v / 10; };
}

/** How high the roads on bridges are, in meters above the sea. The scan of the top keeps bridges, but it can also see the road above or a gap between two, which `doubt` says. The middle of nine spots leaves out lamps and wires, and where they are too uneven for a road, such as under a tree, nothing is said. */
export async function florenceBridges(box, say = () => {}) {
  say("Reading the heights of bridges from Florence's laser scan...");
  const { center, half } = around(box), { up, n } = await levels("top", center, half), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return Object.assign((lat, lon) => {
    const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS);
    if (c < 1 || r < 1 || c > n - 2 || r > n - 2) return null;
    const all = [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((i) => up[(r + j) * n + c + i])).filter((v) => v !== EMPTY).sort((a, b) => a - b);
    return all.length < 9 || all[6] - all[2] > 5 ? null : all[4] / 10;
  }, { doubt: true });
}

/** The usual colors of the old clay tiles here, from dark to light. They are browner than new ones. */
const CLAY = ["#7e5546", "#93634f", "#a5705a", "#b47f66"], LOW = 1.3;
const isClay = ([r, g, b]) => r > g * 1.12 && r > b * 1.18;
/** Roofs here are low, with a slope of about 17 degrees, and nobody lives behind them. So a wing or a courtyard building whose roof has no simple shape gets a low rim of tiles instead of a steep one with windows, at the middle of its measured roof. A roof that is almost level in the scan and has the color of clay in the photo gets the same. `photo` has the red, green and blue of each square meter. */
export function lowRoofs(buildings, { n, half, photo }, center) {
  const { to } = project(center);
  for (const b of buildings) {
    const t = b.tags ?? {}, known = b.official, ring = linesOf(b, "outer").map((l) => tidy(l.filter(Boolean).map(to))).filter(Boolean).sort((p, q) => area(q) - area(p))[0];
    if (!ring || (!known && (t["roof:shape"] || solemn(t) || !(parseFloat(t.height) > 4) || area(ring) < 30 || isUndrawn(t)))) continue;
    if (known?.church) continue;
    const seen = [];
    cells(ring, half, n, (k) => seen.push([photo[k * 3], photo[k * 3 + 1], photo[k * 3 + 2]]));
    const clay = seen.filter(isClay).map(([r, g, b]) => (r + g + b) / 3).sort((a, b) => a - b), light = clay[Math.floor(clay.length * 0.75)], color = CLAY[Math.min(3, Math.max(0, Math.floor((light - 80) / 25)))];
    if (known) {
      if (clay.length > seen.length * 0.4) known.color = color;
      if (known.shape === 5 && known.rise > LOW) { known.eaves += (known.rise - LOW) / 2; known.rise = LOW; }
    } else if (clay.length > seen.length * 0.4) { const top = parseFloat(t.height); b.official = { eaves: top - LOW, rise: LOW, shape: 5, across: 0, color, church: false }; }
  }
}

/** The main station's hall and front wings. The map has only its lower level, as one outline under all of the tracks, so these outlines are measured in the scan: [east, north] on its grid, and the height. Its architects' design isn't copied, only the size. */
const STATION = { id: 3324492, all: [[680849, 4849503], [680947.3, 4849540.3], [680960.7, 4849509.7], [680977.3, 4849498], [680982.3, 4849486], [680929, 4849463.8], [680896.5, 4849451.3], [680858.2, 4849438.8]], m: 10.4, front: [[680882.3, 4849483], [680914.8, 4849497.2], [680921.5, 4849477.2], [680977.3, 4849498], [680982.3, 4849486], [680929, 4849463.8], [680896.5, 4849451.3]], high: 14 };
const lineAt = (ring) => [...ring, ring[0]].map(([e, n]) => { const [lon, lat] = fromGrid(e, n); return { lat, lon }; });
function drawStation(buildings) {
  const b = buildings.find((q) => q.type === "relation" && q.id === STATION.id);
  if (!b) return [];
  const { location, "building:levels": levels, "building:levels:underground": below, "roof:levels": attic, ...tags } = b.tags;
  Object.assign(b, { tags: { ...tags, height: String(STATION.m) }, geometry: lineAt(STATION.all) });
  return [{ type: "way", id: STATION.id * 100, tags: { "building:part": "yes", height: String(STATION.high) }, geometry: lineAt(STATION.front) }];
}

/** Every roof's gutter, ridge, shape and color, for `roofs` in the city's file. */
export async function florenceRoofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from Florence's laser scan and the region's aerial photo...");
  const { half } = around(box), [grid, photo] = await Promise.all([above(center, half), colors(center, half)]), station = drawStation(buildings);
  const got = fitPhotoRoofs(buildings, { ...grid, photo }, { center, drawn, say, whose: "laser scan" });
  lowRoofs(buildings, { ...grid, photo }, center);
  return { ...got, sections: [...got.sections, ...station] };
}

/** Whether something green grows at a spot of the grid, from how brightly it shines in infrared light and in red. Masts, trains and cranes don't. */
export function greenAt(photo, infrared, n) {
  return (c, r) => {
    let red = 0, warm = 0;
    for (let j = Math.max(0, r - 1); j <= Math.min(n - 1, r + 1); j++) for (let i = Math.max(0, c - 1); i <= Math.min(n - 1, c + 1); i++) { const k = (j * n + i) * 3; red += photo[k]; warm += infrared[k]; }
    return warm > red * 1.3;
  };
}

/** Piazza della Signoria has no trees. The plants on the roof terrace of its Loggia look like one beside it. */
export const treeless = (lat, lon) => lat > 43.769 && lat < 43.7702 && lon > 11.2546 && lon < 11.2563;

/** Trees at the tops of their crowns, for `trees.read` in the city's file. The scan also sees the masts and roofs of the railway, so only what is green in the photo counts. */
export async function florenceTrees(box, options) {
  const { center, half } = around(box), [grid, photo, infrared] = await Promise.all([above(center, half), colors(center, half), colors(center, half, { infrared: true })]), green = greenAt(photo, infrared, half * 2), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return treesIn(grid, center, { ...options, worth: (lat, lon) => (!treeless(lat, lon) && green(Math.floor((lon - center[1]) * kx + half), Math.floor(half - (lat - center[0]) * METERS)) ? 1 : 0) });
}

/** The city's list of the trees it looks after, with the shape of each species. The builder asks for all of them, without a box. */
export async function florenceSpecies([south, west, north, east] = FLORENCE) {
  const { features } = JSON.parse((await getBytes("https://datigis.comune.fi.it/json/alberi_pubblici.json", { timeout: 120_000 })).toString("utf8")), out = [];
  if (!features?.[0]?.properties?.SPECIE) throw new Error("Florence's list of trees came back in another form.");
  for (const { geometry, properties } of features) {
    const [lon, lat] = geometry?.coordinates ?? [];
    if (lat > south && lat < north && lon > west && lon < east && properties.SPECIE) out.push({ lat, lon, shape: speciesShape(properties.SPECIE) });
  }
  return out;
}
