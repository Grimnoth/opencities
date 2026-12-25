// Match the open map's centerlines because generated scene rows don't carry way IDs.
import { zeroOf } from "../../packages/opencities/src/engine/sea.mjs";
import { METERS, simplify } from "../../packages/opencities/src/builder/geo.mjs";
import { matches } from "./shared-decks.mjs";

const CELL = 128, SIDE = 1.8, ABOVE = 4, LEAST = 10, FADE = 25, EPS = 1e-6;
const LEVEL_JOIN = 6, LEVEL_BLEND = 3;
const wide = (lat) => METERS * Math.cos(lat * Math.PI / 180);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
const hits = (a, b, slack = 0) => a[0] <= b[2] + slack && a[2] >= b[0] - slack && a[1] <= b[3] + slack && a[3] >= b[1] - slack;
const bounds = (points) => points.reduce(([x, y, u, v], [a, b]) => [Math.min(x, a), Math.min(y, b), Math.max(u, a), Math.max(v, b)], [Infinity, Infinity, -Infinity, -Infinity]);
const intersect = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];

function path(points) {
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + gap(points[i], points[i - 1]));
  return { points, at, length: at.at(-1) };
}

function position(line, s) {
  const i = line.at.findIndex((at) => at >= s);
  if (i <= 0) return line.points.at(i);
  const t = (s - line.at[i - 1]) / (line.at[i] - line.at[i - 1]);
  return mix(line.points[i - 1], line.points[i], t);
}

function nearest(line, p) {
  let best = { away: Infinity };
  for (let i = 1; i < line.points.length; i++) {
    const a = line.points[i - 1], b = line.points[i], dx = b[0] - a[0], dy = b[1] - a[1], length = line.at[i] - line.at[i - 1];
    if (length < EPS) continue;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length ** 2));
    const point = mix(a, b, t), away = gap(p, point);
    if (away < best.away) best = { away, point, s: line.at[i - 1] + t * length };
  }
  return best;
}

function overlap(a, b, raised) {
  const close = (p, n) => n.away <= SIDE && (!raised || Math.abs(p[2] - n.point[2]) <= ABOVE);
  const ends = [];
  for (const i of [0, a.points.length - 1]) {
    const near = nearest(b, a.points[i]);
    if (close(a.points[i], near)) ends.push([a.at[i], near.s]);
  }
  for (const i of [0, b.points.length - 1]) {
    const near = nearest(a, b.points[i]);
    if (close(b.points[i], near)) ends.push([near.s, b.at[i]]);
  }
  if (ends.length < 2) return null;
  ends.sort(([s, t], [u, v]) => s - u || t - v);
  const [start, end] = [ends[0], ends.at(-1)];
  const reverse = end[1] < start[1];
  const other = reverse ? path(b.points.toReversed()) : b;
  const [lo, hi] = [start[0], end[0]], [left, right] = [start[1], end[1]].map((s) => (reverse ? b.length - s : s));
  if (hi - lo < LEAST || right - left < LEAST) return null;
  // Check both ways at vertices and between them. The whole common stretch must
  // follow the same road, including where one survey has fewer points or a bend.
  const knots = (one, two, from, to, start, end) => {
    const samples = [from, ...one.at.filter((s) => s > from + EPS && s < to - EPS), to], found = [];
    let previous = start;
    for (const [i, s] of samples.entries()) {
      const p = position(one, s), near = nearest(two, p);
      if (!close(p, near) || near.s < previous - SIDE || near.s > end + SIDE) return null;
      if (i) {
        const middle = position(one, (samples[i - 1] + s) / 2);
        if (!close(middle, nearest(two, middle))) return null;
      }
      found.push([s, Math.max(start, Math.min(end, near.s))]);
      previous = Math.max(previous, near.s);
    }
    return found;
  };
  const first = knots(a, other, lo, hi, left, right), second = knots(other, a, left, right, lo, hi);
  if (!first || !second) return null;
  return { a, b: other, reverse, lo, hi, left, right, first, second };
}

function commonFrame(a) {
  const [lat, lon] = a.center, w = wide(lat);
  const world = ([y, x]) => [(x - lon) * w, (y - lat) * METERS];
  return {
    world,
    forMap(map) {
      const [x, y] = world(map.center), k = w / wide(map.center[0]), low = zeroOf(map.scene?.hills, map), r = map.reach;
      return {
        box: [x - r * k, y - r, x + r * k, y + r],
        read: ([e, n, h = 0]) => [x + e * k / 2, y + n / 2, low + h / 2],
        write: ([e, n, h], raised) => {
          const coords = [(e - x) * 2 / k, (n - y) * 2];
          if (raised) coords.push((h - low) * 2);
          const scale = raised ? 100_000 : 100;
          return coords.map((v) => Math.round(v * scale) / scale);
        },
      };
    },
  };
}

function linesOf({ scene, id }, frame, kind, box, spans, world) {
  const raised = kind === "decks", stride = raised ? 3 : 2, owners = new Map(), shared = new Set();
  const rows = [];
  // Include both road kinds when looking for junctions. Cable endpoints are decorative.
  for (const type of ["roads", "decks"]) for (const row of scene[type] ?? []) {
    if (type === "decks" && row[0] < 2) continue;
    const step = type === "decks" ? 3 : 2;
    for (let i = 1; i < row.length; i += step) {
      const key = row[i] + "," + row[i + 1], owner = owners.get(key);
      if (owner && owner !== row) shared.add(key);
      owners.set(key, row);
    }
  }
  const protectedSpans = raised ? spans.filter(({ places }) => places.includes(id)).map(({ from, to }) => [world(from), world(to)]) : [];
  for (const row of scene[kind] ?? []) {
    if ((raised && row[0] < 2) || row.length < 1 + 2 * stride) continue;
    const raw = [], keys = [];
    for (let i = 1; i < row.length; i += stride) {
      raw.push(row.slice(i, i + stride));
      keys.push(row[i] + "," + row[i + 1]);
    }
    const line = path(raw.map(frame.read)), border = bounds(line.points);
    if (line.length < LEAST || !hits(border, box, SIDE)) continue;
    const fixed = line.at.filter((_, i) => i === 0 || i === raw.length - 1 || shared.has(keys[i]));
    // Protect any centerline that a surveyed row could pick, including stacked decks.
    const manual = protectedSpans.some(([from, to]) => nearest(line, from).away <= 2.01 && nearest(line, to).away <= 2.01);
    rows.push({ ...line, border, fixed, manual, row, raw });
  }
  return rows;
}

function index(lines, box) {
  const cells = new Map();
  function keys(border) {
    const [x, y, u, v] = intersect([border[0] - SIDE, border[1] - SIDE, border[2] + SIDE, border[3] + SIDE], box);
    const keys = [];
    for (let i = Math.floor(x / CELL); i <= Math.floor(u / CELL); i++)
      for (let j = Math.floor(y / CELL); j <= Math.floor(v / CELL); j++) keys.push(i + "," + j);
    return keys;
  }
  for (const line of lines) for (const key of keys(line.border)) {
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(line);
  }
  return (line) => new Set(keys(line.border).flatMap((key) => cells.get(key) ?? []));
}

function levelJoins({ a, b, lo, hi, left, right }, fixedA, fixedB) {
  const joins = [];
  for (const s of fixedA) {
    if (s < lo - SIDE || s > hi + SIDE) continue;
    const p = position(a, s);
    const near = fixedB.filter((t) => {
      if (t < left - SIDE || t > right + SIDE) return false;
      const q = position(b, t);
      return gap(p, q) <= SIDE && Math.abs(p[2] - q[2]) <= EPS;
    });
    if (near.length !== 1) continue;
    const t = near[0], h = p[2];
    const gentle = (line, u) => [-LEVEL_JOIN, LEVEL_JOIN].every((by) =>
      Math.abs(position(line, Math.max(0, Math.min(line.length, u + by)))[2] - h) <= LEVEL_JOIN * 0.02 + EPS);
    if (gentle(a, s) && gentle(b, t)) joins.push({ s, t, h });
  }
  return joins;
}

function patch(match, a, b, frameA, frameB, raised) {
  const { lo, hi, left, right, reverse, first, second } = match;
  const fade = Math.min(FADE, (hi - lo) / 4, (right - left) / 4);
  const fixedB = reverse ? b.fixed.map((s) => b.length - s) : b.fixed;
  const joins = raised ? levelJoins(match, a.fixed, fixedB) : [];
  const fadeOf = (station, pin) => joins.some((j) => Math.abs(j[station] - pin) <= SIDE) ? Math.min(fade, LEVEL_BLEND) : fade;
  const stops = [[lo, left], [hi, right],
    ...first.slice(1, -1), ...second.slice(1, -1).map(([v, u]) => [u, v])];
  const extra = (station, from, to, fixed) => [
    from + fadeOf(station, from), to - fadeOf(station, to),
    ...fixed.flatMap((s) => [s - fadeOf(station, s), s + fadeOf(station, s)]),
    ...joins.flatMap((j) => [LEVEL_JOIN, LEVEL_JOIN + LEVEL_BLEND].flatMap((d) => [j[station] - d, j[station] + d])),
  ];
  const extraA = extra("s", lo, hi, a.fixed), extraB = extra("t", left, right, fixedB);
  for (const [one, two, from, to, start, end, extra, swap] of [[a, match.b, lo, hi, left, right, extraA, false], [match.b, a, left, right, lo, hi, extraB, true]]) {
    for (const s of extra) if (s > from && s < to) {
      const t = Math.max(start, Math.min(end, nearest(two, position(one, s)).s));
      stops.push(swap ? [t, s] : [s, t]);
    }
  }
  stops.sort(([s, t], [u, v]) => s - u || t - v);
  // A folded or repeatedly traversed centerline has no single shared direction.
  if (stops.some(([, v], i) => i && v + SIDE < stops[i - 1][1])) return null;
  const monotone = [[lo, left]];
  for (const [s, t] of stops) {
    const [u, v] = monotone.at(-1);
    if (s > u + EPS && t > v + EPS && s < hi - EPS && t < right - EPS) monotone.push([s, t]);
  }
  monotone.push([hi, right]);

  const shared = monotone.map(([s, t]) => {
    const p = position(a, s), q = position(match.b, t);
    let height = (p[2] + q[2]) / 2;
    // Coincident, gently sloped junctions are fixed in both maps. Agree on a
    // short level approach there, while each centerline returns to its pin.
    for (const j of joins) {
      const distance = Math.max(Math.abs(s - j.s), Math.abs(t - j.t));
      const strength = Math.max(0, Math.min(1, (distance - LEVEL_JOIN) / LEVEL_BLEND));
      height = j.h + (height - j.h) * strength;
    }
    return { s, t, point: [p[0], p[1], height] };
  });
  function edit(line, frame, station, from, to, reverse, fixed) {
    const edited = shared.map(({ s, t, point }) => {
      const at = station === "s" ? s : t;
      const original = position(line, at);
      const strength = Math.max(0, Math.min(1, ...[from, to, ...fixed].map((p) => Math.abs(p - at) / fadeOf(station, p))));
      const adjusted = mix(original, point, strength);
      if (joins.some((j) => Math.abs(j[station] - at) <= LEVEL_JOIN)) adjusted[2] = point[2];
      return { at, point: adjusted };
    });
    // Copy the original vertices at junctions and beyond the matched stretch exactly.
    for (const [i, at] of line.at.entries()) if (at <= from + EPS || at >= to - EPS || fixed.some((p) => Math.abs(p - at) <= EPS)) {
      edited.push({ at, point: line.points[i], raw: (reverse ? b.raw[b.raw.length - 1 - i] : line.raw[i]) });
    }
    edited.sort((p, q) => p.at - q.at || Number(!p.raw) - Number(!q.raw));
    const kept = [];
    for (const point of edited) {
      if (!kept.length || point.at - kept.at(-1).at > EPS) kept.push(point);
      else if (point.raw) kept[kept.length - 1] = point;
    }
    if (raised && kept.some(({ at, point }, i) => {
      if (!i || at < from || kept[i - 1].at > to) return false;
      const previous = kept[i - 1], old = position(line, at), oldPrevious = position(line, previous.at);
      const grade = Math.abs(point[2] - previous.point[2]) / Math.max(EPS, gap(point, previous.point));
      const originalGrade = Math.abs(old[2] - oldPrevious[2]) / Math.max(EPS, gap(old, oldPrevious));
      return grade > Math.max(0.10, originalGrade) + EPS;
    })) return null;
    let compact = kept;
    if (raised) {
      // Drop duplicate profile samples only when their position and elevation
      // lie on the same segment to within the precision we send to the viewer.
      compact = [kept[0]];
      for (let i = 1; i < kept.length - 1; i++) {
        const { point, raw } = kept[i], a = compact.at(-1).point, b = kept[i + 1].point;
        const d = b.map((v, j) => v - a[j]), length = d.reduce((sum, n) => sum + n * n, 0);
        const t = d.reduce((sum, n, j) => sum + n * (point[j] - a[j]), 0) / length;
        if (raw || !(t > 0 && t < 1) || Math.hypot(...point.map((v, j) => v - a[j] - t * d[j])) > EPS) compact.push(kept[i]);
      }
      compact.push(kept.at(-1));
    } else {
      compact = [kept[0]];
      let start = 0;
      for (let i = 1; i < kept.length; i++) if (kept[i].raw || i === kept.length - 1) {
        const run = kept.slice(start, i + 1), selected = new Set(simplify(run.map(({ point }) => point), 0.05));
        compact.push(...run.slice(1).filter(({ point }) => selected.has(point)));
        start = i;
      }
    }
    return [line.row[0], ...(reverse ? compact.toReversed() : compact).flatMap(({ raw, point }) => raw ?? frame.write(point, raised))];
  }
  const forward = raised ? edit(a, frameA, "s", lo, hi, false, a.fixed) : a.row;
  const other = { ...b, ...match.b };
  const backward = edit(other, frameB, "t", left, right, reverse, fixedB);
  return forward && backward ? [forward, backward] : null;
}

// At a joining area's surveyed boundary the same two roads can have very
// different shapes far from the switch. Match a short straight section there.
function linkJoins(link, own, near, frame, here, there, others) {
  const ring = link.preferred.map(frame.world);
  let changed = 0;
  for (const line of own) {
    if (line.manual || line.row[0] < 4 || others.some((box) => hits(box, line.border))) continue;
    const candidates = [...near(line)].filter((b) => !b.manual && Math.abs(b.row[0] - line.row[0]) <= 1);
    if (!candidates.length) continue;
    for (let i = 1; i < line.points.length && !line.manual; i++) {
      const [x, y] = line.points[i - 1], dx = line.points[i][0] - x, dy = line.points[i][1] - y;
      for (const [k, [u, v]] of ring.entries()) {
        const ex = ring.at(k - 1)[0] - u, ey = ring.at(k - 1)[1] - v, det = dx * ey - dy * ex;
        if (!det) continue;
        const t = ((u - x) * ey - (v - y) * ex) / det, q = ((u - x) * dy - (v - y) * dx) / det;
        if (t < 0 || t > 1 || q < 0 || q > 1) continue;
        const s = line.at[i - 1] + t * Math.hypot(dx, dy), at = position(line, s);
        const same = (l) => {
          const n = nearest(l, at);
          return n.away <= 2 && Math.abs(n.point[2] - at[2]) <= ABOVE;
        };
        const hitsHere = candidates.filter(same);
        if (hitsHere.length !== 1 || own.filter(same).length !== 1) continue;
        const other = hitsHere[0], otherAt = nearest(other, at).s;
        for (let r = 70; r >= 10; r -= 2) {
          if (line.fixed.some((f) => Math.abs(f - s) <= r) || other.fixed.some((f) => Math.abs(f - otherAt) <= r + 1)) continue;
          const ends = [s - r, s + r].map((d) => {
            const p = position(line, d);
            return mix(p, nearest(other, p).point, 0.5);
          });
          const plans = [[line, here], [other, there]].map(([l, m]) => {
            const [start, end] = ends.map((p) => m.write(p, true));
            return matches(l.row, start, end);
          });
          if (!plans.every((p) => p.length === 1 && p[0].safe)) continue;
          for (const [plan] of plans) plan.apply();
          line.manual = other.manual = true;
          changed++;
          break;
        }
        if (line.manual) break;
      }
    }
  }
  return changed;
}

/** Reconcile confidently matched road rows in place before slicing maps for the viewer. */
export function joinRoads(a, b, spans = []) {
  const frame = commonFrame(a), frameA = frame.forMap(a), frameB = frame.forMap(b);
  const result = { roads: 0, decks: 0, warnings: [] };
  if (!hits(frameA.box, frameB.box)) return result;
  const box = intersect(frameA.box, frameB.box);
  const others = [...(a.others ?? []), ...(b.others ?? [])].map((map) => frame.forMap(map).box);
  for (const kind of ["roads", "decks"]) {
    const one = linesOf(a, frameA, kind, box, spans, frame.world), two = linesOf(b, frameB, kind, box, spans, frame.world), near = index(two, box);
    if (kind === "decks" && ((a.link && a.preferred) || (b.link && b.preferred))) {
      if (a.link && a.preferred) result.decks += linkJoins(a, one, near, frame, frameA, frameB, others);
      else result.decks += linkJoins(b, two, index(one, box), frame, frameB, frameA, others);
      continue;
    }
    const matches = new Map(), counts = new Map();
    for (const line of one) for (const other of near(line)) {
      if (!hits(line.border, other.border, SIDE) || Math.abs(line.row[0] - other.row[0]) > 1) continue;
      const match = overlap(line, other, kind === "decks");
      if (!match) continue;
      if (!matches.has(line)) matches.set(line, []);
      matches.get(line).push([other, match]);
      counts.set(other, (counts.get(other) ?? 0) + 1);
    }
    let steep = 0, ambiguous = 0, example;
    for (const [line, paired] of matches) {
      if (paired.length !== 1) { ambiguous++; continue; }
      const [other, match] = paired[0];
      if (line.manual || other.manual) continue;
      if (counts.get(other) !== 1) { ambiguous++; continue; }
      const sharedBox = intersect(line.border, [other.border[0] - SIDE, other.border[1] - SIDE, other.border[2] + SIDE, other.border[3] + SIDE]);
      if (others.some((third) => hits(third, sharedBox, SIDE))) continue;
      const values = patch(match, line, other, frameA, frameB, kind === "decks");
      if (!values) {
        steep++;
        const [x, y] = position(line, (match.lo + match.hi) / 2);
        example ??= [a.center[0] + y / METERS, a.center[1] + x / wide(a.center[0])].map((v) => v.toFixed(5)).join(", ");
        continue;
      }
      const changed = [line, other].some(({ row }, i) => row.length !== values[i].length || row.some((v, j) => v !== values[i][j]));
      if (changed) {
        for (const [i, { row }] of [line, other].entries()) if (row !== values[i]) row.splice(0, row.length, ...values[i]);
        result[kind]++;
      }
    }
    if (steep) result.warnings.push(`Kept ${steep} ${kind} with a steep or folded join. Check the grade near ${example}.`);
    if (ambiguous) result.warnings.push(`Kept ${ambiguous} ambiguous ${kind} on ${a.id}. Check parallel routes and stacked levels.`);
  }
  return result;
}
