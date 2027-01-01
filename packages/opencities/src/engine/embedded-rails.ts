import type { SceneData } from "./build.ts";
import { roadsOf, type Piece } from "./explore/roads.ts";
import { sidewalkWidth } from "./explore/sidewalk-width.ts";
import { FREEWAY } from "./freeways.ts";
import type { Ground } from "./hills.ts";
import { lineOf, PROUD, STREET, type Point, type Rails } from "./rails.ts";

/** `embedded[i]` is true from line[i] to line[i + 1] where only grooves in the street show. */
type RailPoint = Point & { surveyY?: number };
type RailLine = { line: RailPoint[]; embedded: boolean[] };
/** A crossing can cover several tracks, and its recorded spot isn't always on the centerline. */
const SITE = 24;

/** Clip the track in meters to a finite strip of asphalt, not the sidewalks or a circle around the end. */
function onRoad(p: Piece, a: Point, dx: number, dz: number, long: number) {
  const x = a.x - p.ax, z = a.z - p.az, along = dx * p.dx + dz * p.dz, across = dx * p.dz - dz * p.dx;
  let from = 0, to = long;
  const clip = (at: number, step: number, low: number, high: number) => {
    if (Math.abs(step) < 1e-8) return at >= low && at <= high;
    const u = (low - at) / step, v = (high - at) / step;
    from = Math.max(from, Math.min(u, v));
    to = Math.min(to, Math.max(u, v));
    return to > from;
  };
  // Beside a street both rails must fit inside the curb. At a crossing they run all the way across.
  const crossing = Math.abs(across) >= 0.25, half = p.width / 2 - (crossing ? 0 : 0.8);
  if (!clip(x * p.dx + z * p.dz, along, 0, p.long) || !clip(x * p.dz - z * p.dx, across, -half, half)) return;
  // At an angle, the near corner of the 3.8 m bed reaches the curb before its center.
  const corner = crossing ? 1.9 * Math.abs(along / across) : 0;
  return { from: Math.max(0, from - corner), to: Math.min(long, to + corner) };
}

/** Split only the drawn track; routes, stops and distances still use the survey. Where a flat map misses underpasses, `atGrade` lists the confirmed crossings in scene meters. */
export function embeddedRails(roads: SceneData["roads"], ground: Ground, atGrade?: readonly { x: number; z: number }[]) {
  let streets: ReturnType<typeof roadsOf> | undefined;
  const nearSite = (x: number, z: number, u: number, v: number, pad: number) => {
    if (!atGrade) return true;
    const left = Math.min(x, u) - pad, right = Math.max(x, u) + pad, top = Math.min(z, v) - pad, bottom = Math.max(z, v) + pad;
    for (const p of atGrade) if (p.x >= left && p.x <= right && p.z >= top && p.z <= bottom) return true;
    return false;
  };
  // With a short inventory there's no need to index every street in the city.
  const local = !atGrade ? roads : roads.filter((r) => {
    for (let i = 3; i + 1 < r.length; i += 2) if (nearSite(r[i - 2] / 2, -r[i - 1] / 2, r[i] / 2, -r[i + 1] / 2, SITE + r[0] / 2)) return true;
    return false;
  });
  const reach = local.reduce((r, road) => Math.max(r, road[0] / 2), 0);
  return (kind: number, line: Point[]): RailLine => {
    const plain = { line, embedded: [] };
    // Tunnels have no drawn track, and kinds 2–6 have their own deck.
    if (kind > 1 || !local.length || line.length < 2) return plain;
    const net = streets ??= roadsOf(local);
    const points = [line[0]], embedded: boolean[] = [];
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      if (!nearSite(a.x, a.z, b.x, b.z, SITE)) { points.push(b); embedded.push(false); continue; }
      const long = Math.hypot(b.x - a.x, b.z - a.z);
      if (!long) continue;
      const dx = (b.x - a.x) / long, dz = (b.z - a.z) / long, dy = (b.y - a.y) / long;
      const level = (d: number) => {
        const gap = a.y + dy * d - ground(a.x + dx * d, a.z + dz * d);
        return gap >= -0.1 && gap <= 0.8;
      };
      const spans: { from: number; to: number }[] = [];
      for (const road of net.near((a.x + b.x) / 2, (a.z + b.z) / 2, long / 2 + reach)) {
        if (road.width < 4 || road.width === FREEWAY) continue;
        const span = onRoad(road, a, dx, dz, long);
        if (!span) continue;
        const mid = (span.from + span.to) / 2, x = a.x + mid * dx, z = a.z + mid * dz;
        if (atGrade && !atGrade.some((p) => Math.hypot(p.x - x, p.z - z) <= SITE)) continue;
        if (level(mid) && level(span.from) && level(span.to)) spans.push(span);
      }
      const add = (at: number, paved: boolean) => {
        points.push(at === long ? b : { x: a.x + at * dx, y: a.y + at * dy, z: a.z + at * dz });
        embedded.push(paved);
      };
      let last = 0;
      spans.sort((p, q) => p.from - q.from);
      for (let j = 0; j < spans.length; j++) {
        const span = spans[j];
        while (j + 1 < spans.length && spans[j + 1].from <= span.to + 0.01) span.to = Math.max(span.to, spans[++j].to);
        if (span.from > last + 0.01) add(span.from, false);
        if (long - span.to < 0.01) span.to = long;
        add(span.to, true);
        last = span.to;
      }
      if (last < long) add(long, false);
    }
    if (!embedded.includes(true)) return plain;

    // A surveyed crossing can end right where a cutting starts. Keep the
    // sidewalk on the crossing too, then descend to the next survey point.
    const sidewalk = (a: Point, b: Point) => {
      if (!atGrade || b.y >= ground(b.x, b.z) - 0.1) return;
      const long = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / long, dz = (b.z - a.z) / long;
      let end = 0;
      for (const road of net.near(a.x, a.z, reach + sidewalkWidth(reach * 2))) {
        if (road.width < 4 || road.width === FREEWAY || Math.abs(dx * road.dz - dz * road.dx) < 0.25) continue;
        const walk = onRoad({ ...road, width: road.width + 2 * sidewalkWidth(road.width) }, a, dx, dz, long);
        if (walk?.from === 0 && walk.to < long) end = Math.max(end, walk.to);
      }
      if (!end) return;
      const x = a.x + dx * end, z = a.z + dz * end;
      return { x, z, y: ground(x, z) + PROUD, surveyY: a.y + (b.y - a.y) * end / long };
    };

    // Drop to pavement only at the curb, not all the way from the preceding survey point (sometimes hundreds of meters away).
    const out: RailLine = { line: [], embedded: [] };
    for (let i = 0; i < points.length; i++) {
      const p = points[i], q = points[i + 1], before = embedded[i - 1], after = embedded[i];
      out.line.push(before || after ? { x: p.x, y: ground(p.x, p.z) + PROUD, z: p.z } : p);
      if (!q) break;
      const long = Math.hypot(q.x - p.x, q.z - p.z);
      const between = (t: number) => {
        const x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t;
        out.line.push({ x, y: p.y + (q.y - p.y) * t, z });
        out.embedded.push(after);
      };
      if (!after) {
        const walk = before ? sidewalk(p, q) : embedded[i + 1] && sidewalk(q, p);
        if (walk) {
          out.line.push(walk);
          out.embedded.push(!!before, !before);
          continue;
        }
        if (before && long > 2) between(Math.min(0.5, 2 / long));
        if (embedded[i + 1] && long > (before ? 4 : 2)) between(Math.max(0.5, 1 - 2 / long));
      }
      out.embedded.push(after);
    }
    return out;
  };
}

type Support = { a: RailPoint; b: RailPoint; streetA: boolean; streetB: boolean };

/** Project the actual rail heads and their short approaches onto a route once. Its survey
 * can omit a bend in the track, so clipping the road against the route again would move the curb. */
function supportsOf(pieces: Support[]) {
  const cell = (m: number) => Math.floor(m / 64), rows = new Map<number, Map<number, Support[]>>();
  for (const piece of pieces) {
    const { a, b } = piece;
    for (let z = cell(Math.min(a.z, b.z)); z <= cell(Math.max(a.z, b.z)); z++) {
      let row = rows.get(z);
      if (!row) rows.set(z, (row = new Map()));
      for (let x = cell(Math.min(a.x, b.x)); x <= cell(Math.max(a.x, b.x)); x++) {
        const list = row.get(x);
        if (list) list.push(piece); else row.set(x, [piece]);
      }
    }
  }
  return (line: Point[], at: number[], lift: number) => {
    if (!rows.size) return;
    const near = new Set<Support>();
    const spans: { from: number; to: number; start: number; end: number }[] = [];
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1], q = line[i], long = at[i] - at[i - 1];
      if (!long) continue;
      const left = Math.min(p.x, q.x) - 0.5, right = Math.max(p.x, q.x) + 0.5, top = Math.min(p.z, q.z) - 0.5, bottom = Math.max(p.z, q.z) + 0.5;
      for (let z = cell(top); z <= cell(bottom); z++) {
        const row = rows.get(z);
        if (!row) continue;
        for (let x = cell(left); x <= cell(right); x++) {
          const list = row.get(x);
          if (list) for (const piece of list) near.add(piece);
        }
      }
      if (!near.size) continue;
      const dx = (q.x - p.x) / long, dz = (q.z - p.z) / long;
      for (const { a, b, streetA, streetB } of near) {
        if (Math.max(a.x, b.x) < left || Math.min(a.x, b.x) > right || Math.max(a.z, b.z) < top || Math.min(a.z, b.z) > bottom) continue;
        const u = (a.x - p.x) * dx + (a.z - p.z) * dz, v = (b.x - p.x) * dx + (b.z - p.z) * dz;
        const from = Math.max(0, Math.min(u, v)), to = Math.min(long, Math.max(u, v));
        if (to - from < 1e-6 || Math.abs(v - u) < 0.95 * Math.hypot(b.x - a.x, b.z - a.z)) continue;
        const height = (d: number) => {
          const t = (d - u) / (v - u), y = a.y + (b.y - a.y) * t;
          // Don't pick up a neighboring line or a bridge crossing the same street.
          const survey = (a.surveyY ?? a.y) * (1 - t) + (b.surveyY ?? b.y) * t;
          if (Math.hypot(a.x + (b.x - a.x) * t - p.x - dx * d, a.z + (b.z - a.z) * t - p.z - dz * d) > 0.5 || Math.abs(survey - p.y - (q.y - p.y) * d / long) > 0.8) return;
          return y + lift * ((streetA ? 0 : 1 - t) + (streetB ? 0 : t));
        };
        const start = height(from), end = height(to);
        if (start !== undefined && end !== undefined) spans.push({ from: at[i - 1] + from, to: at[i - 1] + to, start, end });
      }
      near.clear();
    }
    if (!spans.length) return;
    spans.sort((a, b) => a.from - b.from);
    /** Absolute bogie height at a distance along the original line, or the ordinary track outside a crossing. */
    return (distance: number) => {
      let lo = 0, hi = spans.length;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (spans[mid].from <= distance) lo = mid; else hi = mid; }
      const { from, to, start, end } = spans[lo];
      if (distance >= from && distance <= to) return start + (end - start) * ((distance - from) / (to - from));
    };
  };
}

/** Use the same street track as a tram, so the drawing and walking surface agree.
 * Only the split pieces need new deltas. Keep their gauges and leave the train paths alone. */
export function pavedTracks(data: Rails, roads: SceneData["roads"], ground: Ground, sites: readonly { x: number; z: number }[]) {
  const split = embeddedRails(roads, ground, sites), tracks: number[][] = [], of: number[] = [];
  const pieces: Support[] = [];
  for (const [index, track] of data.tracks.entries()) {
    const cut = track[0] < 2 && split(track[0], lineOf(track, 1));
    if (!cut || !cut.embedded.length) {
      tracks.push(track);
      if (data.of) of.push(data.of[index]);
      continue;
    }
    const { line, embedded } = cut;
    for (let i = 0; i < embedded.length; i++) {
      const streetA = !!(embedded[i - 1] || embedded[i]), streetB = !!(embedded[i] || embedded[i + 1]);
      if (streetA || streetB) pieces.push({ a: line[i], b: line[i + 1], streetA, streetB });
    }
    for (let start = 0; start < embedded.length;) {
      let end = start + 1;
      while (end < embedded.length && embedded[end] === embedded[start]) end++;
      const part = [embedded[start] ? STREET : track[0]];
      let east = 0, north = 0, up = 0;
      for (let i = start; i <= end; i++) {
        // These deltas stay in memory. Rounding to survey precision would leave a step at the curb.
        const x = line[i].x * 10, y = -line[i].z * 10, h = line[i].y * 10;
        if (i === start || x !== east || y !== north) part.push(x - east, y - north, h - up);
        east = x; north = y; up = h;
      }
      if (part.length >= 7) {
        tracks.push(part);
        if (data.of) of.push(data.of[index]);
      }
      start = end;
    }
  }
  return { ...data, tracks, of: data.of && of, supports: supportsOf(pieces) };
}
