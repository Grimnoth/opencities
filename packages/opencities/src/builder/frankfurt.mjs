// Frankfurt and the towns up to the Taunus, from what Hesse's survey office shares for each municipality. `hessen.mjs` reads a small town in one go.
// This map covers about 440 square kilometers, so each square is read by itself, and heights are kept every 2 meters while the map is built.
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync, inflateRawSync } from "node:zlib";
import sharp from "sharp";
import { toGrid, topsOf } from "./bavaria.mjs";
import { boxOf, fromMercator, inside, METERS } from "./geo.mjs";
import { HVBG, listed, readBuilding, roofColor } from "./hessen.mjs";
import { squaresIn } from "./munich.mjs";
import { AGENT, cacheDir } from "./net.mjs";

/** From the south bank of the Main to Friedrichsdorf, as [south, west, north, east]. */
export const FRANKFURT = [50.08, 8.5, 50.29, 8.83];
/** What people come to see. Trees stand closest there, and roofs keep every slope: the Römer, the towers, the Palmengarten, the Hauptfriedhof, the temple in Friedrichsdorf, and the castle and spa park of Bad Homburg. */
export const SIGHTS = [[50.1105, 8.6821], [50.1125, 8.672], [50.1235, 8.6565], [50.135, 8.688], [50.25826, 8.64128], [50.2275, 8.611], [50.228, 8.625]];

const SITE = "https://gds.hessen.de", LIST = `${SITE}/INTERSHOP/rest/WFS/HLBG-Geodaten-Site/-/downloadcenter`, KM = 1000, H = { "User-Agent": AGENT };
/** The counties and towns that the map touches, as the office writes them in its folders and files. */
const COUNTIES = /^(Hochtaunus|Kreisfreie Stadt Frankfurt|Kreisfreie Stadt Offenbach|Wetterau|Main-Taunus|Main-Kinzig)/, TOWNS = /Frankfurt|Offenbach|Homburg|Friedrichsdorf|Oberursel|Kronberg|K.nigstein|Steinbach|Wehrheim|Schmitten|Neu.Anspach|Eschborn|Schwalbach|Sulzbach|Bad.Soden|Vilbel|Karben|Rosbach|Maintal|Niederdorfelden|Sch.neck/;
/** The folder of each product in the download center. */
const PRODUCTS = { houses: "3D-Daten/3D-Gebäudemodelle/3D-Gebäudemodelle LoD2", ground: "3D-Daten/Digitales Geländemodell (DGM1)", surface: "3D-Daten/Digitales Oberflächenmodell (DOM1)", photo: "Luftbildinformationen/Digitale Orthophotos DOP20" };

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Does `work` for every item, a few at a time. */
async function each(items, many, work) { const left = [...items]; await Promise.all(Array.from({ length: many }, async () => { while (left.length) await work(left.shift()); })); }
/** What `make` returns, from disk if it was made before. An empty file stands for one that doesn't exist. */
async function kept(name, make) {
  const folder = join(cacheDir, "frankfurt"), file = join(folder, name);
  if (existsSync(file)) return readFileSync(file);
  const bytes = (await make()) ?? Buffer.alloc(0);
  mkdirSync(folder, { recursive: true });
  // Several workers may need the same square at once, so each writes to a file of its own.
  const own = `${file}.${randomUUID()}.part`; writeFileSync(own, bytes);
  try { renameSync(own, file); } catch (e) { rmSync(own, { force: true }); if (!existsSync(file)) throw e; }
  return bytes;
}
async function ask(url, headers = {}) {
  let last;
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch(url, { headers: { ...H, ...headers }, signal: AbortSignal.timeout(300_000) });
      if (r.ok) return r;
      await r.body?.cancel();
      last = new Error(`${new URL(url).host} answered ${r.status}`);
    } catch (e) { last = e; }
    await wait(3000 * (i + 1));
  }
  throw last;
}
/** Part of a file. A negative start counts from the end. */
const part = async (url, at, long) => Buffer.from(await (await ask(url, { Range: at < 0 ? `bytes=${at}` : `bytes=${at}-${at + long - 1}` })).arrayBuffer());
const page = async (path) => JSON.stringify(await (await ask(`${LIST}?${new URLSearchParams({ path, navigation: "all" })}`)).json());

const zips = new Map();
/** Today's addresses of a product's zips for these towns. They hold the date and stop working the next day. */
const zipsOf = (product) => zips.get(product) ?? zips.set(product, (async () => {
  const folder = PRODUCTS[product], counties = new Set([...(await page(folder)).matchAll(/"name":"([^"]+)"/g)].map((m) => m[1]).filter((n) => COUNTIES.test(n))), out = new Set();
  for (const c of counties) for (const [, path] of (await page(`${folder}/${c}`)).matchAll(/"(\/downloadcenter\/[^"]+\.zip)"/g)) out.add(path);
  // Frankfurt's buildings come by district, all together in one packet. Every other packet repeats what the towns have.
  return [...out].filter((p) => { const name = p.split("/").at(-1), city = /Kreisfreie Stadt Frankfurt/.test(p) && product === "houses"; return city ? /^PKT_/.test(name) : !/^PKT_/.test(name) && TOWNS.test(name); }).map((p) => SITE + p.split("/").map(encodeURIComponent).join("/"));
})()).get(product);
const nameOf = (url) => decodeURIComponent(url.split("/").at(-1));
/** One file out of a zip, whose name is written again before the file with a length of its own. */
async function take(url, { name, packed, size, from }) {
  const got = await part(url, from, size + 30 + name.length + 1024), start = 30 + got.readUInt16LE(26) + got.readUInt16LE(28), piece = got.subarray(start, start + size);
  if (piece.length < size) throw new Error(`${name} arrived cut off`);
  return packed ? inflateRawSync(piece) : piece;
}
const inner = (zip, { name, packed, size, from }) => { const start = from + 30 + zip.readUInt16LE(from + 26) + zip.readUInt16LE(from + 28), piece = zip.subarray(start, start + size); return packed ? inflateRawSync(piece) : piece; };
const listOf = async (product, url) => JSON.parse((await kept(`list-${product}-${nameOf(url)}.json`, async () => Buffer.from(JSON.stringify(listed(await part(url, -262144)))))).toString("utf8"));

const wheres = new Map();
/** Where each square of 1 km of a product is: "469,5568" to its zip and file. */
const whereOf = (product) => wheres.get(product) ?? wheres.set(product, (async () => {
  const out = new Map();
  await each(await zipsOf(product), 4, async (url) => { for (const f of await listOf(product, url)) { const m = f.name.match(/_32_(\d+)_(\d+)_1_he\.(tif|jpg)$/); if (m) out.set(`${m[1]},${m[2]}`, { url, f }); } });
  return out;
})()).get(product);
/** The file of one square, as the office made it. Empty past these towns. */
const squareFile = (product, [x, y]) => kept(`${product}-${x}_${y}`, async () => { const at = (await whereOf(product)).get(`${x},${y}`); return at ? take(at.url, at.f) : null; });
/** Heights of a square in decimeters above the sea, one for each meter, from the northwest. 0 where nothing was measured. */
async function heights(product, q) {
  const b = await squareFile(product, q);
  if (!b.length) return null;
  const { data, info } = await sharp(b).toColourspace("b-w").raw({ depth: "float" }).toBuffer({ resolveWithObject: true });
  if (info.channels !== 1 || info.width !== KM) throw new Error("The survey office's heights came back in another form.");
  return Uint16Array.from(new Float32Array(data.buffer, data.byteOffset, KM * KM), (v) => (v > 0 && v < 5000 ? Math.round(v * 10) : 0));
}
/** A square of the photo in pixels, `size` on a side. */
async function photoSquare(q, size) { const b = await squareFile("photo", q); return b.length ? sharp(b).resize(size, size, { kernel: "cubic" }).removeAlpha().raw().toBuffer() : null; }

/** Every measured building, with the color of its roof in the photo. */
export async function frankfurtHouses(box, say = () => {}) {
  say("Reading buildings that Hesse's survey office measured from the air...");
  const out = [], seen = new Set(), [s, w, n, e] = box, OPEN = "<bldg:Building ", CLOSE = "</bldg:Building>";
  const read = (gml) => { const all = []; for (let at = gml.indexOf(OPEN); at >= 0; ) { const end = gml.indexOf(CLOSE, at); if (end < 0) break; all.push(...readBuilding(gml.toString("utf8", at, end))); at = gml.indexOf(OPEN, end); } return all; };
  await each(await zipsOf("houses"), 2, async (url) => {
    const b = await kept(`houses-${nameOf(url)}.json.gz`, async () => {
      const all = [];
      for (const f of await listOf("houses", url)) {
        if (f.name.endsWith(".gml")) all.push(...read(await take(url, f)));
        else if (f.name.endsWith(".zip")) { const zip = await take(url, f); for (const g of listed(zip)) if (g.name.endsWith(".gml")) all.push(...read(inner(zip, g))); }
      }
      return gzipSync(JSON.stringify(all));
    });
    for (const q of JSON.parse(gunzipSync(b))) { const c = boxOf(q.ring), key = `${q.ring[0]} ${q.m}`; if (c[0] <= e && c[2] >= w && c[1] <= n && c[3] >= s && !seen.has(key)) { seen.add(key); out.push(q); } }
  });
  const colors = JSON.parse(gunzipSync(await kept(`colors-${box.map((v) => v.toFixed(3)).join("_")}.json.gz`, async () => {
    // Square by square, so only a few photos are open at a time.
    const found = {}, by = new Map();
    out.forEach((q, i) => { q.at = q.ring.map(([lon, lat]) => toGrid(lat, lon)); const c = boxOf(q.at), k = `${Math.floor((c[0] + c[2]) / 2 / KM)},${Math.floor((c[1] + c[3]) / 2 / KM)}`; (by.get(k) ?? by.set(k, []).get(k)).push(i); });
    await each([...by], 4, async ([k, list]) => {
      const [x, y] = k.split(",").map(Number), t = await photoSquare([x, y], 2500);
      if (!t) return;
      const at = (a, b) => { const c = Math.floor((a / KM - x) * 2500), r = Math.floor((1 - (b / KM - y)) * 2500); if (c < 0 || r < 0 || c > 2499 || r > 2499) return null; const p = (r * 2500 + c) * 3; return [t[p], t[p + 1], t[p + 2]]; };
      for (const i of list) { const c = roofColor(out[i].at, at, Boolean(out[i].roof["roof:shape"])); if (c) found[`${out[i].ring[0]} ${out[i].m}`] = c; }
    });
    return gzipSync(JSON.stringify(found));
  })));
  for (const q of out) { delete q.at; q.color = colors[`${q.ring[0]} ${q.m}`]; }
  return out;
}

/** Heights of a box every 2 meters, as a function of a spot on the grid in meters above the sea, or undefined. */
async function level(product, box) {
  const squares = new Map(), N = KM / 2;
  await each(squaresIn(box), 6, async (q) => { const v = await heights(product, q); if (!v) return; const o = new Uint16Array(N * N); for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) o[r * N + c] = v[r * 2 * KM + c * 2]; squares.set(q.join(), o); });
  return (e, n) => { const x = Math.floor(e / KM), y = Math.floor(n / KM), v = squares.get(`${x},${y}`)?.[(N - 1 - Math.floor((n - y * KM) / 2)) * N + Math.floor((e - x * KM) / 2)]; return v ? v / 10 : undefined; };
}
/** The bare ground of a box, in meters above the sea. */
export async function frankfurtGround(box, say = () => {}) { say("Reading bare ground from Hesse's laser scan..."); const at = await level("ground", box); return (lat, lon) => at(...toGrid(lat, lon)); }
/** How high the roads on bridges are, from the surface model. Uneven spots, such as treetops, give null. */
export async function frankfurtBridges(box, say = () => {}) {
  say("Reading the heights of bridges from Hesse's surface model...");
  const at = await level("surface", box);
  return (lat, lon) => { const [x, y] = toGrid(lat, lon), all = [-2, 0, 2].flatMap((a) => [-2, 0, 2].map((b) => at(x + a, y + b))).filter((v) => v !== undefined).sort((a, b) => a - b); return all.length < 9 || all[6] - all[2] > 0.5 ? null : all[4]; };
}

/** One square photo between two corners, [west, south, east, north]. */
export async function frankfurtPhoto([w, s, e, n], size) {
  const cell = ((n - s) * METERS) / size, fine = [5000, 2500, 1250, 625, 500, 250, 125].filter((k) => KM / k <= Math.max(0.2, cell * 1.05)).at(-1), squares = new Map(), out = Buffer.alloc(size * size * 3), NET = 32, across = Math.ceil(size / NET) + 2;
  await each(squaresIn([s, w, n, e]), 4, async (q) => squares.set(q.join(), await photoSquare(q, fine)));
  // Exact at every 32nd pixel, and straight lines between.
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

const AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
/** The layers of the squares read last, because each square looks a few meters into its neighbors. */
const open = new Map();
const layersOf = (q) => {
  const k = q.join();
  if (!open.has(k)) { open.set(k, Promise.all([heights("surface", q), heights("ground", q), photoSquare(q, KM)])); if (open.size > 48) open.delete(open.keys().next().value); }
  return open.get(k);
};
/** Every treetop in one square, as [east, north, height above the ground]: what stands above the ground, is green in the photo and isn't a house. */
async function topsIn([x, y], near) {
  const EDGE = 6, wide = KM + 2 * EDGE, up = new Float32Array(wide * wide), leaf = new Uint8Array(wide * wide);
  for (const dx of [0, -1, 1]) for (const dy of [0, -1, 1]) {
    const q = [x + dx, y + dy], [top, ground, photo] = await layersOf(q);
    if (!top || !ground) continue;
    const x0 = Math.max(0, EDGE + dx * KM), x1 = Math.min(wide, EDGE + (dx + 1) * KM), y0 = Math.max(0, EDGE + dy * KM), y1 = Math.min(wide, EDGE + (dy + 1) * KM);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const k = (KM - 1 - (j - EDGE - dy * KM)) * KM + i - EDGE - dx * KM, c = k * 3;
      if (top[k] && ground[k]) up[j * wide + i] = Math.max(0, top[k] - ground[k]) / 10;
      if (!photo || (photo[c + 1] >= photo[c] - 2 && photo[c + 1] > photo[c + 2])) leaf[j * wide + i] = 1;
    }
  }
  const e0 = x * KM - EDGE, n0 = y * KM - EDGE;
  for (const ring of near([e0, n0, e0 + wide, n0 + wide])) {
    const [a, b, c, d] = boxOf(ring).map(Math.floor);
    for (let j = Math.max(0, b - 1 - n0); j <= Math.min(wide - 1, d + 1 - n0); j++) for (let i = Math.max(0, a - 1 - e0); i <= Math.min(wide - 1, c + 1 - e0); i++) if (AROUND.some(([p, q]) => inside([e0 + i + 0.5 + p, n0 + j + 0.5 + q], ring))) up[j * wide + i] = 0;
  }
  return topsOf(up, wide, wide, (i, j) => leaf[j * wide + i] === 1).filter(([i, j]) => i >= EDGE && j >= EDGE && i < KM + EDGE && j < KM + EDGE).map(([i, j, m]) => [e0 + i, n0 + j, Math.round(m * 10) / 10]);
}
const roll = (x, y) => { const v = Math.sin((x % 9973) * 12.9898 + (y % 9967) * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Trees where the surface model shows them, `most` in all: every one near what people come to see, and fewer farther away. */
export async function frankfurtTrees(box, { most = 90_000, share: [mine, of] = [0, 1] } = {}) {
  const houses = await frankfurtHouses(box), CELL = 100, grid = new Map(), all = [];
  for (const h of houses) { const ring = h.ring.map(([lon, lat]) => toGrid(lat, lon)), [a, c, d, e] = boxOf(ring).map((v) => Math.floor(v / CELL)); for (let i = a; i <= d; i++) for (let j = c; j <= e; j++) { const k = `${i},${j}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(ring); } }
  const near = ([a, c, d, e]) => { const s = new Set(); for (let i = Math.floor(a / CELL); i <= Math.floor(d / CELL); i++) for (let j = Math.floor(c / CELL); j <= Math.floor(e / CELL); j++) for (const r of grid.get(`${i},${j}`) ?? []) s.add(r); return s; };
  // Several of these can run side by side, each with a share of the squares, because what they find stays on disk.
  await each(squaresIn(box).filter((_, i, l) => Math.floor((i * of) / l.length) === mine || of === 1), 3, async (q) => all.push(...JSON.parse(gunzipSync(await kept(`trees-${q.join("_")}.json.gz`, async () => gzipSync(JSON.stringify(await topsIn(q, near))))))));
  const eyes = SIGHTS.map(([lat, lon]) => toGrid(lat, lon)), list = all.map(([e, n, m]) => ({ e, n, m, far: Math.min(...eyes.map((q) => Math.hypot(q[0] - e, q[1] - n))) })), share = (t, by) => Math.min(1, by / (1 + (t.far / 900) ** 2));
  let by = 60;
  while (by > 0.02 && list.reduce((s, t) => s + share(t, by), 0) > most) by *= 0.95;
  return list.filter((t) => roll(t.e, t.n) < share(t, by)).map(({ e, n, m }) => { const [lon, lat] = fromMercator(e + 0.5 - 500_000, n + 0.5, 9, 0.9996); return { lat, lon, tall: Math.min(35, m), scanned: true }; });
}

export const FRANKFURT_PHOTO = { country: "de", area: FRANKFURT, read: frankfurtPhoto, farSize: [2688, 2048], roads: { color: "#5b5d61", strength: 0.85 }, source: { ...HVBG, name: `${HVBG.name}, aerial photo DOP20, edited by OpenCities` } };
