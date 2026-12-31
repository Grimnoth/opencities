// Takes the lumps out of roads. `place.mjs` runs it on every place, so the files in `places/` keep what was measured or worked out, and only what the site draws is smooth.
//
// Roads were lumpy for two reasons:
//   1. The ground has one height every 16 to 35 m, read at a single spot. A freeway in a cutting or on a bank gets some heights from the road and some from the slope beside it, so it went up and down with them.
//   2. A raised road is only ever pushed up, by one rule at a time or by a scan with a little noise, so its line had a corner wherever two of these met, and nothing rounded it.
// So the ground under wide roads is graded, as road builders do, and every raised road then becomes the smoothest line that stays close to its heights, above the ground, and as far from the roads over and under it as before.

import { METERS } from "./geo.mjs";

/** Roads at least this wide, in meters, are freeways and trunk roads, which are never steep or uneven. A city street follows its hill. */
const GRADED = 14;
/** Meters between two points of a road that is being smoothed. */
const STEP = 8;
/** How far the ground may move, in meters. More would be another hill, not a mistake of coarse heights. */
const MOST = 3;
/** Over about how many meters a raised road is evened out. A longer rise or dip is real. */
const EVEN = 28;
/** How far a raised road may go down, and up, in meters. High up, a scan is right to about half a meter. */
const DOWN = 1, DOWN_HIGH = 0.5, UP = 3;
/** No road climbs more than this for each meter, unless its hill does. Stairs at the end of a footbridge climb at least STAIRS. */
const STEEPEST = 0.14, STAIRS = 0.25;
/** Room for a truck between two roads. Where there is more, the two may come closer. */
const ROOM = 5;
/** A raised road under this height above the ground is where it meets a street, so it stays with the ground. */
const MEETS = 0.35;
/** Two pieces that meet at a smaller angle than this carry on as one road. */
const STRAIGHT = Math.cos((40 * Math.PI) / 180);

/** Around what stands at a height of its own, the ground keeps its height for STILL meters, and moves toward that of the map beside it over the next EASE meters. */
const STILL = 10, EASE = 25;
/** This far beside a railway, in meters, that ground stays under the rails. */
const BANK = 8;

const push = (map, k, v) => { const l = map.get(k); if (l) l.push(v); else map.set(k, [v]); };
/** Whether a point is within `far` of any of these boxes: [west, south, east, north]. */
const near = (boxes, x, y, far) => boxes.some(([w, s, e, n]) => x > w - far && x < e + far && y > s - far && y < n + far);
const toLine = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(ax + dx * t - x, ay + dy * t - y), t]; };

/** Finds pieces of lines close to a point. */
function finder(size = 40) {
  const squares = new Map();
  return {
    add(ax, ay, bx, by, what) { for (let i = Math.floor(Math.min(ax, bx) / size); i <= Math.floor(Math.max(ax, bx) / size); i++) for (let j = Math.floor(Math.min(ay, by) / size); j <= Math.floor(Math.max(ay, by) / size); j++) push(squares, `${i},${j}`, { ax, ay, bx, by, what }); },
    at(x, y, far) { const out = new Set(); for (let i = Math.floor((x - far) / size); i <= Math.floor((x + far) / size); i++) for (let j = Math.floor((y - far) / size); j <= Math.floor((y + far) / size); j++) for (const s of squares.get(`${i},${j}`) ?? []) out.add(s); return out; },
  };
}

/** Joins roads that carry on into each other, so a road that the map cuts into short pieces is smoothed as one. Each is a list of [x, y] in meters. */
function joined(lines) {
  const ends = new Map(), used = new Set(), key = ([x, y]) => `${Math.round(x * 2)},${Math.round(y * 2)}`;
  lines.forEach((l, i) => { push(ends, key(l[0]), i); push(ends, key(l.at(-1)), i); });
  const way = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const grow = (line) => {
    for (;;) {
      const end = line.at(-1), on = way(line.at(-2), end);
      let best = STRAIGHT, next = null;
      for (const i of ends.get(key(end)) ?? []) if (!used.has(i)) {
        const l = key(lines[i][0]) === key(end) ? lines[i] : lines[i].toReversed(), to = way(l[0], l[1]), same = on[0] * to[0] + on[1] * to[1];
        if (same > best) [best, next] = [same, [i, l]];
      }
      if (!next) return line;
      used.add(next[0]);
      line.push(...next[1].slice(1));
    }
  };
  return lines.flatMap((l, i) => { if (used.has(i) || l.length < 2) return []; used.add(i); return [grow(grow([...l]).reverse())]; });
}

/** Points every STEP meters or less along a line, each with the way the line runs there. */
function along(line) {
  const out = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 0.01) continue;
    const n = Math.ceil(long / STEP), dx = (b[0] - a[0]) / long, dy = (b[1] - a[1]) / long;
    for (let k = out.length ? 1 : 0; k <= n; k++) out.push([a[0] + (dx * long * k) / n, a[1] + (dy * long * k) / n, dx, dy]);
  }
  return out;
}

/**
 * The heights of `hills` with the ground under freeways and trunk roads evened out, or null where nothing changes.
 * It moves the corners that such a road lies on as little as it can while the two edges of the road run smoothly. `held` says which spots must not move, in meters east and north.
 */
export function gradeGround(hills, roads, decks, held = () => false) {
  const { half, across } = hills, cell = (2 * half) / (across - 1), up = new Float64Array(across * across), fixed = new Set();
  let sum = 0;
  hills.steps.forEach((s, i) => { up[i] = (sum += s) / 10; });
  // A square with finer ground of its own was measured, and its corners belong to it.
  let square = 0;
  for (const s of hills.fine?.squares ?? []) { square += s; for (const k of [square, square + 1, square + across, square + across + 1]) fixed.add(k); }
  const above = finder();
  for (const [w, ...d] of decks) if (w >= 2) for (let i = 0; i + 5 < d.length; i += 3) above.add(d[i] / 2, d[i + 1] / 2, d[i + 3] / 2, d[i + 4] / 2, [d[i + 2] / 2, d[i + 5] / 2, w]);
  const name = new Map(), corners = [], least = [], most = [];
  const cornerOf = (k) => {
    let i = name.get(k);
    if (i === undefined) {
      const x = (k % across) * cell - half, y = half - Math.floor(k / across) * cell, still = fixed.has(k) || held(x, y);
      let room = MOST;
      // The ground doesn't come up under a bridge.
      if (!still) for (const s of above.at(x, y, cell)) { const [d, t] = toLine(x, y, s.ax, s.ay, s.bx, s.by); if (d < cell + s.what[2] / 2) { const gap = s.what[0] + (s.what[1] - s.what[0]) * t - up[k]; if (gap > MEETS) room = Math.min(room, Math.max(0, gap - ROOM - 1)); } }
      name.set(k, (i = corners.push(k) - 1));
      least.push(still ? 0 : -MOST);
      most.push(still ? 0 : room);
    }
    return i;
  };
  /** The ground at a point, as the corners it hangs from and how much each counts. The same two triangles that the engine draws. */
  const under = (x, y) => {
    const c = (x + half) / cell, r = (half - y) / cell;
    if (!(c >= 0 && r >= 0 && c < across - 1 && r < across - 1)) return null;
    const i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = j * across + i;
    return u + v <= 1 ? [[k, 1 - u - v], [k + 1, u], [k + across, v]] : [[k + across + 1, u + v - 1], [k + across, 1 - u], [k + 1, 1 - v]];
  };
  // Each row is something that should be zero: a bend in one edge of the road, or a tilt from one edge to the other.
  const rows = [], row = (parts, weight) => {
    const own = new Map();
    let now = 0;
    for (const [spot, by] of parts) for (const [k, w] of spot) { now += up[k] * w * by; const i = cornerOf(k); own.set(i, (own.get(i) ?? 0) + w * by * weight); }
    rows.push({ now: now * weight, own: [...own] });
  };
  for (const wide of [...new Set(roads.map((r) => r[0]))].filter((w) => w >= GRADED)) for (const line of joined(roads.filter((r) => r[0] === wide).map(([, ...r]) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 2, r[i * 2 + 1] / 2])))) {
    const path = along(line), edges = [-1, 1].map((side) => path.map(([x, y, dx, dy]) => under(x - dy * side * wide * 0.4, y + dx * side * wide * 0.4)));
    for (let i = 0; i < path.length; i++) {
      if (edges[0][i] && edges[1][i]) row([[edges[0][i], 1], [edges[1][i], -1]], 0.12);
      for (const e of edges) if (i > 1 && i + 2 < path.length && e[i - 2] && e[i] && e[i + 2]) row([[e[i - 2], 1], [e[i], -2], [e[i + 2], 1]], 1);
    }
  }
  if (!rows.length) return null;
  const n = corners.length, move = settle(new Float64Array(n), rows.map((r) => r.own), rows.map((r) => r.now), { low: least, high: most, stay: new Float64Array(n).fill(0.05), eager: 1.5, turns: 400, close: 0.002 });
  let changed = false;
  for (let i = 0; i < n; i++) { const v = Math.round(move[i] * 10) / 10; if (v) { up[corners[i]] += v; changed = true; } }
  if (!changed) return null;
  let last = 0;
  return { ...hills, steps: Array.from(up, (v) => { const now = Math.round(v * 10), s = now - last; last = now; return s; }) };
}

/**
 * Changes `at`, one number at a time and each between `low` and `high`, until the rows are as close to zero as they get while every number stays close to its start. `stay` says how much each number wants to.
 * A row is a list of [number, weight], and `more` what is added to it. A number is worked out again only after one that shares a row with it has moved.
 */
function settle(at, rows, more, { low, high, stay, eager, turns, close }) {
  const N = at.length, start = Float64Array.from(at), all = rows.reduce((s, r) => s + r.length, 0), from = new Int32Array(N + 1), rowOf = new Int32Array(all), by = new Float64Array(all), left = new Float64Array(rows.length), weight = Float64Array.from(stay);
  for (const r of rows) for (const [i] of r) from[i + 1]++;
  for (let i = 0; i < N; i++) from[i + 1] += from[i];
  const put = from.slice(), start2 = new Int32Array(rows.length + 1), who = new Int32Array(all);
  let c = 0;
  rows.forEach((r, k) => { left[k] = more?.[k] ?? 0; for (const [i, w] of r) { left[k] += at[i] * w; weight[i] += w * w; rowOf[put[i]] = k; by[put[i]++] = w; who[c++] = i; } start2[k + 1] = c; });
  const wake = new Uint8Array(N).fill(1);
  for (let turn = 0, busy = true; busy && turn < turns; turn++) {
    busy = false;
    for (let n = 0; n < N; n++) {
      const i = turn % 2 ? N - 1 - n : n;
      if (!wake[i]) continue;
      wake[i] = 0;
      if (!(high[i] > low[i])) continue;
      let pull = stay[i] * (at[i] - start[i]);
      for (let k = from[i]; k < from[i + 1]; k++) pull += left[rowOf[k]] * by[k];
      const to = Math.max(low[i], Math.min(high[i], at[i] - (eager * pull) / weight[i])), step = to - at[i];
      if (Math.abs(step) < 1e-7) continue;
      at[i] = to;
      const far = Math.abs(step) > close;
      if (far) { busy = true; wake[i] = 1; }
      for (let k = from[i]; k < from[i + 1]; k++) { const r = rowOf[k]; left[r] += step * by[k]; if (far) for (let q = start2[r]; q < start2[r + 1]; q++) wake[who[q]] = 1; }
    }
  }
  return at;
}

/**
 * Takes out heights that no road could reach from the ones around it, where a scan saw the road above or looked through a gap to the one below. `edges` are [point, point, the most that the height may differ].
 * A bump or a hole goes, whichever changes the road less. Where a road has one height on one side and another on the other, the climb between them is spread out.
 */
function mend(up, edges, still) {
  const beside = Array.from(up, () => []), under = up.slice(), over = up.slice();
  let odd = [];
  for (const [a, b, most] of edges) { beside[a].push([b, most]); beside[b].push([a, most]); if (Math.abs(up[a] - up[b]) > most + 0.2) odd.push(a, b); }
  if (!odd.length) return up;
  for (let q = odd; q.length; ) { const next = new Set(); for (const a of q) for (const [b, most] of beside[a]) { if (under[a] + most < under[b] - 0.01) { under[b] = under[a] + most; next.add(b); } if (over[a] - most > over[b] + 0.01) { over[b] = over[a] - most; next.add(b); } } q = [...next]; }
  const out = up.slice(), seen = new Uint8Array(up.length), apart = (i) => over[i] - under[i] > 0.05;
  for (const first of odd) {
    if (seen[first] || !apart(first)) continue;
    const group = [first];
    seen[first] = 1;
    for (let q = 0; q < group.length; q++) for (const [b] of beside[group[q]]) if (!seen[b] && apart(b)) { seen[b] = 1; group.push(b); }
    const [bump, hole] = [group.reduce((s, i) => s + up[i] - under[i], 0), group.reduce((s, i) => s + over[i] - up[i], 0)], share = bump < 0.6 * hole ? 0 : hole < 0.6 * bump ? 1 : 0.5;
    for (const i of group) if (!still[i]) out[i] = under[i] * (1 - share) + over[i] * share;
  }
  return out;
}

/**
 * Raised roads, smoothed. `ground` gives the ground's height as it is drawn now, and `before` as it was when the roads were made, at meters east and north. `held` says where a road must keep its height, such as on a bridge with a model or cables.
 * Every road keeps its place, its width and its ends on the map, and gets more points where it bends up or down.
 */
export function smoothDecks(decks, roads, ground, before = ground, held = () => false) {
  const X = [], Y = [], Z = [], low = [], high = [], first = [], ids = new Map(), rows = [], paths = [], pieces = finder();
  const add = (x, y, z) => { X.push(x); Y.push(y); Z.push(z); return X.length - 1; };
  decks.forEach(([w, ...d], n) => {
    if (w < 2) return;
    const path = [];
    for (let i = 0; i < d.length; i += 3) {
      const [x, y, z] = [d[i] / 2, d[i + 1] / 2, d[i + 2] / 2], key = `${d[i]},${d[i + 1]},${Math.round(d[i + 2] * 5)}`, last = path.at(-1);
      if (!ids.has(key)) ids.set(key, add(x, y, z));
      const v = ids.get(key);
      if (last && last.v === v) continue;
      if (last) { const a = last.v, m = Math.ceil(Math.hypot(x - X[a], y - Y[a]) / STEP); for (let k = 1; k < m; k++) path.push({ v: add(X[a] + ((x - X[a]) * k) / m, Y[a] + ((y - Y[a]) * k) / m, Z[a] + ((z - Z[a]) * k) / m) }); }
      path.push({ v, i });
    }
    if (path.length > 1) paths.push({ n, w, path });
  });
  const N = X.length, still = new Uint8Array(N);
  for (let v = 0; v < N; v++) if (held(X[v], Y[v])) still[v] = 1;
  for (const { w, path } of paths) if (w <= 5) for (const line of [path, path.toReversed()]) {
    if (Z[line[0].v] - before(X[line[0].v], Y[line[0].v]) > 1) continue;
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1].v, line[i].v]; if (Z[b] - Z[a] < STAIRS * Math.hypot(X[b] - X[a], Y[b] - Y[a])) break; still[a] = still[b] = 1; }
  }
  const was = mend(Float64Array.from(Z), paths.flatMap(({ path }) => path.slice(1).map(({ v }, i) => { const a = path[i].v, d = Math.hypot(X[v] - X[a], Y[v] - Y[a]); return [a, v, Math.max(STEEPEST * d, Math.abs(before(X[v], Y[v]) - before(X[a], Y[a])) + 0.06 * d)]; })), still);
  for (const p of paths) for (let i = 0; i + 1 < p.path.length; i++) { const [a, b] = [p.path[i].v, p.path[i + 1].v]; pieces.add(X[a], Y[a], X[b], Y[b], { a, b, w: p.w, n: p.n }); }
  const streets = finder();
  for (const [w, ...r] of roads) for (let i = 0; i + 3 < r.length; i += 2) streets.add(r[i] / 2, r[i + 1] / 2, r[i + 2] / 2, r[i + 3] / 2, w);
  const done = new Uint8Array(N);
  for (const p of paths) for (const { v } of p.path) {
    if (done[v]) continue;
    done[v] = 1;
    const [x, y, z] = [X[v], Y[v], was[v]], now = ground(x, y), old = before(x, y), lift = z - old;
    first[v] = lift < MEETS ? now + lift : Math.max(z, now + 0.1);
    let least = Math.max(first[v] - (lift > 3 ? DOWN_HIGH : DOWN), now + Math.min(Math.max(lift, 0.05), 0.3)), most = first[v] + UP;
    // What it crosses keeps its room.
    if (lift > 2.5) for (const s of streets.at(x, y, 12)) if (toLine(x, y, s.ax, s.ay, s.bx, s.by)[0] < (s.what + p.w) / 2) { least = Math.max(least, Math.min(first[v], now + ROOM)); break; }
    for (const s of pieces.at(x, y, 20)) {
      const { a, b, w } = s.what;
      if (a === v || b === v) continue;
      const [d, t] = toLine(x, y, s.ax, s.ay, s.bx, s.by), gap = was[a] + (was[b] - was[a]) * t - z;
      if (d > (w + p.w) / 2 + 2 || Math.abs(gap) < 2.5) continue;
      const spare = Math.max(0, Math.abs(gap) - ROOM) / 2;
      if (gap > 0) most = Math.min(most, first[v] + spare); else least = Math.max(least, first[v] - spare);
    }
    low[v] = still[v] ? z : Math.min(least, first[v]);
    high[v] = still[v] ? z : Math.max(most, first[v]);
    if (still[v]) first[v] = z;
    Z[v] = first[v];
  }
  // Where a road comes down to the street, it carries on along the ground, so its foot is rounded too. These points only guide it.
  const ends = new Map(), beyond = [];
  for (const { path } of paths) for (const line of [path, path.toReversed()]) push(ends, line[0].v, line);
  const inside = new Map();
  for (const { path } of paths) path.forEach(({ v }, i) => { if (i && i + 1 < path.length) inside.set(v, true); });
  const bend = (a, b, c, share = 1) => {
    const p = Math.hypot(X[b] - X[a], Y[b] - Y[a]), q = Math.hypot(X[c] - X[b], Y[c] - Y[b]);
    if (p < 0.5 || q < 0.5) return;
    const w = Math.sqrt((share * EVEN ** 4) / ((p + q) / 2));
    rows.push([[a, w / p], [b, -w / p - w / q], [c, w / q]]);
  };
  const long = new Float64Array(N);
  for (const { path } of paths) for (let i = 0; i < path.length; i++) {
    if (i) { const [a, b] = [path[i - 1].v, path[i].v], d = Math.hypot(X[b] - X[a], Y[b] - Y[a]) / 2; long[a] += d; long[b] += d; }
    if (i && i + 1 < path.length) bend(path[i - 1].v, path[i].v, path[i + 1].v);
  }
  for (const [v, lines] of ends) {
    const way = (l) => { const o = l[1].v, d = Math.hypot(X[o] - X[v], Y[o] - Y[v]) || 1; return [(X[o] - X[v]) / d, (Y[o] - Y[v]) / d]; };
    for (const l of lines) {
      const on = way(l);
      let best = STRAIGHT, next = null;
      for (const o of lines) if (o !== l) { const to = way(o), same = -on[0] * to[0] - on[1] * to[1]; if (same > best) [best, next] = [same, o]; }
      if (next) bend(l[1].v, v, next[1].v, 0.5);
      else if (lines.length === 1 && !inside.has(v) && was[v] - before(X[v], Y[v]) < MEETS) {
        let last = v;
        for (const far of [STEP, 2 * STEP]) { const x = X[v] - on[0] * far, y = Y[v] - on[1] * far, g = add(x, y, ground(x, y)); low[g] = high[g] = first[g] = Z[g]; beyond.push(g); if (last === v) bend(l[1].v, v, g); last = g; }
      }
    }
    // Where it meets the street, it stays on it.
    if (was[v] - before(X[v], Y[v]) < MEETS && lines.length === 1 && !inside.has(v)) low[v] = high[v] = Z[v] = first[v];
  }
  // Roads side by side without a gap stay level with each other.
  const level = [];
  for (const p of paths) for (const { v } of p.path) for (const s of pieces.at(X[v], Y[v], 20)) {
    if (s.what.n === p.n || s.what.a === v || s.what.b === v) continue;
    const { a, b, w } = s.what, [d, t] = toLine(X[v], Y[v], s.ax, s.ay, s.bx, s.by), gap = was[v] - was[a] - (was[b] - was[a]) * t;
    if (d < (w + p.w) / 2 && Math.abs(gap) < 1 && t > 0 && t < 1) level.push([[v, 1.5], [a, -1.5 * (1 - t)], [b, -1.5 * t], gap > -0.3 && gap < 0.3 ? 0 : -1.5 * gap]);
  }
  const spots = X.length, stay = Float64Array.from({ length: spots }, (_, i) => Math.max(1, long[i] ?? 0));
  const settled = settle(Float64Array.from(first), [...rows, ...level.map((r) => r.slice(0, 3))], [...rows.map(() => 0), ...level.map((r) => r[3])], { low, high, stay, eager: 1.7, turns: 3000, close: 0.0004 });
  for (let i = 0; i < N; i++) Z[i] = settled[i];
  const out = [...decks], tenth = (v) => Math.round(v * 10) / 10;
  for (const { n, w, path } of paths) {
    const d = decks[n], keep = new Set(path.flatMap(({ i }, k) => (i === undefined ? [] : [k]))), marks = [...keep], at = [0];
    for (let k = 1; k < path.length; k++) at.push(at[k - 1] + Math.hypot(X[path[k].v] - X[path[k - 1].v], Y[path[k].v] - Y[path[k - 1].v]));
    // Only the points that its line up and down needs.
    const split = (a, b) => { let worst = 0.04, on = -1; for (let k = a + 1; k < b; k++) { const t = (at[k] - at[a]) / (at[b] - at[a] || 1), off = Math.abs(Z[path[a].v] + (Z[path[b].v] - Z[path[a].v]) * t - Z[path[k].v]); if (off > worst) [worst, on] = [off, k]; } if (on > 0) { keep.add(on); split(a, on); split(on, b); } };
    for (let k = 1; k < marks.length; k++) split(marks[k - 1], marks[k]);
    out[n] = [w, ...path.flatMap(({ v, i }, k) => (keep.has(k) ? [i === undefined ? tenth(X[v] * 2) : d[i + 1], i === undefined ? tenth(Y[v] * 2) : d[i + 2], still[v] ? d[i + 3] ?? tenth(Z[v] * 2) : tenth(Z[v] * 2)] : []))];
  }
  return out;
}

/** The outer corners of a map's models of landmarks, in meters: west, south, east and north. Each stands at a height of its own. */
const standing = (scene) => (scene.models ?? []).map(({ corners }) => { let x = 0, y = 0, w = Infinity, s = Infinity, e = -Infinity, n = -Infinity; for (let i = 0; i + 2 < corners.length; i += 3) { x += corners[i]; y += corners[i + 2]; w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); } return [w / 10, s / 10, e / 10, n / 10]; });

/**
 * Smooths the roads of a whole map in place, and says whether anything changed. `groundOf` is the engine's, so a road and the ground under it always agree.
 * What stands at a height of its own holds the ground and the roads around it still: models of landmarks, railways, water, cuts in the ground, tunnels, and bridges with cables. `lines` lists more of it, as [x, y] points in meters.
 */
function smoothRoads(scene, groundOf, { rails, lines = [], seam } = {}) {
  const decks = scene.decks ?? [], before = groundOf(scene.hills), firm = standing(scene), cell = scene.hills ? (2 * scene.hills.half) / (scene.hills.across - 1) : 0;
  const cables = finder(), tracks = finder(), shores = finder(), set = finder(), pairs = (into, f, k = 0.5) => { for (let i = 0; i + 3 < f.length; i += 2) into.add(f[i] * k, f[i + 1] * k, f[i + 2] * k, f[i + 3] * k); };
  decks.forEach(([w, ...d], n) => { if (w < 2 || scene.deckPaths?.[n]) for (let i = 0; i + 5 < d.length; i += 3) cables.add(d[i] / 2, d[i + 1] / 2, d[i + 3] / 2, d[i + 4] / 2); });
  for (const [, , ax, ay, , bx, by] of scene.beams ?? []) cables.add(ax / 2, ay / 2, bx / 2, by / 2);
  for (const l of lines) for (let i = 0; i + 1 < l.length; i++) set.add(...l[i], ...l[i + 1]);
  for (const [, ...t] of rails?.tracks ?? []) { let [x, y, z] = t; for (let i = 3; i + 2 < t.length; i += 3) { const [u, v, up] = [x + t[i], y + t[i + 1], z + t[i + 2]]; tracks.add(x / 10, y / 10, u / 10, v / 10, [z / 10, up / 10]); [x, y, z] = [u, v, up]; } }
  for (const f of [...(scene.water ?? []), ...(scene.islands ?? []), ...(scene.land ?? [])]) pairs(shores, [...f, f[0], f[1]]);
  const close = (lines, x, y, far) => { for (const s of lines.at(x, y, far)) if (toLine(x, y, s.ax, s.ay, s.bx, s.by)[0] < far) return true; return false; };
  const held = (x, y) => near(firm, x, y, 12) || close(cables, x, y, 30) || close(set, x, y, 12);
  const hills = scene.hills && gradeGround(scene.hills, scene.roads, decks, (x, y) => near(firm, x, y, cell + 12) || close(tracks, x, y, cell * 1.5) || close(shores, x, y, cell) || close(cables, x, y, cell) || close(set, x, y, cell * 1.5) || seam?.near(x, y, cell * 1.5));
  if (hills) scene.hills = hills;
  // Beside the line where another map takes over, both have the same ground. What has a height of its own keeps the ground under it.
  const free = (x, y) => { if (near(firm, x, y, STILL)) return 0; let far = STILL + EASE; for (const l of [cables, set]) for (const s of l.at(x, y, far)) far = Math.min(far, toLine(x, y, s.ax, s.ay, s.bx, s.by)[0]); return Math.max(0, (far - STILL) / EASE); };
  // The viewer lays the bank under a track down to whatever ground is there, so beside one the ground may sink, but not rise over the rails.
  const roof = (x, y) => { let top = Infinity; for (const { ax, ay, bx, by, what: [low, high] } of tracks.at(x, y, BANK * 2)) { const [far, t] = toLine(x, y, ax, ay, bx, by); if (far < BANK * 2) top = Math.min(top, low + (high - low) * t - 0.5 + Math.max(0, far - BANK) / 1.5); } return top; };
  const met = seam && scene.hills && seam.meet(scene.hills, free, roof);
  if (met) scene.hills = met;
  if (!decks.length) return Boolean(hills || met);
  const now = groundOf(scene.hills), at = (g) => (x, y) => g(x, -y), smooth = smoothDecks(decks, scene.roads, at(now), at(before), held);
  // Posts reach up to the road that they hold.
  const tops = finder();
  decks.forEach(([w, ...d], n) => { if (w >= 2) for (let i = 0; i < d.length; i += 3) tops.add(d[i] / 2, d[i + 1] / 2, d[i] / 2, d[i + 1] / 2, { was: d[i + 2], n }); });
  if (scene.posts) scene.posts = scene.posts.map((p) => {
    let best = 5, up = p[2];
    for (const { ax, ay, what } of tops.at(p[0] / 2, p[1] / 2, 30)) {
      const off = Math.hypot(ax - p[0] / 2, ay - p[1] / 2) / 10 + Math.abs(what.was - p[2]) / 2;
      if (off < best) { best = off; const d = smooth[what.n]; let far = Infinity; for (let i = 1; i + 5 < d.length; i += 3) { const [q, t] = toLine(p[0], p[1], d[i], d[i + 1], d[i + 3], d[i + 4]); if (q < far) { far = q; up = Math.round((d[i + 2] + (d[i + 5] - d[i + 2]) * t) * 10) / 10; } } }
    }
    return [p[0], p[1], up, ...p.slice(3)];
  });
  scene.decks = smooth;
  return true;
}

/** The same for a place, with what its own folder says: its models and bridges, its tunnels and cuts, and the `spans` that it shares with a map beside it, where both must keep the same road. */
export function smoothPlace(scene, { center: [lat0, lon0], tunnels = [], pits = [] }, { groundOf, rails, models = [], bridges = [], spans = [], /** Where other maps take over, from `seamOf` in meet.mjs. */ seam }) {
  const to = ([lat, lon]) => [(lon - lon0) * METERS * Math.cos((lat0 * Math.PI) / 180), (lat - lat0) * METERS];
  const lines = [
    ...models.filter((m) => m.road).map(({ road }) => road.along ?? road.ends),
    ...bridges.map(({ ends, towers = [] }) => [ends[0], ...towers.map((t) => t.at), ends[1]]),
    ...tunnels.map(({ from, to: end }) => [from, end]),
    ...pits.map(({ edge }) => [...edge, edge[0]]),
    ...spans.map(({ from, to: end }) => [from, end]),
  ].map((l) => l.map(to));
  for (const [, ...f] of scene.floors ?? []) lines.push(Array.from({ length: Math.floor(f.length / 3) }, (_, i) => [f[i * 3] / 2, f[i * 3 + 1] / 2]));
  return smoothRoads(scene, groundOf, { rails, lines, seam });
}
