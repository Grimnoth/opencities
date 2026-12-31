// Forest and mangroves that OpenStreetMap doesn't have, from ESA WorldCover: an open map of the whole world's land, made from satellite pictures with squares of 10 m.
import { inflateSync } from "node:zlib";
import { getBytes } from "./net.mjs";

const FILES = "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_";
/** The credit for it. */
export const WORLDCOVER = { name: "ESA WorldCover project / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, edited by OpenCities", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Forest and mangroves that OpenStreetMap doesn't have" };
/** The credit for its grass, see `grassFrom`. */
export const GRASSLAND = { ...WORLDCOVER, used: "Where wild grass grows on the hills" };
/** Trees and mangroves, in its list of kinds. Plantations of rubber and oil palm count as trees. */
const WOODED = new Set([10, 95]);
/** Every file is 3 degrees wide, in squares of 1/12000 of a degree. */
const DEGREES = 3, ACROSS = 36000, PER = ACROSS / DEGREES;
/** Squares are joined 3 by 3, so an outline is no finer than about 30 m. Woods under 3 hectares and clearings under 1 are left out. */
const JOIN = 3, LEAST = 30, CLEARING = 10;

/** Reads whole tiles of one file, and gives the kind of land at a column and row. */
async function open(south, west) {
  const url = `${FILES}${south < 0 ? "S" : "N"}${String(Math.abs(south)).padStart(2, "0")}${west < 0 ? "W" : "E"}${String(Math.abs(west)).padStart(3, "0")}_Map.tif`, piece = (from, long) => getBytes(url, { range: [from, long], timeout: 60_000 });
  const head = await piece(0, 8);
  if (head.toString("latin1", 0, 2) !== "II" || head.readUInt16LE(2) !== 42) throw new Error("The land cover file came in another form.");
  const start = head.readUInt32LE(4), b = await piece(start, 1024), tags = {};
  for (let i = 0; i < b.readUInt16LE(0); i++) { const p = 2 + i * 12; tags[b.readUInt16LE(p)] = { count: b.readUInt32LE(p + 4), value: b.readUInt32LE(p + 8) }; }
  const size = tags[322].value, wide = Math.ceil(tags[256].value / size), n = tags[324].count;
  if (tags[256].value !== ACROSS || tags[259].value !== 8 || (tags[317]?.value ?? 1) !== 1) throw new Error("The land cover file is packed in a way that can't be read here.");
  const [at, long] = [await piece(tags[324].value, n * 4), await piece(tags[325].value, n * 4)], tiles = new Map();
  return {
    size,
    async load(i, j) { const k = j * wide + i; if (!tiles.has(k)) tiles.set(k, inflateSync(await piece(at.readUInt32LE(k * 4), long.readUInt32LE(k * 4)))); },
    read: (x, y) => tiles.get(Math.floor(y / size) * wide + Math.floor(x / size))[(y % size) * size + (x % size)],
  };
}

/** Outlines of the marked squares of a grid, as rings of corners. A patch around a large clearing is cut in two, because a ring can't have a hole. Smaller clearings are filled. */
export function outlinesOf(marked, wide, high, { least = LEAST, clearing = CLEARING } = {}) {
  const rings = [], on = (set, x, y) => x >= 0 && y >= 0 && x < wide && y < high && set.has(y * wide + x);
  /** Squares that touch by a side, starting from one. */
  const patch = (from, inside, seen) => { const all = [from]; seen.add(from); for (let q = 0; q < all.length; q++) { const x = all[q] % wide, y = Math.floor(all[q] / wide); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const k = b * wide + a; if (inside(a, b) && !seen.has(k)) { seen.add(k); all.push(k); } } } return all; };
  const work = [new Set(marked)];
  while (work.length) {
    const set = work.pop(), seen = new Set();
    for (const s of set) {
      if (seen.has(s)) continue;
      const mine = new Set(patch(s, (a, b) => on(set, a, b), seen));
      if (mine.size < least) continue;
      let [x0, y0, x1, y1] = [wide, high, 0, 0];
      for (const k of mine) { const x = k % wide, y = Math.floor(k / wide); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      // What can't be reached from outside is a clearing.
      const W = x1 - x0 + 3, H = y1 - y0 + 3, out = new Uint8Array(W * H), line = [0], bare = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !on(mine, i + x0 - 1, j + y0 - 1);
      out[0] = 1;
      for (let q = 0; q < line.length; q++) { const i = line[q] % W, j = Math.floor(line[q] / W); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (bare(a, b) && !out[b * W + a]) { out[b * W + a] = 1; line.push(b * W + a); } }
      const inner = new Set();
      let cut = null;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const k = (j + y0 - 1) * wide + i + x0 - 1;
        if (!bare(i, j) || out[j * W + i] || inner.has(k)) continue;
        const hole = patch(k, (a, b) => bare(a - x0 + 1, b - y0 + 1) && !out[(b - y0 + 1) * W + a - x0 + 1], inner);
        if (hole.length < clearing) for (const q of hole) mine.add(q); else cut ??= hole;
      }
      if (cut) {
        // Through the middle of the clearing, across the patch's longer side. The halves share one row, so no gap shows between them.
        const mid = cut[cut.length >> 1], tall = y1 - y0 > x1 - x0, of = tall ? (k) => Math.floor(k / wide) : (k) => k % wide, at = of(mid);
        const [a, b] = [[...mine].filter((k) => of(k) <= at), [...mine].filter((k) => of(k) >= at)];
        if (a.length < mine.size && b.length < mine.size) { work.push(new Set(a), new Set(b)); continue; }
      }
      // Around the outside, with the patch on the left.
      const first = [...mine].reduce((a, b) => Math.min(a, b)), ring = [], sx = first % wide, sy = Math.floor(first / wide);
      let x = sx, y = sy, way = 0;
      const AHEAD = [[1, 0], [0, 1], [-1, 0], [0, -1]], RIGHT = [[0, 0], [-1, 0], [-1, -1], [0, -1]], LEFT = [[0, -1], [0, 0], [-1, 0], [-1, -1]];
      do {
        ring.push([x + AHEAD[way][0] / 2, y + AHEAD[way][1] / 2]);
        x += AHEAD[way][0]; y += AHEAD[way][1];
        const l = on(mine, x + LEFT[way][0], y + LEFT[way][1]), r = on(mine, x + RIGHT[way][0], y + RIGHT[way][1]);
        if (!r) way = (way + 1) % 4; else if (l) way = (way + 3) % 4;
      } while (x !== sx || y !== sy || way !== 0);
      rings.push(ring);
    }
  }
  return rings;
}

/** Drops corners that are less than `off` from the line between their neighbors. */
function plain(ring, off) {
  const far = ([x, y], [a, b], [c, d]) => { const l = Math.hypot(c - a, d - b); return l ? Math.abs((c - a) * (b - y) - (a - x) * (d - b)) / l : Math.hypot(x - a, y - b); };
  const half = Math.floor(ring.length / 2), part = (list) => { const keep = new Set([0, list.length - 1]), todo = [[0, list.length - 1]]; while (todo.length) { const [a, b] = todo.pop(); let most = off, at = -1; for (let i = a + 1; i < b; i++) { const d = far(list[i], list[a], list[b]); if (d > most) [most, at] = [d, i]; } if (at > 0) { keep.add(at); todo.push([a, at], [at, b]); } } return list.filter((_, i) => keep.has(i)); };
  return [...part(ring.slice(0, half + 1)).slice(0, -1), ...part([...ring.slice(half), ring[0]]).slice(0, -1)];
}

/** The kind of land at a spot, for any spot inside a box of [south, west, north, east]. `step` is the size of what is asked about, in squares. */
async function coverIn([s, w, n, e], step) {
  const files = new Map(), wide = Math.ceil((e - w) * PER / step) * step, high = Math.ceil((n - s) * PER / step) * step;
  const spot = (lat, lon) => { const a = Math.floor(lat / DEGREES) * DEGREES, b = Math.floor(lon / DEGREES) * DEGREES; return [`${a}/${b}`, a, b, Math.min(ACROSS - 1, Math.floor((lon - b) * PER)), Math.min(ACROSS - 1, Math.floor((a + DEGREES - lat) * PER))]; };
  // The last tiles of a file are only 160 squares wide, so the steps are smaller than that.
  for (let y = 0; y <= high; y += 128) for (let x = 0; x <= wide; x += 128) for (const [dy, dx] of [[0, 0], [127, 0], [0, 127], [127, 127]]) {
    const [k, a, b, i, j] = spot(n - (y + dy + 0.5) / PER, w + (x + dx + 0.5) / PER);
    if (!files.has(k)) files.set(k, await open(a, b));
    const f = files.get(k);
    await f.load(Math.floor(i / f.size), Math.floor(j / f.size));
  }
  return (lat, lon) => { const [k, , , i, j] = spot(lat, lon); return files.get(k).read(i, j); };
}

/** Woods inside a box of [south, west, north, east], in the form OpenStreetMap gives them. `rock` says where the ground is a bare wall. */
export async function woodsFrom([s, w, n, e], say = () => {}, rock = () => false) {
  say("Reading forest and mangroves from ESA WorldCover...");
  const step = JOIN / PER, wide = Math.ceil((e - w) / step), high = Math.ceil((n - s) / step), kind = await coverIn([s, w, n, e], JOIN), marked = [];
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
    let trees = 0;
    for (let a = 0; a < JOIN; a++) for (let b = 0; b < JOIN; b++) if (WOODED.has(kind(n - (y * JOIN + a + 0.5) / PER, w + (x * JOIN + b + 0.5) / PER))) trees++;
    if (trees * 2 > JOIN * JOIN && !rock(n - (y + 0.5) * step, w + (x + 0.5) * step)) marked.push(y * wide + x);
  }
  return outlinesOf(marked, wide, high).map((r) => plain(r, 0.6)).filter((r) => r.length > 2).map((r, i) => { const geometry = r.map(([x, y]) => ({ lat: n - y * step, lon: w + x * step })); return { type: "way", id: `worldcover-${i}`, tags: { natural: "wood" }, geometry: [...geometry, geometry[0]] }; });
}

/** Grassland in its list of kinds. It counts lawns too, so whoever asks leaves those out with `keep`. */
const GRASS = 30;
/** Grass inside a box, as rings of { lat, lon }. Patches under about 3,000 square meters, mostly yards, are left out, and holes under about 500 are filled. `read` gives the kind of land at a spot, for a test. */
export async function grassFrom([s, w, n, e], keep, read) {
  const kind = read ?? (await coverIn([s, w, n, e], 1)), wide = Math.ceil((e - w) * PER), high = Math.ceil((n - s) * PER), marked = [];
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) { const at = { lat: n - (y + 0.5) / PER, lon: w + (x + 0.5) / PER }; if (kind(at.lat, at.lon) === GRASS && keep(at)) marked.push(y * wide + x); }
  return outlinesOf(marked, wide, high, { least: 40, clearing: 7 }).map((r) => plain(r, 0.6)).filter((r) => r.length > 2).map((r) => r.map(([x, y]) => ({ lat: n - y / PER, lon: w + x / PER })));
}
