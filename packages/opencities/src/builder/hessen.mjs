// Buildings, ground, trees and aerial photos from Hesse's survey office (HVBG), free to use under the Datenlizenz Deutschland Zero 2.0.
// The office packs each product into one zip file for each municipality. A zip holds squares of 1 km on the UTM 32 grid, except for the buildings, which are one large file.
// Only the squares a map needs are taken out of a zip, because the photos of one town are 380 MB.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { bavariaPhoto, bavariaTrees, openLayer, roofOf, toGrid } from "./bavaria.mjs";
import { boxOf, fromMercator, inside } from "./geo.mjs";
import { AGENT, cacheDir, getJson } from "./net.mjs";
import { squaresIn } from "./schleswigholstein.mjs";

/** Whom to credit. The license asks for nothing, but people should know where it comes from. */
export const HVBG = { name: "Hessische Verwaltung für Bodenmanagement und Geoinformation (HVBG)", license: "Datenlizenz Deutschland Zero 2.0", url: "https://hvbg.hessen.de/geoinformation/open-data" };
/** Where each town's own entry in `cities/` is used, as [south, west, north, east]. They meet halfway between the two maps and don't overlap. */
export const HERBORN = [50.62, 8.2, 50.715, 8.4], DILLENBURG = [50.715, 8.2, 50.8, 8.4];
/** The county, and its municipalities that the maps of Herborn and Dillenburg touch. */
const COUNTY = "Lahn-Dill-Kreis", TOWNS = ["Herborn", "Sinn", "Dillenburg", "Mittenaar", "Siegbach", "Breitscheid", "Driedorf", "Greifenstein", "Haiger"];

const SITE = "https://gds.hessen.de", LIST = `${SITE}/INTERSHOP/rest/WFS/HLBG-Geodaten-Site/-/downloadcenter`;
/** The folder of each product in the download center, and how its files end. */
const PRODUCTS = {
  houses: { folder: "3D-Daten/3D-Gebäudemodelle/3D-Gebäudemodelle LoD2", zip: "LoD2", ending: ".gml" },
  ground: { folder: "3D-Daten/Digitales Geländemodell (DGM1)", zip: "DGM1", ending: ".tif" },
  surface: { folder: "3D-Daten/Digitales Oberflächenmodell (DOM1)", zip: "DOM1", ending: ".tif" },
  photo: { folder: "Luftbildinformationen/Digitale Orthophotos DOP20", zip: "DOP20", ending: ".jpg" },
};

/** Keeps what `make` answers on disk. The office's addresses hold the day's date and stop working after a while, so the usual store, which goes by address, would fetch everything again each day. */
async function kept(name, make) {
  const file = join(cacheDir, "hessen", name);
  if (existsSync(file)) return readFileSync(file);
  const bytes = await make();
  mkdirSync(join(cacheDir, "hessen"), { recursive: true });
  writeFileSync(`${file}.part`, bytes); renameSync(`${file}.part`, file);
  return bytes;
}

const links = new Map();
/** Today's address of a municipality's zip. */
function linkOf(product, town) {
  const { folder, zip } = PRODUCTS[product];
  if (!links.has(product)) links.set(product, getJson(`${LIST}?${new URLSearchParams({ path: `${folder}/${COUNTY}`, navigation: "all" })}`, { maxAge: 6 * 3600 * 1000 }).then((r) => [...JSON.stringify(r).matchAll(/"(\/downloadcenter\/[^"]+\.zip)"/g)].map((m) => m[1])));
  return links.get(product).then((all) => {
    const path = all.find((p) => new RegExp(`^${town} ?- ?${zip}\\.zip$`).test(p.split("/").at(-1)));
    if (!path) throw new Error(`Hesse's survey office no longer lists ${zip} for ${town}`);
    return SITE + path.split("/").map(encodeURIComponent).join("/");
  });
}

/** Part of a file: where it starts and how many bytes. A negative start counts from the end. */
async function part(url, at, long) {
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": AGENT, Range: at < 0 ? `bytes=${at}` : `bytes=${at}-${at + long - 1}` }, signal: AbortSignal.timeout(300_000) });
      if (r.status === 206) return Buffer.from(await r.arrayBuffer());
      await r.body?.cancel();
      last = new Error(`${new URL(url).host} answered ${r.status}`);
    } catch (e) { last = e; }
    await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
  }
  throw last;
}

/** The files named at the end of a zip: each one's name, where it starts, how long it is packed, and whether it is packed at all. */
export function listed(tail) {
  let end = tail.length - 22;
  while (end >= 0 && tail.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("The survey office's file isn't a zip file");
  // `tail` is only the end of the file, so places are counted back from there.
  const out = [];
  for (let i = tail.readUInt16LE(end + 10), at = end - tail.readUInt32LE(end + 12); i > 0; i--) {
    if (at < 0) throw new Error("The list of the survey office's zip file is longer than expected");
    const long = tail.readUInt16LE(at + 28);
    out.push({ name: tail.toString("utf8", at + 46, at + 46 + long), packed: tail.readUInt16LE(at + 10) === 8, size: tail.readUInt32LE(at + 20), from: tail.readUInt32LE(at + 42) });
    at += 46 + long + tail.readUInt16LE(at + 30) + tail.readUInt16LE(at + 32);
  }
  return out;
}

const lists = new Map();
const listOf = (product, town) => {
  const key = `${product}-${town}`;
  if (!lists.has(key)) lists.set(key, kept(`${key}.json`, async () => Buffer.from(JSON.stringify(listed(await part(await linkOf(product, town), -262144))))).then((b) => JSON.parse(b.toString("utf8")).filter((f) => f.name.endsWith(PRODUCTS[product].ending))));
  return lists.get(key);
};
/** Takes one file out of a zip. */
async function take(product, town, { name, packed, size, from }) {
  // The name is written again before the file, with a length of its own.
  const got = await part(await linkOf(product, town), from, size + 30 + name.length + 1024), start = 30 + got.readUInt16LE(26) + got.readUInt16LE(28), piece = got.subarray(start, start + size);
  if (piece.length < size) throw new Error(`${name} arrived cut off`);
  return packed ? inflateRawSync(piece) : piece;
}

/** One square of a product, by the kilometers of its southwest corner, or null where none of these municipalities reach. */
async function squareOf(product, x, y) {
  for (const town of TOWNS) { const file = (await listOf(product, town)).find((f) => f.name.includes(`_32_${x}_${y}_1_he`)); if (file) return kept(file.name, () => take(product, town, file)); }
  return null;
}
/** The layers as `openLayer` reads them. */
const LAYERS = Object.fromEntries([["ground", 1, 1], ["surface", 1, 1], ["photo", 0.2, 3]].map(([name, cell, bands]) => [name, { cell, bands, read: (x, y) => squareOf(name, x, y) }]));

/** The survey's roof type, with the two that say little made clearer. A tower's roof comes to a point, which is the same shape on the map as a tent roof. A mixed one is a gable if it has two slopes, a hip if it has more, and flat if most of it is. */
function kindOf(type, planes) {
  if (type === "4000") return "3500";
  if (type !== "5000" && type !== "9999") return type;
  const slopes = planes.filter((r) => Math.max(...r.map((c) => c[2])) - Math.min(...r.map((c) => c[2])) > 0.8);
  return slopes.length * 2 <= planes.length ? "1000" : slopes.length === 1 ? "2100" : slopes.length === 2 ? "3100" : "3200";
}

const numbers = (list) => { const n = list.trim().split(/\s+/).map(Number), out = []; for (let i = 0; i + 5 < n.length; i += 3) out.push(n.slice(i, i + 3)); return out; };
const fromGrid = (east, north) => fromMercator(east - 500000, north, 9, 0.9996);
/** Every measured building in a piece of the file. One that stands in parts, such as a church with its tower, gives each part by itself, because only the parts have a height. */
export function readBuilding(text) {
  const parts = text.match(/<bldg:BuildingPart [\s\S]*?<\/bldg:BuildingPart>/g) ?? [text], out = [];
  for (const b of parts) {
    const m = Number(b.match(/<bldg:measuredHeight[^>]*>([^<]+)</)?.[1]);
    const list = b.match(/<bldg:GroundSurface[ >][\s\S]*?<gml:exterior>[\s\S]*?<gml:posList[^>]*>([^<]+)</)?.[1];
    if (!(m >= 2 && m <= 350) || !list) continue;
    const floor = numbers(list), ring = floor.map(([x, y]) => fromGrid(x, y));
    if (ring.length < 3) continue;
    const planes = [...b.matchAll(/<bldg:RoofSurface[ >][\s\S]*?<gml:posList[^>]*>([^<]+)</g)].map(([, l]) => numbers(l)), type = b.match(/<bldg:roofType>(\d+)/)?.[1];
    out.push({ m, ring, roof: planes.length ? roofOf(kindOf(type, planes), floor, planes) : {} });
  }
  return out;
}

/** Every building of one municipality. Its file can be over 400 MB, close to the longest text that Node can hold, so it is read one building at a time. */
async function housesOf(town) {
  const list = await kept(`houses-${town}-roofs.json`, async () => {
    const [file] = await listOf("houses", town), bytes = await take("houses", town, file), out = [], OPEN = "<bldg:Building ", CLOSE = "</bldg:Building>";
    for (let at = bytes.indexOf(OPEN); at >= 0; ) {
      const end = bytes.indexOf(CLOSE, at);
      if (end < 0) break;
      out.push(...readBuilding(bytes.toString("utf8", at, end)));
      at = bytes.indexOf(OPEN, end);
    }
    return Buffer.from(JSON.stringify(out));
  });
  return JSON.parse(list.toString("utf8"));
}

/** Slate and dark tiles, which most roofs in the old towns on the Dill have. For a roof that the photo doesn't show well enough. */
const DARK = ["#54575c", "#4b4e54", "#5e6064", "#66625f", "#5a5350"];
/** What to multiply the photo's red, green and blue by, because low sun turned everything in it yellow. */
const SUN = [0.95, 1, 1.08];
/** The color of a roof in the photo, or undefined where too little of it shows. `ring` is on the survey's grid. The darkest part is the side away from the sun, and green is a tree above it. A `steep` side that faces low sun shines, and slate there looks as pale as sand, so it is drawn darker and its red tiles redder. */
export function roofColor(ring, at, steep = true) {
  const [x0, y0, x1, y1] = boxOf(ring), step = Math.max(0.4, Math.sqrt((x1 - x0) * (y1 - y0)) / 40), seen = [];
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) {
    const c = inside([x, y], ring) && at(x, y);
    if (c && !(c[1] > c[0] + 4 && c[1] > c[2] + 12)) seen.push(c);
  }
  if (seen.length < 12) return undefined;
  const light = (c) => c[0] + c[1] + c[2], lit = seen.sort((a, b) => light(a) - light(b)).slice(Math.floor(seen.length * 0.4), Math.ceil(seen.length * 0.95));
  const mid = SUN.map((k, i) => { const all = lit.map((c) => c[i]).sort((a, b) => a - b); return all[all.length >> 1] * k; }), gray = (mid[0] + mid[1] + mid[2]) / 3;
  // All of it in the shade, where only the blue sky lights it.
  if (gray < 70) return undefined;
  const red = mid[0] - mid[2] > gray * 0.14, want = steep ? (red ? 38 + gray * 0.5 : 48 + gray * 0.33) : Math.min(205, 20 + gray * 0.85), more = red ? (steep ? 1.5 : 1.2) : 0.45;
  // In steps of 6, so that neighbors share colors and the file stays small.
  return "#" + mid.map((v) => Math.max(48, Math.min(226, Math.round((want * (1 + (v / gray - 1) * more)) / 6) * 6)).toString(16).padStart(2, "0")).join("");
}

/** Every measured building that touches a box of [south, west, north, east], with the color of its roof. */
export async function hessenHouses(box, say = () => {}) {
  const [s, w, n, e] = box, out = [], seen = new Set();
  say("Reading buildings that Hesse's survey office measured from the air...");
  for (const town of TOWNS) for (const q of await housesOf(town)) {
    const b = boxOf(q.ring), key = `${q.ring[0]} ${q.m}`;
    // A house on the border can be in both files.
    if (b[0] <= e && b[2] >= w && b[1] <= n && b[3] >= s && !seen.has(key)) { seen.add(key); out.push(q); }
  }
  const at = await openLayer("photo", box, 0.4, LAYERS).catch((err) => (say(`Roof colors couldn't be read from the aerial photo, so typical ones are used: ${err.message}`), null));
  out.forEach((q, i) => { q.color = (at && roofColor(q.ring.map(([lon, lat]) => toGrid(lat, lon)), at, Boolean(q.roof["roof:shape"]))) ?? DARK[(i * 7919) % DARK.length]; });
  return out;
}

/** The bare ground of a box, from the laser scan. Beyond these municipalities it is unknown. */
export async function hessenGround(box, say = () => {}) {
  say(`Reading bare ground from Hesse's laser scan, ${squaresIn(box).length} squares...`);
  const at = await openLayer("ground", box, 1, LAYERS);
  return (lat, lon) => at(...toGrid(lat, lon)) ?? undefined;
}

/** How high the roads on bridges are, in meters above the sea, from the survey's surface model. It keeps bridges, which the bare ground leaves out. A lamp or a tree over the road is left out. */
export async function hessenBridges(box, say = () => {}) {
  say("Reading the heights of bridges from Hesse's surface model...");
  return middleOf(await openLayer("surface", box, 1, LAYERS));
}
/** The middle height of nine spots around a point, or null where they are too uneven for a road, as the top of a tree is. */
export const middleOf = (at) => (lat, lon) => {
  const [x, y] = toGrid(lat, lon), all = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => at(x + a, y + b))).filter((v) => v !== null).sort((a, b) => a - b);
  return all.length < 9 || all[6] - all[2] > 0.5 ? null : all[4];
};

/** Every tree of a box that the survey's surface model shows above the ground, with its real height. */
export const hessenTrees = (box) => bavariaTrees(box, LAYERS, hessenHouses);

export const HESSEN_PHOTO = { country: "de", area: [HERBORN[0], HERBORN[1], DILLENBURG[2], DILLENBURG[3]], fine: true, roads: { color: "#54565a", strength: 0.88 }, read: (box, size) => bavariaPhoto(box, size, LAYERS), source: { ...HVBG, name: `${HVBG.name}, aerial photo DOP20, edited by OpenCities` } };
