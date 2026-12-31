// Which stone the walls of an old building are, for a city built in two. Glasgow is the example: pale local sandstone until about 1890, and red sandstone that came by rail after that.
// The captions of photos say it for some, and their neighbors usually match, so the rest follow the ones nearest to them.
import { area, boxOf, inside, METERS, middle } from "./geo.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.find((m) => m.role === "outer" && m.geometry)?.geometry ?? []).filter(Boolean);
/** A number from 0 to 1 that is always the same for one name. */
const roll = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32; };

const CELL = 60;
class Near {
  constructor() { this.cells = new Map(); }
  add([x0, y0, x1, y1], v) { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const k = `${i},${j}`; if (this.cells.has(k)) this.cells.get(k).push(v); else this.cells.set(k, [v]); } }
  *at([x0, y0, x1, y1]) { const seen = new Set(); for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (const v of this.cells.get(`${i},${j}`) ?? []) if (!seen.has(v)) { seen.add(v); yield v; } }
}
const gap = ([x, y], ring) => { if (inside([x, y], ring)) return 0; let best = Infinity; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)); }); return best; };

/**
 * Says which stone each building is, as a map from the building to its stone. `listed` holds [stone, sure, [[lat, lon], ...]] for each building that somebody described. Where `sure` is false, nobody named its stone, so it only counts half when its neighbors are guessed.
 * `far(tags, size, eaves, rise)` says how many meters away a described building may tell about another one, and 0 for one that looks too new to be stone. Those that qualify take the stone of a neighbor they touch, or else one that is common close by. Only the kinds in `spread` are passed on. `known` gives the stone of a building by its map id, where a photo shows that this guess is wrong.
 */
export function stonesOf(buildings, listed, center, far, spread, known = {}) {
  const kinds = new Set(spread);
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180), to = (lat, lon) => [(lon - center[1]) * kx, (lat - center[0]) * METERS], out = new Map(), shapes = new Near(), all = [];
  for (const b of buildings) {
    const ring = lineOf(b).map((q) => to(q.lat, q.lon));
    if (ring.length < 4) continue;
    const eaves = b.official?.eaves ?? parseFloat(b.tags?.height), one = { b, ring, box: boxOf(ring), size: Math.abs(area(ring)) * 4, eaves }; // `area` expects half meters.
    one.far = far(b.tags ?? {}, one.size, eaves, b.official?.rise ?? 0);
    all.push(one); shapes.add(one.box, one);
  }
  // What a caption says about a building itself. A point can lie on the pavement in front of it.
  const spots = [];
  for (const [stone, sure, points] of listed) for (const p of points) {
    const at = to(...p);
    if (kinds.has(stone)) spots.push([at, stone, sure ? 1 : 0.5]);
    if (!sure) continue;
    let best = 12, hit = null;
    for (const s of shapes.at([at[0] - 12, at[1] - 12, at[0] + 12, at[1] + 12])) { if (s.size < 40) continue; const d = gap(at, s.ring); if (d < best) [best, hit] = [d, s]; }
    if (hit) { out.set(hit.b, stone); hit.told = true; }
  }
  for (const s of all) if (known[s.b.id]) { out.set(s.b, known[s.b.id]); s.told = true; }
  // A row was mostly built at once, so what touches it and is about as tall is the same stone. So is a stair tower that the map draws by itself.
  let front = all.filter((s) => s.told && kinds.has(out.get(s.b)));
  for (let step = 0; step < 6 && front.length; step++) {
    const next = [];
    for (const s of front) for (const o of shapes.at([s.box[0] - 1, s.box[1] - 1, s.box[2] + 1, s.box[3] + 1])) {
      if (o === s || out.has(o.b) || !(o.size < 60 && o.eaves > 8 || o.far && Math.abs(o.eaves - s.eaves) < 2.5)) continue;
      if (o.ring.some((q) => gap(q, s.ring) < 0.6) || s.ring.some((q) => gap(q, o.ring) < 0.6)) { out.set(o.b, out.get(s.b)); next.push(o); }
    }
    front = next;
  }
  const grid = new Near();
  for (const s of spots) grid.add([s[0][0], s[0][1], s[0][0], s[0][1]], s);
  for (const s of all) {
    if (!s.far || out.has(s.b)) continue;
    const [x, y] = middle(s.ring), votes = {}, reach = s.far;
    for (const [at, stone, sure] of grid.at([x - reach, y - reach, x + reach, y + reach])) { const d = Math.hypot(at[0] - x, at[1] - y); if (d < reach) votes[stone] = (votes[stone] ?? 0) + sure / (d + 30) ** 2.5; }
    const total = Object.values(votes).reduce((a, v) => a + v, 0);
    if (!total) continue;
    // Where both are common, each street keeps to one.
    let pick = roll(s.b.tags?.["addr:street"] ?? `${Math.round(x / 120)},${Math.round(y / 120)}`) * total;
    for (const [stone, v] of Object.entries(votes).map(([k, v]) => [k, v]).sort()) { pick -= v; if (pick <= 0) { out.set(s.b, stone); break; } }
  }
  return out;
}

/**
 * Paints each building in its stone, unless the map records its own color or material. `colors` holds a few shades for each stone, because no two are the same age or as clean.
 * A roof without a color of its own would be painted like the walls, so it gets one of `slates`.
 */
export function paintStone(buildings, stones, colors, slates, sections = []) {
  const byId = new Map();
  for (const [b, stone] of stones) {
    const t = b.tags ?? (b.tags = {}), shades = colors[stone];
    if (!shades || t["building:colour"] || t["building:material"]) continue;
    const paint = { "building:colour": shades[Math.floor(roll(b.id) * shades.length)] };
    if (!t["roof:colour"] && !t["roof:material"]) paint["roof:colour"] = slates[Math.floor(roll(`${b.id} roof`) * slates.length)];
    Object.assign(t, paint); byId.set(b.id, paint);
    // Sloping roofs that the scan measured, and each of the buildings that the map draws as one.
    for (const o of b.official ? [b.official, ...(b.official.pieces ?? [])] : []) { o.walls = paint["building:colour"]; o.color ||= paint["roof:colour"] ?? ""; }
  }
  // The towers and wings that the scan found belong to the same building.
  for (const s of sections) { const paint = byId.get(Math.floor(s.id / 100)); if (paint) s.tags = { ...paint, ...s.tags }; }
  return byId.size;
}
