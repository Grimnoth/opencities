// Berlin, from the open data of its survey office (Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen), under the Datenlizenz Deutschland Zero 2.0.
// Its files hold 3D buildings with their roofs, a laser scan of November and December 2025, an aerial photo of August 2025 in which nothing leans, and the city's list of trees.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { colorOf, topsOf } from "./bavaria.mjs";
import { area, boxOf, fromMercator, inside, simplify } from "./geo.mjs";
import { cut } from "./mansard.mjs";
import { munichRoofs, planeOf } from "./munich.mjs";
import { cacheDir, getBytes, getJson } from "./net.mjs";
import { shapeOf } from "./plants.mjs";
import { filesIn } from "./poland.mjs";
import { gk23 } from "./turku.mjs";

/** The inner city, from the Zoo to the Oberbaum Bridge, as [south, west, north, east]. */
export const BERLIN = [52.46, 13.3, 52.57, 13.48];
/** The middle of what people come to see, where trees stand closest: the Brandenburg Gate, the Tiergarten, the Museum Island, Alexanderplatz, the Zoo, the Oberbaum Bridge, the Landwehr Canal, Viktoriapark and Friedrichshain's park. */
const EYES = [[52.5163, 13.3777], [52.5145, 13.3501], [52.5195, 13.399], [52.5215, 13.411], [52.5065, 13.336], [52.5019, 13.4457], [52.4965, 13.415], [52.488, 13.381], [52.5275, 13.432]];
const DATA = "https://gdi.berlin.de/data", SERVICES = "https://gdi.berlin.de/services", KM = 1000;
const OFFICE = { license: "Datenlizenz Deutschland Zero 2.0" }, NAME = "Geoportal Berlin";
export const LOD2 = { ...OFFICE, name: `${NAME}, 3D building models LoD2, edited by OpenCities`, url: `${DATA}/a_lod2/atom/`, used: "Heights of buildings, and the shapes of roofs, with their colors from the aerial photo" };
export const GROUND = { ...OFFICE, name: `${NAME}, terrain model DGM1 of 2025, edited by OpenCities`, url: `${DATA}/dgm1/atom/`, used: "Ground heights" };
export const SURFACE = { ...OFFICE, name: `${NAME}, surface model DOM1 of 2025, edited by OpenCities`, url: `${DATA}/dom/atom/`, used: "Heights of trees, bridges and raised railways, and corrections to the heights of buildings" };
export const TREES = { ...OFFICE, name: `${NAME}, Baumbestand Berlin, edited by OpenCities`, url: `${SERVICES}/wfs/baumbestand?request=GetCapabilities&service=WFS`, used: "Positions and kinds of the city's own trees" };

/** The office's grid is UTM zone 33 (EPSG:25833), in meters east and north. */
export const ZONE = 15;
export function toGrid(lat, lon) { const [e, n] = gk23(lat, lon - ZONE + 23); return [(e - 23_500_000) * 0.9996 + 500_000, n * 0.9996]; }
export const fromGrid = (east, north) => fromMercator(east - 500_000, north, ZONE, 0.9996);

/** What `make` returns, a Buffer, from disk if it was made before. */
async function kept(name, make) {
  const folder = join(cacheDir, "berlin"), file = join(folder, name);
  if (existsSync(file)) return readFileSync(file);
  const made = await make();
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, made);
  return made;
}
/** Does `work` for every item, a few at a time. */
async function each(items, many, work) { const left = [...items]; await Promise.all(Array.from({ length: many }, async () => { while (left.length) await work(left.shift()); })); }
/** The one file inside a zip of the office, or null where it has none, past the city's border. */
async function opened(path) {
  const zip = await getBytes(`${DATA}/${path}`, { timeout: 900_000 }).catch((e) => { if (/answered 404/.test(e.message)) return null; throw e; });
  return zip && filesIn(zip)[0].read();
}
/** The squares of 1 km that touch a box of [south, west, north, east], by their southwest corner in kilometers. */
export function squaresIn([s, w, n, e]) {
  const at = [[s, w], [s, e], [n, w], [n, e]].map(([a, b]) => toGrid(a, b)), [xs, ys] = [0, 1].map((k) => at.map((c) => Math.floor(c[k] / KM))), out = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x++) for (let y = Math.min(...ys); y <= Math.max(...ys); y++) out.push([x, y]);
  return out;
}

/** Lines of "east north height", one for each square meter of 2 by 2 km, as decimeters in rows from the southwest. 0 where nothing was measured. */
export function readGrid(bytes, x0, y0, side = 2 * KM) {
  const out = new Uint16Array(side * side), line = [0, 0, 0];
  let k = 0, v = 0, part = 0, digits = false, minus = false;
  const end = () => { if (digits) line[k++] = minus ? -v : v; v = 0; part = 0; digits = minus = false; };
  for (let i = 0; i <= bytes.length; i++) {
    const c = i < bytes.length ? bytes[i] : 10;
    if (c >= 48 && c <= 57) { digits = true; if (part) { v += (c - 48) * part; part /= 10; } else v = v * 10 + c - 48; } else if (c === 46) part = 0.1; else if (c === 45) minus = true; else {
      end();
      if (c === 10) { const x = Math.floor(line[0]) - x0, y = Math.floor(line[1]) - y0; if (k >= 3 && x >= 0 && y >= 0 && x < side && y < side && line[2] > 0) out[y * side + x] = Math.round(line[2] * 10); k = 0; }
    }
  }
  return out;
}
/** One layer inside a box: the height in meters above the sea at a spot on the grid, or null where there is none. */
async function heights(layer, box) {
  const tiles = new Map(), S = 2 * KM, wanted = new Set(squaresIn(box).map(([x, y]) => `${Math.floor(x / 2) * 2}_${Math.floor(y / 2) * 2}`));
  await each(wanted, 6, async (q) => {
    const [x, y] = q.split("_").map(Number), raw = gunzipSync(await kept(`${layer}-${q}.gz`, async () => { const bytes = await opened(layer === "surface" ? `dom/atom/DOM1_${q}.zip` : `dgm1/atom/DGM1_${q}.zip`); return gzipSync(bytes ? Buffer.from(readGrid(bytes, x * KM, y * KM).buffer) : Buffer.alloc(0)); }));
    if (raw.length) tiles.set((x / 2) * 1e4 + y / 2, new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)));
  });
  return (e, n) => { const x = Math.floor(e / S), y = Math.floor(n / S), v = tiles.get(x * 1e4 + y)?.[Math.floor(n - y * S) * S + Math.floor(e - x * S)]; return v ? v / 10 : null; };
}

/** One picture of the summer photo between two corners, [west, south, east, north] in degrees. Infrared ones hold infrared, red and green in that order. */
const picture = (kind, crs, box, size) => `${SERVICES}/wms/truedop_2025_sommer?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `truedop_2025_sommer_${kind}`, STYLES: "", CRS: crs, BBOX: box.join(","), WIDTH: size, HEIGHT: size, FORMAT: "image/jpeg" })}`;
export const BERLIN_PHOTO = {
  country: "de", area: BERLIN,
  at: ([w, s, e, n], size, { infrared } = {}) => picture(infrared ? "cir" : "rgb", "EPSG:4326", [s, w, n, e].map((v) => v.toFixed(8)), size),
  source: { ...OFFICE, name: `${NAME}, true orthophotos of August 2025, edited by OpenCities`, url: `${SERVICES}/wms/truedop_2025_sommer?request=GetCapabilities&service=WMS` },
};
/** A square of 1 km of it in pixels, `size` on a side, from the northwest. */
async function photoSquare(kind, [x, y], size) {
  const { data, info } = await sharp(await getBytes(picture(kind, "EPSG:25833", [x * KM, y * KM, (x + 1) * KM, (y + 1) * KM], size), { timeout: 120_000 })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== size || info.channels !== 3) throw new Error("Berlin's aerial photo came back in another form.");
  return data;
}

const trio = (text) => { const n = text.trim().split(/\s+/).map(Number), out = []; for (let i = 0; i + 2 < n.length; i += 3) out.push(n.slice(i, i + 3)); if (out.length > 1 && out[0].every((v, k) => v === out.at(-1)[k])) out.pop(); return out; };
const r2 = (v) => Math.round(v * 100) / 100;
/** A flat roof around a courtyard as one line, with a slit to the yard. `cut` counts in half meters. */
const slit = (ring, holes) => cut(ring.map(([x, y]) => [(x - ring[0][0]) * 2, (y - ring[0][1]) * 2]), holes.map((h) => h.map(([x, y]) => [(x - ring[0][0]) * 2, (y - ring[0][1]) * 2]))).map(([x, y]) => [r2(ring[0][0] + x / 2), r2(ring[0][1] + y / 2)]);
/** The buildings of one file, and each part of a building that has several: outline and roof planes, in meters on the grid and above the ground. A height that the office only supposed (its source 3000), such as a bridge's, is left out. */
export function readHouses(text) {
  const out = [];
  for (const [whole] of text.matchAll(/<bldg:Building [\s\S]*?<\/bldg:Building>/g)) for (const b of whole.match(/<bldg:BuildingPart [\s\S]*?<\/bldg:BuildingPart>/g) ?? [whole]) {
    if (/name="DatenquelleDachhoehe">\s*<gen:value>3000/.test(b)) continue;
    const list = b.match(/<bldg:GroundSurface[ >][\s\S]*?<gml:exterior>\s*<gml:LinearRing[^>]*>\s*<gml:posList[^>]*>([^<]+)</)?.[1];
    if (!list) continue;
    const floor = trio(list), ground = Math.min(...floor.map((c) => c[2])), planes = [];
    for (const [r] of b.matchAll(/<bldg:RoofSurface[ >][\s\S]*?<\/bldg:RoofSurface>/g)) for (const [p] of r.matchAll(/<gml:Polygon[ >][\s\S]*?<\/gml:Polygon>/g)) {
      const [outer, ...holes] = [...p.matchAll(/<gml:posList[^>]*>([^<]+)</g)].map(([, l]) => trio(l).map(([x, y, z]) => [x, y, z - ground]));
      if (!(outer?.length > 2)) continue;
      const { holes: yards, ...plane } = planeOf(outer, holes.filter((h) => h.length > 2));
      if (plane.size >= 0.05) planes.push(yards ? { ...plane, ring: slit(plane.ring, yards) } : plane);
    }
    const m = Math.max(...planes.map((p) => p.hi));
    if (planes.length && floor.length > 2 && m >= 1.8 && m <= 380) out.push({ id: b.match(/gml:id="([^"]+)"/)[1], m: r2(m), ring: floor.map(([x, y]) => [r2(x), r2(y)]), planes });
  }
  return out;
}

/** A building with each roof plane where the laser saw it. The scan is newer than some of the 3D models, and a few of those are off by whole floors: one hotel of 18 floors stands 95 m tall in them and 62 m in the scan. `over` gives the height above the ground at a spot. A plane moves when most of it is more than `most` meters away. Returns null for a building that is gone. */
export function trued(house, over, most = 3) {
  // How far off the plane is at each square meter of it. The middle one of those counts, so a chimney or a crane doesn't.
  const off = (p) => {
    const [a, b, c, d] = boxOf(p.ring), turn = (p.faces * Math.PI) / 180, up = ([x, y]) => -x * Math.sin(turn) - y * Math.cos(turn), ends = p.ring.map(up), low = Math.min(...ends), slope = (p.hi - p.lo) / (Math.max(...ends) - low || 1), seen = [];
    for (let x = Math.floor(a) + 0.5; x < c; x++) for (let y = Math.floor(b) + 0.5; y < d; y++) if (inside([x, y], p.ring)) { const z = over(x, y); if (z !== null) seen.push([z - p.lo - (up([x, y]) - low) * slope, z]); }
    return seen.length < 12 ? null : seen.sort((p, q) => p[0] - q[0])[seen.length >> 1];
  };
  let moved = false;
  const planes = house.planes.map((p) => { const [by, z] = off(p) ?? [0]; if (Math.abs(by) <= most) return p; moved = true; return z < 1.5 ? { ...p, hi: 0 } : { ...p, lo: r2(Math.max(0, p.lo + by)), hi: r2(p.hi + by) }; });
  if (!moved) return house;
  const left = planes.filter((p) => p.hi >= 1.8);
  return left.length ? { ...house, planes: left, m: r2(Math.max(...left.map((p) => p.hi))) } : null;
}

/** An outline without the corners that stand out less than `off` meters, such as a pilaster or a doorway. The 3D models have so many of them that a third of the map's graphics memory went into them. */
export function plainer(ring, off = 0.6) {
  if (ring.length < 5) return ring;
  // From the corner that is farthest from the first one, there and back.
  const far = ring.reduce((k, p, i) => (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[k][0] - ring[0][0], ring[k][1] - ring[0][1]) ? i : k), 0);
  const out = [...simplify(ring.slice(0, far + 1), off).slice(0, -1), ...simplify([...ring.slice(far), ring[0]], off).slice(0, -1)];
  return out.length > 2 ? out : ring;
}

/** Every measured building in a box, each with the color of its roof in the aerial photo. */
export async function berlinHouses(box, say = () => {}) {
  const squares = squaresIn(box), out = [], P = 2000, [ground, top] = await Promise.all([heights("ground", box), heights("surface", box)]);
  const over = (e, n) => { const g = ground(e, n), t = top(e, n); return g === null || t === null ? null : Math.max(0, t - g); };
  say(`Reading the roofs that Berlin's survey office measured, ${squares.length} files...`);
  await each(squares, 3, async (q) => {
    const b = await kept(`houses-${q.join("_")}.json.gz`, async () => {
      const bytes = await opened(`a_lod2/atom/LoD2_${q.join("_")}.zip`), houses = bytes ? readHouses(bytes.toString("utf8")) : [], open = new Map();
      // A house can reach into the next square.
      for (const h of houses) { const [a, c, d, e] = boxOf(h.ring).map((v) => Math.floor(v / KM)); for (const x of new Set([a, d])) for (const y of new Set([c, e])) if (!open.has(`${x},${y}`)) open.set(`${x},${y}`, await photoSquare("rgb", [x, y], P)); }
      const at = (e, n) => { const x = Math.floor(e / KM), y = Math.floor(n / KM), t = open.get(`${x},${y}`); if (!t) return null; const k = (Math.min(P - 1, Math.floor((1 - (n / KM - y)) * P)) * P + Math.min(P - 1, Math.floor((e / KM - x) * P))) * 3; return [t[k], t[k + 1], t[k + 2]]; };
      for (const h of houses) h.color = colorOf(h.ring, at);
      return gzipSync(JSON.stringify(houses));
    });
    for (const h of JSON.parse(gunzipSync(await kept(`trued-${q.join("_")}.json.gz`, () => gzipSync(JSON.stringify(JSON.parse(gunzipSync(b)).map((h) => trued(h, over)).filter(Boolean))))))) out.push({ ...h, ring: plainer(h.ring), planes: h.planes.map((p) => ({ ...p, ring: plainer(p.ring) })) });
  });
  return out;
}

/** The outline of a building on the map, also of one that is made of several lines. */
const outlineOf = (b) => b.geometry ?? b.members?.filter((m) => m.role === "outer").sort((p, q) => (q.geometry?.length ?? 0) - (p.geometry?.length ?? 0))[0]?.geometry ?? [];
/** The height above the ground that the laser saw on an outline from the map: the middle one, or another `share` from the lowest. Null where it saw little of it. */
function heightOn(line, over, share = 0.5) {
  const ring = (line ?? []).filter(Boolean).map((p) => toGrid(p.lat, p.lon)), [a, b, c, d] = ring.length > 3 ? boxOf(ring) : [0, 0, 0, 0], seen = [];
  for (let x = Math.floor(a) + 0.5; x < c; x++) for (let y = Math.floor(b) + 0.5; y < d; y++) if (inside([x, y], ring)) { const z = over(x, y); if (z !== null) seen.push(z); }
  return seen.length < 30 ? null : seen.sort((p, q) => p - q)[Math.floor(seen.length * share)];
}
/** The map gives many sections only their number of floors, and those of old houses, shops and offices are higher than a guess. A section without a height gets the one that the laser saw: on most of a flat roof, and near the top of a sloped one. So does anything whose height on the map is 4 m or more below the middle of its roof, and the round roof of a hall. */
export function tallSections(all, over) {
  for (const b of all) {
    const t = b.tags ?? {}, geometry = outlineOf(b), said = parseFloat(t.height);
    // The round roof of a train hall, from its eaves to its top.
    if (!t.height && t["roof:shape"] === "round") {
      const top = heightOn(geometry, over, 0.9), eaves = heightOn(geometry, over, 0.06);
      if (top > 12 && top - eaves > 3) { t.height = top.toFixed(1); t["roof:height"] = (top - eaves).toFixed(1); t["roof:shape"] = "mansard"; delete t["building:min_level"]; }
      continue;
    }
    if (t.min_height || t["building:min_level"] || /^(roof|no|bridge|viaduct|carport|greenhouse)$/.test(t.building ?? t["building:part"] ?? "")) continue;
    const z = heightOn(geometry, over);
    if (z === null || z < 3) continue;
    if (said > 0 ? z > said + 4 : t["building:part"]) t.height = (/^(|flat|many)$/.test(t["roof:shape"] ?? "") ? z : Math.max(z, heightOn(geometry, over, 0.9))).toFixed(1);
  }
}
/** A height on the map that nothing in the newer scan reaches, by more than 8 m, is a mistake. Spires and masts are too thin for a scan, so only outlines of 100 square meters count, and churches and towers keep what the map says. Returns how many it took out. */
export function tooTall(all, over) {
  let n = 0;
  for (const { tags: t = {}, geometry } of all) {
    const said = parseFloat(t.height);
    if (!(said > 12) || /church|cathedral|chapel|tower|mosque|spire/.test(`${t.building} ${t["building:part"]} ${t.man_made} ${t.amenity} ${t["roof:shape"]}`) || /pyramidal|cone|dome|onion/.test(t["roof:shape"])) continue;
    const ring = (geometry ?? []).filter(Boolean).map((p) => toGrid(p.lat, p.lon));
    if (ring.length < 4 || Math.abs(area(ring)) * 4 < 100) continue;
    const top = heightOn(geometry, over, 0.97);
    if (top === null || top < 3 || said <= top + 8) continue;
    t.height = top.toFixed(1); n++;
    if (parseFloat(t.min_height) >= top) delete t.min_height;
  }
  return n;
}
/** A building that has no height in the survey or on the map, and stands high enough in the newer scan, gets the scan's. Returns how many did. */
export function scanned(buildings, over) {
  let n = 0;
  for (const b of buildings) {
    const t = b.tags ?? {};
    if (t.height || t.min_height || t["building:min_level"] || /^(roof|carport|bridge|houseboat|greenhouse|no)$/.test(t.building)) continue;
    const z = heightOn(outlineOf(b), over);
    if (z !== null && z >= 2.5) { t.height = z.toFixed(1); n++; }
  }
  return n;
}
/** Takes away the bright blue that the map gives some large glass roofs, when that roof is gray in the aerial photo. `houses` have the colors of the photo. */
export function repainted(all, houses) {
  const rgb = (c) => (/^#[0-9a-f]{6}$/i.test(c ?? "") ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : null), CELL = 50, strong = (c) => Math.max(...c) - Math.min(...c), grid = new Map();
  for (const h of houses) { if (!rgb(h.color)) continue; const [a, b, c, d] = boxOf(h.ring).map((v) => Math.floor(v / CELL)); for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) { const k = i * 1e6 + j; (grid.get(k) ?? grid.set(k, []).get(k)).push(h); } }
  let n = 0;
  for (const b of all) {
    const t = b.tags ?? {}, said = rgb(t["roof:colour"]), line = outlineOf(b).filter(Boolean).map((p) => toGrid(p.lat, p.lon));
    if (!said || said[2] < Math.max(said[0], said[1]) + 30 || line.length < 4) continue;
    const box = boxOf(line), at = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], seen = rgb((grid.get(Math.floor(at[0] / CELL) * 1e6 + Math.floor(at[1] / CELL)) ?? []).find((h) => inside(at, h.ring))?.color);
    if (seen && strong(seen) < 40) { delete t["roof:colour"]; n++; }
  }
  return n;
}
/** The brick arches of the city railway are buildings on the map, with a height that someone rounded up. The tracks lie on them, so they end just below. Returns their map ids. */
export function arches(buildings, over, BED = 0.8) {
  const out = [];
  for (const b of buildings) {
    const t = b.tags ?? {};
    if (!/^(viaduct|bridge)$/.test(t.building)) continue;
    const z = heightOn(outlineOf(b), over);
    // Under the roof of a station the laser saw that roof.
    if (z === null || z > 14 || z < 3) continue;
    delete t.min_height; delete t["building:min_level"]; delete t["roof:shape"]; delete t["roof:height"];
    t.height = (z - BED).toFixed(1); t["building:material"] ??= "brick";
    out.push(b.type[0] + b.id);
  }
  return out;
}
/** The roofs of Berlin's buildings, with the heights of tall sections and railway arches that the map draws itself. */
export async function berlinRoofs(buildings, box, more) {
  const [ground, top] = await Promise.all([heights("ground", box), heights("surface", box)]), over = (e, n) => { const g = ground(e, n), t = top(e, n); return g === null || t === null ? null : t - g; };
  tallSections([...buildings, ...(more.drawn ?? [])], over);
  const wrong = tooTall([...buildings, ...(more.drawn ?? [])], over);
  more.say?.(`${wrong} heights on the map are above anything in Berlin's laser scan, so the scan's are used.`);
  const faded = repainted([...buildings, ...(more.drawn ?? [])], await berlinHouses(box));
  more.say?.(`${faded} blue roofs on the map are gray in the aerial photo, so the photo's colors are used.`);
  const roofs = await munichRoofs(buildings, box, { ...more, plain: arches(buildings, over), houses: berlinHouses, zone: ZONE }), late = scanned(buildings, over);
  more.say?.(`${late} more buildings get their height from the laser scan.`);
  return { ...roofs, added: roofs.added + late };
}

/** The valley of the Spree lies within a few meters, so it is drawn as one even level, and the quays and streets stay sharp. Prenzlauer Berg, the Kreuzberg and the hills in the parks rise from there. */
export const LEVEL = 35;
/** A measured height as the map draws it: low ground on the even level, and higher ground as it is, with a short slope between them. */
export const drawn = (z) => (z < 38.5 ? LEVEL : z < 41 ? LEVEL + (z - 38.5) * ((41 - LEVEL) / 2.5) : z);
/** The bare ground of a box, in meters above the sea, as the map draws it. */
export async function berlinGround(box, say = () => {}) {
  say("Reading bare ground from Berlin's laser scan...");
  const at = await heights("ground", box);
  return (lat, lon) => { const z = at(...toGrid(lat, lon)); return z === null ? undefined : drawn(z); };
}
/** How high a deck is drawn whose top the laser saw at `top`, over ground at `under`. Over a river or an underpass that ground is lower than the streets, which the map draws on one level, so there the deck stands over the streets around it, from the list `around`. */
export function deckOver(top, under, around = []) {
  if (drawn(under) > LEVEL) return drawn(under) + top - under;
  const streets = around.filter((z) => z !== null && drawn(z) === LEVEL).sort((a, b) => a - b);
  return LEVEL + top - Math.max(under, streets[Math.floor(streets.length * 0.75)] ?? under);
}
/** How high raised roads and railways stand, for `bridges` in the city's file. A line on the map can be a meter or two beside its bridge, so the higher half of what is around it counts. */
export async function berlinDecks(box, say = () => {}) {
  say("Reading the heights of bridges from Berlin's laser scan...");
  const [ground, top] = await Promise.all([heights("ground", box), heights("surface", box)]);
  return Object.assign((lat, lon, expected) => {
    const [e, n] = toGrid(lat, lon), under = ground(e, n), seen = [], around = [];
    if (under === null) return null;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const z = top(e + i, n + j); if (z !== null) seen.push(z); }
    if (seen.length < 12) return null;
    const z = seen.sort((a, b) => a - b)[Math.floor(seen.length * 0.6)];
    // Nothing stands there, or a building does.
    if ((z - under < 2 && expected - drawn(under) > 4) || z - under > 20) return null;
    // Far enough to reach both banks of the Spree.
    for (let i = -240; i <= 240; i += 40) for (let j = -240; j <= 240; j += 40) around.push(ground(e + i, n + j));
    return deckOver(z, under, around);
  }, { doubt: true });
}

/** One tree of the city's list, on the grid. */
export const readTree = ({ properties: p, geometry }) => { const at = geometry?.coordinates; return at ? { e: r2(at[0]), n: r2(at[1]), said: Number(p?.baumhoehe) || 0, shape: shapeOf(p?.art_bot ?? p?.gattung) } : null; };
/** Every tree that the city looks after inside a box, along its streets and in its parks. */
async function listed(box) {
  const at = [[box[0], box[1]], [box[0], box[3]], [box[2], box[1]], [box[2], box[3]]].map(([a, b]) => toGrid(a, b)), [w, s, e, n] = boxOf(at).map(Math.round), out = [], PAGE = 20_000;
  for (const kind of ["strassenbaeume", "anlagenbaeume"]) for (let from = 0; ; from += PAGE) {
    const { features } = await getJson(`${SERVICES}/wfs/baumbestand?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: `baumbestand:${kind}`, PROPERTYNAME: "geom,art_bot,gattung,baumhoehe", SORTBY: "gisid", BBOX: `${w},${s},${e},${n},urn:ogc:def:crs:EPSG::25833`, COUNT: PAGE, STARTINDEX: from, OUTPUTFORMAT: "application/json" })}`, { timeout: 300_000 });
    for (const f of features) { const t = readTree(f); if (t) out.push(t); }
    if (features.length < PAGE) break;
  }
  return out;
}
/** A list of things on the grid that finds what is within some meters of a spot. */
function near(list, CELL = 8) {
  const map = new Map(), key = (i, j) => i * 1e7 + j;
  for (const t of list) { const k = key(Math.floor(t.e / CELL), Math.floor(t.n / CELL)); (map.get(k) ?? map.set(k, []).get(k)).push(t); }
  return (e, n, far) => { const got = []; for (let i = Math.floor((e - far) / CELL); i <= Math.floor((e + far) / CELL); i++) for (let j = Math.floor((n - far) / CELL); j <= Math.floor((n + far) / CELL); j++) for (const t of map.get(key(i, j)) ?? []) if (Math.hypot(t.e - e, t.n - n) <= far) got.push(t); return got; };
}
/** The treetops of the laser scan and the city's list as one: a listed tree keeps its spot and kind and takes the measured height, and a treetop stays only where no listed tree stands under its crown. A listed tree that the scan doesn't see is young, or gone. */
export function joined(tops, list, scan) {
  const out = [];
  for (const t of list) {
    const top = scan(t.e, t.n);
    if (top < 2 && t.said > 9) continue;
    // Far above what the city wrote down, the scan saw a wall, a crane or a mast beside the tree.
    const m = t.said > 0 && top > t.said * 1.5 + 5 ? t.said : top;
    out.push({ e: t.e, n: t.n, m: m >= 3 ? Math.min(35, m) : Math.min(6, Math.max(4, t.said)), shape: t.shape });
  }
  const close = near(out);
  for (const [e, n, m] of tops) if (!close(e, n, 2.5 + m * 0.17).length) out.push({ e, n, m: Math.min(35, m), shape: 0 });
  return out;
}
/** The same number from 0 to 1 every time for one spot. */
const roll = (x, y) => { const v = Math.sin((x % 9973) * 12.9898 + (y % 9967) * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Trees of the city's list and of its laser scan, `most` in all: every one near what people come to see, and fewer farther away. */
export async function berlinTrees(box, say = () => {}, most = 110_000) {
  const { leaves } = await import("./canopy.mjs");
  const all = JSON.parse(gunzipSync(await kept(`trees-${box.map((v) => v.toFixed(4)).join("_")}.json.gz`, async () => {
    say("Reading trees from Berlin's own list and laser scan...");
    const [ground, top, houses, list] = await Promise.all([heights("ground", box), heights("surface", box), berlinHouses(box), listed(box)]), tops = [], CELL = 100, grid = new Map(), EDGE = 6, W = KM + 2 * EDGE;
    for (const { ring } of houses) { const [a, c, d, e] = boxOf(ring).map((v) => Math.floor(v / CELL)); for (let i = a; i <= d; i++) for (let j = c; j <= e; j++) { const k = i * 1e6 + j; (grid.get(k) ?? grid.set(k, []).get(k)).push(ring); } }
    await each(squaresIn(box), 3, async ([x, y]) => {
      const e0 = x * KM - EDGE, n0 = y * KM - EDGE, up = new Float32Array(W * W), leaf = leaves(await photoSquare("cir", [x, y], KM), KM), seen = new Set();
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const g = ground(e0 + i + 0.5, n0 + j + 0.5), t = top(e0 + i + 0.5, n0 + j + 0.5); if (g !== null && t !== null) up[j * W + i] = Math.max(0, t - g); }
      for (let i = Math.floor(e0 / CELL); i <= Math.floor((e0 + W) / CELL); i++) for (let j = Math.floor(n0 / CELL); j <= Math.floor((n0 + W) / CELL); j++) for (const r of grid.get(i * 1e6 + j) ?? []) seen.add(r);
      for (const ring of seen) {
        const [a, b, c, d] = boxOf(ring).map(Math.floor);
        for (let j = Math.max(0, b - 1 - n0); j <= Math.min(W - 1, d + 1 - n0); j++) for (let i = Math.max(0, a - 1 - e0); i <= Math.min(W - 1, c + 1 - e0); i++) if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => inside([e0 + i + 0.5 + p, n0 + j + 0.5 + q], ring))) up[j * W + i] = 0;
      }
      const green = (i, j) => leaf[Math.min(KM - 1, Math.max(0, KM - 1 - (j - EDGE))) * KM + Math.min(KM - 1, Math.max(0, i - EDGE))] === 1;
      for (const [i, j, m] of topsOf(up, W, W, green)) if (i >= EDGE && j >= EDGE && i < KM + EDGE && j < KM + EDGE) tops.push([e0 + i + 0.5, n0 + j + 0.5, r2(m)]);
    });
    const scan = (e, n) => { let m = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const g = ground(e + i, n + j), t = top(e + i, n + j); if (g !== null && t !== null && t - g > m) m = t - g; } return m; };
    const both = joined(tops, list, scan);
    say(`${list.length} trees are in the city's list, and the laser scan adds ${both.length - list.length} or more.`);
    return gzipSync(JSON.stringify(both.map(({ e, n, m, shape }) => [r2(e), r2(n), Math.round(m * 10) / 10, shape])));
  }))).map(([e, n, m, shape]) => ({ e, n, m, shape }));
  const eyes = EYES.map(([lat, lon]) => toGrid(lat, lon));
  for (const t of all) t.far = eyes.reduce((d, q) => Math.min(d, Math.hypot(q[0] - t.e, q[1] - t.n)), Infinity);
  const share = (t, by) => Math.min(1, by / (1 + (t.far / 900) ** 2));
  let by = 60;
  while (by > 0.05 && all.reduce((s, t) => s + share(t, by), 0) > most) by *= 0.95;
  return all.filter((t) => roll(t.e, t.n) < share(t, by)).map(({ e, n, m, shape }) => { const [lon, lat] = fromGrid(e, n); return { lat, lon, tall: m, shape, scanned: true }; });
}
