// Walls that stand in exactly the same place flicker, because the viewer can't tell which one is in front.
// This moves the one behind a few centimeters into its building. Run it after every script that draws buildings:
//   node site/scripts/art/brisbane-seams.mjs [place folder]
// LIST=1 only says which wall goes behind which, with the square meters that they share.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const folder = process.argv[2] ?? "places/au/brisbane", read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const { exact, from } = project(read("place.json").center), meters = ([lat, lon]) => exact({ lat, lon }).map((v) => v / 2);
/** Meters: walls closer than this are in the same place, in one building and in two, and how far the one behind moves. */
const SAME = 0.025, BESIDE = 0.15, BACK = 0.1, CELL = 40;
const spin = (ring) => Math.sign(ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - y * u; }, 0));

const made = new Map(readdirSync(join(folder, "buildings")).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), read(`buildings/${f}`).sections ?? []]).filter(([, s]) => s.length)
  .map(([id, sections]) => [id, sections.map((s) => ({ base: s.base ?? 0, top: s.top, look: `${s.wall ?? ""} ${s.windows ?? "auto"}`, plain: s.windows === "none", ring: s.outline.map(meters), moved: false }))]));
const scene = read("scene.json"), ringOf = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i] / 2, flat[2 * i + 1] / 2]), map = [
  ...scene.buildings.map(([id, high, ...flat]) => ({ id, base: 0, top: high / 2, ring: ringOf(flat) })),
  ...(scene.parts ?? []).map((p) => ({ id: p[9], base: p[1] / 2, top: p[0] / 2, ring: ringOf(p.slice(10)) })),
].filter((b) => !made.has(b.id)).map((b) => ({ ...b, look: "map" }));

/** Every side of every outline, and the squares that it crosses. */
function wallsOf() {
  const walls = [], cells = new Map();
  const put = (id, n, s) => {
    const turn = spin(s.ring);
    s.ring.forEach((a, edge) => {
      const b = s.ring[(edge + 1) % s.ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (long < 0.5) return;
      const [p, q] = turn > 0 ? [a, b] : [b, a], i = walls.push({ id, n, s, edge, long, p, q, way: [(q[0] - p[0]) / long, (q[1] - p[1]) / long] }) - 1;
      const span = (k) => [Math.floor((Math.min(p[k], q[k]) - 1) / CELL), Math.floor((Math.max(p[k], q[k]) + 1) / CELL)], [x0, x1] = span(0), [y0, y1] = span(1);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const k = `${x} ${y}`; cells.get(k)?.add(i) ?? cells.set(k, new Set([i])); }
    });
  };
  for (const [id, sections] of made) sections.forEach((s, n) => put(id, n, s));
  for (const b of map) put(b.id, null, b);
  return { walls, cells };
}
/** How many square meters two walls share. */
function shared(a, b) {
  const high = Math.min(a.s.top, b.s.top) - Math.max(a.s.base, b.s.base), close = a.id === b.id ? SAME : BESIDE;
  if (high < 0.3 || a.way[0] * b.way[0] + a.way[1] * b.way[1] < 0.9995) return 0;
  const off = ([x, y]) => Math.abs((x - a.p[0]) * -a.way[1] + (y - a.p[1]) * a.way[0]), on = ([x, y]) => (x - a.p[0]) * a.way[0] + (y - a.p[1]) * a.way[1];
  if (off(b.p) > close || off(b.q) > close) return 0;
  return Math.max(0, Math.min(a.long, on(b.q)) - Math.max(0, on(b.p))) * high;
}
/** For each wall that has to move, the walls in front of it. */
function pairs() {
  const { walls, cells } = wallsOf(), front = new Map(), seen = new Set(), told = new Map();
  for (const set of cells.values()) for (const i of set) for (const j of set) {
    if (i >= j || seen.has(i * 1e6 + j)) continue;
    seen.add(i * 1e6 + j);
    const a = walls[i], b = walls[j];
    // Two plain walls of one color look the same, so nobody sees them change places.
    if ((a.n === null && b.n === null) || a.s === b.s || (a.id === b.id && a.s.look === b.s.look && a.s.plain)) continue;
    const size = shared(a, b);
    if (size < 1) continue;
    // The smaller piece is a detail on the larger one. Of two alike, the later one was meant to cover the first. What only the map has stays where it is.
    const [tallA, tallB] = [a.s.top - a.s.base, b.s.top - b.s.base], detail = a.id === b.id && Math.abs(tallA - tallB) > 0.5 * Math.max(tallA, tallB);
    const behind = a.n === null ? b : b.n === null ? a : detail ? (tallA > tallB ? a : b) : i < j ? a : b, other = behind === a ? b : a;
    front.get(behind)?.add(other) ?? front.set(behind, new Set([other]));
    const say = (w) => `${w.id} ${w.n ?? ""} [${w.s.look} ${w.s.base}-${w.s.top}]`, t = `${say(behind)} goes behind ${say(other)}`;
    told.set(t, (told.get(t) ?? 0) + size);
  }
  return { front, told };
}
/** Moves some sides of an outline inward. Each corner goes to where its two sides now meet. */
function moved(ring, by) {
  const turn = spin(ring), sides = ring.map(([x, y], i) => { const [u, v] = ring[(i + 1) % ring.length], d = Math.hypot(u - x, v - y) || 1, k = (by.get(i) ?? 0) * turn, way = [(u - x) / d, (v - y) / d]; return { at: [x - way[1] * k, y + way[0] * k], way, k }; });
  return ring.map((corner, i) => {
    const a = sides.at(i - 1), b = sides[i], cross = a.way[0] * b.way[1] - a.way[1] * b.way[0];
    if (!a.k && !b.k) return corner;
    // On nearly one straight line the corner goes straight in.
    if (Math.abs(cross) < 0.05) { const s = b.k ? b : a; return [corner[0] - s.way[1] * s.k, corner[1] + s.way[0] * s.k]; }
    const t = ((b.at[0] - a.at[0]) * b.way[1] - (b.at[1] - a.at[1]) * b.way[0]) / cross;
    return [a.at[0] + a.way[0] * t, a.at[1] + a.way[1] * t];
  });
}

let sides = 0;
// A wall that moved can meet the next one, so look three times.
for (let round = 0; round < 3; round++) {
  const { front, told } = pairs(), deep = new Map();
  if (process.env.LIST) { for (const [t, size] of [...told].sort((x, y) => y[1] - x[1])) console.log(Math.round(size), t); process.exit(); }
  if (!front.size) break;
  // Three walls in one place need three depths.
  const depth = (w, path = new Set()) => {
    if (deep.has(w) || path.has(w)) return deep.get(w) ?? 0;
    path.add(w);
    const d = front.has(w) ? 1 + Math.max(...[...front.get(w)].map((o) => depth(o, path))) : 0;
    path.delete(w);
    deep.set(w, d);
    return d;
  };
  const back = new Map();
  for (const w of front.keys()) (back.get(w.s) ?? back.set(w.s, new Map()).get(w.s)).set(w.edge, depth(w) * BACK);
  for (const [s, by] of back) { s.ring = moved(s.ring, by); s.moved = true; sides += by.size; }
}
let files = 0;
for (const [id, sections] of made) {
  if (!sections.some((s) => s.moved)) continue;
  // Only the numbers of these outlines change, so the rest of the file stays as it was written.
  const file = join(folder, "buildings", `${id}.json`), old = JSON.parse(readFileSync(file, "utf8")).sections;
  let n = -1;
  const text = readFileSync(file, "utf8").replace(/("outline"\s*:\s*)(\[\s*(?:\[[^\]]*\]\s*,?\s*)*\])/g, (all, key, outline) => {
    const s = sections[++n];
    if (!s.moved) return all;
    const next = s.ring.flatMap((p, i) => { const was = old[n].outline[i], now = from(p.map((v) => v * 2)); return Math.hypot(...meters(was).map((v, k) => v - p[k])) < 0.005 ? was : [+now.lat.toFixed(7), +now.lon.toFixed(7)]; });
    let k = 0;
    return key + outline.replace(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g, () => next[k++]);
  });
  if (n + 1 !== sections.length) throw new Error(`Can't read the outlines of ${id}`);
  writeFileSync(file, text);
  files++;
}
console.log(`Brisbane walls: ${sides} sides in ${files} buildings moved back.`);
