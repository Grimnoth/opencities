import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { area, boxOf, fromMercator, insideOf, METERS, middle } from "../geo.mjs";
import { cacheDir, getBytes } from "../net.mjs";
import { fieldsFrom } from "../greenery.mjs";
import { filesIn } from "../poland.mjs";
import { fitRoofs, linesOf } from "../prague.mjs";
import { unmapped } from "../rio.mjs";
import { around, groundAt, lowered, treesIn } from "../scotland.mjs";

// Terrassa lies on a plain that climbs toward the hills of Sant Llorenç del Munt, and the Vallparadís stream cuts a valley through its middle.
// The Catalan institute's scan of the whole region measures its ground, roofs and trees. Its map service draws heights as colors, and takes a color scale from whoever asks, so every color here stands for one step of height.
// The idea of reading heights that way is from dirk1978's Barcelona (#1204), whose sharper scan of 2022 stops before Terrassa. This one has a layer with buildings and no plants, so no crown is taken for a roof.
const ICGC = { name: "Institut Cartogràfic i Geològic de Catalunya (ICGC), laser scan of 2021 to 2023, edited by OpenCities", license: "CC BY 4.0", url: "https://www.icgc.cat/en/Geoinformation-and-Maps/Data-and-products/Elevations/Territorial-elevations/Elevation-models" };
const CADASTRE = { name: "Dirección General del Catastro, INSPIRE buildings, 2026, edited by OpenCities", license: "Free to use with credit", url: "https://www.catastro.hacienda.gob.es/webinspire/index.html", used: "Outlines of houses that OpenStreetMap doesn't have, and floors of those newer than the laser scan" };
const SERVER = "https://geoserveis.icgc.cat/servei/catalunya/elevacions-territorial/wms", TILE = 1000, STEPS = 1700, EMPTY = -32768, SCAN = "catalunya-lidar-1m-2021-2023";
/** `low` and `step` are in decimeters. */
const LAYERS = {
  ground: { name: `model-elevacions-terreny-${SCAN}`, low: 1000, step: 2 },
  top: { name: `model-elevacions-terreny-edificis-${SCAN}`, low: 1000, step: 2 },
  // Drawn by hand from photos, with a height every 5 m, so no roof is in it.
  hand: { name: "model-elevacions-terreny-catalunya-topografic-5m-2009-2018", low: 1000, step: 2 },
  plants: { name: `model-alcaries-vegetacio-${SCAN}`, low: 4, step: 1 },
};
const scaleOf = (name, low, step) => `<StyledLayerDescriptor version="1.0.0"><NamedLayer><Name>${name}</Name><UserStyle><FeatureTypeStyle><Rule><RasterSymbolizer><ColorMap>${Array.from({ length: STEPS + 1 }, (_, i) => `<ColorMapEntry color="#${(i + 1).toString(16).padStart(6, "0")}" quantity="${((low + i * step) / 10).toFixed(1)}"/>`).join("")}</ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`;
/** A whole PNG picture ends with its IEND mark, so one that was cut off is asked for again. */
const isWhole = (b) => b.length > 20 && b.readUInt32BE(0) === 0x89504e47 && b.subarray(-8, -4).toString("latin1") === "IEND";

/** Heights in decimeters above the sea on a square meter grid around a center, row by row from the northwest. Kept on disk. */
async function heights(layer, center, half) {
  const n = half * 2, file = join(cacheDir, `terrassa-${createHash("sha256").update(JSON.stringify([LAYERS[layer], center, half])).digest("hex").slice(0, 20)}.bin`);
  if (existsSync(file)) { const b = readFileSync(file); return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  const { name, low, step } = LAYERS[layer], up = new Int16Array(n * n).fill(EMPTY), kx = METERS * Math.cos((center[0] * Math.PI) / 180), jobs = [];
  for (let r = 0; r < n; r += TILE) for (let c = 0; c < n; c += TILE) jobs.push([r, c]);
  const read = async ([r, c]) => {
    const w = Math.min(TILE, n - c), h = Math.min(TILE, n - r), box = [center[1] + (c - half) / kx, center[0] + (half - r - h) / METERS, center[1] + (c + w - half) / kx, center[0] + (half - r) / METERS];
    // A hill higher than the scale is asked for again, with a scale that starts where the last one ended.
    for (let from = low, more = true; more; from += STEPS * step) {
      more = false;
      const body = new URLSearchParams({ SERVICE: "WMS", VERSION: "1.1.1", REQUEST: "GetMap", LAYERS: name, STYLES: "", SRS: "EPSG:4326", BBOX: box.map((v) => v.toFixed(8)).join(","), WIDTH: String(w), HEIGHT: String(h), FORMAT: "image/png", SLD_BODY: scaleOf(name, from, step) }).toString();
      const { data, info } = await sharp(await getBytes(SERVER, { body, whole: isWhole, timeout: 90_000 })).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (info.width !== w || info.height !== h) throw new Error("Catalonia's laser scan came back in another form.");
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, k = (r + y) * n + c + x, color = (data[i] << 16) + (data[i + 1] << 8) + data[i + 2];
        if (from !== low && up[k] !== 32767) continue;
        if (data[i + 3] < 128 || color < 1 || color > STEPS + 1) { up[k] = EMPTY; continue; }
        if (color === STEPS + 1) { up[k] = 32767; more = from + STEPS * step < 13000; } else up[k] = from + (color - 1) * step + (step >> 1);
      }
    }
  };
  // Three at a time, to be polite.
  await Promise.all([0, 1, 2].map(async () => { for (let job; (job = jobs.shift()); ) await read(job); }));
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(up.buffer));
  return { up, n, half };
}
/** The last grids, because the ground, the roofs and the trees share them. */
const kept = new Map();
const once = (layer, center, half) => { const key = `${layer} ${center} ${half}`; if (!kept.has(key)) kept.set(key, heights(layer, center, half)); return kept.get(key); };
/** The station and the square of Terrassa Est stand on a deck over the tracks. The laser has no ground there, and the institute filled the gap from the trench, so the station stood in it and closed the way for the trains. Its corners, and the height of the street beside its east and west end in decimeters. The layer of buildings lacks the station too, so its height is from the one that holds everything the laser met: the roof is flat, 6 m over the street. */
const DECK = { station: 152038629, tall: "6", ring: [[41.5673744, 2.0392775], [41.5673349, 2.0396966], [41.5675685, 2.0397398], [41.5676080, 2.0393208]], east: 3023, west: 3040 };
/** The bare ground, put right under large buildings. The scan took the wide, low roofs of many factories for ground, such as all of the Vapor Aymerich, which made hills of them and left the buildings flat. Under an outline of the Cadastre, ground that stands more than 2.5 m over the hand-drawn one is replaced by that. */
async function bare(center, half) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180), dy = half / METERS, dx = half / kx;
  const [scan, hand, houses] = await Promise.all([once("ground", center, half), once("hand", center, half), cadastre([center[0] - dy, center[1] - dx, center[0] + dy, center[1] + dx])]);
  const { n } = scan, up = scan.up.slice(), EDGE = 3;
  for (const { ring } of houses) {
    const own = ring.map(([lon, lat]) => [(lon - center[1]) * kx + half, half - (lat - center[0]) * METERS]), [x0, y0, x1, y1] = boxOf(own);
    if (Math.abs(area(own)) * 4 < 300) continue;
    const on = insideOf(own), near = (x, y) => on([x, y]) || [[EDGE, 0], [-EDGE, 0], [0, EDGE], [0, -EDGE]].some(([i, j]) => on([x + i, y + j]));
    const under = [];
    let high = 0;
    for (let r = Math.max(0, Math.floor(y0) - EDGE); r <= Math.min(n - 1, y1 + EDGE); r++) for (let c = Math.max(0, Math.floor(x0) - EDGE); c <= Math.min(n - 1, x1 + EDGE); c++) {
      const k = r * n + c;
      if (hand.up[k] === EMPTY || scan.up[k] === EMPTY || !near(c + 0.5, r + 0.5)) continue;
      under.push(k);
      if (scan.up[k] - hand.up[k] > 25) high++;
    }
    // Where a good part of a building is wrong, the rest of its roof was taken for ground too.
    const least = high > under.length * 0.25 ? 3 : 25;
    for (const k of under) if (scan.up[k] - hand.up[k] > least) up[k] = hand.up[k];
  }
  const deck = DECK.ring.map(([lat, lon]) => [(lon - center[1]) * kx + half, half - (lat - center[0]) * METERS]), on = insideOf(deck), [w, t, e, b] = boxOf(deck);
  for (let r = Math.max(0, Math.floor(t)); r <= Math.min(n - 1, b); r++) for (let c = Math.max(0, Math.floor(w)); c <= Math.min(n - 1, e); c++) if (on([c + 0.5, r + 0.5])) { const k = r * n + c; up[k] = Math.max(up[k], Math.round(DECK.west + ((DECK.east - DECK.west) * (c + 0.5 - w)) / (e - w))); }
  return { up, n, half };
}
const leveled = new Map();
const bareOnce = (center, half) => { const key = `${center} ${half}`; if (!leveled.has(key)) leveled.set(key, bare(center, half)); return leveled.get(key); };
/** What stands above the ground, without plants, in decimeters. Landmark scripts read it too. */
export async function above(center, half) {
  const [ground, top] = await Promise.all([bareOnce(center, half), once("top", center, half)]), up = new Int16Array(top.up.length).fill(EMPTY);
  for (let k = 0; k < up.length; k++) if (top.up[k] !== EMPTY && ground.up[k] !== EMPTY) up[k] = Math.max(0, top.up[k] - ground.up[k]);
  return { up, n: top.n, half };
}

// OpenStreetMap draws only about half of what is built here. The Spanish Cadastre's own files, renewed twice a year, have the other houses and the newest streets. EUBUCCO's older copy of them lacked whole new blocks. Neighbors come along, because the map reaches into them.
const TOWNS = ["08279-TERRASSA", "08119-MATADEPERA", "08050-CASTELLAR DEL VALLES", "08183-RUBI", "08238-SANT QUIRZE DEL VALLES", "08290-ULLASTRELL", "08301-VILADECAVALLS"];
const SCANNED = 2021;
/** The middles of outlines of the Cadastre where the aerial photo of 2025 shows no building, such as rows of parked cars and school yards. */
const OPEN = [[41.547869, 2.026827], [41.546976, 2.026395], [41.552595, 2.014125], [41.552612, 2.014461], [41.581713, 2.015980], [41.581367, 2.015530], [41.536470, 2.034109], [41.536263, 2.030480], [41.552711, 2.014785], [41.552740, 2.014623], [41.552577, 2.014668], [41.536490, 2.032725], [41.553538, 2.032134], [41.536623, 2.034172], [41.536856, 2.032284], [41.550650, 2.025546], [41.536663, 2.034385], [41.550735, 2.032890], [41.536584, 2.033974]];
const isOpen = (ring) => { const [w, s, e, n] = boxOf(ring); return OPEN.some(([lat, lon]) => Math.hypot((s + n) / 2 - lat, (w + e) / 2 - lon) < 2e-5); };
/** A yard smaller than this many square meters is a shaft for light, which nobody sees from outside. */
const YARD = 30, sized = (ring) => { const [lon, lat] = ring[0], kx = METERS * Math.cos((lat * Math.PI) / 180) * 2; return Math.abs(area(ring.map(([x, y]) => [(x - lon) * kx, (y - lat) * METERS * 2]))); };
const isZip = (b) => b.length > 22 && b.readUInt32LE(0) === 0x04034b50 && b.lastIndexOf("PK\x05\x06") > 0;
const ringsOf = (text, side = "exterior") => [...text.matchAll(new RegExp(`<gml:${side}>[^]*?<gml:posList[^>]*>([^<]*)<`, "g"))].map(([, list]) => { const v = list.trim().split(/\s+/).map(Number), ring = []; for (let i = 0; i + 3 < v.length; i += 2) ring.push(fromMercator(v[i] - 500_000, v[i + 1], 3, 0.9996)); return ring; }).filter((r) => r.length > 2);

/** How much of an outline lies on the outlines in a list, from 0 to 1. `unmapped` looks at a few spots around the middle. In a building that bends around a yard those are all in the yard, so it was drawn twice. An outline's own yards don't count. */
export function shareOn(taken) {
  const CELL = 0.001, grid = new Map(), key = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`, across = 24;
  for (const ring of taken) { const b = boxOf(ring), on = insideOf(ring, 0.0001); for (let x = Math.floor(b[0] / CELL); x <= Math.floor(b[2] / CELL); x++) for (let y = Math.floor(b[1] / CELL); y <= Math.floor(b[3] / CELL); y++) { const k = `${x},${y}`; (grid.get(k) ?? grid.set(k, []).get(k)).push([b, on]); } }
  return (ring, yards = []) => {
    const [w, s, e, n] = boxOf(ring), own = insideOf(ring, 0.0001), free = yards.map((y) => insideOf(y, 0.0001)); let all = 0, on = 0;
    for (let i = 0.5; i < across; i++) for (let j = 0.5; j < across; j++) {
      const x = w + ((e - w) * i) / across, y = s + ((n - s) * j) / across; if (!own([x, y]) || free.some((f) => f([x, y]))) continue;
      all++; if ((grid.get(key(x, y)) ?? []).some(([b, f]) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && f([x, y]))) on++;
    }
    return all ? on / all : 0;
  };
}
/** The yards of a building that are open to the sky. Some got a roof that the Cadastre doesn't know of: the laser sees it stand where the map has no building, at least two thirds as tall as the building around it. A lower one, such as shops in the yard of a block, stays a yard, because it would be filled up to the top of the block. */
export function openYards({ ring, yards }, share, { up, n, half }, center) {
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  const cells = (outline) => {
    const own = outline.map(([lon, lat]) => [(lon - center[1]) * kx + half, half - (lat - center[0]) * METERS]), on = insideOf(own), [w, t, e, b] = boxOf(own), found = [];
    for (let r = Math.max(0, Math.floor(t)); r <= Math.min(n - 1, b); r++) for (let c = Math.max(0, Math.floor(w)); c <= Math.min(n - 1, e); c++) if (on([c + 0.5, r + 0.5])) found.push(r * n + c);
    return found;
  };
  const inner = yards.map(cells), free = new Set(inner.flat()), walls = yards.length ? cells(ring).filter((k) => !free.has(k) && up[k] !== EMPTY).map((k) => up[k]).sort((p, q) => p - q) : [];
  const least = Math.max(22, ((walls[walls.length >> 1] ?? 0) * 2) / 3);
  return yards.filter((yard, i) => inner[i].filter((k) => up[k] >= least).length <= inner[i].length * 0.8 || share(yard) >= 0.25);
}
/** Whether two lines cross or touch, other than at an end they share. */
const same = (p, q) => p[0] === q[0] && p[1] === q[1], turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const meet = (p, q, a, b) => !same(p, a) && !same(p, b) && !same(q, a) && !same(q, b) && turn(p, q, a) * turn(p, q, b) <= 0 && turn(a, b, p) * turn(a, b, q) <= 0;
/** One line around a building and its yards. It goes in to each yard and comes back the same way, because a house from a city's file has a single outline. The shortest way that meets no wall and no other yard goes first. */
export function aroundYards(ring, yards) {
  let line = area(ring) < 0 ? [...ring].reverse() : [...ring], left = yards.map((y) => (area(y) > 0 ? [...y].reverse() : y));
  while (left.length) {
    const walls = [line, ...left].flatMap((l) => l.map((p, i) => [p, l[(i + 1) % l.length]])), once = line.map((p) => line.filter((q) => same(p, q)).length === 1);
    const ways = left.flatMap((hole) => line.flatMap((p, i) => hole.map((q, j) => ({ hole, i, j, p, q, d: (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 })))).sort((a, b) => once[b.i] - once[a.i] || a.d - b.d);
    const { hole, i, j } = ways.find(({ p, q }) => !walls.some(([a, b]) => meet(p, q, a, b))) ?? ways[0];
    line = [...line.slice(0, i + 1), ...hole.slice(j), ...hole.slice(0, j + 1), ...line.slice(i)];
    left = left.filter((l) => l !== hole);
  }
  return line;
}

/** Every building of the Cadastre in a box that rises above the ground: the outline of each of its pieces, and its parts with their floors. Underground car parks, pools and ruins are left out. */
async function readCadastre([s, w, n, e], say) {
  say("Reading the Spanish Cadastre's buildings...");
  const out = [], yardsIn = (text, ring) => { const on = insideOf(ring, 0.0001); return ringsOf(text, "interior").filter((y) => sized(y) >= YARD && on(y[0])); };
  for (const town of TOWNS) {
    const files = filesIn(await getBytes(encodeURI(`https://www.catastro.hacienda.gob.es/INSPIRE/Buildings/08/${town}/A.ES.SDGC.BU.${town.slice(0, 5)}.zip`), { timeout: 180_000, whole: isZip }));
    const pieces = (end) => files.find((f) => f.name.endsWith(end)).read().toString("latin1").split("<gml:featureMember>").slice(1);
    const all = new Map();
    for (const text of pieces(".building.gml")) {
      const id = /<base:localId>([^<]+)/.exec(text)?.[1];
      if (!id || !text.includes("conditionOfConstruction>functional<")) continue;
      const rings = ringsOf(text).filter((r) => r.some(([x, y]) => x > w && x < e && y > s && y < n));
      if (rings.length) all.set(id, { rings, text, year: Number(/<bu-core2d:end>(\d{4})/.exec(text)?.[1]) || 0, parts: [] });
    }
    for (const text of pieces(".buildingpart.gml")) {
      const own = all.get(/<base:localId>([^<_]+)/.exec(text)?.[1]), floors = Number(/numberOfFloorsAboveGround>(\d+)/.exec(text)?.[1]) || 0;
      if (own && floors) for (const ring of ringsOf(text)) own.parts.push({ ring, floors, year: own.year, main: true, yards: yardsIn(text, ring) });
    }
    for (const { rings, text, year, parts } of all.values()) for (const ring of rings) {
      const on = insideOf(ring), mine = parts.filter((q) => on(middle(q.ring)) || on(q.ring[0]) || insideOf(q.ring)(middle(ring)));
      if (mine.length) out.push({ ring, year, main: true, yards: yardsIn(text, ring), parts: mine, floors: Math.max(...mine.map((q) => q.floors)) });
    }
  }
  say(`The Cadastre has ${out.length} buildings around Terrassa.`);
  return out;
}
const listed = new Map();
const cadastre = (box, say = () => {}) => { const key = box.map((v) => v.toFixed(4)).join(); if (!listed.has(key)) listed.set(key, readCadastre(box, say)); return listed.get(key); };

/** The bare ground, kept for the finer squares along the rieras. */
let bed;
async function ground(box, say = () => {}) {
  say("Reading bare ground from Catalonia's laser scan...");
  const { center, half } = around(box);
  return (bed = groundAt(await bareOnce(center, half), center));
}
/** The open stretches of the Riera del Palau and the Riera de les Arenes, from OpenStreetMap: a spot every 25 m as [latitude, longitude], one list for each stretch. They are dry most of the year, so they aren't drawn as water. */
const RIERAS = JSON.parse(readFileSync(new URL("./data/es-terrassa-rieras.json", import.meta.url), "utf8"));
/** The open stretches of the railways, from OpenStreetMap: the middle between both tracks, a spot every 20 m or so, and whether each end is the mouth of a tunnel. Most of them lie in a trench 5 to 8 m below the streets. */
const RAILWAYS = JSON.parse(readFileSync(new URL("./data/es-terrassa-railways.json", import.meta.url), "utf8")).map((q) => q.line);
/** Ground without buildings that shows the photo in full: the beds of the rieras, and country more than 40 m from any house. The style shows little of the photo elsewhere, because its shadows and cars hide the streets. */
async function open(box, say) {
  say("Finding the beds of the rieras and the open country...");
  const { center } = around(box), kx = METERS * Math.cos((center[0] * Math.PI) / 180), flat = ([lat, lon]) => [(lon - center[1]) * kx, (lat - center[0]) * METERS], spot = ([x, y]) => ({ lat: center[0] + y / METERS, lon: center[1] + x / kx }), up = (x, y) => { const q = spot([x, y]); return bed(q.lat, q.lon) ?? Infinity; };
  const rings = [];
  for (const line of RIERAS) {
    const at = line.map(flat), sides = at.map((p, i) => {
      const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, out = [(a[1] - b[1]) / long, (b[0] - a[0]) / long];
      const cut = Array.from({ length: 81 }, (_, k) => up(p[0] + out[0] * (k - 40), p[1] + out[1] * (k - 40))), low = Math.min(...cut.slice(32, 49));
      // The bed ends where the ground has climbed 1.5 m over its lowest spot.
      const reach = (way) => { let k = 0; while (k < 38 && (k < 4 || cut[40 + way * (k + 1)] < low + 1.5)) k++; return k; };
      return { p, out, left: reach(1), right: reach(-1) };
    });
    const even = (i, side) => sides.slice(Math.max(0, i - 1), i + 2).map((s) => s[side]).sort((a, b) => a - b).at(-2) ?? sides[i][side];
    // Four steps make one piece, because hundreds of small ones slow the opening down.
    for (let i = 0; i + 1 < sides.length; i += 4) { const run = sides.slice(i, i + 5).map((_, k) => i + k), edge = (side, way) => run.map((k) => { const { p, out } = sides[k], w = even(k, side) * way; return [p[0] + out[0] * w, p[1] + out[1] * w]; }); rings.push([...edge("left", 1), ...edge("right", -1).reverse()]); }
  }
  const half = Math.max((box[2] - box[0]) * METERS, (box[3] - box[1]) * kx) / 2, CELL = 10, FAR = 4, n = Math.ceil((half * 2) / CELL), near = new Uint8Array(n * n);
  for (const { ring } of await cadastre(box, say)) {
    const xy = ring.map(([lon, lat]) => flat([lat, lon])), [w, s, e, t] = boxOf(xy).map((v) => Math.floor((v + half) / CELL));
    for (let j = Math.max(0, s - FAR); j <= Math.min(n - 1, t + FAR); j++) for (let i = Math.max(0, w - FAR); i <= Math.min(n - 1, e + FAR); i++) near[j * n + i] = 1;
  }
  // `fieldsFrom` takes half meters.
  const country = fieldsFrom((x, y) => { const i = Math.floor((x / 2 + half) / CELL), j = Math.floor((y / 2 + half) / CELL); return i < 0 || j < 0 || i >= n || j >= n || near[j * n + i] ? -1 : 1; }, half, 15);
  rings.push(...country.map((r) => r.map(([x, y]) => [x / 2, y / 2])));
  return rings.map((r, i) => ({ type: "way", id: 9e12 + i, tags: { natural: "grassland" }, geometry: [...r, r[0]].map(spot) }));
}
/** Long bridges, from OpenStreetMap, that cross more than one trench or a motorway beside it. Each is its middle line from one end to the other. */
const VIADUCTS = JSON.parse(readFileSync(new URL("./data/es-terrassa-viaducts.json", import.meta.url), "utf8")).map((v) => v.line);
/** The roads that lead up to the steepest of them, from OpenStreetMap, about 180 m from each end. They lie on the measured ground, because heights 32 m apart miss their banks. */
const RAMPS = JSON.parse(readFileSync(new URL("./data/es-terrassa-ramps.json", import.meta.url), "utf8"));
/** A spot at least every 20 m along a line of [latitude, longitude]. */
const spotsOn = (l) => l.flatMap((q, i) => { const p = l[i - 1]; if (!p) return [q]; const n = Math.ceil(Math.hypot((q[0] - p[0]) * METERS, (q[1] - p[1]) * METERS * 0.75) / 20); return Array.from({ length: n }, (_, k) => [0, 1].map((c) => p[c] + ((q[c] - p[c]) * (k + 1)) / n)); });
/** How high a street crosses a riera or a railway in its trench, in meters above the sea. The institute takes bridges out of its scan, so a street runs straight from one bank to the other, and both of those are measured. Null anywhere else. */
async function bridges(box) {
  await ground(box);
  const { center } = around(box), kx = METERS * Math.cos((center[0] * Math.PI) / 180), WIDE = 60;
  const up = (x, y) => bed(center[0] + y / METERS, center[1] + x / kx) ?? Infinity;
  const spots = [...RIERAS, ...RAILWAYS].flatMap((l) => l.map(([lat, lon]) => [(lon - center[1]) * kx, (lat - center[0]) * METERS]).map((p, i, at) => { const a = at[Math.max(0, i - 1)], b = at[Math.min(at.length - 1, i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { p, along: [(b[0] - a[0]) / long, (b[1] - a[1]) / long] }; }));
  // Such a bridge runs evenly between the ground at its two ends. The scan often drops off right at an end, so the road is the highest ground just beyond it.
  const spans = VIADUCTS.map((l) => {
    const line = l.map(([lat, lon]) => [(lon - center[1]) * kx, (lat - center[0]) * METERS]), at = [0]; line.slice(1).forEach((q, i) => at.push(at[i] + Math.hypot(q[0] - line[i][0], q[1] - line[i][1])));
    const end = ([x, y], [px, py]) => { const long = Math.hypot(x - px, y - py) || 1, all = [2, 4, 6, 8, 10, 12].map((k) => up(x + ((x - px) / long) * k, y + ((y - py) / long) * k)).filter(Number.isFinite); return all.length ? Math.max(...all) : null; };
    return { line, at, ends: [end(line[0], line[1]), end(line.at(-1), line.at(-2))] };
  }).filter((s) => s.ends.every((z) => z !== null));
  const ramps = RAMPS.flatMap((l) => l.slice(1).map((q, i) => [l[i], q].flatMap(([lat, lon]) => [(lon - center[1]) * kx, (lat - center[0]) * METERS])));
  const spanned = (x, y) => {
    let best = { off: 5, up: null };
    for (const { line, at, ends } of spans) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], long = at[i] - at[i - 1] || 1, on = Math.max(0, Math.min(long, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / long)), off = Math.hypot(a[0] + ((b[0] - a[0]) * on) / long - x, a[1] + ((b[1] - a[1]) * on) / long - y); if (off < best.off) best = { off, up: ends[0] + ((ends[1] - ends[0]) * (at[i - 1] + on)) / at.at(-1) }; }
    return best.up;
  };
  return (lat, lon) => {
    const x = (lon - center[1]) * kx, y = (lat - center[0]) * METERS, span = spanned(x, y);
    if (span !== null) return span;
    if (ramps.some(([a, b, c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(a + (c - a) * t - x, b + (d - b) * t - y) < 4; })) { const z = up(x, y); return Number.isFinite(z) ? z : null; }
    const near = spots.reduce((best, q) => { const d = Math.hypot(q.p[0] - x, q.p[1] - y); return d < best.d ? { d, q } : best; }, { d: WIDE });
    if (!near.q) return null;
    const { p, along: [ax, ay] } = near.q, on = (x - p[0]) * ax + (y - p[1]) * ay, foot = [p[0] + ax * on, p[1] + ay * on], side = (x - foot[0]) * -ay + (y - foot[1]) * ax;
    const cut = (k) => up(foot[0] - ay * k, foot[1] + ax * k), low = Math.min(...Array.from({ length: 17 }, (_, i) => cut(i - 8)));
    // A bank is where the ground stops climbing.
    const bank = (way) => { for (let k = 4; k <= WIDE; k++) if (cut(way * k) > low + 2 && cut(way * (k + 5)) - cut(way * k) < 0.4) return { k: way * k, up: cut(way * k) }; return null; };
    const [a, b] = [bank(-1), bank(1)], own = up(x, y);
    if (!a || !b || side < a.k - 15 || side > b.k + 15) return null;
    return side <= a.k || side >= b.k ? own : Math.max(own, a.up + ((b.up - a.up) * (side - a.k)) / (b.k - a.k));
  };
}
async function roofs(buildings, box, { center, drawn = [], say = () => {} } = {}) {
  say("Reading roofs from Catalonia's laser scan...");
  const west = METERS * Math.cos((center[0] * Math.PI) / 180), size = (ring) => Math.abs(area(ring.map(([lon, lat]) => [lon * west * 2, lat * METERS * 2])));
  const outer = (list) => list.flatMap((b) => linesOf(b, "outer")).map((l) => l.filter(Boolean).map(({ lat, lon }) => [lon, lat])).filter((l) => l.length > 3), taken = outer(buildings);
  const station = buildings.find((b) => b.type === "way" && b.id === DECK.station);
  if (station) station.tags = { height: DECK.tall, "roof:shape": "flat", ...station.tags };
  // A building that the map has only in part gives the parts that the map lacks. The scene doesn't draw what OpenStreetMap calls a roof, so such an outline doesn't cover a hall.
  const scan = await above(center, around(box).half), all = await cadastre(box, say), share = shareOn(outer(buildings.filter((b) => !/^(roof|carport)$/.test(b.tags?.building)))), whole = unmapped(all, taken).filter((q) => share(q.ring, q.yards) < (q.parts.length > 1 ? 0.25 : 0.5)), had = new Set(whole);
  const lacked = [...whole, ...unmapped(all.filter((q) => !had.has(q)).flatMap((q) => (q.parts.length > 1 ? q.parts : [])), taken).filter((q) => share(q.ring, q.yards) < 0.5)].filter((q) => size(q.ring) >= 30 && !(q.year >= SCANNED && isOpen(q.ring))).map((q) => ({ ...q, yards: openYards(q, share, scan, center) }));
  const closed = (ring) => [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon }));
  const houses = lacked.map(({ ring, yards }, i) => ({ id: i + 1, tags: { building: "house" }, ...(yards.length ? { type: "relation", members: [ring, ...yards].map((r, k) => ({ type: "way", role: k ? "inner" : "outer", geometry: closed(r) })) } : { type: "way", geometry: closed(ring) }) }));
  const fitted = lowered([...buildings, ...houses], fitRoofs([...buildings, ...houses], { ...scan, center, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
  // Where the laser saw nothing stand, there is no house, unless it is newer than the scan. Then its floors say how tall it is. A house that isn't on the map has no sections of its own.
  const own = new Set(buildings.map((b) => b.id)), standing = houses.flatMap(({ tags, official }, i) => { const m = Number(tags.height) || undefined, { yards } = lacked[i], ring = yards.length ? aroundYards(lacked[i].ring, yards) : lacked[i].ring;
    // A ridge can't run around a yard, so such a house has a flat roof halfway up the slope.
    if (yards.length && official?.rise) return [{ ring, m: official.eaves + official.rise / 2, own: true }];
    return official?.rise || m >= 2.2 ? [{ ring, m, official, own: true }] : lacked[i].year >= SCANNED ? [{ ring, floors: lacked[i].floors, own: true }] : []; });
  say(`${standing.length} houses that the map lacks come from the Cadastre.`);
  return { ...fitted, added: fitted.added - standing.length, sections: fitted.sections.filter((s) => own.has(Math.floor(s.id / 100))), houses: standing, also: [CADASTRE] };
}
async function trees(box) {
  const { center, half } = around(box);
  // The institute has already told plants from roofs, so no crown is left out for being smooth.
  return treesIn(await once("plants", center, half), center, { rough: 0, most: 60_000 });
}

export default {
  box: [41.5, 1.94, 41.63, 2.079], ground, whole: true, hilly: true, bridges, roofs, joins: true, mostTrees: 60_000,
  woods: open, woodsSource: { ...ICGC, used: "Where the beds of the rieras end" },
  // The channels are 4 to 7 m deep and 15 to 40 m wide, so heights 32 m apart lost them.
  finer: { spots: [...RIERAS.flat().map((q) => [...q, 45]), ...RAILWAYS.flat().map((q) => [...q, 26]), ...RAILWAYS.flatMap((l) => [l[0], l.at(-1)]).map((q) => [...q, 45]), ...RAMPS.flatMap(spotsOn).map((q) => [...q, 14])], read: async ([lat, lon]) => (x, y) => bed(lat + y / METERS, lon + x / (METERS * Math.cos((lat * Math.PI) / 180))) ?? undefined },
  source: { ...ICGC, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...ICGC, used: "Positions and heights of trees" }, read: trees, every: true },
};
