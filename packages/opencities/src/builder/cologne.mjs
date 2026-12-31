// Cologne's own open data: the city's aerial photos without leaning buildings, and its list of trees (Stadt Köln).
import sharp from "sharp";
import { boxOf, fromMercator, METERS } from "./geo.mjs";
import { wallsOnly } from "./eubucco.mjs";
import { formOf } from "./lazio.mjs";
import { getBytes, getJson } from "./net.mjs";
import { toGrid } from "./nrw.mjs";
import { shapeOf } from "./plants.mjs";

/** The part of the city that the map covers, as [south, west, north, east]. The photos and trees end at the city's border, a little further out. */
export const COLOGNE = [50.885, 6.87, 50.998, 7.046];
const PHOTO = "https://geoportal.stadt-koeln.de/arcgis/rest/services/luftbilder", LIST = "https://geoportal.stadt-koeln.de/wss/service/baumkataster_extern_wfs/guest";

const picture = (layer, box, size) => `${PHOTO}/${layer}/ImageServer/exportImage?${new URLSearchParams({ bbox: box.map((v) => v.toFixed(8)).join(","), bboxSR: "4326", imageSR: "4326", size: `${size},${size}`, adjustAspectRatio: "false", format: "jpg", compressionQuality: "92", interpolation: "RSP_BilinearInterpolation", f: "image" })}`;
/** The city's photo of July 12, 2022, in which no building leans, and the infrared one of 2020, which holds infrared, red and green in that order. */
export const COLOGNE_PHOTO = {
  country: "de", area: COLOGNE,
  at: (box, size, { infrared } = {}) => picture(infrared ? "luftbild_ir_2020" : "luftbild_2022", box, size),
  source: { name: "Stadt Köln, true orthophotos of July 12, 2022, edited by OpenCities", license: "Datenlizenz Deutschland Zero 2.0", url: "https://geoportal.stadt-koeln.de/arcgis/rest/services/luftbilder/luftbild_2022/ImageServer" },
};
export const COLOGNE_TREES = { name: "Stadt Köln, Baumkataster and infrared orthophotos of 2020, edited by OpenCities", license: "Datenlizenz Deutschland Zero 2.0 (list), CC BY 3.0 DE (photos)", url: "https://www.offenedaten-koeln.de/dataset/baumkataster-koeln", used: "Positions, heights and kinds of the city's own trees, and where other trees stand" };

/** One tree of the city's list. A height of 0 means that nobody measured it, so a usual one takes its place. */
export function readTree({ properties: p, geometry }, i = 0) {
  const at = geometry?.coordinates, tall = Number(p?.["Höhe_-_m"]);
  if (!at) return null;
  const [lon, lat] = fromMercator(at[0] - 500000, at[1], 9, 0.9996);
  return { lat, lon, tall: tall >= 2 && tall <= 45 ? tall : 7 + ((i * 7919) % 100) / 25, shape: shapeOf(p["Botanischer_Name"]) };
}
/** Every tree that the city looks after inside a box of [south, west, north, east]. */
async function listed([s, w, n, e]) {
  const box = boxOf([[w, s], [e, s], [e, n], [w, n]].map(toGrid)).map(Math.round), out = [], PAGE = 10_000;
  for (let from = 0; ; from += PAGE) {
    const { features } = await getJson(`${LIST}?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: "ms:baumkataster", BBOX: `${box.join(",")},urn:ogc:def:crs:EPSG::25832`, COUNT: PAGE, STARTINDEX: from, OUTPUTFORMAT: "application/json; subtype=geojson" })}`, { timeout: 180_000 });
    out.push(...features.map((f, i) => readTree(f, from + i)).filter(Boolean));
    if (features.length < PAGE) return out;
  }
}

/** A steady number from 0 to 1, so the same trees come back each time the map is built. */
const roll = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Meters between two trees from the photo, how far from a listed tree they stay, the side of a piece of the photo in pixels and of a pixel in meters, and the most trees that come from the photo. */
const APART = 7.5, AWAY = 6, TILE = 1024, PIXEL = 2, MOST = 50_000;
/**
 * Trees that the city's list lacks, such as those in woods and gardens, under the treetops of the infrared photo. `trees` are the listed ones.
 * There are more than a map can draw. Woods and parks come before single trees in gardens, and all of them thin out little by little away from the center.
 */
export async function treetopsBeside([s, w, n, e], trees, most = MOST) {
  // Only here, because the reader of treetops needs the list of photos, and that needs this file.
  const { treetops } = await import("./canopy.mjs");
  const lat0 = (s + n) / 2, lon0 = (w + e) / 2, kx = METERS * Math.cos((lat0 * Math.PI) / 180), half = Math.max(((n - s) / 2) * METERS, ((e - w) / 2) * kx), size = TILE * PIXEL, across = Math.ceil((2 * half) / size), tiles = [], left = Array.from({ length: across ** 2 }, (_, i) => i);
  await Promise.all([0, 1, 2].map(async () => {
    for (let i; (i = left.shift()) !== undefined; ) {
      const x = (i % across) * size - half, y = Math.floor(i / across) * size - half;
      const { data, info } = await sharp(await getBytes(COLOGNE_PHOTO.at([lon0 + x / kx, lat0 + y / METERS, lon0 + (x + size) / kx, lat0 + (y + size) / METERS], TILE, { infrared: true }), { timeout: 60_000 })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      if (info.width !== TILE || info.channels !== 3) throw new Error("The city's infrared photo came back in another form.");
      tiles[i] = treetops(data, TILE);
    }
  }));
  const leafy = (x, y) => { const c = Math.floor((x + half) / PIXEL), r = Math.floor((y + half) / PIXEL), i = Math.floor(r / TILE) * across + Math.floor(c / TILE); return c >= 0 && r >= 0 && c < across * TILE && r < across * TILE && tiles[i][(TILE - 1 - (r % TILE)) * TILE + (c % TILE)] === 1; };
  const key = (x, y) => Math.floor(x / AWAY) * 1e5 + Math.floor(y / AWAY), near = new Map(), found = [];
  for (const t of trees) { const x = (t.lon - lon0) * kx, y = (t.lat - lat0) * METERS, k = key(x, y); (near.get(k) ?? near.set(k, []).get(k)).push([x, y]); }
  const free = (x, y) => { for (const a of [-AWAY, 0, AWAY]) for (const b of [-AWAY, 0, AWAY]) if (near.get(key(x + a, y + b))?.some((q) => Math.hypot(q[0] - x, q[1] - y) < AWAY)) return false; return true; };
  for (let i = 0; i * APART < 2 * half; i++) for (let j = 0; j * APART < 2 * half; j++) {
    const n = i * 7919 + j, x = (i + 0.15 + 0.7 * roll(n, 3)) * APART - half, y = (j + 0.15 + 0.7 * roll(n, 4)) * APART - half;
    if (!leafy(x, y) || !free(x, y)) continue;
    const around = [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => leafy(x + 18 * Math.cos((k * Math.PI) / 4), y + 18 * Math.sin((k * Math.PI) / 4))).length, wood = around > 4;
    found.push([-Math.log(1 - roll(n, 7)) * (1 + (Math.hypot(x, y) / 4000) ** 3) * (wood ? 1 : 5), { lat: lat0 + y / METERS, lon: lon0 + x / kx, tall: (wood ? 13 : 9) * (0.65 + 0.6 * roll(n, 5)), scanned: true }]);
  }
  return found.sort((a, b) => a[0] - b[0]).slice(0, most).map(([, t]) => t);
}
/** The trees of the city's list, and those that only its photo shows. */
export async function cologneTrees(box, say = () => {}) {
  const trees = await listed(box), more = await treetopsBeside(box, trees);
  say(`${trees.length} trees from the city's list, and ${more.length} from its infrared photo.`);
  return [...trees, ...more];
}

/** The old town between the town hall and the river, as [south, west, north, east]. In the city's photo nearly every house there has a steep slate roof. */
const OLD_TOWN = [50.9345, 6.9585, 50.9402, 6.9640], SLATE = ["#4b4f55", "#555a60", "#5f6368", "#50545a", "#666769"];
/** The old town's houses keep their own outlines instead of being joined into blocks, with a slate roof. It is typical of the street, not measured. */
export function slate(tags, line) {
  if (!/^(yes|house|apartments|residential|retail|commercial|hotel|terrace)$/.test(tags.building ?? "") || line.length < 4) return null;
  const [lon, lat] = line[0], [s, w, n, e] = OLD_TOWN, { size, wide: narrow, full } = formOf(line);
  if (lat < s || lat > n || lon < w || lon > e || size < 35 || size > 700 || narrow < 3.5 || narrow > 24) return null;
  return { keep: true, whole: true, low: 6, high: 28, shape: full > 0.8 ? 3 : 1, rise: Math.min(7, Math.max(2.5, narrow * 0.5)), color: SLATE[Math.floor(size * 7) % SLATE.length] };
}
/** The survey's walls end at the gutter. In the old town a typical roof goes on top, elsewhere the engine decides. */
export function cologneRoof(tags, line, m) {
  const roof = tags["roof:shape"] || m < 6 || m > 26 ? null : slate(tags, line), walls = wallsOnly(tags, line, m);
  return roof ? { ...walls, rise: roof.rise, shape: roof.shape, across: 0, color: roof.color, lowered: true } : walls;
}
