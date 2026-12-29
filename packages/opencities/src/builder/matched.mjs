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
