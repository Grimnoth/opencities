// Brings together the trees that mappers drew one by one and the treetops that a laser scan found, where both hold most of a city's trees.
// A mapper knows where the trunk stands and often the species, and the scan knows how tall the tree is. So a mapped tree keeps its place and shape, and takes the height of the treetop beside it.

/** `mapped` and `scanned` are [x, y, meters tall, shape] in half meters. Each treetop goes to at most one mapped tree, up to `far` half meters away, the nearest pairs first. Mapped trees without one stay as they are, because young ones are too small for a scan. */
export function matched(mapped, scanned, far = 8) {
  const cells = new Map(), key = (x, y) => Math.floor(x / far) * 100003 + Math.floor(y / far), pairs = [];
  scanned.forEach((t, i) => { const k = key(t[0], t[1]); (cells.get(k) ?? cells.set(k, []).get(k)).push(i); });
  mapped.forEach(([x, y], m) => { for (const dx of [-far, 0, far]) for (const dy of [-far, 0, far]) for (const i of cells.get(key(x + dx, y + dy)) ?? []) { const d = Math.hypot(scanned[i][0] - x, scanned[i][1] - y); if (d <= far) pairs.push([d, m, i]); } });
  const tall = new Map(), used = new Set();
  for (const [, m, i] of pairs.sort((a, b) => a[0] - b[0])) if (!tall.has(m) && !used.has(i)) { tall.set(m, scanned[i][2]); used.add(i); }
  return [...mapped.map(([x, y, h, ...more], m) => [x, y, tall.get(m) ?? h, ...more]), ...scanned.filter((_, i) => !used.has(i))];
}

/** Moves treetops that hang over a street back to its edge, because the trunk stands on the sidewalk. `roads` holds each street's width in meters and its middle line, and `closed` says where no tree can stand. One further than `most` meters in, or without room beside the street or another tree, goes. */
export function besideRoads(trees, roads, { standing = [], closed = () => false, most = 4 } = {}) {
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
    if (far > most * 2) continue;
    const at = [Math.round(t[0] + out[0] * (far + 1.4)), Math.round(t[1] + out[1] * (far + 1.4))];
    if (deepest(at)[0] > 0 || closed(at) || crowded(at)) continue;
    const moved = [...at, ...t.slice(2)];
    kept.push(moved); put(moved);
  }
  return kept;
}
