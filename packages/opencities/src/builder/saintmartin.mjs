// The island of Saint Martin: its photo, its bare ground, and the heights and colors of its roofs.
// France surveyed its own half. Its planes also photographed the other half, so the photo and the model of everything that stands (MNS) cover both, but its bare ground and its records of buildings stop at the border.
// South of the border, the bare ground is worked out from what the planes saw between the houses, and roofs are measured above it.
import sharp from "sharp";
import { heightsIn } from "./copernicus.mjs";
import { readBuilding } from "./france.mjs";
import { bareGround } from "./gedtm.mjs";
import { METERS } from "./geo.mjs";
import { getBytes, getJson } from "./net.mjs";

/** Around the island, [south, west, north, east]. */
export const SAINT_MARTIN = [17.98, -63.18, 18.14, -62.96];
const WMS = "https://data.geopf.fr/wms-r/wms", WFS = "https://data.geopf.fr/wfs/ows";
const ask = (layer, [s, w, n, e], wide, high, format) => `${WMS}?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: layer, STYLES: "", CRS: "EPSG:4326", BBOX: [s, w, n, e].map((v) => v.toFixed(6)).join(","), WIDTH: wide, HEIGHT: high, FORMAT: format })}`;

/** The photo from 2018 is the only one that shows the whole island. */
const PHOTO = "ORTHOIMAGERY.ORTHOPHOTOS2018";
export const roofTile = (z, x, y) => `https://data.geopf.fr/wmts?${new URLSearchParams({ SERVICE: "WMTS", REQUEST: "GetTile", VERSION: "1.0.0", LAYER: PHOTO, STYLE: "normal", TILEMATRIXSET: "PM", TILEMATRIX: z, TILECOL: x, TILEROW: y, FORMAT: "image/jpeg" })}`;
export const SAINT_MARTIN_PHOTO = { name: "IGN, BD ORTHO 2018, edited by OpenCities", license: "Licence Ouverte 2.0", url: "https://geoservices.ign.fr/bdortho" };
/** Where the photo ends out at sea it is pure white, which would throw off how bright the rest looks. No roof on the island is as wide as `GAP`, in meters. */
const SEA = [38, 84, 104], GAP = 150;

/** One square photo between two corners, [west, south, east, north]. */
export async function saintMartinPhoto([w, s, e, n], size) {
  const out = await sharp(await getBytes(ask(PHOTO, [s, w, n, e], size, size, "image/png"), { timeout: 90_000 })).toColourspace("srgb").removeAlpha().raw().toBuffer();
  const step = Math.max(2, Math.round((GAP * size) / ((n - s) * METERS))), across = Math.ceil(size / step), blank = new Uint8Array(across * across).fill(1), of = (x, y) => Math.floor(y / step) * across + Math.floor(x / step);
  const white = (k) => out[k] > 252 && out[k + 1] > 252 && out[k + 2] > 252;
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 3) if (!white(k)) blank[of(x, y)] = 0;
  const near = blank.map((_, q) => [-1, 0, 1].some((r) => [-1, 0, 1].some((c) => { const i = (q % across) + c, j = Math.floor(q / across) + r; return i >= 0 && j >= 0 && i < across && j < across && blank[j * across + i]; })));
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 3) if (near[of(x, y)] && white(k)) for (let c = 0; c < 3; c++) out[k + c] = SEA[c];
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}

/** Heights come in squares of a hundredth of a degree. Roofs need a height about every 2 m, and bare ground one every 4 m. */
const SQUARE = 0.01, SURFACE = { layer: "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES.MNS", size: 500 }, GROUND = { layer: "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES", size: 250 };
/** The squares that hold land, as [row, column] counted from the equator and Greenwich. */
function squaresOf([s, w, n, e], world) {
  const out = [], floor = (v) => Math.floor(v / SQUARE + 1e-6);
  for (let r = floor(s); r <= floor(n); r++) for (let c = floor(w); c <= floor(e); c++) {
    let dry = false;
    for (let i = 0; i < 40 && !dry; i++) for (let j = 0; j < 40 && !dry; j++) dry = (world((r + (i + 0.5) / 40) * SQUARE, (c + (j + 0.5) / 40) * SQUARE) ?? 0) > 0.4;
    if (dry) out.push([r, c]);
  }
  return out;
}
/** Reads one layer of heights, as a function of latitude and longitude. Null where it has nothing. */
async function layerOf({ layer, size }, squares) {
  const all = new Map(), queue = [...squares];
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let q; (q = queue.pop()); ) {
      const [r, c] = q, b = await getBytes(ask(layer, [r * SQUARE, c * SQUARE, (r + 1) * SQUARE, (c + 1) * SQUARE], size, size, "image/x-bil;bits=32"), { timeout: 60_000, whole: (bytes) => bytes.length === size * size * 4 });
      all.set(`${r}/${c}`, new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)));
    }
  }));
  return (lat, lon) => {
    const y = lat / SQUARE, x = lon / SQUARE, r = Math.floor(y), c = Math.floor(x), v = all.get(`${r}/${c}`)?.[Math.min(size - 1, Math.floor((1 - y + r) * size)) * size + Math.min(size - 1, Math.floor((x - c) * size))];
    return v > -50 && v < 900 ? v : null;
  };
}

/** The bare ground south of the border, from the lowest tenth of what the planes saw in each square of 40 m. On a slope that is the low corner, so there a model of the world's bare ground (GEDTM30) gives the slope, and the lowest tenth is taken of what stands above it. That model still holds bits of the houses in a flat town, so where the land is flat the higher of the two answers counts.
 * The planes' model has mistakes over water and on a few slopes: a square doesn't count where it is rough all over or far from the world's model. */
const CELL = 40, DOWN = -15, UP = 25, ROUGH = 9, FLAT = 8;
function between(surface, world) {
  const known = new Map(), dy = CELL / METERS, dx = dy / Math.cos((18.06 * Math.PI) / 180), at = (list, share) => list[Math.floor(list.length * share)], sort = (list) => list.sort((p, q) => p - q);
  const square = (i, j) => {
    const k = i * 1e6 + j;
    if (!known.has(k)) {
      const tops = [], above = [];
      for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { const lat = (i + (a + 0.5) / 16) * dy, lon = (j + (b + 0.5) / 16) * dx, v = surface(lat, lon), z = v === null ? null : v - (world(lat, lon) ?? 0); if (z !== null && z > DOWN && z < UP) { tops.push(v); above.push(z); } }
      sort(tops); sort(above);
      known.set(k, above.length < 128 || at(above, 0.75) - at(above, 0.25) > ROUGH ? null : [at(tops, 0.9) - at(tops, 0.1) < FLAT ? at(tops, 0.1) : -Infinity, at(above, 0.1)]);
    }
    return known.get(k);
  };
  /** Whether the planes and the world's model agree on the ground at a spot, more or less. */
  const sure = (lat, lon) => square(Math.floor(lat / dy), Math.floor(lon / dx)) !== null;
  return Object.assign((lat, lon) => {
    const y = lat / dy - 0.5, x = lon / dx - 0.5, i = Math.floor(y), j = Math.floor(x), own = world(lat, lon) ?? 0;
    let low = 0, off = 0, share = 0;
    for (const a of [0, 1]) for (const b of [0, 1]) { const v = square(i + a, j + b), t = (a ? y - i : 1 - y + i) * (b ? x - j : 1 - x + j); if (v) { low += v[0] * t; off += v[1] * t; share += t; } }
    return share ? Math.max(low / share, own + off / share) : own;
  }, { sure });
}

/** The heights in a box: what the planes saw, the bare ground, and where that is sure. The last box is kept, because the ground and the roofs need the same heights. */
const kept = new Map();
export const heightsOf = (box, say = () => {}) => {
  const key = String(box);
  if (!kept.has(key)) kept.set(key, (async () => {
    const world = await bareGround(box), squares = squaresOf(box, world);
    say(`Reading ${squares.length} squares of ground and roofs from IGN...`);
    const surface = await layerOf(SURFACE, squares), survey = await layerOf(GROUND, squares), guess = between(surface, world);
    return { surface, survey, guess, ground: (lat, lon) => Math.max(0, survey(lat, lon) ?? guess(lat, lon)), sure: (lat, lon) => survey(lat, lon) !== null || guess.sure(lat, lon) };
  })());
  return kept.get(key);
};
export const saintMartinGround = async (box, say = () => {}) => (await heightsOf(box, say)).ground;

/** Roofs come out this much lower than in France's own records, in meters: the middle of the 5,800 buildings there that were measured too. Half of them then lie within 0.8 m of it. */
const LOW = 0.5;
/** How high each outline stands above the ground, in meters: a quarter from the top of the heights inside it, because the edges blur into the street. Null where the planes saw nothing stand, where the ground below isn't sure, or where a spot is too small to tell. */
export async function risesOf(rings, box, say = () => {}) {
  const { surface, ground, sure } = await heightsOf(box, say), above = (lat, lon) => { const v = surface(lat, lon); return v === null || !sure(lat, lon) ? null : v - ground(lat, lon); };
  return rings.map((ring) => { const all = heightsIn(ring, above, 2), m = all.length < 6 ? 0 : all[Math.floor(all.length * 0.75)] + LOW; return m < 2.4 || m > 60 ? null : Math.round(m * 10) / 10; });
}

/** France's records of the buildings in its half. `to` turns longitude and latitude into meters. */
export async function recordsIn([s, w, n, e], to) {
  const out = [], PAGE = 5000;
  for (let from = 0; ; from += PAGE) {
    const page = await getJson(`${WFS}?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: "BDTOPO_V3:batiment", OUTPUTFORMAT: "application/json", SRSNAME: "EPSG:4326", SORTBY: "cleabs", COUNT: String(PAGE), STARTINDEX: String(from), BBOX: `${[s, w, n, e].map((v) => v.toFixed(6)).join(",")},urn:ogc:def:crs:EPSG::4326` })}`);
    out.push(...page.features.map((f) => readBuilding(f, to)).filter(Boolean));
    if (page.features.length < PAGE) return out;
  }
}
