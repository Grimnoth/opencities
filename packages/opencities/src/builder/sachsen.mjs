// Buildings, ground, trees and aerial photos from Saxony's survey office (GeoSN), shared under the Datenlizenz Deutschland Attribution 2.0.
// One zip file of each product covers a square of 2 by 2 km. The grid is UTM zone 33, which is zone 32 moved 6 degrees to the east.
// So everything here is read 6 degrees farther west with the code that Bavaria's files already use, and moved back.
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync, inflateRawSync } from "node:zlib";
import sharp from "sharp";
import { bavariaPhoto, bavariaTrees, openLayer, readHouses, toGrid } from "./bavaria.mjs";
import { boxOf, METERS } from "./geo.mjs";
import { listed, middleOf, roofColor } from "./hessen.mjs";
import { AGENT, cacheDir } from "./net.mjs";
import { squaresIn } from "./munich.mjs";

/** Whom to credit, in the words that the office asks for. */
export const GEOSN = { name: "Landesamt für Geobasisinformation Sachsen (GeoSN)", license: "Datenlizenz Deutschland Attribution 2.0", url: "https://www.landesvermessung.sachsen.de/allgemeine-nutzungsbedingungen-8954.html" };
/** Where it is used, as [south, west, north, east]: Freiberg. The files cover all of Saxony, so another town there needs only a box of its own. */
export const FREIBERG = [50.875, 13.265, 50.965, 13.405];

const SITE = "https://geocloud.landesvermessung.sachsen.de/public.php/dav/files", ZONE = 6, SIDE = 2, KM = 1000;
/** The folder of each product, and how its files are named. */
const PRODUCTS = { houses: ["AyJqXpJAZJXomCb", "lod2", "citygml"], ground: ["JCcXyifaNdLDnxZ", "dgm1", "tiff"], surface: ["S6wwnFwX7882sZm", "dom1", "tiff"], photo: ["QQFLq6nkoSnqB5g", "dop20rgb", "tiff"] };
const west = ([s, w, n, e]) => [s, w - ZONE, n, e - ZONE], east = (ring) => ring.map(([lon, lat]) => [lon + ZONE, lat]);

/** What `make` returns, from disk if it was made before. An empty file stands for a square past the state's border. */
async function kept(name, make) {
  const folder = join(cacheDir, "sachsen"), file = join(folder, name);
  if (existsSync(file)) return readFileSync(file);
  const bytes = (await make()) ?? Buffer.alloc(0), own = `${file}.${randomUUID()}.part`;
  mkdirSync(folder, { recursive: true });
  // Each writes to a file of its own, because two may need the same square at once.
  writeFileSync(own, bytes);
  try { renameSync(own, file); } catch (e) { rmSync(own, { force: true }); if (!existsSync(file)) throw e; }
  return bytes;
}

/** The file inside a product's zip for the square of 2 km whose southwest corner is at `x` and `y` kilometers, or null where there is none. */
async function fileOf(product, x, y) {
  const [folder, name, kind] = PRODUCTS[product];
  let last;
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch(`${SITE}/${folder}/${name}_33${x}_${y}_${SIDE}_sn_${kind}.zip`, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(900_000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`${new URL(SITE).host} answered ${r.status}`);
      const zip = Buffer.from(await r.arrayBuffer()), long = Number(r.headers.get("content-length"));
      if (long && zip.length !== long) throw new Error("A file of Saxony's survey office arrived cut off");
      const { packed, size, from } = listed(zip).find((f) => /\.(gml|tif)$/.test(f.name)), start = from + 30 + zip.readUInt16LE(from + 26) + zip.readUInt16LE(from + 28), piece = zip.subarray(start, start + size);
      return packed ? inflateRawSync(piece) : piece;
    } catch (e) { last = e; await new Promise((done) => setTimeout(done, 4000 * (i + 1))); }
  }
  throw last;
}

/** Heights as a plain TIFF of floating point numbers, the form that `openLayer` reads. */
export function tiffOf(up, wide) {
  const tags = [[256, 4, wide], [257, 4, wide], [258, 3, 32], [259, 3, 1], [262, 3, 1], [273, 4, 134], [277, 3, 1], [278, 4, wide], [279, 4, up.byteLength], [339, 3, 3]], head = Buffer.alloc(134);
  head.write("II"); head.writeUInt16LE(42, 2); head.writeUInt32LE(8, 4); head.writeUInt16LE(tags.length, 8);
  tags.forEach(([tag, type, value], i) => { const at = 10 + i * 12; head.writeUInt16LE(tag, at); head.writeUInt16LE(type, at + 2); head.writeUInt32LE(1, at + 4); if (type === 3) head.writeUInt16LE(value, at + 8); else head.writeUInt32LE(value, at + 8); });
  return Buffer.concat([head, Buffer.from(up.buffer, up.byteOffset, up.byteLength)]);
}

const cutting = new Map();
/** Cuts a square of 2 km into the four of 1 km that `openLayer` asks for, once. */
const cut = (product, x, y) => {
  const key = `${product}-${x}_${y}`;
  if (!cutting.has(key)) cutting.set(key, (async () => {
    const all = [[0, 0], [1, 0], [0, 1], [1, 1]], name = ([a, b]) => `${product}-${x + a}_${y + b}`;
    if (all.every((q) => existsSync(join(cacheDir, "sachsen", name(q))))) return;
    const file = await fileOf(product, x, y);
    if (!file) { for (const q of all) await kept(name(q), () => null); return; }
    const { width } = await sharp(file, { limitInputPixels: false }).metadata(), half = width / 2;
    if (product === "photo") { for (const [a, b] of all) await kept(name([a, b]), () => sharp(file, { limitInputPixels: false }).extract({ left: a * half, top: (1 - b) * half, width: half, height: half }).removeAlpha().jpeg({ quality: 92, chromaSubsampling: "4:4:4" }).toBuffer()); return; }
    const { data, info } = await sharp(file).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
    if (info.channels !== 1 || half !== KM) throw new Error("The heights of Saxony's survey office came back in another form");
    const up = new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
    for (const [a, b] of all) await kept(name([a, b]), () => { const one = new Float32Array(KM * KM); for (let r = 0; r < KM; r++) one.set(up.subarray((r + (1 - b) * KM) * width + a * KM, (r + (1 - b) * KM) * width + (a + 1) * KM), r * KM); return tiffOf(one, KM); });
  })());
  return cutting.get(key);
};
const even = (v) => v - (v % SIDE);
/** The layers as `openLayer` reads them. */
const LAYERS = Object.fromEntries([["ground", 1, 1], ["surface", 1, 1], ["photo", 0.2, 3]].map(([product, cell, bands]) => [product, { cell, bands, read: async (x, y) => { await cut(product, even(x), even(y)); const b = await kept(`${product}-${x}_${y}`, () => null); return b.length ? b : null; } }]));

/** The buildings of one file. Saxony gives every ring a name of its own, which Bavaria's files don't have. */
export const readSachsen = (gml) => readHouses(gml.replace(/<gml:LinearRing [^>]*>/g, "<gml:LinearRing>"));
/** Slate and dark tiles, for a roof that the photo doesn't show well enough. */
const DARK = ["#5b5a5c", "#54565a", "#6a5a54", "#7a5a4e", "#625c58"];
/** Every measured building that touches a box, with the shape of its roof and the roof's color in the photo. */
export async function sachsenHouses(box, say = () => {}) {
  const [s, w, n, e] = west(box), files = [...new Set(squaresIn([s, w, n, e]).map((q) => q.map(even).join("_")))], out = [];
  say(`Reading buildings that Saxony's survey office measured from the air, ${files.length} files...`);
  for (const f of files) {
    const b = await kept(`houses-${f}.json.gz`, async () => { const gml = await fileOf("houses", ...f.split("_").map(Number)); return gml && gzipSync(JSON.stringify(readSachsen(gml.toString("utf8")))); });
    if (b.length) for (const q of JSON.parse(gunzipSync(b))) { const c = boxOf(q.ring); if (c[0] <= e && c[2] >= w && c[1] <= n && c[3] >= s) out.push(q); }
  }
  // The photo is a little blue, which would turn red tiles gray.
  const photo = await openLayer("photo", [s, w, n, e], 0.4, LAYERS), at = (x, y) => { const c = photo(x, y); return c && [c[0] * 1.1, c[1], c[2] * 0.86]; };
  return out.map((q, i) => ({ ...q, ring: east(q.ring), ...(q.faces && { faces: q.faces.map((f) => ({ ...f, ring: east(f.ring) })) }), color: roofColor(q.ring.map(([lon, lat]) => toGrid(lat, lon)), at, Boolean(q.roof["roof:shape"] || q.faces)) ?? DARK[(i * 7919) % DARK.length] }));
}

/** The bare ground of a box, from the laser scan. */
export async function sachsenGround(box, say = () => {}) {
  say("Reading bare ground from Saxony's laser scan...");
  const at = await openLayer("ground", west(box), 1, LAYERS);
  return (lat, lon) => at(...toGrid(lat, lon - ZONE)) ?? undefined;
}

/** The bare ground around a spot, as `finerGround` asks for it: by meters east and north of the spot. */
export async function sachsenFine([lat, lon], half) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), at = await openLayer("ground", west([lat - half / METERS, lon - half / kx, lat + half / METERS, lon + half / kx]), 1, LAYERS);
  return (x, y) => at(...toGrid(lat + y / METERS, lon + x / kx - ZONE)) ?? undefined;
}

/** How high the roads on bridges are, in meters above the sea, from the surface model. */
export async function sachsenBridges(box, say = () => {}) {
  say("Reading the heights of bridges from Saxony's surface model...");
  const at = middleOf(await openLayer("surface", west(box), 1, LAYERS));
  return (lat, lon) => at(lat, lon - ZONE);
}

/** Every tree of a box that the surface model shows above the ground, with its real height. */
export async function sachsenTrees(box) {
  const housesIn = async () => (await sachsenHouses(box)).map((q) => ({ ...q, ring: q.ring.map(([lon, lat]) => [lon - ZONE, lat]) }));
  return (await bavariaTrees(west(box), LAYERS, housesIn)).map((t) => ({ ...t, lon: t.lon + ZONE }));
}

const sachsenPhoto = ([w, s, e, n], size) => bavariaPhoto([w - ZONE, s, e - ZONE, n], size, LAYERS);
export const SACHSEN_PHOTO = { country: "de", area: FREIBERG, fine: true, roads: { color: "#5b5d61", strength: 0.85 }, read: sachsenPhoto, source: { ...GEOSN, name: `${GEOSN.name}, aerial photo DOP20, edited by OpenCities` } };
