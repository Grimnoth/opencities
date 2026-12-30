// Munich, from what Bavaria's survey office shares for the whole state. `bavaria.mjs` reads a small town in one go.
// This city's files hold about 12 GB, so each one is read by itself, and only what the map needs of it stays on disk.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { colorOf, filesFor, LDBV, toGrid, topsOf } from "./bavaria.mjs";
import { area, boxOf, fromMercator, inside, METERS, middle, project, tidy } from "./geo.mjs";
import { AGENT, cacheDir } from "./net.mjs";
import { roofOf } from "./netherlands.mjs";
import { solemn } from "./sections.mjs";

/** The city from Nymphenburg to the Prinzregentenplatz, and from the Olympic Park to the slaughterhouse, as [south, west, north, east]. */
export const MUNICH = [48.08, 11.44, 48.225, 11.67];
/** The middle of what people come to see, where trees stand closest: Marienplatz, the English Garden, the Angel of Peace, the Olympic Park, Nymphenburg and its park, and the Theresienwiese. */
const EYES = [[48.1372, 11.5755], [48.1525, 11.592], [48.1411, 11.5975], [48.1725, 11.552], [48.1583, 11.5033], [48.1583, 11.496], [48.1313, 11.549]];
const FILES = "https://download1.bayernwolke.de/a/", wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** One file of the survey office, or null where it has none. It isn't kept, because what is read from it is far smaller. */
async function whole(path) {
  let last;
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch(FILES + path, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(600_000) });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      await r.body?.cancel();
      if (r.status === 404) return null;
      last = new Error(`${new URL(FILES).host} answered ${r.status}`);
    } catch (e) { last = e; }
    await wait(5000 * (i + 1));
  }
  throw last;
}
/** What `make` returns, a Buffer, from disk if it was made before. An empty one stands for a file that doesn't exist. */
async function kept(name, make) {
  const folder = join(cacheDir, "munich"), file = join(folder, name);
  if (existsSync(file)) return readFileSync(file);
  const made = (await make()) ?? Buffer.alloc(0);
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, made);
  return made;
}
/** Does `work` for every item, a few at a time. */
async function each(items, many, work) { const left = [...items]; await Promise.all(Array.from({ length: many }, async () => { while (left.length) await work(left.shift()); })); }

const KM = 1000, AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
/** The squares of 1 km that touch a box, by their southwest corner in kilometers east and north. */
export function squaresIn([s, w, n, e]) {
  const at = [[s, w], [s, e], [n, w], [n, e]].map(([a, b]) => toGrid(a, b)), [xs, ys] = [0, 1].map((k) => at.map((c) => Math.floor(c[k] / KM))), out = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x++) for (let y = Math.min(...ys); y <= Math.max(...ys); y++) out.push([x, y]);
  return out;
}

/** One square of the aerial photo as a JPEG with 2,500 pixels on a side, 0.4 m each. */
const photoFile = ([x, y]) => kept(`photo-${x}_${y}.jpg`, async () => { const b = await whole(`dop40/data/32${x}_${y}.tif`); return b && sharp(b).removeAlpha().jpeg({ quality: 92, chromaSubsampling: "4:4:4" }).toBuffer(); });
/** That square in pixels, `size` on a side, or null where there is none. */
async function photoSquare(q, size) { const b = await photoFile(q); return b.length ? sharp(b).resize(size, size, { kernel: "cubic" }).raw().toBuffer() : null; }

/** The highest thing over each square meter of a square, or the bare ground, in decimeters above the sea, from the northwest. 0 where nothing was measured. */
async function heights(layer, [x, y]) {
  const b = await kept(`${layer}-${x}_${y}.gz`, async () => {
    const file = await whole(layer === "surface" ? `dom20/DOM/32${x}_${y}_20_DOM.tif` : `dgm/dgm1/${x}_${y}.tif`);
    if (!file) return null;
    const { data, info } = await sharp(file, { limitInputPixels: false }).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true }), wide = info.width, step = wide / KM;
    if (info.channels !== 1 || !Number.isInteger(step)) throw new Error("The survey office's heights came back in another form.");
    const up = new Float32Array(data.buffer, data.byteOffset, wide * wide), out = new Uint16Array(KM * KM);
    for (let r = 0; r < wide; r++) for (let c = 0; c < wide; c++) { const v = up[r * wide + c], k = Math.floor(r / step) * KM + Math.floor(c / step), d = Math.round(v * 10); if (v > 0 && v < 5000 && d > out[k]) out[k] = d; }
    return gzipSync(Buffer.from(out.buffer));
  });
  if (!b.length) return null;
  const raw = gunzipSync(b);
  return new Uint16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}

const trio = (text) => { const n = text.trim().split(/\s+/).map(Number), out = []; for (let i = 0; i + 2 < n.length; i += 3) out.push(n.slice(i, i + 3)); if (out.length > 1 && out[0].every((v, k) => v === out.at(-1)[k])) out.pop(); return out; };
const flat = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + (x - r[0][0]) * (b - r[0][1]) - (a - r[0][0]) * (y - r[0][1]); }, 0)) / 2;
const r2 = (v) => Math.round(v * 100) / 100;

/** A roof plane from its corners, [east, north, height above the ground]: its outline, size on the ground, lowest and highest point, slope in degrees, and the compass direction it faces. */
export function planeOf(corners, holes = []) {
  const n = [0, 0, 0];
  corners.forEach(([x, y, z], i) => { const [a, b, c] = corners[(i + 1) % corners.length], [x0, y0] = corners[0]; n[0] += (y - b) * (z + c); n[1] += (z - c) * (x + a - 2 * x0); n[2] += (x - a) * (y + b - 2 * y0); });
  const side = Math.hypot(n[0], n[1]), turn = n[2] < 0 ? -1 : 1, ring = corners.map(([x, y]) => [r2(x), r2(y)]), zs = corners.map((c) => c[2]);
  return { ring, ...(holes.length && { holes: holes.map((h) => h.map(([x, y]) => [r2(x), r2(y)])) }), size: r2(flat(corners) - holes.reduce((s, h) => s + flat(h), 0)), lo: r2(Math.min(...zs)), hi: r2(Math.max(...zs)), tilt: Math.round((Math.atan2(side, Math.abs(n[2])) * 180) / Math.PI), faces: Math.round((Math.atan2(n[0] * turn, n[1] * turn) * 180) / Math.PI + 360) % 360 };
}

/** The buildings of one file: name, outline and roof planes, in meters on the survey's grid and above the ground. A height that the office only supposed (its source 3000) is left out. */
export function readHouses(text) {
  const out = [];
  for (const [b] of text.matchAll(/<bldg:Building [\s\S]*?<\/bldg:Building>/g)) {
    const said = (name) => b.match(new RegExp(`name="${name}">\\s*<gen:value>([^<]+)`))?.[1], ground = Number(said("HoeheGrund"));
    if (!(ground > 0) || said("DatenquelleDachhoehe") === "3000") continue;
    const list = b.match(/<bldg:GroundSurface [\s\S]*?<gml:exterior>\s*<gml:LinearRing>\s*<gml:posList[^>]*>([^<]+)</)?.[1];
    if (!list) continue;
    const planes = [];
    for (const [r] of b.matchAll(/<bldg:RoofSurface [\s\S]*?<\/bldg:RoofSurface>/g)) for (const [p] of r.matchAll(/<gml:Polygon [\s\S]*?<\/gml:Polygon>/g)) {
      const [outer, ...holes] = [...p.matchAll(/<gml:posList[^>]*>([^<]+)</g)].map(([, l]) => trio(l).map(([x, y, z]) => [x, y, z - ground]));
      if (outer?.length > 2 && flat(outer) >= 0.05) planes.push(planeOf(outer, holes.filter((h) => h.length > 2)));
    }
    const m = Math.max(...planes.map((p) => p.hi)), ring = trio(list).map(([x, y]) => [r2(x), r2(y)]);
    if (planes.length && ring.length > 2 && m >= 1.8 && m <= 320) out.push({ id: b.match(/gml:id="([^"]+)"/)[1], ...(b.match(/<gml:name>([^<]+)</) && { name: b.match(/<gml:name>([^<]+)</)[1] }), m: r2(m), ring, planes });
  }
  return out;
}

/** Every measured building in a box, each with the color of its roof in the aerial photo. */
export async function munichHouses(box, say = () => {}) {
  const files = filesFor(box), out = [];
  say(`Reading the roofs that Bavaria's survey office measured, ${files.length} files...`);
  await each(files, 2, async (f) => {
    const b = await kept(`houses-${f}.json.gz`, async () => {
      const bytes = await whole(`lod2/citygml/${f}.gml`), houses = bytes ? readHouses(bytes.toString("utf8")) : [], open = new Map();
      // A house can reach into the next square.
      for (const h of houses) {
        const [a, c, d, e] = boxOf(h.ring).map((v) => Math.floor(v / KM));
        for (const x of new Set([a, d])) for (const y of new Set([c, e])) if (!open.has(`${x},${y}`)) open.set(`${x},${y}`, await photoSquare([x, y], 2500));
      }
      const at = (e, n) => { const x = Math.floor(e / KM), y = Math.floor(n / KM), t = open.get(`${x},${y}`); if (!t) return null; const k = (Math.min(2499, Math.floor((1 - (n / KM - y)) * 2500)) * 2500 + Math.min(2499, Math.floor((e / KM - x) * 2500))) * 3; return [t[k], t[k + 1], t[k + 2]]; };
      for (const h of houses) h.color = colorOf(h.ring, at);
      return gzipSync(JSON.stringify(houses));
    });
    out.push(...JSON.parse(gunzipSync(b)));
  });
  return out;
}

/** The bare ground of a box, in meters above the sea. */
export async function munichGround(box, say = () => {}) {
  say("Reading bare ground from Bavaria's laser scan...");
  const squares = new Map();
  await each(squaresIn(box), 4, async (q) => squares.set(q.join(), await heights("ground", q)));
  return (lat, lon) => { const [e, n] = toGrid(lat, lon), x = Math.floor(e / KM), y = Math.floor(n / KM), v = squares.get(`${x},${y}`)?.[(KM - 1 - Math.floor(n - y * KM)) * KM + Math.floor(e - x * KM)]; return v ? v / 10 : undefined; };
}

/** One square photo between two corners, [west, south, east, north]. */
export async function munichPhoto([w, s, e, n], size) {
  const cell = ((n - s) * METERS) / size, fine = [2500, 1250, 625, 500, 250].filter((k) => KM / k <= Math.max(0.4, cell * 1.05)).at(-1), squares = new Map(), out = Buffer.alloc(size * size * 3), NET = 32, across = Math.ceil(size / NET) + 2;
  await each(squaresIn([s, w, n, e]), 4, async (q) => squares.set(q.join(), await photoSquare(q, fine)));
  // Exact at every 32nd pixel, and straight lines between, which are right to within a millimeter.
  const net = Array.from({ length: across * across }, (_, k) => toGrid(n - ((Math.floor(k / across) * NET) / size) * (n - s), w + (((k % across) * NET) / size) * (e - w)));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / NET, v = (y + 0.5) / NET, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * across + i, on = (c) => (net[k][c] * (1 - a) + net[k + 1][c] * a) * (1 - b) + (net[k + across][c] * (1 - a) + net[k + across + 1][c] * a) * b;
    const east = on(0) / KM, north = on(1) / KM, X = Math.floor(east), Y = Math.floor(north), t = squares.get(`${X},${Y}`), to = (y * size + x) * 3;
    if (!t) { out.set([128, 132, 112], to); continue; }
    const at = (Math.min(fine - 1, Math.floor((1 - (north - Y)) * fine)) * fine + Math.min(fine - 1, Math.floor((east - X) * fine))) * 3;
    out[to] = t[at]; out[to + 1] = t[at + 1]; out[to + 2] = t[at + 2];
  }
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}

/** Every treetop in one square of 1 km, as [east, north, height above the ground], from what stands above the ground, is green in the photo and isn't a house. `near` finds the houses in a box of the survey's grid. */
async function topsIn([x, y], near) {
  const EDGE = 6, wide = KM + 2 * EDGE, up = new Float32Array(wide * wide), leaf = new Uint8Array(wide * wide);
  for (const dx of [0, -1, 1]) for (const dy of [0, -1, 1]) {
    const q = [x + dx, y + dy], [top, ground, photo] = await Promise.all([heights("surface", q), heights("ground", q), photoSquare(q, KM)]);
    if (!top || !ground) continue;
    // From the southwest corner of the square and its edge.
    const x0 = Math.max(0, EDGE + dx * KM), x1 = Math.min(wide, EDGE + (dx + 1) * KM), y0 = Math.max(0, EDGE + dy * KM), y1 = Math.min(wide, EDGE + (dy + 1) * KM);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const k = (KM - 1 - (j - EDGE - dy * KM)) * KM + i - EDGE - dx * KM, c = k * 3;
      if (top[k] && ground[k]) up[j * wide + i] = Math.max(0, top[k] - ground[k]) / 10;
      if (!photo || (photo[c + 1] >= photo[c] - 2 && photo[c + 1] > photo[c + 2])) leaf[j * wide + i] = 1;
    }
  }
  const e0 = x * KM - EDGE, n0 = y * KM - EDGE;
  for (const { ring } of near([e0, n0, e0 + wide, n0 + wide])) {
    const [a, b, c, d] = boxOf(ring).map(Math.floor);
    for (let j = Math.max(0, b - 1 - n0); j <= Math.min(wide - 1, d + 1 - n0); j++) for (let i = Math.max(0, a - 1 - e0); i <= Math.min(wide - 1, c + 1 - e0); i++) if (AROUND.some(([p, q]) => inside([e0 + i + 0.5 + p, n0 + j + 0.5 + q], ring))) up[j * wide + i] = 0;
  }
  return topsOf(up, wide, wide, (i, j) => leaf[j * wide + i] === 1).filter(([i, j]) => i >= EDGE && j >= EDGE && i < KM + EDGE && j < KM + EDGE).map(([i, j, m]) => [e0 + i, n0 + j, Math.round(m * 10) / 10]);
}

/** The same number from 0 to 1 every time for one spot. */
const roll = (x, y) => { const v = Math.sin((x % 9973) * 12.9898 + (y % 9967) * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Trees where the surface model shows them, `most` in all: every one near what people come to see, and fewer farther away. */
export async function munichTrees(box, { most = 100_000 } = {}) {
  const b = await kept(`trees-${box.map((v) => v.toFixed(4)).join("_")}.json.gz`, async () => {
    const houses = await munichHouses(box), CELL = 100, grid = new Map(), out = [];
    for (const h of houses) { const [a, c, d, e] = boxOf(h.ring).map((v) => Math.floor(v / CELL)); for (let i = a; i <= d; i++) for (let j = c; j <= e; j++) { const k = `${i},${j}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(h); } }
    const near = ([a, c, d, e]) => { const s = new Set(); for (let i = Math.floor(a / CELL); i <= Math.floor(d / CELL); i++) for (let j = Math.floor(c / CELL); j <= Math.floor(e / CELL); j++) for (const h of grid.get(`${i},${j}`) ?? []) s.add(h); return s; };
    await each(squaresIn(box), 2, async (q) => out.push(...(await topsIn(q, near))));
    return gzipSync(JSON.stringify(out));
  });
  const eyes = EYES.map(([lat, lon]) => toGrid(lat, lon)), all = JSON.parse(gunzipSync(b)).map(([e, n, m]) => ({ e, n, m, far: eyes.reduce((d, q) => Math.min(d, Math.hypot(q[0] - e, q[1] - n)), Infinity) }));
  const share = (t, by) => Math.min(1, by / (1 + (t.far / 900) ** 2));
  let by = 60;
  while (by > 0.05 && all.reduce((s, t) => s + share(t, by), 0) > most) by *= 0.95;
  return all.filter((t) => roll(t.e, t.n) < share(t, by)).map(({ e, n, m }) => { const [lon, lat] = fromMercator(e + 0.5 - 500_000, n + 0.5, 9, 0.9996); return { lat, lon, tall: Math.min(35, m), scanned: true }; });
}

const SHAPE = { 1: "hipped", 3: "gabled", 5: "mansard" };
const linesOf = (b) => (b.geometry ? [b.geometry] : (b.members ?? []).filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry));
/** Whether a building shows its roof plane by plane: a church, or one whose parts differ in height, when it is large or `close` to where people look from. */
export function inPlanes(planes, size, { church = false, close = false } = {}) {
  const real = planes.filter((p) => p.size >= 2), big = real.filter((p) => p.size >= Math.max(10, size * 0.05)), tops = big.map((p) => p.hi), steps = big.length > 1 && Math.max(...tops) - Math.min(...tops) > 3;
  // A tower or a gable can be small and still be what people know a building by.
  const tower = real.some((p) => p.size >= 8 && p.hi > Math.max(...tops, 0) + 4);
  return real.length > 1 && (church || ((steps || tower) && (size > 700 || (close && size > 150))));
}

/** Whether a mapper's own sections cover enough of a building to keep them instead of the survey's roof. One mapped turret doesn't: the Residenz has a single one. */
export const drawnWell = (sections, size) => sections.reduce((s, q) => s + q.size, 0) >= size * 0.4;

/**
 * Gives every building its measured roof, for `roofs` in a city's file. The survey and the map have no number in common, so buildings are matched by the ground they cover.
 * One that is mostly a single house of the survey takes its roof. One that the map draws around several shows each of them as a section. Churches and buildings with parts of different heights are drawn from their roof planes. `plain` lists buildings that a mapper drew better. Another city brings its own `houses`, on UTM coordinates around the meridian `zone`.
 */
export async function munichRoofs(buildings, box, { center, drawn = [], say = () => {}, focus = [], near = 0, wall, plain = [], houses = munichHouses, zone = 9 } = {}) {
  const { to, from } = project(center), local = ([e, n]) => { const [lon, lat] = fromMercator(e - 500_000, n, zone, 0.9996); return to({ lat, lon }); };
  const CELL = 100, grid = new Map(), cells = ([a, b, c, d], on) => { for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) on(`${i},${j}`); };
  for (const h of await houses(box, say)) { const ring = tidy(h.ring.map(local)); if (!ring) continue; const q = { ...h, at: ring, box: boxOf(ring), size: area(ring) }; cells(q.box, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(q)); }
  const parts = new Map();
  for (const p of drawn) for (const line of linesOf(p)) { const at = line.filter(Boolean).map(to); if (at.length && !/^(no|roof)$/.test(p.tags?.["building:part"] ?? "")) { const q = middle(at); cells([...q, ...q], (k) => (parts.get(k) ?? parts.set(k, []).get(k)).push({ at: q, size: area(at) })); } }
  const sectioned = (ring) => { const mine = []; cells(boxOf(ring), (k) => mine.push(...(parts.get(k) ?? []))); return drawnWell(mine.filter((q) => inside(q.at, ring)), area(ring)); };
  const spots = focus.map(([lat, lon]) => to({ lat, lon })), sections = [], differ = [], N = 16;
  const section = (b, k, ring, tags) => sections.push({ type: "way", id: b.id * 1000 + k, tags: { "building:part": "yes", ...tags }, geometry: [...ring, ring[0]].map(from) });
  let added = 0, matched = 0, fine = 0, rows = 0;
  for (const b of buildings) {
    const t = (b.tags ??= {}), id = b.type[0] + b.id, ring = linesOf(b).map((l) => tidy(l.filter(Boolean).map(to))).filter(Boolean).sort((p, q) => area(q) - area(p))[0];
    if (!ring || /^(roof|carport|bridge|houseboat|greenhouse)$/.test(t.building)) continue;
    const bounds = boxOf(ring), close = new Set(), share = new Map();
    cells(bounds, (k) => { for (const q of grid.get(k) ?? []) if (q.box[0] <= bounds[2] && q.box[2] >= bounds[0] && q.box[1] <= bounds[3] && q.box[3] >= bounds[1]) close.add(q); });
    let all = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = [bounds[0] + ((i + 0.5) / N) * (bounds[2] - bounds[0]), bounds[1] + ((j + 0.5) / N) * (bounds[3] - bounds[1])];
      if (!inside(p, ring)) continue;
      all++;
      for (const q of close) if (p[0] >= q.box[0] && p[0] <= q.box[2] && p[1] >= q.box[1] && p[1] <= q.box[3] && inside(p, q.at)) { share.set(q, (share.get(q) ?? 0) + 1); break; }
    }
    const mine = [...share].sort((p, q) => q[1] - p[1]), covered = mine.reduce((s, [, n]) => s + n, 0);
    if (!mine.length || covered < all * 0.5) continue;
    const size = area(ring), church = solemn(t) || /^(church|chapel|cathedral|religious)$/.test(t.building ?? ""), c = middle(ring), here = spots.some((s) => Math.hypot(s[0] - c[0], s[1] - c[1]) < near * 2);
    // The part of a house that lies under this outline, where the map draws one house of the survey as several.
    const own = mine.filter(([, n]) => n >= all * 0.03).map(([h, n]) => ({ h, n, planes: h.size > size * 1.5 ? h.planes.filter((p) => { const q = p.at ??= p.ring.map(local); return inside(middle(q), ring) || inside(c, q); }) : h.planes })).filter((o) => o.planes.length);
    if (!own.length) continue;
    const [{ h: main, n: most, planes }] = own, outline = ring.map(([x, y]) => [x / 2, y / 2]), roof = roofOf(planes, outline);
    if (!roof || roof.top < 2) continue;
    matched++;
    const said = parseFloat(t.height), tall = Math.max(...own.flatMap((o) => o.planes.filter((p) => p.size >= 2).map((p) => p.hi)), roof.top), walls = wall?.(t);
    // A much lower height on the map is a mistake or an older building. A higher one can be a spire, or newer than the survey, so it stays.
    if (said > 0 && (said < roof.top - Math.max(5, roof.top * 0.3) || said > tall + Math.max(5, tall * 0.3))) { differ.push([Math.abs(said - tall), `${id} ${t["name:en"] ?? t.name ?? ""} (map ${said} m, survey ${roof.top.toFixed(1)} to ${tall.toFixed(1)} m)`]); if (said < roof.top) delete t.height; }
    const known = parseFloat(t.height) > 0;
    if (!known) added++;
    if (plain.includes(id)) { if (!known) t.height = roof.top.toFixed(1); continue; }
    if (sectioned(ring)) { if (!known) t.height = roof.top.toFixed(1); continue; }
    const tint = (color) => ({ ...(color && { "roof:colour": color }), ...(walls && { "building:colour": walls }) });
    if (inPlanes(own.flatMap((o) => o.planes), size, { church, close: here }) && !(known && said > tall + 8)) {
      let k = 0;
      for (const o of own) for (const p of o.planes) {
        const at = tidy((p.at ??= p.ring.map(local)));
        if (p.size < 1.5 || p.hi < 2 || !at || area(at) < 1.5 || p.holes) continue;
        section(b, k++, at, { height: p.hi.toFixed(1), ...(p.tilt >= 5 && p.hi - p.lo >= 0.5 && { "roof:shape": "skillion", "roof:height": (p.hi - p.lo).toFixed(1), "roof:direction": String(p.faces) }), ...tint(o.h.color) });
      }
      if (k > 1) { fine++; if (!known) t.height = tall.toFixed(1); continue; }
      sections.length -= k;
    }
    // A row that the map draws as one block, and a block with yards.
    const several = own.filter((o) => o.n >= all * 0.05);
    if (several.length > 1 && most < all * 0.8 && several.reduce((s, o) => s + o.n, 0) >= all * 0.68) {
      several.forEach((o, k) => { const line = o.h.ring.map(([x, y]) => [x - o.h.ring[0][0], y - o.h.ring[0][1]]), r = roofOf(o.h.planes, line); section(b, k, o.h.at, { height: r.top.toFixed(1), ...(r.rise >= 1 && SHAPE[r.kind] && { "roof:shape": SHAPE[r.kind], "roof:height": Math.min(r.rise, r.top - 2).toFixed(1), ...(r.across && r.kind === 3 && { "roof:orientation": "across" }) }), ...tint(o.h.color) }); });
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

export const MUNICH_PHOTO = { country: "de", area: MUNICH, read: munichPhoto, source: { ...LDBV, name: `${LDBV.name}, aerial photo DOP40, edited by OpenCities`, url: `${LDBV.url}dop40` } };
