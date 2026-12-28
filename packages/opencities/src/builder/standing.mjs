// Which trees of a full survey a map draws. A town with its countryside has several times more than a phone can show.
import { boxOf, insideOf } from "./geo.mjs";

/** The crown drawn for a tree is about a third of its height to each side, so a smaller tree closer than this share of a taller one's height would stand inside it. */
const HIDDEN = 0.3;
/** Meters from where people look at which trees stand twice as far apart. */
const NEAR = 4000;
/** The lowest tree in meters, and how much taller it has to be for each meter further away. */
const LOW = 4, RISE = 0.001;
const CELL = 32;

/** Finds the shapes near a spot quickly. `boxes` holds [west, south, east, north] for each. */
function sorted(boxes) {
  const cells = new Map(), key = (i, j) => i * 100003 + j;
  boxes.forEach(([x0, y0, x1, y1], n) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const k = key(i, j), l = cells.get(k); if (l) l.push(n); else cells.set(k, [n]); } });
  return ([x, y]) => cells.get(key(Math.floor(x / CELL), Math.floor(y / CELL))) ?? [];
}
/** Whether a spot lies in one of these rings. */
export function within(rings) {
  const near = sorted(rings.map(boxOf)), holds = rings.map((r) => insideOf(r));
  return (q) => near(q).some((n) => holds[n](q));
}
/** Whether a spot lies on one of these roads, or within half a meter of its edge. Each is its width in meters and its middle line in half meters, so the width is also half of it in half meters. */
export function onRoads(roads) {
  const pieces = roads.flatMap(([w, line]) => line.slice(1).map((b, i) => [w + 1, line[i], b])), near = sorted(pieces.map(([w, a, b]) => { const [x0, y0, x1, y1] = boxOf([a, b]); return [x0 - w, y0 - w, x1 + w, y1 + w]; }));
  return (q) => near(q).some((n) => { const [w, a, b] = pieces[n], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]) < w; });
}

/**
 * The trees to draw, from `all` as [east, north, height in meters], in half meters. `closed` says where none can stand, and `away` how many meters a spot is from where people look.
 * The tallest come first, and each keeps the small ones beside it off the map. If more than `room` are left, all stand further apart, so a wood gets thinner evenly while a single tree in a garden stays.
 */
export function standing(all, { room, closed, away }) {
  const list = all.filter((t) => !closed(t)).map((t) => [t, away(t)]).filter(([t, far]) => t[2] >= LOW + far * RISE).sort((a, b) => b[0][2] - a[0][2]);
  const apart = (share) => {
    const cells = new Map(), kept = [], key = (i, j) => i * 100003 + j;
    for (const [t, far] of list) {
      const wide = share * 2 * (1 + far / NEAR), reach = Math.ceil((wide * list[0][0][2]) / CELL), i = Math.floor(t[0] / CELL), j = Math.floor(t[1] / CELL);
      let free = true;
      for (let a = i - reach; free && a <= i + reach; a++) for (let b = j - reach; free && b <= j + reach; b++) free = !cells.get(key(a, b))?.some((q) => Math.hypot(q[0] - t[0], q[1] - t[1]) < wide * q[2]);
      if (!free) continue;
      kept.push(t);
      const k = key(i, j), l = cells.get(k);
      if (l) l.push(t); else cells.set(k, [t]);
    }
    return kept;
  };
  let best = apart(HIDDEN);
  if (best.length <= room) return best;
  let low = HIDDEN, high = HIDDEN * 2;
  while ((best = apart(high)).length > room) [low, high] = [high, high * 2];
  for (let i = 0; i < 5; i++) { const middle = (low + high) / 2, some = apart(middle); if (some.length > room) low = middle; else [high, best] = [middle, some]; }
  return best;
}
