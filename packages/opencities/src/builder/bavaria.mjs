// Buildings measured from the air by Bavaria's survey office (LDBV), shared under CC BY 4.0.
// Its ground, trees and roof colors come from the same office's laser scan, surface model and aerial photo.
// One file of buildings covers a square of 2 by 2 km. Each building has the shape of its roof, and its height up to the highest point of it.
import sharp from "sharp";
import { boxOf, fromMercator, inside, METERS, middle } from "./geo.mjs";
import { getBytes } from "./net.mjs";
import { gk23 } from "./turku.mjs";

/** Whom to credit. The address ends in the name of the product. */
export const LDBV = { name: "Bayerische Vermessungsverwaltung – www.geodaten.bayern.de", license: "CC BY 4.0", url: "https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=" };
/** Where it is used, as [south, west, north, east]: Geisenfeld. The files cover all of Bavaria. */
export const BAVARIA = [48.62, 11.5, 48.75, 11.73];

/** The survey office's grid is UTM zone 32 (EPSG:25832), in meters east and north, as [longitude, latitude]. */
const fromGrid = (east, north) => fromMercator(east - 500000, north, 9, 0.9996);
const SIDE = 2;

/** The names of the files that cover a box of [south, west, north, east]: the southwest corner of each, in even kilometers east and north. */
export function filesFor([s, w, n, e]) {
  const out = [];
  // Zone 32 covers Bavaria from about 500 to 860 km east and 5234 to 5604 km north.
  for (let x = 500; x < 860; x += SIDE) for (let y = 5234; y < 5604; y += SIDE) {
    const b = boxOf([[x, y], [x + SIDE, y], [x + SIDE, y + SIDE], [x, y + SIDE]].map(([a, c]) => fromGrid(a * 1000, c * 1000)));
    if (b[0] <= e && b[2] >= w && b[1] <= n && b[3] >= s) out.push(`${x}_${y}`);
  }
  return out;
}

/** The survey's roof types, as the map names them. Flat roofs and rare ones need no name. */
const ROOF = { 2100: "skillion", 3100: "gabled", 3200: "hipped", 3300: "half-hipped", 3400: "mansard", 3500: "pyramidal", 3600: "cone" };
const corners = (list) => { const n = list.trim().split(/\s+/).map(Number), out = []; for (let i = 0; i + 5 < n.length; i += 3) out.push(n.slice(i, i + 3)); return out; };

/** How a roof is described on the map, from its planes: its shape, how much of the height it takes, and which way it runs or faces. `floor` and `planes` hold corners as [east, north, height], in meters. */
export function roofOf(type, floor, planes) {
  const shape = ROOF[type], top = Math.max(...planes.flat().map((c) => c[2])), size = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + (x - r[0][0]) * (b - r[0][1]) - (a - r[0][0]) * (y - r[0][1]); }, 0));
  // The largest plane that reaches the top belongs to the main roof, not to a porch or a dormer.
  const main = planes.filter((r) => r.some((c) => c[2] > top - 0.3)).sort((a, b) => size(b) - size(a))[0];
  if (!shape || !main) return {};
  const low = Math.min(...main.map((c) => c[2])), tags = { "roof:shape": shape, "roof:height": (top - low).toFixed(1) };
  if (top - low < 0.6) return {};
  if (shape === "skillion") {
    const mid = (r) => [0, 1].map((k) => r.reduce((s, c) => s + c[k], 0) / r.length), a = mid(main.filter((c) => c[2] > top - 0.3)), b = mid(main.filter((c) => c[2] < low + 0.3));
    tags["roof:direction"] = String(Math.round((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360);
  } else if (shape === "gabled" || shape === "half-hipped") {
    const high = planes.flat().filter((c) => c[2] > top - 0.3);
    let ridge = [0, 0, 0];
    for (const a of high) for (const b of high) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > ridge[2]) ridge = [b[0] - a[0], b[1] - a[1], d]; }
    if (ridge[2] > 1) {
      // The house measured along its ridge and across it.
      const [u, v] = [ridge[0] / ridge[2], ridge[1] / ridge[2]], wide = (f) => { const all = floor.map(f); return Math.max(...all) - Math.min(...all); };
      if (wide(([x, y]) => x * u + y * v) < wide(([x, y]) => y * u - x * v) * 0.95) tags["roof:orientation"] = "across";
    }
  }
  return tags;
}

/** Typical clay tiles of the region, new and weathered. A guess for a roof that the photo doesn't show well enough, picked by its place in the list. */
const TILES = ["#a0523c", "#8a4836", "#b0634a", "#96503c", "#7a4a3c", "#6b5a52"];
const painted = ({ roof, i, color }) => (color ? { ...roof, "roof:colour": color } : roof["roof:shape"] ? { ...roof, "roof:colour": TILES[(i * 7919) % TILES.length] } : roof);

/** Moves the corners that lie a little outside an outline onto it, because the survey and the map never agree to the last meter. */
function fitted(ring, line) {
  const kx = METERS * Math.cos((line[0][1] * Math.PI) / 180), at = ([x, y]) => [(x - line[0][0]) * kx, (y - line[0][1]) * METERS], walls = line.map(at);
  const c = at(middle(line));
  return ring.map((q) => {
    if (inside(q, line)) return q;
    const p = at(q);
    let best = null, near = 4;
    walls.forEach((a, i) => {
      const b = walls[(i + 1) % walls.length], d = [b[0] - a[0], b[1] - a[1]], long = d[0] ** 2 + d[1] ** 2;
      const t = long ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / long)) : 0, on = [a[0] + d[0] * t, a[1] + d[1] * t], far = Math.hypot(on[0] - p[0], on[1] - p[1]);
      if (far < near) [near, best] = [far, on];
    });
    if (!best) return q;
    // A hand's width inside, so the scene counts it as part of the building.
    const away = Math.hypot(c[0] - best[0], c[1] - best[1]) || 1;
    return [best[0] + ((c[0] - best[0]) / away) * 0.15, best[1] + ((c[1] - best[1]) / away) * 0.15].map((v, k) => line[0][k] + v / (k ? METERS : kx));
  });
}

/** Whether the scene will count a section as part of a building: most of its corners are inside. */
const standsIn = (ring, line) => { const c = middle(ring); return ring.filter(([x, y]) => inside([x + (c[0] - x) * 0.06, y + (c[1] - y) * 0.06], line)).length >= ring.length * 0.62; };

/** Gives the map's buildings their measured roofs. One that is mostly a single house gets that roof itself. One that the map draws around several gets each of them as a section, which this returns. */
export function addRoofs(houses, buildings) {
  const CELL = 0.0005, grid = new Map(), cells = ([a, b, c, d], on) => { for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) on(i * 1e6 + j); };
  houses.forEach((h, i) => { const q = { ...h, i, box: boxOf(h.ring) }; cells(q.box, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(q)); });
  const out = [], N = 14;
  for (const b of buildings) {
    const line = (b.geometry ?? []).map((q) => [q.lon, q.lat]);
    // A roof that a mapper recorded wins. A church has more than one roof, so it keeps its plain block.
    if (line.length < 4 || b.tags?.["roof:shape"] || /^(church|chapel|cathedral)$/.test(b.tags?.building ?? "")) continue;
    const box = boxOf(line), near = new Set(), share = new Map();
    cells(box, (k) => { for (const q of grid.get(k) ?? []) if (q.box[0] <= box[2] && q.box[2] >= box[0] && q.box[1] <= box[3] && q.box[3] >= box[1]) near.add(q); });
    let all = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = [box[0] + ((i + 0.5) / N) * (box[2] - box[0]), box[1] + ((j + 0.5) / N) * (box[3] - box[1])];
      if (!inside(p, line)) continue;
      all++;
      for (const q of near) if (p[0] >= q.box[0] && p[0] <= q.box[2] && p[1] >= q.box[1] && p[1] <= q.box[3] && inside(p, q.ring)) { share.set(q, (share.get(q) ?? 0) + 1); break; }
    }
    const mine = [...share].sort((x, y) => y[1] - x[1]), covered = mine.reduce((s, [, n]) => s + n, 0);
    if (!mine.length || covered < all * 0.65) continue;
    const [[main, most]] = mine;
    if (most >= all * 0.8) { Object.assign(b.tags, painted(main)); continue; }
    const rows = mine.filter(([, n]) => n >= all * 0.03).map(([q, n]) => ({ q, n, ring: fitted(q.ring, line) })).filter(({ ring }) => standsIn(ring, line));
    // The scene leaves out sections that cover too little of a building. The roof of its largest house is then the best guide to the rest.
    if (rows.reduce((s, r) => s + r.n, 0) < all * 0.68) { if (most >= all * 0.4) Object.assign(b.tags, painted(main)); continue; }
    for (const { q, ring } of rows) out.push({ type: "way", id: q.i + 1, tags: { "building:part": "yes", height: q.m.toFixed(1), ...painted(q) }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lon, lat })) });
  }
  return out;
}

/** Every building in one file: its height in meters above the ground, its outline, and its roof. */
export function readHouses(text) {
  const out = [];
  for (const [b] of text.matchAll(/<bldg:Building [\s\S]*?<\/bldg:Building>/g)) {
    const m = Number(b.match(/<bldg:measuredHeight[^>]*>([^<]+)</)?.[1]);
    const list = b.match(/<bldg:GroundSurface [\s\S]*?<gml:exterior>\s*<gml:LinearRing>\s*<gml:posList[^>]*>([^<]+)</)?.[1];
    if (!(m >= 2 && m <= 350) || !list) continue;
    // East, north and height, over and over. The last corner repeats the first.
    const floor = corners(list), ring = floor.map(([x, y]) => fromGrid(x, y));
    if (ring.length < 3) continue;
    const planes = [...b.matchAll(/<bldg:RoofSurface [\s\S]*?<gml:posList[^>]*>([^<]+)</g)].map(([, l]) => corners(l));
    out.push({ m, ring, roof: roofOf(b.match(/<bldg:roofType>(\d+)/)?.[1], floor, planes) });
  }
  return out;
}

/** Every measured building that touches a box of [south, west, north, east]. */
export async function bavariaHouses(box, say = () => {}) {
  const [s, w, n, e] = box, files = filesFor(box), out = [];
  say(`Reading buildings that Bavaria's survey office measured from the air, ${files.length} files...`);
  for (const f of files) {
    const bytes = await getBytes(`https://download1.bayernwolke.de/a/lod2/citygml/${f}.gml`, { timeout: 600_000 });
    for (const q of readHouses(bytes.toString("utf8"))) { const b = boxOf(q.ring); if (b[0] <= e && b[2] >= w && b[1] <= n && b[3] >= s) out.push(q); }
  }
  const at = await openLayer("photo", box, 0.4).catch((err) => (say(`Roof colors couldn't be read from the aerial photo, so typical ones are used: ${err.message}`), null));
  if (at) for (const q of out) q.color = colorOf(q.ring.map(([lon, lat]) => toGrid(lat, lon)), at);
  return out;
}

/** The color of a roof in the photo, or undefined where too little of it shows. `ring` is on the survey's grid. The darker half is mostly the side away from the sun, and green is a tree above the roof. */
export function colorOf(ring, at) {
  const [x0, y0, x1, y1] = boxOf(ring), step = Math.max(0.4, Math.sqrt((x1 - x0) * (y1 - y0)) / 40), seen = [];
  for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) {
    const c = inside([x, y], ring) && at(x, y);
    if (c && !(c[1] > c[0] + 4 && c[1] > c[2] + 12)) seen.push(c);
  }
  if (seen.length < 12) return undefined;
  const light = (c) => c[0] + c[1] + c[2], lit = seen.sort((a, b) => light(a) - light(b)).slice(Math.floor(seen.length / 2));
  const mid = [0, 1, 2].map((k) => { const all = lit.map((c) => c[k]).sort((a, b) => a - b); return all[all.length >> 1] - HAZE; }), gray = (mid[0] + mid[1] + mid[2]) / 3;
  // In steps of 6, so that neighbors share colors and the file stays small.
  return "#" + mid.map((v) => Math.max(48, Math.min(240, Math.round(((gray + (v - gray) * 1.6) * 0.95) / 6) * 6)).toString(16).padStart(2, "0")).join("");
}
/** Taken out of the photo's colors, and more color put back, because the air between a plane and a roof makes red tiles pale. */
const HAZE = 40;

/** From latitude and longitude to meters east and north on the survey office's grid. */
export function toGrid(lat, lon) {
  const [e, n] = gk23(lat, lon - 9 + 23);
  return [(e - 23_500_000) * 0.9996 + 500_000, n * 0.9996];
}

/** The survey office's pictures, in squares of 1 km named by their southwest corner: how many meters a pixel covers, and how many numbers it holds. */
const LAYERS = {
  ground: { cell: 1, bands: 1, url: (e, n) => `dgm/dgm1/${e}_${n}.tif` },
  surface: { cell: 0.2, bands: 1, url: (e, n) => `dom20/DOM/32${e}_${n}_20_DOM.tif` },
  photo: { cell: 0.4, bands: 3, url: (e, n) => `dop40/data/32${e}_${n}.tif` },
};

/** One layer inside a box of [south, west, north, east], in pixels of about `cell` meters. Answers with the values at a spot on the grid, or null where there is none. Several heights in one pixel become the highest, and several colors their average. */
export async function openLayer(name, [s, w, n, e], cell) {
  const { cell: finest, bands, url } = LAYERS[name], corners = [[s, w], [s, e], [n, w], [n, e]].map(([a, b]) => toGrid(a, b)), [xs, ys] = [0, 1].map((k) => corners.map((c) => Math.floor(c[k] / 1000)));
  const full = Math.round(1000 / finest), step = [1, 2, 4, 5, 10].filter((k) => k * finest <= Math.max(cell, finest) * 1.01).at(-1), size = full / step, tiles = new Map(), wanted = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x++) for (let y = Math.min(...ys); y <= Math.max(...ys); y++) wanted.push([x, y]);
  await Promise.all([0, 1, 2].map(async () => {
    for (let t; (t = wanted.shift()); ) {
      // Past the state's border there is no file.
      const bytes = await getBytes(`https://download1.bayernwolke.de/a/${url(...t)}`, { timeout: 300_000 }).catch((err) => { if (/answered 404/.test(err.message)) return null; throw err; });
      if (!bytes) continue;
      let picture = sharp(bytes);
      if (bands === 3 && step > 1) picture = picture.resize(size, size, { kernel: "cubic" });
      const { data, info } = await (bands === 1 ? picture.toColourspace("b-w").raw({ depth: "float" }) : picture.removeAlpha().raw()).toBuffer({ resolveWithObject: true });
      if (info.channels !== bands || info.width !== (bands === 1 ? full : size)) throw new Error("The survey office's file came back in another form.");
      if (bands === 3) { tiles.set(t.join(), data); continue; }
      const read = new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length)), most = new Float32Array(size * size).fill(-Infinity);
      for (let r = 0; r < full; r++) for (let c = 0; c < full; c++) { const k = Math.floor(r / step) * size + Math.floor(c / step), v = read[r * full + c]; if (v > most[k]) most[k] = v; }
      tiles.set(t.join(), most);
    }
  }));
  return (east, north) => {
    const x = Math.floor(east / 1000), y = Math.floor(north / 1000), tile = tiles.get(`${x},${y}`);
    if (!tile) return null;
    const c = Math.min(size - 1, Math.floor(((east - x * 1000) / 1000) * size)), r = Math.min(size - 1, Math.floor((1 - (north - y * 1000) / 1000) * size)), at = (r * size + c) * bands;
    if (bands === 3) return [tile[at], tile[at + 1], tile[at + 2]];
    // Empty pixels hold a number far below the sea.
    return tile[at] > -100 ? tile[at] : null;
  };
}

/** The bare ground of a box, from the laser scan. Past the state's border it is unknown. */
export async function bavariaGround(box, say = () => {}) {
  say("Reading bare ground from Bavaria's laser scan...");
  const at = await openLayer("ground", box, 1);
  return (lat, lon) => at(...toGrid(lat, lon)) ?? undefined;
}

/** One square photo between two corners, [west, south, east, north]. */
export async function bavariaPhoto([w, s, e, n], size) {
  const cell = ((n - s) * METERS) / size, at = await openLayer("photo", [s, w, n, e], cell), out = Buffer.alloc(size * size * 3), NET = 32, across = Math.ceil(size / NET) + 1;
  // Exact at every 32nd pixel, and straight lines between, which are right to within a millimeter.
  const net = Array.from({ length: across * across }, (_, k) => toGrid(n - ((Math.floor(k / across) * NET) / size) * (n - s), w + (((k % across) * NET) / size) * (e - w)));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / NET, v = (y + 0.5) / NET, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, [p, q, r, t] = [net[j * across + i], net[j * across + i + 1], net[(j + 1) * across + i], net[(j + 1) * across + i + 1]];
    const [east, north] = [0, 1].map((k) => (p[k] * (1 - a) + q[k] * a) * (1 - b) + (r[k] * (1 - a) + t[k] * a) * b);
    out.set(at(east, north) ?? [128, 132, 112], (y * size + x) * 3);
  }
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}

/** Every tree of a box that the survey's surface model shows above the ground, with its real height. A treetop is the highest spot around, stands clear of every house and is green in the photo. */
export async function bavariaTrees([s, w, n, e]) {
  const box = [s, w, n, e], [ground, surface, photo, houses] = await Promise.all([openLayer("ground", box, 1), openLayer("surface", box, 1), openLayer("photo", box, 1), bavariaHouses(box)]);
  const [x0, y0] = toGrid(s, w).map(Math.floor), [x1, y1] = toGrid(n, e).map(Math.ceil), wide = x1 - x0, tall = y1 - y0, up = new Float32Array(wide * tall), spot = (x, y) => (y - y0) * wide + x - x0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const z = ground(x + 0.5, y + 0.5), top = surface(x + 0.5, y + 0.5); if (z !== null && top !== null) up[spot(x, y)] = Math.max(0, top - z); }
  for (const { ring } of houses) {
    const line = ring.map(([lon, lat]) => toGrid(lat, lon)), [a, b, c, d] = boxOf(line).map(Math.floor);
    for (let y = Math.max(y0, b - 1); y <= Math.min(y1 - 1, d + 1); y++) for (let x = Math.max(x0, a - 1); x <= Math.min(x1 - 1, c + 1); x++) if (AROUND.some(([i, j]) => inside([x + 0.5 + i, y + 0.5 + j], line))) up[spot(x, y)] = 0;
  }
  return topsOf(up, wide, tall, (x, y) => { const c = photo(x0 + x + 0.5, y0 + y + 0.5); return !c || (c[1] >= c[0] - 2 && c[1] > c[2]); }).map(([x, y, m]) => { const [lon, lat] = fromGrid(x0 + x + 0.5, y0 + y + 0.5); return { lat, lon, tall: Math.round(m * 10) / 10 }; });
}
const AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

/** Treetops in a grid of heights above the ground, one for each meter, as [x, y, height]. A tall tree has a wide crown, so the next one is looked for farther away. */
export function topsOf(up, wide, tall, green = () => true) {
  const out = [], LEAST = 3.5, MOST = 45;
  for (let y = 2; y < tall - 2; y++) for (let x = 2; x < wide - 2; x++) {
    const k = y * wide + x, m = up[k];
    if (!(m >= LEAST && m <= MOST)) continue;
    const far = Math.min(5, Math.round(1.5 + m * 0.12));
    let top = true, crown = 0, all = 0;
    for (let j = -far; j <= far && top; j++) for (let i = -far; i <= far; i++) {
      if (i * i + j * j > far * far + 1 || x + i < 0 || y + j < 0 || x + i >= wide || y + j >= tall) continue;
      const o = up[k + j * wide + i];
      if (o > m || (o === m && (j < 0 || (j === 0 && i < 0)))) { top = false; break; }
      all++;
      if (o > m * 0.5) crown++;
    }
    // A lamp post, a wire or a crane is too thin to have a crown.
    if (top && crown >= all * 0.45 && green(x, y)) out.push([x, y, m]);
  }
  return out;
}

export const BAVARIA_PHOTO = { area: BAVARIA, read: bavariaPhoto, source: { ...LDBV, name: `${LDBV.name}, aerial photo DOP40, edited by OpenCities`, url: `${LDBV.url}dop40` } };
