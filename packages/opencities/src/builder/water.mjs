// Lays the sea, lakes and rivers level. World heights and laser scans both measure water badly: they blur the towers, ships and cliffs on its shore into it, so it rose into hills, and in some places they hold the seabed instead. The site does this when it prepares a place, so it helps every map without building one again. The place's own scene.json keeps what was measured.
import { finerOf } from "../engine/fine.ts";
import { groundOf } from "../engine/hills.ts";

/** How far a false hill in a river may reach along it, in meters. A true slope is longer, and stays. */
const REACH = 120;
/** A river steeper than this keeps its own heights. */
const STEEP = 0.01;
/** World heights are never kept below this, so a map whose lowest spot lies here has the seabed in it. */
const SEABED = -4.9;
const SEA = 2, FRESH = 1;
/** Around a landmark that stands in the water, the water comes down to its level by this much for each meter away from it. */
const EASE = 0.02;

/** Marks the spots of the height grid that lie in one of the outlines, which are in half meters. */
function fill(rings, { half, across }, out, value) {
  const cell = (2 * half) / (across - 1);
  for (const r of rings ?? []) {
    const n = r.length >> 1, x = (i) => (r[i * 2] / 2 + half) / cell, y = (i) => (half - r[i * 2 + 1] / 2) / cell, rows = new Map();
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [a, b] = y(i) < y(j) ? [i, j] : [j, i], [x0, y0, x1, y1] = [x(a), y(a), x(b), y(b)];
      // The outlines end exactly at the map's edge, so its last rows are read just inside it.
      for (let row = Math.max(0, Math.ceil(y0 - 0.001)); row < across; row++) { const seen = Math.min(Math.max(row, 0.001), across - 1.001); if (seen < y0) continue; if (seen >= y1) break; const at = x0 + ((x1 - x0) * (seen - y0)) / (y1 - y0), l = rows.get(row); if (l) l.push(at); else rows.set(row, [at]); }
    }
    for (const [row, cuts] of rows) { cuts.sort((a, b) => a - b); for (let i = 0; i + 1 < cuts.length; i += 2) for (let c = Math.max(0, Math.ceil(cuts[i])); c <= Math.min(across - 1, cuts[i + 1]); c++) out[row * across + c] = value; }
  }
}

/** Which spots of the height grid are sea (2), other water (1) or land (0). */
export function wetOf(scene) {
  const { hills } = scene, wet = new Uint8Array(hills.across ** 2);
  fill(scene.water, hills, wet, FRESH);
  if (!scene.inland && scene.land?.length) { const land = new Uint8Array(wet.length); fill(scene.land, hills, land, 1); land.forEach((l, k) => { if (!l) wet[k] = SEA; }); }
  fill(scene.islands, hills, wet, 0);
  return wet;
}

const ranked = (sorted, t) => sorted[Math.floor((sorted.length - 1) * t)];

/** How high the sea lies on a map, in meters above its zero, or null where its heights don't agree on one. */
export function seaOf(heights, low = 0) {
  if (heights.length < 20) return null;
  const sorted = Float32Array.from(heights).sort(), count = new Map(), real = Math.max(0, -low);
  for (const v of sorted) { const b = Math.round(v * 2) / 2; count.set(b, (count.get(b) ?? 0) + 1); }
  const [usual, times] = [...count].reduce((a, b) => (b[1] > a[1] ? b : a)), seabed = low <= SEABED && usual < 1;
  // Most of a sea has one height. That is where the tide stood when it was measured, so the bridges and ships on the map fit it.
  const level = !seabed && times > sorted.length * 0.35 ? ranked(sorted.filter((v) => Math.abs(v - usual) <= 0.5), 0.5) : real;
  return ranked(sorted, 0.5) > level + 10 ? null : Math.round(level * 10) / 10;
}

/** The new heights of a grid, in meters, with its water level. */
export function levelled(up, wet, { half, across, low = 0 }, most = Infinity, stands = new Set()) {
  const out = Float32Array.from(up), size = up.length, cell = (2 * half) / (across - 1), sea = [], beside = (k, use) => { const x = k % across, y = (k - x) / across; for (let j = Math.max(0, y - 1); j <= Math.min(across - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(across - 1, x + 1); i++) if (i !== x || j !== y) use(j * across + i); };
  for (let k = 0; k < size; k++) if (wet[k] === SEA) sea.push(up[k]);
  const found = seaOf(sea, low), level = found === null ? null : Math.min(found, most);
  if (level !== null) for (let k = 0; k < size; k++) if (wet[k] === SEA) { out[k] = level; beside(k, (q) => { if (!wet[q] && out[q] < level) out[q] = level; }); }
  // Water that touches is looked at together.
  const seen = new Uint8Array(size);
  for (let first = 0; first < size; first++) {
    if (seen[first] || wet[first] !== FRESH) continue;
    const pool = [first]; let tidal = false, x0 = across, x1 = 0, y0 = across, y1 = 0; seen[first] = 1;
    for (let q = 0; q < pool.length; q++) {
      const x = pool[q] % across, y = (pool[q] - x) / across; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      beside(pool[q], (k) => { if (wet[k] === SEA) tidal = level !== null; else if (wet[k] && !seen[k]) { seen[k] = 1; pool.push(k); } });
    }
    const was = Float32Array.from(pool, (k) => up[k]).sort(), long = Math.hypot(x1 - x0 + 1, y1 - y0 + 1) * cell;
    if (!tidal && (ranked(was, 0.9) - ranked(was, 0.1)) / long > STEEP) continue;
    // First every spot takes the lowest height within reach along the water, then the highest of those. That cuts off what is shorter than twice the reach, and leaves a river its fall.
    let now = new Map(pool.map((k) => [k, out[k]]));
    const reach = Math.max(1, Math.round(REACH / cell));
    for (const pick of [Math.min, Math.max]) for (let n = 0; n < reach; n++) { const next = new Map(); for (const k of pool) { let v = now.get(k); beside(k, (q) => { const w = now.get(q) ?? (wet[q] === SEA && tidal ? level : undefined); if (w !== undefined) v = pick(v, w); }); next.set(k, v); } now = next; }
    const after = Float32Array.from(now.values()).sort(), still = !tidal && ranked(after, 1) - ranked(after, 0) < 2 && !pool.some((k) => stands.has(k) && up[k] < ranked(after, 0.25) - 0.3) ? ranked(after, 0.25) : null;
    for (const [k, v] of now) {
      if (still !== null) out[k] = still;
      // Near the sea a river is as high as the sea, and farther up it climbs away from it.
      else if (tidal) out[k] = v < level + 1.5 ? level : v < level + 3 ? level + (v - level - 1.5) * 2 : Math.min(v, up[k]);
      else out[k] = Math.min(v, up[k]);
    }
  }
  return { up: out, level };
}

/** Heights in meters as steps of 10 cm from one to the next. */
const packed = (list) => { let before = 0; return Array.from(list, (v) => { const d = Math.round(v * 10), s = d - before; before = d; return s; }); };

/** The spots where a model touches the ground, as [east, south, height of its lowest corner there], in meters. */
function feetOf(m, ground) {
  const lowest = new Map();
  for (let i = 0, e = 0, u = 0, n = 0; i < m.corners.length; i += 3) {
    e += m.corners[i]; u += m.corners[i + 1]; n += m.corners[i + 2];
    const k = `${Math.round(e / 40)},${Math.round(n / 40)}`;
    if (!(lowest.get(k)?.[2] <= u / 10)) lowest.set(k, [e / 10, -n / 10, u / 10]);
  }
  return [...lowest.values()].filter(([x, z, h]) => h <= ground(x, z) + 0.15);
}

/** Lifts the water again where a landmark would hang over it, never above what was measured. */
function hold(now, up, feet, spot, hills, before) {
  const { across, cell } = hills;
  for (const exact of [false, true]) {
    const after = groundOf({ ...hills, fine: undefined, steps: packed(now) }), floor = new Map();
    for (const [x, z, h] of feet) if (h - after(x, z) > 0.2 && before(x, z) - after(x, z) > 0.2) for (const k of spot(x, z)) { const to = exact ? up[k] : Math.min(up[k], h); if (to > now[k] && !(floor.get(k) >= to)) floor.set(k, to); }
    // From the highest down, each spot passes on a little less than it has.
    const line = [...floor].sort((a, b) => a[1] - b[1]);
    while (line.length) {
      const [k, h] = line.pop(), to = Math.min(h, up[k]);
      if (to <= now[k]) continue;
      now[k] = to;
      const x = k % across, next = to - EASE * cell;
      for (const q of [x && k - 1, x < across - 1 && k + 1, k - across, k + across]) if (q > 0 && q < now.length && next > now[q]) { let i = line.length; while (i && line[i - 1][1] > next) i--; line.splice(i, 0, [q, next]); }
    }
  }
}

/** Lays the water of a map level, and moves the ships on it along. `afloat` says which contributed models float, and `hillsAt` lists [east, north, radius] in meters where the map takes real hills for sea. Returns whether anything changed. */
export function settleWater(scene, afloat = () => false, hillsAt = []) {
  const { hills } = scene;
  if (!hills || hills.level) return false;
  const { across, half } = hills, up = new Float32Array(hills.steps.length), wet = wetOf(scene);
  let sum = 0; hills.steps.forEach((s, i) => (up[i] = (sum += s) / 10));
  if (!wet.includes(SEA) && !wet.includes(FRESH)) return false;
  const cell = (2 * half) / (across - 1), low = seaOf(up.filter((_, k) => wet[k] === SEA), hills.low) ?? 0;
  for (const [e, n, r] of hillsAt) for (let k = 0; k < wet.length; k++) if (wet[k] && up[k] > low + 1.5 && Math.hypot((k % across) * cell - half - e, half - Math.floor(k / across) * cell - n) < r) wet[k] = 0;
  // Contributed landmarks were placed on the heights that were measured, and stay there. So the sea never rises over the ones on its shore, and never drops away from under one that stands in the water.
  const before = groundOf(hills), feet = (scene.models ?? []).filter((m) => !afloat(m.name)).flatMap((m) => feetOf(m, before));
  const spot = (x, z) => { const i = Math.floor((x + half) / cell), j = Math.floor((z + half) / cell); return i < 0 || j < 0 || i >= across - 1 || j >= across - 1 ? [] : [j * across + i, j * across + i + 1, (j + 1) * across + i, (j + 1) * across + i + 1]; };
  const shore = feet.filter(([x, z]) => spot(x, z).some((k) => wet[k] === SEA)).map(([x, z]) => before(x, z)).sort((a, b) => a - b);
  const { up: now } = levelled(up, wet, hills, shore.length < 5 ? Infinity : Math.max(0, ranked(shore, 0.5)), new Set(feet.flatMap(([x, z]) => spot(x, z))));
  hold(now, up, feet, spot, { ...hills, cell }, before);
  const next = { ...hills, steps: packed(now) };
  if (hills.fine) {
    // Finer squares keep their own heights on land. In the water they take those of the grid around them, where that changed.
    const n = hills.fine.across, w = n + 1, small = { half, across: (across - 1) * n + 1 }, own = finerOf(hills, up), heights = [], wide = small.across;
    const water = new Uint8Array(wide ** 2), wetFine = wetOf({ ...scene, hills: small });
    water.set(wetFine);
    for (const [k, list] of own) {
      const x = k % across, y = (k - x) / across, [a, b, c, d] = [now[k], now[k + 1], now[k + across], now[k + across + 1]];
      const kept = [k, k + 1, k + across, k + across + 1].every((q) => Math.abs(now[q] - up[q]) < 0.05);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const u = i / n, v = j / n, flat = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
        heights.push(!kept && water[(y * n + j) * wide + x * n + i] ? flat : list[j * w + i]);
      }
    }
    next.fine = { ...hills.fine, steps: packed(heights) };
  }
  scene.hills = next;
  // A ship was placed on what was measured there. Bridges and piers stand on the ground below, so they stay.
  for (const m of scene.models ?? []) {
    if (!afloat(m.name)) continue;
    let [x, y] = m.near ?? [0, 0];
    if (!m.near) { let e = 0, north = 0, count = 0, se = 0, sn = 0; for (let i = 0; i < m.corners.length; i += 3) { e += m.corners[i]; north += m.corners[i + 2]; se += e; sn += north; count++; } [x, y] = [se / count, sn / count]; }
    const i = Math.round((x / 10 + half) / cell), j = Math.round((half - y / 10) / cell), k = j * across + i;
    if (i < 0 || j < 0 || i >= across || j >= across || !wet[k]) continue;
    const by = Math.round((now[k] - up[k]) * 10);
    m.foot += by; m.corners[1] += by;
  }
  return true;
}
