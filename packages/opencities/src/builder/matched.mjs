// Brings together the trees that mappers drew one by one and the treetops that a laser scan found, where both hold most of a city's trees.
// A mapper knows where the trunk stands and often the species, and the scan knows how tall the tree is. So a mapped tree keeps its place and shape, and takes the height of the treetop beside it.

import { inside, middle } from "./geo.mjs";

/** `mapped` and `scanned` are [x, y, meters tall, shape] in half meters. Each treetop goes to at most one mapped tree, up to `far` half meters away, the nearest pairs first. Mapped trees without one stay as they are, because young ones are too small for a scan. */
export function matched(mapped, scanned, far = 8) {
  const cells = new Map(), key = (x, y) => Math.floor(x / far) * 100003 + Math.floor(y / far), pairs = [];
  scanned.forEach((t, i) => { const k = key(t[0], t[1]); (cells.get(k) ?? cells.set(k, []).get(k)).push(i); });
  mapped.forEach(([x, y], m) => { for (const dx of [-far, 0, far]) for (const dy of [-far, 0, far]) for (const i of cells.get(key(x + dx, y + dy)) ?? []) { const d = Math.hypot(scanned[i][0] - x, scanned[i][1] - y); if (d <= far) pairs.push([d, m, i]); } });
  const tall = new Map(), used = new Set();
  for (const [, m, i] of pairs.sort((a, b) => a[0] - b[0])) if (!tall.has(m) && !used.has(i)) { tall.set(m, scanned[i][2]); used.add(i); }
  return [...mapped.map(([x, y, h, ...more], m) => [x, y, tall.get(m) ?? h, ...more]), ...scanned.filter((_, i) => !used.has(i))];
}

/** Buildings without the old outlines of whole blocks that stayed on the map after somebody drew each house in them. Such an outline has at least three smaller buildings inside, which cover nearly all of it. `keeps` says which ones always stay. */
export function withoutOldBlocks(buildings, keeps = () => false) {
  const CELL = 200, cells = new Map();
  for (const b of buildings) { const [x, y] = middle(b.ring), k = Math.floor(x / CELL) * 100003 + Math.floor(y / CELL); (cells.get(k) ?? cells.set(k, []).get(k)).push(b); }
  return buildings.filter((b) => {
    if (keeps(b) || b.size < 300) return true;
    const [x0, y0, x1, y1] = b.box, within = [];
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (const o of cells.get(i * 100003 + j) ?? []) if (o !== b && o.size < b.size * 0.7 && inside(middle(o.ring), b.ring)) within.push(o);
    if (within.length < 3) return true;
    let all = 0, under = 0;
    for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) {
      const q = [x0 + ((i + 0.5) / 30) * (x1 - x0), y0 + ((j + 0.5) / 30) * (y1 - y0)];
      if (!inside(q, b.ring)) continue;
      all++;
      if (within.some((o) => inside(q, o.outer ?? o.ring))) under++;
    }
    return under < all * 0.85;
  });
}

/** Moves treetops that hang over a street back to its edge, because the trunk stands on the sidewalk. `roads` holds each street's width in meters and its middle line, and `closed` says where no tree can stand. One further than `most` meters in, or without room beside the street or another tree, goes, or stays where it is with `keep`. */
export function besideRoads(trees, roads, { standing = [], closed = () => false, most = 4, keep = false } = {}) {
  const CELL = 40, key = (x, y) => Math.floor(x / CELL) * 100003 + Math.floor(y / CELL), cells = new Map(), stood = new Map();
  for (const [w, line] of roads) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], wide = w + 2;
    for (let x = Math.floor((Math.min(a[0], b[0]) - wide) / CELL); x <= (Math.max(a[0], b[0]) + wide) / CELL; x++) for (let y = Math.floor((Math.min(a[1], b[1]) - wide) / CELL); y <= (Math.max(a[1], b[1]) + wide) / CELL; y++) { const k = x * 100003 + y; (cells.get(k) ?? cells.set(k, []).get(k)).push([w, a, b]); }
  }
  // How far a spot is inside a street, in half meters, and which way is out.
  const deepest = ([x, y]) => {
    let far = 0, out = null;
    for (const [w, a, b] of cells.get(key(x, y)) ?? []) {
      const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), u = x - a[0] - dx * t, v = y - a[1] - dy * t, d = Math.hypot(u, v);
      if (w - d > far) { far = w - d; const long = Math.hypot(dx, dy) || 1; out = d > 0.5 ? [u / d, v / d] : [-dy / long, dx / long]; }
    }
    return [far, out];
  };
  const put = (t) => { const k = key(t[0], t[1]); (stood.get(k) ?? stood.set(k, []).get(k)).push(t); };
  const crowded = ([x, y]) => [-CELL, 0, CELL].some((i) => [-CELL, 0, CELL].some((j) => stood.get(key(x + i, y + j))?.some((q) => Math.hypot(q[0] - x, q[1] - y) < 6)));
  for (const t of standing) put(t);
  const kept = [], over = [];
  for (const t of trees) { const [far, out] = deepest(t); if (far <= 0) { kept.push(t); put(t); } else over.push([far, out, t]); }
  for (const [far, out, t] of over) {
    const at = [Math.round(t[0] + out[0] * (far + 1.4)), Math.round(t[1] + out[1] * (far + 1.4))];
    if (far > most * 2 || deepest(at)[0] > 0 || closed(at) || crowded(at)) { if (keep) { kept.push(t); put(t); } continue; }
    const moved = [...at, ...t.slice(2)];
    kept.push(moved); put(moved);
  }
  return kept;
}
