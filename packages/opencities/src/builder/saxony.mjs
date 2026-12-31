// Saxony, from what its survey office (Landesamt für Geobasisinformation Sachsen, GeoSN) shares for the whole state, under the Datenlizenz Deutschland Namensnennung 2.0.
// Its files are squares of 2 km: 3D buildings with their roofs, bare ground and a surface model with a height for each meter, and aerial photos with infrared. All are on the state's grid, UTM zone 33, like Berlin's.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { colorOf, topsOf } from "./bavaria.mjs";
import { arches, fromGrid, joined, plainer, readHouses, repainted, scanned, tallSections, toGrid, tooTall, trued, ZONE } from "./berlin.mjs";
import { boxOf, inside, METERS, project, simplify, tidy } from "./geo.mjs";
import { cut, folds, sharedWalls } from "./mansard.mjs";
import { munichRoofs } from "./munich.mjs";
import { AGENT, cacheDir } from "./net.mjs";
import { filesIn } from "./poland.mjs";
import { linesOf } from "./prague.mjs";

const FILES = "https://geocloud.landesvermessung.sachsen.de/public.php/dav/files", PAGES = "https://www.geodaten.sachsen.de", KM = 1000, SIDE = 2000;
/** Each product's folder and file names, as the office's own page for many downloads puts them together (https://www.geodaten.sachsen.de/batch-download-4719.html). */
const PRODUCTS = {
  houses: ["AyJqXpJAZJXomCb", (q) => `lod2_33${q}_2_sn_citygml.zip`, ".gml"],
  ground: ["JCcXyifaNdLDnxZ", (q) => `dgm1_33${q}_2_sn_tiff.zip`, ".tif"],
  surface: ["S6wwnFwX7882sZm", (q) => `dom1_33${q}_2_sn_tiff.zip`, ".tif"],
  // The newest flight comes first as a quick photo. The office takes that away once the finished photo of the same flight is out.
  quick: ["gCRDjCCbZatfSJL", (q) => `qdop20rgbi_33${q}_2_sn_tiff.zip`, ".tif"],
  photo: ["sX3GPcdBMGrfXT9", (q) => `dop20rgbi_33${q}_2_sn_tiff.zip`, ".tif"],
};
const OFFICE = { license: "Datenlizenz Deutschland Namensnennung 2.0" }, NAME = "GeoSN, dl-de/by-2-0";
export const LOD2 = { ...OFFICE, name: `${NAME}, 3D building models LoD2, edited by OpenCities`, url: `${PAGES}/downloadbereich-digitale-3d-stadtmodelle-4875.html`, used: "Heights of buildings, and the shapes of roofs, with their colors from the aerial photo" };
export const GROUND = { ...OFFICE, name: `${NAME}, terrain model DGM1, edited by OpenCities`, url: `${PAGES}/digitale-hoehenmodelle-3994.html`, used: "Ground heights" };
export const SURFACE = { ...OFFICE, name: `${NAME}, surface model DOM1, edited by OpenCities`, url: `${PAGES}/digitale-hoehenmodelle-3994.html`, used: "Positions and heights of trees, heights of bridges, and corrections to the heights of buildings" };

/** What `make` returns, a Buffer, from disk if it was made before. */
async function kept(name, make) {
  const folder = join(cacheDir, "saxony"), file = join(folder, name);
  if (existsSync(file)) return readFileSync(file);
  const made = await make();
  mkdirSync(folder, { recursive: true });
  // Never half a file, when the computer stops in the middle.
  writeFileSync(`${file}.part`, made); renameSync(`${file}.part`, file);
  return made;
}
async function each(items, many, work) { const left = [...items]; await Promise.all(Array.from({ length: many }, async () => { while (left.length) await work(left.shift()); })); }

/** The one file in a zip whose name ends in `ending`. The list of files is at a zip's end, so one that was cut off is an error. */
export function unzipped(zip, ending) {
  const file = filesIn(zip).find((f) => f.name.endsWith(ending));
  if (!file) throw new Error(`The survey office's file has nothing that ends in ${ending}`);
  return file.read();
}
/** One square of a product, unpacked, or null where the office has none. It isn't kept, because what the map needs of it is far smaller. */
async function opened(product, q) {
  const [folder, name, ending] = PRODUCTS[product];
  let last;
  for (let i = 0; i < 4; i++) {
    if (i) await new Promise((r) => setTimeout(r, 5000 * i));
    try {
      const r = await fetch(`${FILES}/${folder}/${name(q)}`, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(900_000) });
      if (r.ok) return unzipped(Buffer.from(await r.arrayBuffer()), ending);
      await r.body?.cancel();
      if (r.status === 404) return null;
      last = new Error(`Saxony's survey office answered ${r.status}`);
    } catch (e) { last = e; }
  }
  throw last;
}

/** The squares of 2 km that touch a box of [south, west, north, east], by their southwest corner in kilometers, such as "410_5656". */
export function squaresIn([s, w, n, e]) {
  const at = [[s, w], [s, e], [n, w], [n, e]].map((c) => toGrid(...c)), [xs, ys] = [0, 1].map((k) => at.map((c) => Math.floor(c[k] / SIDE) * 2)), out = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 2) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 2) out.push(`${x}_${y}`);
  return out;
}
const cornerOf = (q) => q.split("_").map((v) => Number(v) * KM);

/** A picture of heights as decimeters above the sea in rows from the northwest. 0 where nothing was measured. */
export async function readHeights(tif, side = SIDE) {
  const { data, info } = await sharp(tif).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
  if (info.channels !== 1 || info.width !== side || info.height !== side) throw new Error("Saxony's heights came back in another form.");
  return Uint16Array.from(new Float32Array(data.buffer, data.byteOffset, side * side), (v) => (v > 0 && v < 5000 ? Math.round(v * 10) : 0));
}
/** One layer inside a box, "ground" or "surface": the height in meters above the sea at a spot on the grid, or null where there is none. */
export async function heights(layer, box) {
  const tiles = new Map();
  await each(squaresIn(box), 4, async (q) => {
    const raw = gunzipSync(await kept(`${layer}-${q}.gz`, async () => { const tif = await opened(layer, q); return gzipSync(tif ? Buffer.from((await readHeights(tif)).buffer) : Buffer.alloc(0)); }));
    if (raw.length) { const [e, n] = cornerOf(q); tiles.set((e / SIDE) * 1e4 + n / SIDE, new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))); }
  });
  return (e, n) => { const x = Math.floor(e / SIDE), y = Math.floor(n / SIDE), v = tiles.get(x * 1e4 + y)?.[(SIDE - 1 - Math.floor(n - y * SIDE)) * SIDE + Math.floor(e - x * SIDE)]; return v ? v / 10 : null; };
}
/** How high something stands above the bare ground at a spot on the grid, or null. */
const above = async (box) => { const [ground, top] = await Promise.all([heights("ground", box), heights("surface", box)]); return Object.assign((e, n) => { const g = ground(e, n), t = top(e, n); return g === null || t === null ? null : t - g; }, { ground, top }); };

/** Makes a square of the photo, 10,000 pixels wide with red, green, blue and infrared, smaller: a color picture of 5,000 pixels, and one of 2,000 with infrared, red and green. */
export async function shrunk(tif, wide = 10_000) {
  const { data, info } = await sharp(tif, { limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true }), C = info.channels;
  if (C !== 4 || info.width !== wide || info.height !== wide) throw new Error("Saxony's aerial photo came back in another form.");
  // By hand, because an image program takes the fourth channel for how see-through a pixel is.
  const less = (by, order) => { const n = wide / by, out = Buffer.alloc(n * n * 3); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < by; j++) for (let i = 0, k = ((y * by + j) * wide + x * by) * C + order[c]; i < by; i++, k += C) s += data[k]; out[(y * n + x) * 3 + c] = s / (by * by); } return sharp(out, { raw: { width: n, height: n, channels: 3 } }).jpeg({ quality: 93, chromaSubsampling: "4:4:4" }).toBuffer(); };
  return { rgb: await less(2, [0, 1, 2]), cir: await less(5, [3, 0, 1]) };
}
/** A square of the photo in pixels, `size` on a side, from the northwest, or null where the office has none. `kind` is "rgb" or "cir". */
async function photoSquare(kind, q, size) {
  const making = async () => {
    const tif = (await opened("quick", q)) ?? (await opened("photo", q)), made = tif ? await shrunk(tif) : { rgb: Buffer.alloc(0), cir: Buffer.alloc(0) }, other = kind === "rgb" ? "cir" : "rgb";
    await kept(`photo-${other}-${q}.jpg`, () => made[other]);
    return made[kind];
  };
  const jpg = await kept(`photo-${kind}-${q}.jpg`, making);
  return jpg.length ? sharp(jpg).resize(size, size, { kernel: "cubic" }).removeAlpha().raw().toBuffer() : null;
}
/** The quick photo is a little dark and blue, because nobody has balanced its colors yet. This makes it as bright as the light on the map. */
export const clear = ([r, g, b]) => [r * 1.2 - 8, g * 1.15 - 8, b * 1.1 - 9].map((v) => Math.min(255, Math.max(0, Math.round(v))));
/** One square photo between two corners, [west, south, east, north]. */
export async function saxonPhoto([w, s, e, n], size) {
  const cell = ((n - s) * METERS) / size, fine = [5000, 2500, 1250, 500].filter((k) => SIDE / k <= Math.max(0.4, cell * 1.05)).at(-1), squares = new Map(), out = Buffer.alloc(size * size * 3), NET = 32, across = Math.ceil(size / NET) + 2;
  await each(squaresIn([s, w, n, e]), 3, async (q) => squares.set(q, await photoSquare("rgb", q, fine)));
  // Exact at every 32nd pixel, and straight lines between, which are right to within a millimeter.
  const net = Array.from({ length: across * across }, (_, k) => toGrid(n - ((Math.floor(k / across) * NET) / size) * (n - s), w + (((k % across) * NET) / size) * (e - w)));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / NET, v = (y + 0.5) / NET, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * across + i, on = (c) => (net[k][c] * (1 - a) + net[k + 1][c] * a) * (1 - b) + (net[k + across][c] * (1 - a) + net[k + across + 1][c] * a) * b;
    const east = on(0), north = on(1), X = Math.floor(east / SIDE), Y = Math.floor(north / SIDE), t = squares.get(`${X * 2}_${Y * 2}`), to = (y * size + x) * 3;
    if (!t) { out.set([128, 132, 112], to); continue; }
    const at = (Math.min(fine - 1, Math.floor((Y + 1 - north / SIDE) * fine)) * fine + Math.min(fine - 1, Math.floor((east / SIDE - X) * fine))) * 3;
    out.set(clear([t[at], t[at + 1], t[at + 2]]), to);
  }
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}
/** The photo of one part of Saxony, for `PHOTOS` in `ground.mjs`. `when` says when it was taken there. */
export const saxonPhotos = (area, when) => ({ country: "de", area, read: saxonPhoto, source: { ...OFFICE, name: `${NAME}, orthophotos of ${when}, edited by OpenCities`, url: `${PAGES}/downloadbereich-quick-dop-5149.html` } });

const PARTS = /<bldg:BuildingPart [\s\S]*?<\/bldg:BuildingPart>/g;
/** The survey's buildings of one file, without bridges and other things that only stand in the same list. A building with parts can have walls and roofs of its own beside them, as most wings of Dresden Castle do, and `readHouses` reads only the parts. So its own body comes as a building before them. */
export const readSaxon = (text) => readHouses(text.replace(/<bldg:Building [\s\S]*?<\/bldg:Building>/g, (b) => {
  if (/<bldg:function>53\d*_/.test(b)) return "";
  const own = b.replace(PARTS, "");
  return own !== b && own.includes("<bldg:GroundSurface") ? own + b : b;
}));

/** Every measured building in a box, each with the color of its roof in the aerial photo, and each roof plane where the newer surface model has it. */
export async function saxonHouses(box, say = () => {}) {
  const squares = squaresIn(box), out = [], P = 5000, open = new Map(), over = await above(box);
  const photo = (q) => { if (!open.has(q)) { if (open.size > 5) open.delete(open.keys().next().value); open.set(q, photoSquare("rgb", q, P)); } return open.get(q); };
  say(`Reading the roofs that Saxony's survey office measured, ${squares.length} files...`);
  for (const q of squares) {
    const b = await kept(`houses-${q}.json.gz`, async () => {
      const gml = await opened("houses", q), houses = gml ? readSaxon(gml.toString("utf8")) : [], near = new Map();
      // A house can reach into the next square.
      for (const h of houses) { const [a, c, d, e] = boxOf(h.ring).map((v) => Math.floor(v / SIDE) * 2); for (const x of new Set([a, d])) for (const y of new Set([c, e])) if (!near.has(`${x}_${y}`)) near.set(`${x}_${y}`, await photo(`${x}_${y}`)); }
      const at = (e, n) => { const x = Math.floor(e / SIDE), y = Math.floor(n / SIDE), t = near.get(`${x * 2}_${y * 2}`); if (!t) return null; const k = (Math.min(P - 1, Math.floor((y + 1 - n / SIDE) * P)) * P + Math.min(P - 1, Math.floor((e / SIDE - x) * P))) * 3; return [t[k], t[k + 1], t[k + 2]]; };
      for (const h of houses) h.color = colorOf(h.ring, at);
      return gzipSync(JSON.stringify(houses));
    });
    const up = (e, n) => { const z = over(e, n); return z === null ? null : Math.max(0, z); };
    for (const h of JSON.parse(gunzipSync(await kept(`trued-${q}.json.gz`, () => gzipSync(JSON.stringify(JSON.parse(gunzipSync(b)).map((h) => trued(h, up)).filter(Boolean))))))) out.push({ ...h, ring: plainer(h.ring), planes: h.planes.map((p) => ({ ...p, ring: plainer(p.ring) })) });
  }
  return out;
}
/** A tower or a round building whose height on the map is more than 12 m above anything the surface model has there gets the model's height: the Heilig-Geist-Kirche is on the map with 75 m, and nothing on it is higher than 48. A spire can be too thin for the model, but not by that much where its foot covers 25 square meters. `tooTall` leaves such buildings as the map has them. Returns how many it changed. */
export function overstated(all, over) {
  let n = 0;
  for (const b of all) {
    const t = b.tags ?? {}, said = parseFloat(t.height), lines = b.geometry ? [b.geometry] : (b.members ?? []).filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry);
    if (!(said > 12)) continue;
    const seen = lines.flatMap((line) => {
      const ring = line.filter(Boolean).map((p) => toGrid(p.lat, p.lon)), out = [];
      if (ring.length < 4) return out;
      const [w, s, e, n] = boxOf(ring);
      for (let x = Math.floor(w) + 0.5; x < e; x++) for (let y = Math.floor(s) + 0.5; y < n; y++) if (inside([x, y], ring)) { const z = over(x, y); if (z !== null) out.push(z); }
      return out;
    });
    const top = seen.reduce((m, z) => Math.max(m, z), 0);
    // Where nothing stood in 2024, the building is newer than the model.
    if (seen.length < 25 || top < 8 || said <= top + 12) continue;
    t.height = top.toFixed(1); n++;
  }
  return n;
}
/** The sections that a mapper drew with a height, and that lie under another section, each with its height. */
export function lowSections(drawn) {
  const raised = drawn.filter((q) => parseFloat(q.tags?.min_height) > 2).flatMap((q) => linesOn(q).map((r) => ({ q, r, base: parseFloat(q.tags.min_height), box: boxOf(r) })));
  return drawn.filter((q) => parseFloat(q.tags?.height) > 0 && !q.tags.min_height).filter((q) => linesOn(q).some((r) => {
    const [w, s, e, n] = boxOf(r), height = parseFloat(q.tags.height), over = raised.filter((o) => o.q !== q && o.base > height - 1.5 && o.box[0] < e && o.box[2] > w && o.box[1] < n && o.box[3] > s); if (!over.length) return false;
    let all = 0, both = 0;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const c = [w + ((i + 0.5) / 12) * (e - w), s + ((j + 0.5) / 12) * (n - s)]; if (!inside(c, r)) continue; all++; if (over.some((o) => inside(c, o.r))) both++; }
    return both > all / 2;
  })).map((q) => [q, q.tags.height]);
}
/** Small buildings of one low story. */
const LOW = /^(sheds?|garages?|carport|hut|greenhouse|kiosk|allotment_house)$/, LOWEST = 4.5;
/** Every line around a building on the map, on the survey's grid. */
const linesOn = (b, role = "outer") => linesIn(b, role).map((line) => line.map((p) => toGrid(p.lat, p.lon)));
/** The same as [latitude, longitude] spots. A relation that groups the sections of a building calls its outline "outline". */
const linesIn = (b, role = "outer") => { const of = (r) => linesOf(b, r).map((l) => l.filter(Boolean)).filter((l) => l.length > 3), lines = of(role); return lines.length || role !== "outer" ? lines : of("outline"); };
/** Joins an outline that the map draws as several lines, such as the Africa House of the zoo's, because the survey's roofs are matched by the longest line alone. */
export function joinedUp(all) {
  const open = (m) => m.geometry?.length && (m.geometry[0]?.lat !== m.geometry.at(-1)?.lat || m.geometry[0]?.lon !== m.geometry.at(-1)?.lon);
  for (const b of all) if (b.members?.some((m) => m.role === "outer" && open(m))) b.members = [...["outer", "inner"].flatMap((role) => linesOf(b, role).map((geometry) => ({ type: "way", role, geometry }))), ...b.members.filter((m) => m.role !== "outer" && m.role !== "inner")];
  return all;
}
/** What the surface model has inside an outline, from low to high: its middle, the height that nine tenths stay below, its top, and the share that is higher than a wall. Under 12 square meters, `top` also looks 1 m around, for sections that are too thin for the model. */
function seenOn(rings, over) {
  const list = []; let top = 0;
  for (const r of rings) {
    const [w, s, e, n] = boxOf(r);
    for (let y = Math.floor(s) - 0.5; y < n + 1; y++) {
      // Where the outline crosses this row: a spot with an odd number of crossings to its right is inside.
      const ends = r.flatMap(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]; return b > y !== d > y ? [a + ((y - b) * (c - a)) / (d - b)] : []; });
      for (let x = Math.floor(w) - 0.5; x < e + 1; x++) {
        const z = over(x, y); if (z === null) continue;
        if (ends.reduce((k, v) => k + (v > x), 0) % 2) list.push(z); else if (z <= top || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => inside([x + i, y + j], r))) continue;
        top = Math.max(top, z);
      }
    }
  }
  list.sort((a, b) => a - b);
  const at = (k) => list[Math.floor(list.length * k)] ?? 0;
  return { n: list.length, mid: at(0.5), most: at(0.75), high: at(0.9), top: list.length > 200 ? at(0.98) : list.length < 12 ? top : list.at(-1), share: list.filter((z) => z >= 1.5).length / (list.length || 1) };
}
/** Whether a height is far above the highest thing that the surface model has there. A thin spire may be a little above it. */
const above2024 = (height, top) => height > top + Math.max(1.5, height * 0.12);
/** Corrects heights that the survey's 3D model, or a guess, would give a building, by what the surface model of 2024 has in its outline. `scanned` leaves out small, low and glass buildings, and a slope under 12 square meters keeps a wrong height in `trued`, so a shed got 21 m from its survey, and a carport 11 m from its neighbors.
 * - A building without a height gets the middle of what stands there. A shed, a garage, a carport or a small greenhouse is never higher than 4.5 m that way, because a tree can stand over it, and has one floor where nothing stood in 2024.
 * - A height from the survey, or from a number of floors, that is far above everything there comes down to it. So does each section of the survey. A flat roof much lower than the middle of what stands there goes up.
 * - What a mapper wrote as a height stays. `before` has those heights, by building, and `keep` the ids of landmarks.
 * Returns how many buildings it changed. */
export function fitted(buildings, made, over, { before = new Map(), keep = new Set() } = {}) {
  const rows = new Map(), gone = new Set(), changed = new Set();
  for (const q of made) { const id = Math.floor(q.id / 1000); (rows.get(id) ?? rows.set(id, []).get(id)).push(q); }
  for (const b of buildings) {
    const t = (b.tags ??= {}), id = b.type[0] + b.id;
    if (keep.has(id) || t.min_height || t["building:min_level"] || /^(roof|bridge|houseboat|no)$/.test(t.building)) continue;
    const rings = linesOn(b), holes = linesOn(b, "inner"), size = rings.reduce((s, r) => s + sizeOf(r), 0); if (!rings.length) continue;
    const seen = seenOn(rings, holes.length ? (x, y) => (holes.some((h) => inside([x, y], h)) ? null : over(x, y)) : over), stands = seen.share >= 0.25 && seen.top >= 1.8, low = LOW.test(t.building), was = JSON.stringify([t.height, t["building:levels"], b.official]);
    if (!seen.n) continue;
    const said = parseFloat(t.height), floors = parseFloat(t["building:levels"]);
    // Nothing that small stands without a trace, so the survey's height is a mistake, and the outline is a shed newer than 2024.
    if (!stands) {
      if (said > 0 ? !before.has(b) && size < 60 && said > 6 : !(floors > 0) && (low || size < 60)) { delete t.height; delete b.official; t["building:levels"] = "1"; for (const q of rows.get(b.id) ?? []) gone.add(q); }
    } else if (!(said > 0) && !(floors > 0)) {
      // A whole plot can be on the map as a building, with one house on it.
      if (size >= 300 && seen.mid < 1.8) continue;
      // Much light goes through a glass roof, so only the higher spots are the roof. Where something tall stands on a tiny outline, that is a tree over it.
      const z = seen.mid >= 1.8 && t.building !== "greenhouse" ? seen.mid : seen.high, under = t.building === "greenhouse" ? size < 300 : low || (size < 60 && z > 8 && !t.man_made);
      t.height = Math.max(1.8, under ? Math.min(LOWEST, z) : z).toFixed(1);
    } else if (before.get(b) !== t.height || !(said > 0)) {
      const height = said > 0 ? said : floors * 3.4 + 0.6, sloped = b.official?.rise > 0;
      if (above2024(height, seen.top)) {
        const to = sloped ? seen.top : seen.high >= 1.8 ? seen.high : seen.top; t.height = to.toFixed(1);
        if (sloped) { b.official.rise = Math.min(b.official.rise, to / 2); b.official.eaves = to - b.official.rise; }
      } else if (!sloped && !low && size >= 200 && seen.share > 0.5 && height < seen.mid - 3 && !rows.has(b.id)) t.height = seen.mid.toFixed(1);
    }
    if (JSON.stringify([t.height, t["building:levels"], b.official]) !== was) changed.add(id);
    for (const q of rows.get(b.id) ?? []) {
      const height = parseFloat(q.tags.height), rise = parseFloat(q.tags["roof:height"]) || 0, on = seenOn(linesOn(q), over);
      if (!stands || !above2024(height, on.top)) continue;
      changed.add(id);
      // Nothing is left of this one.
      if (on.top < 1.8) { gone.add(q); continue; }
      q.tags.height = on.top.toFixed(1); if (rise) q.tags["roof:height"] = Math.min(rise, on.top / 2).toFixed(1);
    }
  }
  for (let i = made.length - 1; i >= 0; i--) if (gone.has(made[i])) made.splice(i, 1);
  return changed.size;
}
/** The ground that an outline covers, in square meters. */
const sizeOf = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + (x - r[0][0]) * (b - r[0][1]) - (a - r[0][0]) * (y - r[0][1]); }, 0)) / 2;
/** Keeps the top of a steep roof where the builder can't draw it as steep as it is. On an outline with many corners it makes such a roof lower and leaves the gutter where it was, which took up to 6 m off a house. Here the gutter comes up instead, so the ridge stays at its measured height. Where no slope fits at all, the flat roof lies at the height that three quarters of the real one stay below. Returns how many it changed. */
export function ridges(buildings, over, center) {
  const { to } = project(center), all = [];
  let n = 0;
  for (const b of buildings) {
    const line = (role) => linesIn(b, role).map((l) => l.map(to)), outer = line("outer").sort((p, q) => sizeOf(q) - sizeOf(p))[0], ring = outer && tidy(simplify(outer, 0.7)), height = parseFloat(b.tags?.height);
    // The builder draws every wall under a measured roof at least 3 m high, so a roof 5 m high on a garage of 2.5 m made it 8 m.
    if (b.official?.rise > 0 && height > 0 && height - b.official.rise < 3) {
      const { color } = b.official; n++;
      if (height < 4.2) { b.official = undefined; if (color) b.tags["roof:colour"] ??= color; } else b.official = { ...b.official, rise: height - 3, eaves: 3 };
    }
    if (ring) all.push({ b, ring: cut(ring, line("inner")), box: boxOf(ring), height: parseFloat(b.tags?.height) || 8, official: b.official });
  }
  const joined = sharedWalls(all), lower = [];
  for (const o of all) {
    const { rise, shape, lowered } = o.official ?? {}, sides = rise > 0 && lowered ? joined(o) : 0;
    if (!(rise > 0) || !lowered || !(shape === 5 || (shape === 1 && sides)) || !folds(o.ring, sides, rise)) continue;
    lower.push([o, [0.7, 0.45, 0.25, 0.15].map((k) => rise * k).find((r) => r > 1 && !folds(o.ring, sides, r))]);
  }
  for (const [{ b }, fits] of lower) {
    const top = parseFloat(b.tags.height), was = b.official.rise;
    // A flat roof is drawn 0.6 of the rise below the top.
    const rise = fits ?? (top - Math.min(top - 0.6, Math.max(top - 3.5, seenOn(linesOn(b), over).most))) / 0.6;
    b.official = { ...b.official, rise, eaves: top - rise }; if (rise !== was) n++;
  }
  return n;
}
/** The roofs of the map's buildings, with the heights of tall sections that the map draws itself. The surface model fills in what the survey lacks, and corrects what it has wrong. `keep` are the ids of landmarks. */
export async function saxonRoofs(buildings, box, more) {
  const over = await above(box), all = joinedUp([...buildings, ...(more.drawn ?? [])]);
  // A low section under another one isn't as high as the roof over it: the Kulturpalast's ground floor would fill its hall.
  const lows = lowSections(more.drawn ?? []);
  tallSections(all, over);
  for (const [q, height] of lows) q.tags.height = height;
  const wrong = tooTall(all, over) + overstated(all, over), faded = repainted(all, await saxonHouses(box, more.say)), before = new Map(buildings.filter((b) => b.tags?.height).map((b) => [b, b.tags.height]));
  more.say?.(`${wrong} heights on the map are above anything in Saxony's surface model, and ${faded} blue roofs are gray in its photo, so the survey's are used.`);
  const roofs = await munichRoofs(buildings, box, { ...more, plain: arches(buildings, over), houses: saxonHouses, zone: ZONE }), late = scanned(buildings, over);
  more.say?.(`${late} more buildings get their height from the surface model.`);
  const other = fitted(buildings, roofs.sections, over, { before, keep: more.keep }), steep = ridges(buildings, over, more.center);
  more.say?.(`${other} more are corrected by the surface model, and ${steep} steep roofs keep the height of their ridge.`);
  return { ...roofs, added: roofs.added + late };
}

/** The bare ground of a box, in meters above the sea. */
export async function saxonGround(box, say = () => {}) {
  say("Reading bare ground from Saxony's survey office...");
  const at = await heights("ground", box);
  return (lat, lon) => at(...toGrid(lat, lon)) ?? undefined;
}
/** The same around one spot, for `finer`: heights by meters east and north of `center`. */
export async function saxonFine([lat, lon], half) {
  const dLat = half / METERS, dLon = dLat / Math.cos((lat * Math.PI) / 180), at = await heights("ground", [lat - dLat, lon - dLon, lat + dLat, lon + dLon]);
  return (x, y) => at(...toGrid(lat + y / METERS, lon + x / (METERS * Math.cos((lat * Math.PI) / 180)))) ?? undefined;
}
/** How high a raised road stands above the sea, from the 25 heights around a spot, or null. A line on the map can be a meter or two beside its bridge, so the higher half counts. `under` is the bare ground, and `expected` what the map would guess. */
export function deckFrom(seen, under, expected) {
  if (under === null || seen.length < 12) return null;
  const z = [...seen].sort((a, b) => a - b)[Math.floor(seen.length * 0.6)];
  // Nothing stands there, or a building or a treetop does.
  return (z - under < 2 && expected - under > 4) || z - under > 25 ? null : z;
}
/** How high raised roads and railways stand, for `bridges` in a city's file. */
export async function saxonDecks(box, say = () => {}) {
  say("Reading the heights of bridges from Saxony's surface model...");
  const { ground, top } = await above(box);
  return Object.assign((lat, lon, expected) => {
    const [e, n] = toGrid(lat, lon), seen = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const z = top(e + i, n + j); if (z !== null) seen.push(z); }
    return deckFrom(seen, ground(e, n), expected);
  }, { doubt: true });
}

/** The same number from 0 to 1 every time for one spot. */
const roll = (x, y) => { const v = Math.sin((x % 9973) * 12.9898 + (y % 9967) * 78.233) * 43758.5453; return v - Math.floor(v); };
/** The share of the trees that is drawn `far` meters from what people come to see. At least a tenth stays everywhere, so a forest at the edge of the map is still one. */
export const shareAt = (far, by) => Math.min(1, Math.max(0.1, by / (1 + (far / 900) ** 2)));
/** Trees where the surface model has a crown that is green in the infrared photo, `most` in all: every one near `eyes`, which are [latitude, longitude] spots, and fewer farther away. `list` reads a city's own trees in a box, each with `e` and `n` on the grid, the height that it `said` and a `shape`. */
export async function saxonTrees(box, { eyes = [], most = 100_000, list = async () => [], say = () => {} } = {}) {
  const { leaves } = await import("./canopy.mjs");
  const all = JSON.parse(gunzipSync(await kept(`trees-${box.map((v) => v.toFixed(4)).join("_")}.json.gz`, async () => {
    say("Reading trees from Saxony's surface model and infrared photo...");
    const over = await above(box), houses = await saxonHouses(box), own = await list(box), tops = [], CELL = 100, grid = new Map(), EDGE = 6, W = SIDE + 2 * EDGE;
    for (const { ring } of houses) { const [a, c, d, e] = boxOf(ring).map((v) => Math.floor(v / CELL)); for (let i = a; i <= d; i++) for (let j = c; j <= e; j++) { const k = i * 1e6 + j; (grid.get(k) ?? grid.set(k, []).get(k)).push(ring); } }
    await each(squaresIn(box), 2, async (q) => {
      const [x0, y0] = cornerOf(q), e0 = x0 - EDGE, n0 = y0 - EDGE, up = new Float32Array(W * W), photo = await photoSquare("cir", q, SIDE), leaf = photo && leaves(photo, SIDE), seen = new Set();
      if (!leaf) return;
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) up[j * W + i] = Math.max(0, over(e0 + i + 0.5, n0 + j + 0.5) ?? 0);
      for (let i = Math.floor(e0 / CELL); i <= Math.floor((e0 + W) / CELL); i++) for (let j = Math.floor(n0 / CELL); j <= Math.floor((n0 + W) / CELL); j++) for (const r of grid.get(i * 1e6 + j) ?? []) seen.add(r);
      for (const ring of seen) {
        const [a, b, c, d] = boxOf(ring).map(Math.floor);
        for (let j = Math.max(0, b - 1 - n0); j <= Math.min(W - 1, d + 1 - n0); j++) for (let i = Math.max(0, a - 1 - e0); i <= Math.min(W - 1, c + 1 - e0); i++) if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, r]) => inside([e0 + i + 0.5 + p, n0 + j + 0.5 + r], ring))) up[j * W + i] = 0;
      }
      const green = (i, j) => leaf[Math.min(SIDE - 1, Math.max(0, SIDE - 1 - (j - EDGE))) * SIDE + Math.min(SIDE - 1, Math.max(0, i - EDGE))] === 1;
      for (const [i, j, m] of topsOf(up, W, W, green)) if (i >= EDGE && j >= EDGE && i < SIDE + EDGE && j < SIDE + EDGE) tops.push([e0 + i + 0.5, n0 + j + 0.5, m]);
    });
    const scan = (e, n) => { let m = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, over(e + i, n + j) ?? 0); return m; }, both = joined(tops, own, scan), r1 = (v) => Math.round(v * 10) / 10;
    say(`${both.length} trees stand here, ${own.length} of them from the city's list.`);
    return gzipSync(JSON.stringify(both.map(({ e, n, m, shape }) => [r1(e), r1(n), r1(m), shape])));
  }))).map(([e, n, m, shape]) => ({ e, n, m, shape }));
  const spots = eyes.map((c) => toGrid(...c));
  for (const t of all) t.far = spots.reduce((d, q) => Math.min(d, Math.hypot(q[0] - t.e, q[1] - t.n)), spots.length ? Infinity : 0);
  let by = 60;
  while (by > 0.05 && all.reduce((s, t) => s + shareAt(t.far, by), 0) > most) by *= 0.95;
  return all.filter((t) => roll(t.e, t.n) < shareAt(t.far, by)).map(({ e, n, m, shape }) => { const [lon, lat] = fromGrid(e, n); return { lat, lon, tall: m, shape, scanned: true }; });
}
