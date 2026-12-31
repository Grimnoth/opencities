// Takes trees out of the lanes. A laser scan finds the top of a crown, and a crown often leans over the street, so the trunk drawn under it would stand among the cars.

const CELL = 40;
/** How far past the edge of the road a trunk stands, and how far one may move there, in half meters. */
const VERGE = 2, FAR = 8;
/** About how far a crown reaches from its trunk, in half meters for each meter of the tree's height. */
const CROWN = 0.7;

/** Moves each tree that stands in a lane to the nearest edge of that road. One that would have to move more than 4 m, or would then stand in another road, in a building, or with its crown through a bridge, is left out. Everything is in half meters, and `trees`, `roads`, `decks` and `buildings` are as in `scene.json`, with a `ring` for each building. */
export function keepOffRoads(trees, roads, decks, buildings) {
  const cells = new Map(), add = (box, item) => { for (let x = Math.floor(box[0] / CELL); x <= Math.floor(box[2] / CELL); x++) for (let y = Math.floor(box[1] / CELL); y <= Math.floor(box[3] / CELL); y++) { const k = `${x},${y}`; (cells.get(k) ?? cells.set(k, []).get(k)).push(item); } };
  // A road's number is its width in meters, so it is also half its width in half meters.
  for (const [lines, stride] of [[roads, 2], [decks, 3]]) for (const [w, ...l] of lines) for (let i = 0; i + stride + 1 < l.length; i += stride) {
    const [ax, ay, bx, by] = [l[i], l[i + 1], l[i + stride], l[i + stride + 1]];
    add([Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w], { w, ax, ay, bx, by });
  }
  for (const { ring } of buildings) { const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); add([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], { ring }); }
  const near = (x, y) => cells.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? [];
  /** How far a spot is inside a road, and the way out of it. */
  const within = ({ w, ax, ay, bx, by }, x, y) => {
    const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long)), u = x - ax - dx * t, v = y - ay - dy * t, d = Math.hypot(u, v), l = Math.sqrt(long);
    return { deep: w - d, out: d > 0.01 ? [u / d, v / d] : [-dy / l, dx / l] };
  };
  const inRing = (ring, x, y) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; } return on; };
  const deepest = (x, y) => near(x, y).filter((r) => !r.ring).map((r) => within(r, x, y)).reduce((a, b) => (b.deep > a.deep ? b : a), { deep: 0 });
  const spans = decks.flatMap(([w, ...l]) => Array.from({ length: Math.max(0, l.length / 3 - 1) }, (_, i) => ({ w, ax: l[i * 3], ay: l[i * 3 + 1], bx: l[i * 3 + 3], by: l[i * 3 + 4] })));
  const kept = [];
  for (const [x, y, ...rest] of trees) {
    const { deep, out } = deepest(x, y);
    if (deep <= 0) { kept.push([x, y, ...rest]); continue; }
    if (deep + VERGE > FAR) continue;
    const u = Math.round(x + out[0] * (deep + VERGE)), v = Math.round(y + out[1] * (deep + VERGE));
    if (deepest(u, v).deep <= 0 && !near(u, v).some((b) => b.ring && inRing(b.ring, u, v)) && !spans.some((r) => within(r, u, v).deep > -CROWN * rest[0])) kept.push([u, v, ...rest]);
  }
  return kept;
}
