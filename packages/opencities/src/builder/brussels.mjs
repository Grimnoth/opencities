// Brussels, from the region's own open data (UrbIS, by Paradigm): every building's roof planes, and the ground and the treetops from a laser scan.
// Roof colors and leaves come from Flanders' summer photos, which cover the region too. Each file is read by itself, and only what the map needs of it stays on disk.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import proj4 from "proj4";
import sharp from "sharp";
import { topsOf } from "./bavaria.mjs";
import { area, boxOf, inside, middle, project, tidy } from "./geo.mjs";
import { cacheDir, getBytes, getJson } from "./net.mjs";
import { drawnWell, inPlanes, planeOf } from "./munich.mjs";
import { roofColor, roofOf } from "./netherlands.mjs";
import { shapeOf } from "./plants.mjs";
import { filesIn } from "./poland.mjs";
import { solemn } from "./sections.mjs";

/** The city from Koekelberg to the Cinquantenaire, and from Laeken's canal docks to Saint-Gilles and Ixelles, as [south, west, north, east]. */
export const BRUSSELS = [50.8, 4.28, 50.894, 4.425];
/** The middle of what people come to see, where trees stand closest: the Grand-Place, Brussels Park, the Mont des Arts, the Cinquantenaire, the Elisabeth Park, the Leopold Park, the Botanical Garden, and the Egmont Park. */
const EYES = [[50.8467, 4.3525], [50.8449, 4.3637], [50.8437, 4.3568], [50.8405, 4.3905], [50.8655, 4.323], [50.8385, 4.38], [50.8551, 4.3648], [50.8388, 4.3582]];

const URBIS = "https://urbisdownload.datastore.brussels/UrbIS/", RECORD = "https://geobru-geonetwork.irisnet.be/geonetwork/srv/api/records/";
const FILES = {
  roofs: ([x, y]) => `${URBIS}Vector/M8/UrbIS-Buildings3D/SHP/UrbISBuildings3D_31370_SHP_${x}${y}_20261205.zip`,
  ground: ([x, y]) => `${URBIS}Grid/DTM/DTM2021/TIFF/DTM_31370_TIFF_${x}${y}_20211009_50.zip`,
  surface: ([x, y]) => `${URBIS}Grid/DSM/DSM2021/TIFF/UrbISDSM_31370_TIFF_${x}${y}_20211009_50.zip`,
};
/** Whom to credit for each layer. */
const credit = (what, id, used) => ({ name: `UrbIS (Paradigm), ${what}, edited by OpenCities`, license: "CC0 1.0", url: `${RECORD}${id}`, used });
export const ROOFS_BY = credit("3D Constructions", "e9ec2aa4-cffd-11ee-bccc-00090ffe0001", "Heights of buildings, and the shapes of roofs");
export const GROUND_BY = credit("Digital Terrain Model 2021", "1d7bd49d-fe83-4388-af85-6f5dc8ec7909", "Ground heights");
export const TREES_BY = credit("Digital Surface Model 2021", "8c2d921e-6a53-11ed-bfb5-010101010000", "Positions and heights of trees");
export const STREET_TREES_BY = { name: "Brussels Mobility, trees along regional roads", license: "CC0 1.0", url: "https://data.mobility.brussels/en/info/trees/", used: "Species of street trees" };
export const PARK_TREES_BY = { name: "Bruxelles Environnement - Leefmilieu Brussel, trees in parks", license: "CC BY 4.0", url: `${RECORD}8431aab1-e0d8-4f9e-afe5-8136f9f2ea94`, used: "Species of park trees" };

/**
 * Belgium's grid from before 2008, Lambert 72 (EPSG:31370), in meters east and north. Its datum lies about 100 m from the one that GPS uses.
 * The seven numbers of the shift are the National Geographic Institute's, and good to about 20 cm.
 */
const LAMBERT = proj4("WGS84", "+proj=lcc +lat_0=90 +lon_0=4.36748666666667 +lat_1=51.1666672333333 +lat_2=49.8333339 +x_0=150000.013 +y_0=5400088.438 +ellps=intl +towgs84=-106.8686,52.2978,-103.7239,0.3366,-0.457,1.8422,-1.2747 +units=m +no_defs");
export const toGrid = (lat, lon) => LAMBERT.forward([lon, lat]);
/** As [longitude, latitude]. */
export const fromGrid = (east, north) => LAMBERT.inverse([east, north]);

/** What `make` returns, a Buffer, from disk if it was made before. An empty one stands for a file that doesn't exist. */
async function kept(name, make) {
  const folder = join(cacheDir, "brussels"), file = join(folder, name);
  if (existsSync(file)) return readFileSync(file);
  const made = (await make()) ?? Buffer.alloc(0);
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, made);
  return made;
}
/** One zip file of the region, or null where it has none. It isn't kept, because what is read from it is far smaller. */
async function whole(layer, square) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(FILES[layer](square), { signal: AbortSignal.timeout(600_000) });
      if (r.ok) return filesIn(Buffer.from(await r.arrayBuffer()));
      await r.body?.cancel();
      if (r.status === 404) return null;
      throw new Error(`Brussels' download server answered ${r.status}`);
    } catch (e) { if (i > 3) throw e; }
    await new Promise((done) => setTimeout(done, 5000 * (i + 1)));
  }
}
/** Does `work` for every item, a few at a time. */
async function each(items, many, work) { const left = [...items]; await Promise.all(Array.from({ length: many }, async () => { while (left.length) await work(left.shift()); })); }

const KM = 1000;
/** The squares of 1 km that touch a box, by their southwest corner in kilometers east and north. */
export function squaresIn([s, w, n, e]) {
  const at = [[s, w], [s, e], [n, w], [n, e]].map(([a, b]) => toGrid(a, b)), [xs, ys] = [0, 1].map((k) => at.map((c) => Math.floor(c[k] / KM))), out = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x++) for (let y = Math.min(...ys); y <= Math.max(...ys); y++) out.push([x, y]);
  return out;
}

const PHOTO = "https://geo.api.vlaanderen.be/OMZ/wms", LARGEST = 2048;
const picture = (layer, crs, box, size) => `${PHOTO}?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `OMZ${layer}21VL`, STYLES: "", CRS: crs, BBOX: box.join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/jpeg" })}`;
/** One picture from Flanders' server, which now and then refuses a good question when it is busy. */
async function pictureOf(...of) {
  for (let i = 0; ; i++) try { return await getBytes(picture(...of), { timeout: 90_000, whole: (b) => b[0] === 0xff }); } catch (e) { if (i > 4) throw e; await new Promise((done) => setTimeout(done, 5000 * (i + 1))); }
}
/** One square photo between two corners, [west, south, east, north]. The server draws at most 2048 pixels at once, so a larger one comes in quarters. */
export async function brusselsPhoto([w, s, e, n], size) {
  const across = Math.ceil(size / LARGEST), step = size / across, parts = [];
  for (let r = 0; r < across; r++) for (let c = 0; c < across; c++) parts.push([r, c]);
  const layers = [];
  await each(parts, 2, async ([r, c]) => {
    const north = n - ((n - s) * r) / across, west = w + ((e - w) * c) / across;
    layers.push({ input: await pictureOf("RGB", "EPSG:4326", [north - (n - s) / across, west, north, west + (e - w) / across], step), left: c * step, top: r * step });
  });
  return sharp({ create: { width: size, height: size, channels: 3, background: "#80846f" } }).composite(layers).png({ compressionLevel: 1 }).toBuffer();
}
export const BRUSSELS_PHOTO = {
  country: "be", area: BRUSSELS, sharp: true, farSize: [3072, 1024], read: brusselsPhoto,
  source: { name: "Luchtopnamen Digitaal Vlaanderen, summer photos of 2021, edited by OpenCities", license: "Modellicentie Gratis Hergebruik Vlaanderen 1.0", url: "https://metadata.vlaanderen.be/srv/dut/catalog.search#/metadata/1e4541ad-b2b1-46e9-b641-1b02238b91c5" },
};
/** One square of 1 km in pixels, `size` on a side: the colors, or infrared, red and green. */
async function photoSquare(layer, [x, y], size) {
  const b = await kept(`${layer.toLowerCase()}-${x}_${y}-${size}.jpg`, () => pictureOf(layer, "EPSG:31370", [x * KM, y * KM, (x + 1) * KM, (y + 1) * KM], size));
  return sharp(b).removeAlpha().raw().toBuffer();
}

/** The highest thing over each square meter of a square, or the bare ground, in decimeters above the sea, from the northwest. 0 where nothing was measured. */
async function heights(layer, [x, y]) {
  const b = await kept(`${layer}-${x}_${y}.gz`, async () => {
    const file = (await whole(layer, [x, y]))?.find((f) => /\.tif$/i.test(f.name))?.read();
    if (!file) return null;
    const { data, info } = await sharp(file, { limitInputPixels: false }).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true }), wide = info.width, step = wide / KM;
    if (info.channels !== 1 || !Number.isInteger(step)) throw new Error("The region's heights came back in another form.");
    const up = new Float32Array(data.buffer, data.byteOffset, wide * wide), out = new Uint16Array(KM * KM);
    for (let r = 0; r < wide; r++) for (let c = 0; c < wide; c++) { const v = up[r * wide + c], k = Math.floor(r / step) * KM + Math.floor(c / step), d = Math.round(v * 10); if (v > 0 && v < 500 && d > out[k]) out[k] = d; }
    return gzipSync(Buffer.from(out.buffer));
  });
  if (!b.length) return null;
  const raw = gunzipSync(b);
  return new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}

/** The rows of a dBase file, with only the columns asked for. */
export function rowsOf(dbf, names) {
  const count = dbf.readUInt32LE(4), head = dbf.readUInt16LE(8), wide = dbf.readUInt16LE(10), columns = [];
  for (let p = 32, from = 1; dbf[p] !== 13; p += 32) { const name = dbf.toString("latin1", p, p + 11).split("\0")[0]; if (names.includes(name)) columns.push([name, from, from + dbf[p + 16]]); from += dbf[p + 16]; }
  return Array.from({ length: count }, (_, i) => Object.fromEntries(columns.map(([name, a, b]) => [name, dbf.toString("latin1", head + i * wide + a, head + i * wide + b).trim()])));
}
/** Every surface of a shapefile of multipatches, as rings of [east, north, height]. The first ring is the outside, and any others are holes. Null for a row without a shape. */
export function surfacesOf(shp) {
  const out = [];
  for (let p = 100; p + 12 <= shp.length; p += 8 + shp.readInt32BE(p + 4) * 2) {
    const at = p + 8;
    if (shp.readInt32LE(at) !== 31) { out.push(null); continue; }
    const rings = shp.readInt32LE(at + 36), points = shp.readInt32LE(at + 40), flat = at + 44 + rings * 8, up = flat + points * 16 + 16;
    out.push(Array.from({ length: rings }, (_, i) => {
      const a = shp.readInt32LE(at + 44 + i * 4), b = i + 1 < rings ? shp.readInt32LE(at + 48 + i * 4) : points, ring = [];
      for (let k = a; k < b; k++) ring.push([shp.readDoubleLE(flat + k * 16), shp.readDoubleLE(flat + k * 16 + 8), shp.readDoubleLE(up + k * 8)]);
      if (ring.length > 1 && ring[0].every((v, k) => v === ring.at(-1)[k])) ring.pop();
      return ring;
    }));
  }
  return out;
}

const idOf = (address) => address.slice(address.lastIndexOf("/") + 1), r2 = (v) => Math.round(v * 100) / 100, sizeOf = (r) => Math.abs(area(r)) * 4;
/** The buildings in one file: outline and roof planes, in meters on the grid and above the building's floor, which is given in meters above the sea. `rows` name the solid and the kind of each surface. */
export function housesOf(rows, surfaces) {
  const solids = new Map();
  rows.forEach(({ BUSOLID_ID, TYPE }, i) => {
    if (!surfaces[i] || !/^(ROOF|GROUND)SURFACE$/.test(TYPE)) return;
    const id = idOf(BUSOLID_ID), s = solids.get(id) ?? solids.set(id, { floors: [], roofs: [] }).get(id);
    (TYPE === "ROOFSURFACE" ? s.roofs : s.floors).push(surfaces[i]);
  });
  const out = [];
  for (const [id, { floors, roofs }] of solids) {
    const floor = floors.map((f) => f[0]).filter((r) => r.length > 2).sort((a, b) => sizeOf(b) - sizeOf(a))[0];
    if (!floor) continue;
    const ground = Math.min(...floors.flatMap((f) => f[0].map((c) => c[2]))), above = (r) => r.map(([x, y, z]) => [x, y, z - ground]);
    const planes = roofs.filter(([r]) => r.length > 2 && sizeOf(r) >= 0.05).map(([r, ...holes]) => planeOf(above(r), holes.filter((h) => h.length > 2).map(above))), m = Math.max(...planes.map((p) => p.hi));
    if (planes.length && m >= 1.8 && m <= 200) out.push({ id, floor: r2(ground), m: r2(m), ring: floor.map(([x, y]) => [r2(x), r2(y)]), planes });
  }
  return out;
}

/** A building with its heights counted from the lowest bare ground at its walls. The survey's floors mostly lie 1.1 m under the ground, so every roof would come out that much too high. `ground` gives meters above the sea at a spot of the grid. */
export function onGround(h, ground) {
  const seen = h.ring.map(([x, y]) => ground(x, y)).filter((v) => v > 0), up = seen.length ? Math.min(5, Math.max(0, Math.min(...seen) - h.floor)) : 0;
  return { ...h, m: r2(h.m - up), planes: h.planes.map((p) => ({ ...p, lo: r2(p.lo - up), hi: r2(p.hi - up) })).filter((p) => p.hi > 0.5) };
}

/** The colors of a roof's spots in the photo, a few hundred at most. A treetop above it isn't its color. */
function spotsOn(ring, at) {
  const [x0, y0, x1, y1] = boxOf(ring), step = Math.max(0.5, Math.sqrt((x1 - x0) * (y1 - y0)) / 30), out = [];
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) { const c = inside([x, y], ring) && at(x, y); if (c && !(c[1] > c[0] + 4 && c[1] > c[2] + 12)) out.push(c); }
  return out;
}
const SHARP = 2000;
/** Every measured building in a box, each with the color of its roof in the aerial photo. */
export async function brusselsHouses(box, say = () => {}) {
  const squares = squaresIn(box), all = new Map();
  say(`Reading the roofs that Brussels measured, ${squares.length} squares of 1 km...`);
  await each(squares, 3, async (q) => {
    const b = await kept(`roofs-${q.join("_")}.json.gz`, async () => {
      const files = await whole("roofs", q), open = (end) => files.find((f) => f.name.endsWith(end)).read();
      return files && gzipSync(JSON.stringify(housesOf(rowsOf(open("_BuildingFaces.dbf"), ["BUSOLID_ID", "TYPE"]), surfacesOf(open("_BuildingFaces.shp")))));
    });
    if (!b.length) return;
    const colors = JSON.parse(await kept(`colors-${q.join("_")}.json`, async () => {
      const houses = JSON.parse(gunzipSync(b)), open = new Map();
      // A house can reach into the next square.
      for (const h of houses) { const [a, c, d, e] = boxOf(h.ring).map((v) => Math.floor(v / KM)); for (const x of [a, d]) for (const y of [c, e]) if (!open.has(`${x},${y}`)) open.set(`${x},${y}`, await photoSquare("RGB", [x, y], SHARP)); }
      const at = (e, n) => { const x = Math.floor(e / KM), y = Math.floor(n / KM), k = (Math.min(SHARP - 1, Math.floor((1 - (n / KM - y)) * SHARP)) * SHARP + Math.min(SHARP - 1, Math.floor((e / KM - x) * SHARP))) * 3; return [...open.get(`${x},${y}`).subarray(k, k + 3)]; };
      return Buffer.from(JSON.stringify(Object.fromEntries(houses.map((h) => { const seen = spotsOn(h.ring, at); return [h.id, seen.length < 12 ? "" : roofColor(seen, CAST)]; }))));
    }));
    const low = await heights("ground", q), ground = (e, n) => { const x = Math.floor(e - q[0] * KM), y = Math.floor(n - q[1] * KM); return low && x >= 0 && y >= 0 && x < KM && y < KM ? low[(KM - 1 - y) * KM + x] / 10 : 0; };
    for (const h of JSON.parse(gunzipSync(b))) { const o = onGround(h, ground); if (o.planes.length && o.m >= 1.8) all.set(h.id, { ...o, color: colors[h.id] || undefined }); }
  });
  return [...all.values()];
}
/** Evens out the blue of the air between the plane and the roofs. */
const CAST = [1.04, 1, 0.96];

/** The bare ground of a box, in meters above the sea. */
export async function brusselsGround(box, say = () => {}) {
  say("Reading bare ground from Brussels' laser scan...");
  const squares = new Map();
  await each(squaresIn(box), 4, async (q) => squares.set(q.join(), await heights("ground", q)));
  return (lat, lon) => { const [e, n] = toGrid(lat, lon), x = Math.floor(e / KM), y = Math.floor(n / KM), v = squares.get(`${x},${y}`)?.[(KM - 1 - Math.floor(n - y * KM)) * KM + Math.floor(e - x * KM)]; return v ? v / 10 : undefined; };
}

const AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
/** Every treetop in one square of 1 km, as [east, north, height above the ground]: what stands above the ground, is bright in infrared light as leaves are, and isn't a house. `near` finds the houses in a box of the grid. */
async function topsIn([x, y], near) {
  const EDGE = 6, wide = KM + 2 * EDGE, up = new Float32Array(wide * wide), leaf = new Uint8Array(wide * wide);
  for (const dx of [0, -1, 1]) for (const dy of [0, -1, 1]) {
    const q = [x + dx, y + dy], [top, ground, photo] = await Promise.all([heights("surface", q), heights("ground", q), photoSquare("NIR", q, KM)]);
    if (!top || !ground) continue;
    // From the southwest corner of the square and its edge.
    const x0 = Math.max(0, EDGE + dx * KM), x1 = Math.min(wide, EDGE + (dx + 1) * KM), y0 = Math.max(0, EDGE + dy * KM), y1 = Math.min(wide, EDGE + (dy + 1) * KM);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const k = (KM - 1 - (j - EDGE - dy * KM)) * KM + i - EDGE - dx * KM, c = k * 3;
      if (top[k] && ground[k]) up[j * wide + i] = Math.max(0, top[k] - ground[k]) / 10;
      if (isLeaf(photo[c], photo[c + 1])) leaf[j * wide + i] = 1;
    }
  }
  const e0 = x * KM - EDGE, n0 = y * KM - EDGE;
  for (const { ring } of near([e0, n0, e0 + wide, n0 + wide])) {
    const [a, b, c, d] = boxOf(ring).map(Math.floor);
    for (let j = Math.max(0, b - 1 - n0); j <= Math.min(wide - 1, d + 1 - n0); j++) for (let i = Math.max(0, a - 1 - e0); i <= Math.min(wide - 1, c + 1 - e0); i++) if (AROUND.some(([p, q]) => inside([e0 + i + 0.5 + p, n0 + j + 0.5 + q], ring))) up[j * wide + i] = 0;
  }
  return topsOf(up, wide, wide, (i, j) => leaf[j * wide + i] === 1).filter(([i, j]) => i >= EDGE && j >= EDGE && i < KM + EDGE && j < KM + EDGE).map(([i, j, m]) => [e0 + i, n0 + j, Math.round(m * 10) / 10]);
}
/** Whether a spot of the infrared photo is a leaf: far brighter in infrared than in red. */
export const isLeaf = (infrared, red) => infrared > 70 && infrared > red * 1.35;

const STREET = "https://data.mobility.brussels/geoserver/bm_public_space/wfs?service=wfs&version=2.0.0&request=GetFeature&typeNames=bm_public_space:trees&outputFormat=application/json&propertyName=geom,essence,status", PARK = "https://ows.environnement.brussels/green?service=wfs&version=1.1.0&request=GetFeature&typeName=tree";
/** The trees of the parks' list, as [east, north, species]. */
export const parkTreesIn = (gml) => [...gml.matchAll(/<gml:featureMember>([\s\S]*?)<\/gml:featureMember>/g)].map(([, t]) => [...(t.match(/<(?:gml:)?pos\b[^>]*>\s*([\d.]+)[ ,]+([\d.]+)/)?.slice(1).map(Number) ?? []), t.match(/<[^>]*essence>([^<]+)</)?.[1]]).filter((t) => t.length === 3 && t[2]);
/** Every tree whose species the region or the parks wrote down, as [east, north, shape]. */
async function species() {
  return JSON.parse(gunzipSync(await kept("species.json.gz", async () => {
    const street = (await getJson(STREET, { timeout: 300_000 })).features.filter((f) => f.geometry && f.properties.essence && f.properties.status === "en vie").map((f) => [...f.geometry.coordinates.flat(3).slice(0, 2), f.properties.essence]);
    return gzipSync(JSON.stringify([...street, ...parkTreesIn((await getBytes(PARK, { timeout: 300_000 })).toString("utf8"))].map(([e, n, name]) => [Math.round(e), Math.round(n), shapeOf(name)])));
  })));
}

/** The same number from 0 to 1 every time for one spot. */
const roll = (x, y) => { const v = Math.sin((x % 9973) * 12.9898 + (y % 9967) * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Trees where the laser scan shows them, `most` in all: every one near what people come to see, and fewer farther away. One within 5 m of a listed tree has the shape of its species. */
export async function brusselsTrees(box, { most = 90_000 } = {}) {
  const b = await kept(`trees-${box.map((v) => v.toFixed(4)).join("_")}.json.gz`, async () => {
    const houses = await brusselsHouses(box), CELL = 100, grid = new Map(), out = [];
    for (const h of houses) { const [a, c, d, e] = boxOf(h.ring).map((v) => Math.floor(v / CELL)); for (let i = a; i <= d; i++) for (let j = c; j <= e; j++) { const k = `${i},${j}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(h); } }
    const near = ([a, c, d, e]) => { const s = new Set(); for (let i = Math.floor(a / CELL); i <= Math.floor(d / CELL); i++) for (let j = Math.floor(c / CELL); j <= Math.floor(e / CELL); j++) for (const h of grid.get(`${i},${j}`) ?? []) s.add(h); return s; };
    await each(squaresIn(box), 2, async (q) => out.push(...(await topsIn(q, near))));
    return gzipSync(JSON.stringify(out.sort((p, q) => p[0] - q[0] || p[1] - q[1])));
  });
  const FAR = 5, listed = new Map();
  for (const [e, n, shape] of await species()) { const k = `${Math.floor(e / FAR)},${Math.floor(n / FAR)}`; (listed.get(k) ?? listed.set(k, []).get(k)).push([e, n, shape]); }
  const shapeAt = (e, n) => { let best = FAR, shape; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const q of listed.get(`${Math.floor(e / FAR) + i},${Math.floor(n / FAR) + j}`) ?? []) { const d = Math.hypot(q[0] - e, q[1] - n); if (d < best) [best, shape] = [d, q[2]]; } return shape; };
  const eyes = EYES.map(([lat, lon]) => toGrid(lat, lon)), all = JSON.parse(gunzipSync(b)).map(([e, n, m]) => ({ e, n, m, far: eyes.reduce((d, q) => Math.min(d, Math.hypot(q[0] - e, q[1] - n)), Infinity) }));
  const share = (t, by) => Math.min(1, by / (1 + (t.far / 900) ** 2));
  let by = 60;
  while (by > 0.05 && all.reduce((s, t) => s + share(t, by), 0) > most) by *= 0.95;
  return all.filter((t) => roll(t.e, t.n) < share(t, by)).map(({ e, n, m }) => { const [lon, lat] = fromGrid(e + 0.5, n + 0.5), shape = shapeAt(e, n); return { lat, lon, tall: Math.min(35, m), ...(shape !== undefined && { shape }), scanned: true }; });
}

/** The roofs that a house is known by. Many houses here have long low rooms behind them, which cover more ground than the house itself. Those would set its height, so they are left out where the high roofs cover a quarter of it. */
export function mainPlanes(planes) {
  const all = planes.reduce((s, p) => s + p.size, 0);
  let tall = 0, sum = 0;
  for (const p of [...planes].sort((a, b) => b.hi - a.hi)) if ((sum += p.size) >= all * 0.05) { tall = p.hi; break; }
  const high = planes.filter((p) => p.hi >= Math.min(tall * 0.6, tall - 4));
  return high.reduce((s, p) => s + p.size, 0) >= all * 0.25 ? high : planes;
}

/** The height of the roof over a mapped part, from the planes that lie over a grid of its spots. A plane can bend around a yard, so its own middle says little. */
export function roofOver(ring, planes, local = (p) => p) {
  const [x0, y0, x1, y1] = boxOf(ring), N = 14, over = new Map();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const c = [x0 + ((i + 0.5) / N) * (x1 - x0), y0 + ((j + 0.5) / N) * (y1 - y0)], p = inside(c, ring) && planes.find((q) => inside(c, (q.at ??= q.ring.map(local))) && !q.holes?.some((h) => inside(c, h.map(local))));
    if (p) over.set(p, (over.get(p) ?? 0) + 1);
  }
  return roofOf(mainPlanes([...over].map(([p, size]) => ({ ...p, size }))), ring)?.top ?? 0;
}

/** Corrects a part of a building that a mapper drew. One with only a number of floors gets the measured height of the roof over it, `here`. One that is said to be well above the whole building, whose top is `tall`, comes down to it, and one that would start up there goes. A far lower survey is of an older building. */
export function measurePart(tags, here, tall) {
  const said = parseFloat(tags.height), from = parseFloat(tags.min_height) || 0;
  if (!(said > 0)) { if (tags["building:levels"] && here > Math.max(2, from + 1) && !tags["building:min_level"]) tags.height = here.toFixed(1); return; }
  if (said <= tall + 8 || tall < said * 0.6) return;
  if (from >= tall - 1) tags["building:part"] = "no"; else tags.height = tall.toFixed(1);
}

/** From this many square meters, a house whose low rooms cover much of its ground shows them, so it doesn't fill its yard at full height. */
const ANNEX = 600;
/** Away from the sights, only buildings larger than this show each step of their roof, in square meters. All of them together would take more graphics memory than a phone has to spare. */
const FAR = 1400;
const SHAPE = { 1: "hipped", 3: "gabled", 5: "mansard" };
const linesOf = (b, role = "outer") => (b.geometry ? (role === "outer" ? [b.geometry] : []) : (b.members ?? []).filter((m) => m.role === role && m.geometry).map((m) => m.geometry));
/**
 * Gives every building its measured roof, for `roofs` in a city's file. The survey and the map have no number in common, so buildings are matched by the ground they cover.
 * One that is mostly a single house of the survey takes its roof. One that the map draws around several shows each of them as a section. Churches, and buildings with parts of different heights, are drawn from their roof planes.
 * `focus` lists spots around which, up to `near` meters, small buildings keep their steps too. `plain` lists buildings that a mapper drew better. `wall` can name the color of a building's walls, from its tags and id. `modeled` lists [spot, meters] where a detailed model stands on a piece of a larger building, whose own roofs there would show through it.
 */
export async function brusselsRoofs(buildings, box, { center, drawn = [], say = () => {}, focus = [], near = 0, plain = [], wall, modeled = [], read = brusselsHouses } = {}) {
  const { to, from } = project(center), local = ([e, n]) => { const [lon, lat] = fromGrid(e, n); return to({ lat, lon }); };
  const CELL = 100, grid = new Map(), cells = ([a, b, c, d], on) => { for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) on(`${i},${j}`); };
  for (const h of await read(box, say)) { const ring = tidy(h.ring.map(local)); if (!ring) continue; const q = { ...h, at: ring, box: boxOf(ring), size: area(ring) }; cells(q.box, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(q)); }
  const parts = new Map();
  for (const p of drawn) for (const line of linesOf(p)) { const at = line.filter(Boolean).map(to); if (at.length && !/^(no|roof)$/.test(p.tags?.["building:part"] ?? "")) { const q = middle(at); cells([...q, ...q], (k) => (parts.get(k) ?? parts.set(k, []).get(k)).push({ at: q, ring: at, size: Math.abs(area(at)), tags: p.tags })); } }
  const partsOf = (ring) => { const mine = []; cells(boxOf(ring), (k) => mine.push(...(parts.get(k) ?? []))); return mine.filter((q) => inside(q.at, ring)); };
  const models = modeled.map(([[lat, lon], far]) => ({ at: to({ lat, lon }), far: far * 2 })), under = (p) => models.some(({ at, far }) => (p.at ??= p.ring.map(local)).every(([x, y]) => Math.hypot(x - at[0], y - at[1]) < far));
  const spots = focus.map(([lat, lon]) => to({ lat, lon })), sections = [], differ = [], N = 16;
  const shut = (ring) => [...ring, ring[0]].map(from);
  const section = (b, k, ring, tags, windows, holes = []) => sections.push({ id: b.id * 1000 + k, windows, tags: { "building:part": "yes", ...tags }, ...(holes.length ? { type: "relation", members: [{ type: "way", role: "outer", geometry: shut(ring) }, ...holes.map((h) => ({ type: "way", role: "inner", geometry: shut(h) }))] } : { type: "way", geometry: shut(ring) }) });
  let added = 0, matched = 0, fine = 0, rows = 0;
  for (const b of buildings) {
    const t = (b.tags ??= {}), id = b.type[0] + b.id, ring = linesOf(b).map((l) => tidy(l.filter(Boolean).map(to))).filter(Boolean).sort((p, q) => area(q) - area(p))[0];
    // What the map draws under a detailed model would stand in its arches.
    if (ring && area(ring) < 800 && models.some(({ at, far }) => ring.every(([x, y]) => Math.hypot(x - at[0], y - at[1]) < far))) { t.building = "no"; continue; }
    if (!ring || /^(roof|carport|bridge|houseboat|greenhouse)$/.test(t.building)) continue;
    const yards = linesOf(b, "inner").map((l) => tidy(l.filter(Boolean).map(to))).filter(Boolean), bounds = boxOf(ring), close = new Set(), share = new Map();
    cells(bounds, (k) => { for (const q of grid.get(k) ?? []) if (q.box[0] <= bounds[2] && q.box[2] >= bounds[0] && q.box[1] <= bounds[3] && q.box[3] >= bounds[1]) close.add(q); });
    let all = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = [bounds[0] + ((i + 0.5) / N) * (bounds[2] - bounds[0]), bounds[1] + ((j + 0.5) / N) * (bounds[3] - bounds[1])];
      if (!inside(p, ring) || yards.some((y) => inside(p, y))) continue;
      all++;
      for (const q of close) if (p[0] >= q.box[0] && p[0] <= q.box[2] && p[1] >= q.box[1] && p[1] <= q.box[3] && inside(p, q.at)) { share.set(q, (share.get(q) ?? 0) + 1); break; }
    }
    const mine = [...share].sort((p, q) => q[1] - p[1]), covered = mine.reduce((s, [, n]) => s + n, 0);
    if (!mine.length || covered < all * 0.5) continue;
    const size = area(ring), church = solemn(t) || /^(church|chapel|cathedral|religious)$/.test(t.building ?? ""), c = middle(ring), here = spots.some((s) => Math.hypot(s[0] - c[0], s[1] - c[1]) < near * 2);
    // The part of a house that lies under this outline, where the map draws one house of the survey as several.
    const own = mine.filter(([, n]) => n >= all * 0.03).map(([h, n]) => ({ h, n, planes: h.size > size * 1.5 ? h.planes.filter((p) => { const q = p.at ??= p.ring.map(local); return inside(middle(q), ring) || inside(c, q); }) : h.planes })).filter((o) => o.planes.length);
    if (!own.length) continue;
    const [{ h: main, n: most, planes }] = own, roof = roofOf(mainPlanes(planes), ring.map(([x, y]) => [x / 2, y / 2]));
    if (!roof || roof.top < 2) continue;
    matched++;
    const said = parseFloat(t.height), tall = Math.max(...own.flatMap((o) => o.planes.filter((p) => p.size >= 2).map((p) => p.hi)), roof.top), walls = wall?.(t, id);
    // A much lower height on the map is a mistake or an older building. A higher one can be a spire, or newer than the survey, so it stays.
    if (said > 0 && (said < roof.top - Math.max(5, roof.top * 0.3) || said > tall + Math.max(5, tall * 0.3))) { differ.push([Math.abs(said - tall), `${id} ${t["name:en"] ?? t.name ?? ""} (map ${said} m, survey ${roof.top.toFixed(1)} to ${tall.toFixed(1)} m)`]); if (said < roof.top) delete t.height; }
    const known = parseFloat(t.height) > 0;
    if (!known) added++;
    const mapped = partsOf(ring);
    if (!church) for (const q of mapped) measurePart(q.tags, roofOver(q.ring, own.flatMap((o) => o.planes), local), tall);
    if (plain.includes(id) || drawnWell(mapped.filter((q) => q.tags?.height || q.tags?.["building:levels"]), size)) { if (!known) t.height = roof.top.toFixed(1); continue; }
    const tint = (color) => ({ ...(color && { "roof:colour": color }), ...(walls && { "building:colour": walls }) });
    const shown = own.flatMap((o) => o.planes), annex = size > ANNEX && shown.length < 12 && shown.reduce((s, p) => s + (p.hi < roof.top * 0.5 ? p.size : 0), 0) > size * 0.3;
    // A hall made of many roofs, none of them large, still has steps.
    const uneven = size > 2000 && shown.reduce((s, p) => s + (Math.abs(p.hi - roof.top) > 4 ? p.size : 0), 0) > size * 0.3;
    if ((church || here || annex || size > FAR) && (uneven || inPlanes(shown, size, { church, close: here || annex })) && !(known && said > tall + 8)) {
      let k = 0;
      for (const o of own) for (const p of o.planes) {
        const at = tidy((p.at ??= p.ring.map(local)));
        if (p.size < 1.5 || p.hi < 2 || !at || area(at) < 1.5 || under(p)) continue;
        section(b, k++, at, { height: p.hi.toFixed(1), ...(p.tilt >= 5 && p.hi - p.lo >= 0.5 && !p.holes && { "roof:shape": "skillion", "roof:height": (p.hi - p.lo).toFixed(1), "roof:direction": String(p.faces) }), ...tint(o.h.color) }, !church, (p.holes ?? []).map((h) => tidy(h.map(local))).filter((h) => h && area(h) >= 2));
      }
      if (k > 1) { fine++; for (const q of mapped) if (!church && q.tags && !said) q.tags["building:part"] = "no"; if (!known) t.height = tall.toFixed(1); continue; }
      sections.length -= k;
    }
    // A row that the map draws as one block, and a block with yards.
    const several = own.filter((o) => o.n >= all * 0.05);
    if (several.length > 1 && most < all * 0.8 && several.reduce((s, o) => s + o.n, 0) >= all * 0.68) {
      several.forEach((o, k) => { const line = o.h.ring.map(([x, y]) => [x - o.h.ring[0][0], y - o.h.ring[0][1]]), r = roofOf(mainPlanes(o.h.planes), line); section(b, k, o.h.at, { height: r.top.toFixed(1), ...(r.rise >= 1 && SHAPE[r.kind] && { "roof:shape": SHAPE[r.kind], "roof:height": Math.min(r.rise, r.top - 2).toFixed(1), ...(r.across && r.kind === 3 && { "roof:orientation": "across" }) }), ...tint(o.h.color) }, !church); });
      rows++;
      if (!known) t.height = roof.top.toFixed(1);
      continue;
    }
    if (roof.rise >= 1 && size >= 24) {
      b.official = { eaves: roof.top - roof.rise, rise: roof.rise, shape: roof.kind, across: roof.across, color: main.color ?? "", church, lowered: true, ...(walls && { walls }) };
      delete t["roof:shape"]; delete t["roof:height"];
    } else if (main.color && size >= 60) t["roof:colour"] ??= main.color;
    if (!known) t.height = roof.top.toFixed(1);
  }
  say(`${matched} of ${buildings.length} buildings are in the survey. ${fine} are drawn from their roof planes, and ${rows} as several houses.`);
  return { added, sections, differ: differ.sort((p, q) => q[0] - p[0]).map(([, d]) => d) };
}
