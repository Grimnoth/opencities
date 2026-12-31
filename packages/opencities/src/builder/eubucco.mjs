// Buildings of North Rhine-Westphalia from the state's own 3D model (LoD2), as EUBUCCO v0.1 shares them for all of Europe under the ODbL.
// `nrw.mjs` reads the model itself, with every roof. Use this one while the state's download server doesn't answer: it knows only how high the walls are.
// It is one file of 67 GB for Germany (https://flatgeobuf.org), with an index of where everything stands, so only the pieces inside a box are downloaded.
import { getBytes } from "./net.mjs";

const FILE = "https://data.source.coop/abry-tudelft/eubucco/flatgeobuf/country/DEU.fgb";
const NODE = 40, MAGIC = 8;

/** A table in a FlatBuffer: where field `i` stands, or 0 when it was left out. */
const field = (b, table, i) => { const v = table - b.readInt32LE(table); return 4 + i * 2 < b.readUInt16LE(v) && b.readUInt16LE(v + 4 + i * 2) ? table + b.readUInt16LE(v + 4 + i * 2) : 0; };
const follow = (b, at) => at + b.readUInt32LE(at);

/** What the start of the file says: how many buildings there are, how the index is divided, and the names and types of the columns. */
export function readHeader(b, start = MAGIC) {
  const table = follow(b, start + 4), count = field(b, table, 8), size = field(b, table, 9), cols = follow(b, field(b, table, 7)), columns = [];
  for (let i = 0; i < b.readUInt32LE(cols); i++) {
    const c = follow(b, cols + 4 + i * 4), name = follow(b, field(b, c, 0)), type = field(b, c, 1);
    columns.push({ name: b.toString("utf8", name + 4, name + 4 + b.readUInt32LE(name)), type: type ? b[type] : 0 });
  }
  return { count: Number(b.readBigUInt64LE(count)), size: size ? b.readUInt16LE(size) : 16, columns, end: start + 4 + b.readUInt32LE(start) };
}

/** The index is a tree, written from its root to its leaves. Gives the first and last node of each level, the leaves first. */
export function levelsOf(count, size) {
  if (!(size > 1 && count > 0)) throw new Error("The index of the state's buildings came back in another form.");
  const many = [count];
  while (many.at(-1) > 1) many.push(Math.ceil(many.at(-1) / size));
  let from = many.reduce((s, n) => s + n, 0);
  return many.map((n) => [(from -= n), from + n]);
}

const BYTES = [1, 1, 1, 2, 2, 4, 4, 8, 8, 4, 8];
/** One building: its columns by name, and its outer ring as [longitude, latitude] corners. */
export function readFeature(b, start, columns) {
  const table = follow(b, start + 4), shape = field(b, table, 0), values = field(b, table, 1), out = { ring: [] };
  if (shape) {
    let g = follow(b, shape);
    // The largest piece comes first in a shape of several.
    const parts = field(b, g, 7);
    if (parts) { const list = follow(b, parts); g = follow(b, list + 4); }
    const xy = field(b, g, 1), ends = field(b, g, 0), at = xy && follow(b, xy), last = ends && b.readUInt32LE(follow(b, ends)) ? b.readUInt32LE(follow(b, ends) + 4) : at ? b.readUInt32LE(at) / 2 : 0;
    for (let i = 0; i < last; i++) out.ring.push([b.readDoubleLE(at + 4 + i * 16), b.readDoubleLE(at + 12 + i * 16)]);
  }
  if (values) {
    const at = follow(b, values), end = at + 4 + b.readUInt32LE(at);
    for (let p = at + 4; p < end; ) {
      const { name, type } = columns[b.readUInt16LE(p)], long = BYTES[type] ?? 4 + b.readUInt32LE(p + 2);
      out[name] = type === 10 ? b.readDoubleLE(p + 2) : type === 9 ? b.readFloatLE(p + 2) : BYTES[type] ? b.readIntLE(p + 2, Math.min(6, long)) : b.toString("utf8", p + 6, p + 2 + long);
      p += 2 + long;
    }
  }
  return out;
}

/** Joins pieces that stand close together in the file, so there are fewer requests. `list` holds [first, end], in order. */
export const joinNear = (list, gap) => list.reduce((out, [a, b]) => { const last = out.at(-1); if (last && a - last[1] <= gap) last[1] = Math.max(last[1], b); else out.push([a, b]); return out; }, []);

/** Every building the state measured inside a box of [south, west, north, east]: its outline, and the height of its walls in meters. */
export async function nrwWalls([s, w, n, e], say = () => {}) {
  const read = (from, end) => getBytes(FILE, { range: [from, end - from], timeout: 120_000 });
  const { count, size, columns, end } = readHeader(await read(0, 16_384)), levels = levelsOf(count, size), first = end + levels[0][1] * NODE;
  say("Reading walls that North Rhine-Westphalia's survey office measured...");
  let wanted = [[0, 1]], found = [];
  for (let level = levels.length - 1; level >= 0; level--) {
    const next = [];
    await inTurn(joinNear(wanted, 200), async ([a, b]) => {
      const nodes = await read(end + a * NODE, end + b * NODE);
      for (let i = 0; i < b - a; i++) {
        const at = i * NODE;
        if (nodes.readDoubleLE(at) > e || nodes.readDoubleLE(at + 16) < w || nodes.readDoubleLE(at + 8) > n || nodes.readDoubleLE(at + 24) < s) continue;
        const to = Number(nodes.readBigUInt64LE(at + 32));
        if (level) next.push([to, Math.min(to + size, levels[level - 1][1])]); else found.push(to);
      }
    });
    wanted = next.sort((a, b) => a[0] - b[0]);
  }
  if (!found.length) return [];
  found.sort((a, b) => a - b);
  // A building takes a few hundred bytes. Its first four say how many, so a long last one is asked for again.
  const out = [], ROOM = 4096;
  await inTurn(joinNear(found.map((f) => [f, f + ROOM]), 100_000), async ([a, b]) => {
    const bytes = await read(first + a, first + b);
    for (const f of found.filter((f) => f >= a && f < b)) {
      const long = bytes.readUInt32LE(f - a) + 4, own = f - a + long <= bytes.length;
      const q = readFeature(own ? bytes : await read(first + f, first + f + long), own ? f - a : 0, columns), m = Number(q.height);
      // The state's own numbers start with DENW. Lower Saxony and Hesse are in the same file.
      if (q.id_source?.startsWith("DENW") && m >= 2 && m <= 200 && q.ring.length > 3) out.push({ ring: q.ring.slice(0, -1), m: Math.round(m * 10) / 10 });
    }
  });
  return out;
}

/** Runs a few requests at a time. */
async function inTurn(list, work) {
  const left = [...list];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let q; (q = left.shift()); ) await work(q); }));
}

/** The model's height stops where the roof begins. The viewer puts a typical roof on a small house by itself, so the walls are all it needs, and the panel never shows them as the building's height. */
export const wallsOnly = (_, __, m) => ({ eaves: m, roof: "flat", wall: "concrete", year: null });
