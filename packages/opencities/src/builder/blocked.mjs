// Blocks that stand across the road of a bridge. A laser scan measures the road above an anchorage, or above a house under the bridge, as the roof of what is below it, so a wall closes the road to cars and to people on foot.
import { project } from "./geo.mjs";

const { abs, floor, hypot, max, min, round } = Math;
/** How far under the road such a block ends, in meters, so the road's own beams fit over it. */
const ROOM = 2;
/** What rises higher than this over the road isn't a roof under it, but a tower or a wrong outline. In meters. */
const TOWER = 14;
/** Where roads cover this much of a block, the block is the bridge itself, however high the scan says it is. */
const WHOLE = 0.8;
/** How far beyond its ends a bridge's roads can still run through a block, in half meters: 80 m for every block, and 400 m for one that is the bridge itself. */
const REACH = 160, FAR = 800;
/** People and cars need this much air over a road, in meters. */
const AIR = 1.8;
const pairs = (f) => Array.from({ length: f.length >> 1 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);
const holds = (ring, [x, y]) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is; } return is; };

/** The ground in meters at a point in half meters. */
export function groundOf(hills) {
  if (!hills?.steps) return () => 0;
  const { half, across, steps } = hills, up = new Float64Array(across * across), cell = (2 * half) / (across - 1), at = (v) => max(0, min(across - 1, v));
  let h = 0;
  for (let i = 0; i < up.length; i++) up[i] = (h += steps[i]) / 10;
  return ([x, y]) => {
    const r = at((half - y / 2) / cell), c = at((x / 2 + half) / cell), i = min(across - 2, floor(r)), j = min(across - 2, floor(c)), f = r - i, g = c - j, k = i * across + j;
    return (up[k] * (1 - g) + up[k + 1] * g) * (1 - f) + (up[k + across] * (1 - g) + up[k + across + 1] * g) * f;
  };
}

/** Points every 2 m along the roads of these bridges, and `reach` half meters beyond their ends: [x, y, height in meters, the road's width in meters]. */
function pointsOf({ decks = [] }, bridges, { to }, reach) {
  const spans = bridges.map((b) => { const [p, q] = b.ends.map(([lat, lon]) => to({ lat, lon })), long = hypot(q[0] - p[0], q[1] - p[1]) || 1; return { p, long, u: [(q[0] - p[0]) / long, (q[1] - p[1]) / long], wide: b.width + 20 }; });
  const near = (x, y) => spans.some(({ p, long, u, wide }) => { const s = (x - p[0]) * u[0] + (y - p[1]) * u[1]; return s > -reach && s < long + reach && abs((y - p[1]) * u[0] - (x - p[0]) * u[1]) < wide; });
  return decks.flatMap(([width, ...f]) => {
    const out = [];
    if (width >= 2.5) for (let i = 0; i + 5 < f.length; i += 3) for (let l = hypot(f[i + 3] - f[i], f[i + 4] - f[i + 1]), k = 0; k < l; k += 4) {
      const t = k / l, x = f[i] + (f[i + 3] - f[i]) * t, y = f[i + 1] + (f[i + 4] - f[i + 1]) * t;
      if (near(x, y)) out.push([x, y, (f[i + 2] + (f[i + 5] - f[i + 2]) * t) / 2, width]);
    }
    return out;
  });
}

/** Of the roads that run through a block, the lowest and the highest, in meters over the ground it stands on. Null when none does. */
function roadIn({ ring, base, top }, points, ground) {
  const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys);
  const over = points.filter((p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && holds(ring, p));
  if (!over.length) return null;
  const foot = ring.reduce((s, p) => s + ground(p), 0) / ring.length, ups = over.map((p) => p[2] - foot).filter((z) => top > z + 0.5 && base < z + AIR);
  return ups.length ? { low: min(...ups), high: max(...ups) } : null;
}

/** How much of a block roads cover, from 0 to 1, with `edge` half meters more on each side of them. */
function coverOf(ring, points, edge) {
  const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys);
  const near = points.filter(([x, y, , w]) => x > x0 - w - edge && x < x1 + w + edge && y > y0 - w - edge && y < y1 + w + edge);
  // Half a road's width in meters is its whole width in half meters.
  let all = 0, under = 0;
  for (let x = x0 + 1; x < x1; x += 4) for (let y = y0 + 1; y < y1; y += 4) if (holds(ring, [x, y])) { all++; if (near.some((p) => hypot(p[0] - x, p[1] - y) < p[3] + edge)) under++; }
  return all ? under / all : 0;
}

/** Whether roads cover nearly all of a block, so nothing but the bridge stands there. A road has 2 m more for its edges. */
const isBridge = (ring, points) => coverOf(ring, points, 4) > WHOLE;

/** Ends the plain blocks under a bridge below its road. Answers how many. */
export function clearRoads(scene, bridges, center) {
  const points = pointsOf(scene, bridges, project(center), REACH), far = pointsOf(scene, bridges, project(center), FAR), ground = groundOf(scene.hills);
  let count = 0;
  const cut = (row, base, from) => {
    const ring = pairs(row.slice(from)), k = from === 2 ? 1 : 0, top = row[k] / 2, hit = roadIn({ ring, base, top }, points, ground);
    if (!hit) {
      // Farther out, only the approach itself is cut. Houses beside it and towers are left for the check to name.
      const out = roadIn({ ring, base, top }, far, ground);
      if (out && isBridge(ring, far)) { row[k] = round(max(base + 1, out.low - ROOM) * 2); count++; }
      return;
    }
    // Where the road is hardly over the ground, nothing fits below it.
    if (top > hit.high + TOWER || hit.low - ROOM < max(3, base + 1)) return;
    row[k] = round((hit.low - ROOM) * 2); count++;
  };
  for (const r of scene.buildings ?? []) cut(r, 0, 2);
  for (const r of scene.parts ?? []) cut(r, r[1] / 2, 10);
  return count;
}

/** The names or map ids of what still stands across a road of these bridges. `built` holds the contributed buildings, which take the place of the plain ones. */
export function blockedRoads(scene, bridges, center, built = []) {
  if (!bridges.length) return [];
  const p = project(center), points = pointsOf(scene, bridges, p, FAR), ground = groundOf(scene.hills), own = new Set(built.filter((b) => b.sections?.length).map((b) => b.id)), found = new Set();
  const look = (id, base, top, ring) => { if (roadIn({ ring, base, top }, points, ground)) found.add(id || "a block without a name"); };
  for (const [id, top, ...f] of scene.buildings ?? []) if (!own.has(id)) look(id, 0, top / 2, pairs(f));
  for (const r of scene.parts ?? []) if (!own.has(r[9])) look(r[9], r[1] / 2, r[0] / 2, pairs(r.slice(10)));
  for (const b of built) for (const s of b.sections ?? []) look(b.name ?? b.id, s.base ?? 0, s.top, s.outline.map(([lat, lon]) => p.to({ lat, lon })));
  return [...found];
}

/** Roads of at least this width carry cars. Narrower decks are often footbridges, which do lead into buildings. In meters. */
const CARS = 6;
/** A plain block is taken for a house under the road if the road covers at least this much of it, and it isn't larger than a hall, in square meters. A road does run through some large buildings. */
const COVERED = 0.2, HALL = 3000;
/** How wide the squares are that sort the roads, in half meters. */
const SQUARE = 80;

/** Ends the plain blocks that stand up through any raised road of the map below it. The map only guesses how high a road is, and often how high a house is, so the two can meet in the air. `own` holds the ids of buildings that somebody drew, which stay as they are. Changes the scene and answers how many. */
export function clearRaised(scene, own = new Set()) {
  const { decks = [], banks = [], deckPaths = {} } = scene, flat = new Set(banks), squares = new Map(), ground = groundOf(scene.hills);
  decks.forEach(([width, ...f], n) => {
    if (width < CARS || flat.has(n) || deckPaths[n]) return;
    for (let i = 0; i + 5 < f.length; i += 3) for (let l = hypot(f[i + 3] - f[i], f[i + 4] - f[i + 1]), k = 0; k < l; k += 4) {
      const t = k / l, p = [f[i] + (f[i + 3] - f[i]) * t, f[i + 1] + (f[i + 4] - f[i + 1]) * t, (f[i + 2] + (f[i + 5] - f[i + 2]) * t) / 2, width], key = `${floor(p[0] / SQUARE)},${floor(p[1] / SQUARE)}`, list = squares.get(key);
      if (list) list.push(p); else squares.set(key, [p]);
    }
  });
  if (!squares.size) return 0;
  let count = 0;
  const cut = (row, base, from, id) => {
    if (own.has(id)) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = from; i + 1 < row.length; i += 2) { x0 = min(x0, row[i]); x1 = max(x1, row[i]); y0 = min(y0, row[i + 1]); y1 = max(y1, row[i + 1]); }
    const near = [];
    for (let i = floor((x0 - 40) / SQUARE); i <= floor((x1 + 40) / SQUARE); i++) for (let j = floor((y0 - 40) / SQUARE); j <= floor((y1 + 40) / SQUARE); j++) near.push(...(squares.get(`${i},${j}`) ?? []));
    if (!near.length) return;
    const ring = pairs(row.slice(from)), k = from === 2 ? 1 : 0, top = row[k] / 2, hit = roadIn({ ring, base, top }, near, ground);
    if (!hit || top > hit.high + TOWER || hit.low - ROOM < max(3, base + 1)) return;
    const size = abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 8;
    if (size > HALL || coverOf(ring, near, 0) < COVERED) return;
    row[k] = floor((hit.low - ROOM) * 2); count++;
  };
  for (const r of scene.buildings ?? []) cut(r, 0, 2, r[0]);
  for (const r of scene.parts ?? []) cut(r, r[1] / 2, 10, r[9]);
  return count;
}

/** The rows of `buildings` that leave every raised road of the scene open. Bridge towers and piers are on the map as buildings too, and as plain blocks they would close the road that runs through them. A block with room under the road ends below it, and any other goes. */
export function offDecks(rows, scene) {
  const CELL = 100, squares = new Map(), over = new Map(), ground = groundOf(scene.hills), rings = rows.map((r) => pairs(r.slice(2))), foot = (i) => rings[i].reduce((s, p) => s + ground(p), 0) / rings[i].length;
  rings.forEach((ring, i) => {
    const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y);
    for (let x = floor(min(...xs) / CELL); x <= max(...xs) / CELL; x++) for (let y = floor(min(...ys) / CELL); y <= max(...ys) / CELL; y++) { const at = `${x},${y}`; (squares.get(at) ?? squares.set(at, []).get(at)).push(i); }
  });
  for (const [width, ...f] of scene.decks ?? []) if (width >= 2.5) for (let i = 0; i + 5 < f.length; i += 3) for (let l = hypot(f[i + 3] - f[i], f[i + 4] - f[i + 1]), k = 0; k < l; k += 4) {
    const t = k / l, q = [f[i] + (f[i + 3] - f[i]) * t, f[i + 1] + (f[i + 4] - f[i + 1]) * t], up = (f[i + 2] + (f[i + 5] - f[i + 2]) * t) / 2;
    for (const j of squares.get(`${floor(q[0] / CELL)},${floor(q[1] / CELL)}`) ?? []) if (holds(rings[j], q)) {
      const z = up - foot(j), was = over.get(j) ?? { low: Infinity, high: -Infinity };
      if (rows[j][1] / 2 > z + 0.5 && z > -AIR) over.set(j, { low: min(was.low, z), high: max(was.high, z) });
    }
  }
  return rows.flatMap((r, i) => {
    const hit = over.get(i);
    if (!hit) return [r];
    return r[1] / 2 > hit.high + TOWER || hit.low - ROOM < 3 ? [] : [[r[0], round((hit.low - ROOM) * 2), ...r.slice(2)]];
  });
}
