// How wide stairs are. The map draws a flight as a line down its middle, and hardly ever says how wide it is. But the squares and terraces that a grand staircase joins are drawn as areas, and their edges show how wide it is where it meets them. Everything here is in meters.
import { inside } from "./geo.mjs";

/** Two lines side by side on one staircase are at most this far apart, and an area with stairs on two sides is a terrace up to this size in square meters. A line of its own is at most `ALONE` wide, `BETWEEN` two terraces, and never more than `WIDEST`. */
const APART = 14, TERRACE = 1500, ALONE = 12, BETWEEN = 20, WIDEST = 30, TOUCH = 0.8;
const minus = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const lengthOf = (l) => l.slice(1).reduce((s, p, i) => s + far(p, l[i]), 0);
const sizeOf = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0)) / 2;
const within = (p, a) => inside(p, a.ring) && !a.holes.some((h) => inside(p, h));
/** The closest spot on a ring, and how far away it is. */
function closest(p, ring) {
  let best = { off: Infinity };
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], d = minus(ring[(i + 1) % ring.length], a), t = Math.max(0, Math.min(1, dot(minus(p, a), d) / (dot(d, d) || 1))), at = [a[0] + d[0] * t, a[1] + d[1] * t], off = far(p, at);
    if (off < best.off) best = { off, i, at };
  }
  return best;
}
/** A line in pieces, cut where it crosses the edge of an area. Each knows the area it lies in, or else the areas at its two ends. */
export function piecesOf(line, areas) {
  const rings = areas.flatMap((a) => [a.ring, ...a.holes]), out = [];
  let now = [line[0]];
  const close = () => {
    if (now.length > 1 && lengthOf(now) > 0.7) {
      const half = lengthOf(now) / 2;
      let s = 0, mid = now[0];
      for (let i = 1; i < now.length; i++) { const l = far(now[i], now[i - 1]); if (s + l >= half) { mid = mix(now[i - 1], now[i], (half - s) / l); break; } s += l; }
      const touching = (p) => areas.map((a) => ({ a, off: Math.min(...[a.ring, ...a.holes].map((r) => closest(p, r).off)) })).filter((v) => v.off < TOUCH).sort((p, q) => p.off - q.off || sizeOf(p.a.ring) - sizeOf(q.a.ring))[0]?.a;
      const on = areas.find((a) => within(mid, a));
      out.push({ line: now, on, ends: on ? [undefined, undefined] : [touching(now[0]), touching(now[now.length - 1])] });
    }
    now = [now[now.length - 1]];
  };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], d = minus(b, a), cuts = [];
    for (const r of rings) for (let k = 0; k < r.length; k++) {
      const p = r[k], e = minus(r[(k + 1) % r.length], p), n = d[0] * e[1] - d[1] * e[0];
      if (Math.abs(n) < 1e-9) continue;
      const q = minus(p, a), t = (q[0] * e[1] - q[1] * e[0]) / n, u = (q[0] * d[1] - q[1] * d[0]) / n;
      if (t > 1e-6 && t < 1 - 1e-6 && u >= 0 && u <= 1) cuts.push(t);
    }
    for (const t of cuts.sort((p, q) => p - q)) { now.push(mix(a, b, t)); close(); }
    now.push(b);
    if (rings.some((r) => closest(b, r).off < 0.05)) close();
  }
  close();
  return out;
}
/** How far an edge goes on to one side of a spot, about square to the stairs, and whether it then turns to run along them. `way` points along the stairs, away from the edge. */
function reachOf(at, ring, way, side, most) {
  const { i, at: from } = closest(at, ring), n = ring.length;
  let best = 0, turns = false;
  for (const step of [1, -1]) {
    let last = from, reached = 0, turned = false;
    walk: for (let k = 0; k < n; k++) {
      const next = ring[(((step > 0 ? i + 1 + k : i - k) % n) + n) % n], parts = Math.max(1, Math.ceil(far(last, next) / 0.25));
      for (let j = 1; j <= parts; j++) {
        const d = minus(mix(last, next, j / parts), at), out = dot(d, side);
        if (out < reached - 0.5 || Math.abs(dot(d, way)) > 1 + 0.35 * Math.max(0, out)) { turned = dot(d, way) > 0 && out >= reached - 0.5; break walk; }
        reached = Math.max(reached, out);
        if (reached >= most) break walk;
      }
      last = next;
    }
    if (reached > best) { best = reached; turns = turned; }
  }
  return { out: Math.min(best, most), turns: turns && best < most };
}
const ringAt = (p, a) => [a.ring, ...a.holes].reduce((m, r) => (closest(p, r).off < closest(p, m).off ? r : m));

/** The staircases between areas. `flights` are [{ way, line }], and `areas` are [{ id, ring, holes }]. It gives the staircases as { way, line, wide }, with a width at each corner of the line, the terraces between them, and what is left of the flights as they are. */
export function grandStairs(flights, areas) {
  const stairs = [], terraces = [], rest = [];
  if (!areas.length) return { stairs, terraces, rest: flights };
  const near = flights.map((f) => {
    const xs = f.line.map((p) => p[0]), ys = f.line.map((p) => p[1]), [x0, y0, x1, y1] = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1];
    return { f, areas: areas.filter((a) => a.box[0] < x1 && a.box[2] > x0 && a.box[1] < y1 && a.box[3] > y0) };
  });
  const pieces = near.flatMap(({ f, areas: own }) => (own.length ? piecesOf(f.line, own) : [{ line: f.line, ends: [] }]).map((p) => ({ ...p, ends: [...p.ends], f, order: areas.indexOf(p.ends[0]) })));
  // Everything between the same two areas runs the same way.
  for (const p of pieces) if (p.ends[0] && p.ends[1] && p.ends[0] !== p.ends[1] && areas.indexOf(p.ends[0]) > areas.indexOf(p.ends[1])) { p.line = [...p.line].reverse(); p.ends.reverse(); }
  const joined = Map.groupBy(pieces.filter((p) => p.ends[0] && p.ends[1] && p.ends[0] !== p.ends[1]), (p) => `${areas.indexOf(p.ends[0])},${areas.indexOf(p.ends[1])}`);
  const count = new Map();
  for (const p of pieces) for (const a of new Set(p.ends)) if (a) count.set(a, (count.get(a) ?? 0) + 1);
  // Where steps begin or end in the middle of an area, it isn't level.
  const inner = (p, a) => Math.min(...[a.ring, ...a.holes].map((r) => closest(p, r).off)) > 1, stepped = new Set(pieces.filter((p) => p.on && lengthOf(p.line) > 3 && (inner(p.line[0], p.on) || inner(p.line.at(-1), p.on))).map((p) => p.on));
  const terrace = new Set([...count].filter(([a, n]) => n > 1 && sizeOf(a.ring) <= TERRACE && !stepped.has(a)).map(([a]) => a)), used = new Set(), taken = [];
  const end = (group, last, most) => {
    const spots = group.map((p) => p.line[last ? p.line.length - 1 : 0]), way = unit(group.reduce((s, p) => { const d = unit(minus(p.line[p.line.length - 1], p.line[0])); return [s[0] + d[0], s[1] + d[1]]; }, [0, 0])), side = [-way[1], way[0]];
    // One curved flight meets an edge the way it runs there.
    const own = group.length > 1 ? way : unit(last ? minus(group[0].line.at(-1), group[0].line.at(-2)) : minus(group[0].line[1], group[0].line[0])), across = group.length > 1 ? side : [-own[1], own[0]];
    const sorted = [...spots].sort((a, b) => dot(a, across) - dot(b, across)), [first, end_] = [sorted[0], sorted[sorted.length - 1]], area = group[0].ends[last ? 1 : 0];
    // Other stairs that leave the same edge keep their own part of it.
    const free = (from, way) => Math.min(most, ...taken.filter((t) => t.area === area && dot(t.off, own) * (last ? -1 : 1) > 0.3).map((t) => { const d = dot(minus(t.at, from), way); return d > 0 ? Math.max(0.5, d - t.wide / 2) : Infinity; })), back = [-across[0], -across[1]];
    const off = last ? [-own[0], -own[1]] : own, a = reachOf(first, ringAt(first, area), off, back, free(first, back)), b = reachOf(end_, ringAt(end_, area), off, across, free(end_, across)), left = [first[0] - across[0] * a.out, first[1] - across[1] * a.out], right = [end_[0] + across[0] * b.out, end_[1] + across[1] * b.out];
    return { at: mix(left, right, 0.5), wide: dot(minus(right, left), across), notch: a.turns && b.turns };
  };
  const put = (group, one, two) => {
    const { line } = group[group.length >> 1], long = lengthOf(line), a = minus(one.at, line[0]), b = minus(two.at, line[line.length - 1]);
    let s = 0;
    const wide = [], moved = line.map((p, i) => { if (i) s += far(p, line[i - 1]); const t = s / long, d = mix(a, b, t); wide.push(one.wide + (two.wide - one.wide) * t); return [p[0] + d[0], p[1] + d[1]]; });
    stairs.push({ way: group.map((p) => p.f.way).sort((p, q) => Number(p.slice(1)) - Number(q.slice(1)))[0], line: moved, wide });
    for (const p of group) used.add(p);
    taken.push({ area: group[0].ends[0], ...one, off: unit(minus(moved[1], moved[0])) }, { area: group[0].ends[1], ...two, off: unit(minus(moved.at(-2), moved.at(-1))) });
  };
  const single = [];
  for (const all of joined.values()) {
    const way = unit(all.reduce((s, p) => { const d = unit(minus(p.line[p.line.length - 1], p.line[0])); return [s[0] + d[0], s[1] + d[1]]; }, [0, 0])), side = [-way[1], way[0]], sorted = [...all].sort((p, q) => dot(p.line[0], side) - dot(q.line[0], side)), groups = [];
    for (const p of sorted) { const last = groups.at(-1)?.at(-1); if (last && far(last.line[0], p.line[0]) < APART && far(last.line.at(-1), p.line.at(-1)) < APART) groups.at(-1).push(p); else groups.push([p]); }
    for (const g of groups) {
      if (g.length > 1) {
        const apart = (k) => far(g[0].line.at(k), g.at(-1).line.at(k)) / (g.length - 1) / 2 + 1;
        put(g, end(g, false, apart(0)), end(g, true, apart(-1)));
      } else single.push(g[0]);
    }
  }
  // A line of its own comes after the others, the longest first, because it only gets the room that they leave.
  for (const p of single.sort((a, b) => lengthOf(b.line) - lengthOf(a.line))) {
    // A narrow flight can end on the long edge of a square, so the narrower end counts. Between two terraces the edges themselves say it.
    // Where the edge turns on both sides to run along the stairs, the stairs fill that notch, as on Trafalgar Square. One end is then enough.
    const notch = [false, true].map((last) => end([p], last, WIDEST)).findIndex((e) => e.notch && e.wide > 2);
    if (notch >= 0) { const e = end([p], notch === 1, WIDEST), at = p.line.at(notch ? -1 : 0), other = p.line.at(notch ? 0 : -1), far_ = { at: [other[0] + e.at[0] - at[0], other[1] + e.at[1] - at[1]], wide: e.wide }; put([p], notch ? far_ : e, notch ? e : far_); continue; }
    const most = p.ends.every((a) => terrace.has(a)) ? BETWEEN : ALONE, [one, two] = [end([p], false, most), end([p], true, most)], least = Math.min(one.wide, two.wide);
    if (least < 2 || (most === ALONE && least > ALONE)) continue;
    const same = Math.max(one.wide, two.wide) < least * 1.6;
    put([p], same || one.wide === least ? one : { at: p.line[0], wide: least }, same || two.wide === least ? two : { at: p.line.at(-1), wide: least });
  }
  // A flight from a terrace to somewhere else is as wide as the edge that it leaves from, unless that is long.
  for (const p of pieces) if (!used.has(p) && !p.on) for (const last of [false, true]) {
    if (used.has(p) || !terrace.has(p.ends[last ? 1 : 0]) || p.ends[last ? 0 : 1]) continue;
    const e = end([p], last, ALONE);
    if (e.wide >= 2 && e.wide <= ALONE) put([p], last ? { at: p.line[0], wide: e.wide } : e, last ? e : { at: p.line.at(-1), wide: e.wide });
  }
  for (const a of terrace) if (pieces.some((p) => used.has(p) && p.ends.includes(a))) terraces.push(a);
  for (const { f } of near) {
    const own = pieces.filter((p) => p.f === f);
    if (!own.some((p) => used.has(p))) rest.push(f);
    else for (const p of own) if (!used.has(p) && !terraces.includes(p.on)) rest.push({ ...f, line: p.line });
  }
  return { stairs, terraces, rest };
}
