// How high the tracks on the ground lie: above it all along, and at one height where they run side by side or meet at a switch.
import { packed, thin, unpacked } from "./trains.mjs";

const { max, min, abs, ceil, hypot, floor } = Math;
/** Meters between the spots that are compared, and from a track to the next one that shares its bed. */
const EVERY = 5, BESIDE = 6.4, NEAR = 5.2;
/** Half the width of the bed, how far rails lie above the ground at least, and the most that a track is raised. In a deeper cutting that the map's ground doesn't have, the tracks stay where they are. */
const HALF = 1.9, CLEAR = 0.3, MOST = 2.5;
/** Tracks this much apart in height are on banks of their own. */
const APART = 0.9;
/** The slope that a raised stretch begins and ends with. */
const RAMP = 0.02;
const CELL = 8;

/** A line with a point at least every few meters. */
const dense = (line) => line.flatMap((b, i) => { if (!i) return [{ ...b }]; const a = line[i - 1], n = max(1, ceil(hypot(b.x - a.x, b.y - a.y) / EVERY)); return Array.from({ length: n }, (_, k) => { const t = (k + 1) / n; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, up: a.up + (b.up - a.up) * t }; }); });
/** Short pieces of track, by the squares they touch. */
export class Pieces {
  map = new Map();
  add(piece) { const { a, b } = piece; for (let i = floor(min(a.x, b.x) / CELL); i <= floor(max(a.x, b.x) / CELL); i++) for (let j = floor(min(a.y, b.y) / CELL); j <= floor(max(a.y, b.y) / CELL); j++) { const k = i * 1e5 + j, list = this.map.get(k); if (list) list.push(piece); else this.map.set(k, [piece]); } }
  /** Calls `use` with each piece within `off` of a spot, how far away it is, and where along it. */
  near(x, y, off, use) {
    const seen = new Set();
    for (let i = floor((x - off) / CELL); i <= floor((x + off) / CELL); i++) for (let j = floor((y - off) / CELL); j <= floor((y + off) / CELL); j++) for (const p of this.map.get(i * 1e5 + j) ?? []) {
      if (seen.has(p)) continue; seen.add(p);
      const { a, b } = p, u = b.x - a.x, v = b.y - a.y, t = max(0, min(1, ((x - a.x) * u + (y - a.y) * v) / (u * u + v * v || 1))), d = hypot(x - a.x - u * t, y - a.y - v * t);
      if (d < off) use(p, d, t);
    }
  }
}

/** Raises the tracks on the ground where the ground would hide them, and the lower of two that share a bed. The trains, platforms and posts go up with them. Tracks on bridges and in streets stay. `ground` gives the ground's height east and north of the center. */
export function level(rails, ground) {
  const lines = rails.tracks.map((t) => (t[0] < 2 ? dense(unpacked(t.slice(1))) : null)), pieces = new Pieces(), joints = new Map(), at = (p) => `${Math.round(p.x * 5)},${Math.round(p.y * 5)}`;
  lines.forEach((line, own) => line?.forEach((p, i) => { p.was = p.up; if (i) pieces.add({ a: line[i - 1], b: p, own }); }));
  // Tracks that meet end at the same height, and one that goes on over a bridge can't rise there.
  rails.tracks.forEach((t, i) => { const line = lines[i] ?? unpacked(t.slice(1)); for (const p of [line[0], line.at(-1)]) { const k = at(p), list = joints.get(k) ?? { points: [], fixed: false }; if (lines[i]) list.points.push(p); else list.fixed ||= t[0] !== 7; joints.set(k, list); } });
  const even = () => {
    for (let round = 0; round < 3; round++) {
      for (const { points, fixed } of joints.values()) { if (!points.length) continue; const top = max(...points.map((p) => p.up)); for (const p of points) if (fixed) p.up = p.was; else if (top - p.up < MOST) p.up = top; }
      for (const line of lines) if (line) {
        const ends = [line[0], line.at(-1)].map((p) => joints.get(at(p)).fixed), long = [0]; for (let i = 1; i < line.length; i++) long.push(long[i - 1] + hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));
        const rise = (i, j) => { const by = line[j].up - line[j].was - RAMP * abs(long[i] - long[j]), p = line[i]; if (p.was + by > p.up) p.up = p.was + by; };
        for (let i = 1; i < line.length; i++) rise(i, i - 1);
        for (let i = line.length - 2; i >= 0; i--) rise(i, i + 1);
        line.forEach((p, i) => { const room = min(ends[0] ? long[i] : Infinity, ends[1] ? long.at(-1) - long[i] : Infinity) * RAMP * 2; if (p.up - p.was > room) p.up = p.was + room; });
      }
    }
  };
  for (const line of lines) line?.forEach((p, i) => {
    const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], l = hypot(b.x - a.x, b.y - a.y) || 1, u = (-(b.y - a.y) / l) * HALF, v = ((b.x - a.x) / l) * HALF;
    const need = max(ground(p.x, p.y), ground(p.x + u, p.y + v), ground(p.x - u, p.y - v)) + CLEAR; if (need > p.up && need - p.up < MOST) p.up = need;
  });
  even();
  // Only once in a file's life, from where the tracks lay at first. Otherwise one that climbs to a bridge would pull all the others up after it, a little more each time.
  const next = rails.leveled ? null : lines.map((line, own) => line?.map((p) => { let up = p.up; pieces.near(p.x, p.y, BESIDE, (q, d, t) => { if (q.own === own) return; const other = q.a.up + (q.b.up - q.a.up) * t; if (other - p.up > 0.04 && other - p.up < APART) up = max(up, p.up + (other - p.up) * min(1, (BESIDE - d) / (BESIDE - NEAR))); }); return up; }));
  if (next) { lines.forEach((line, i) => line?.forEach((p, j) => { p.up = next[i][j]; })); even(); }
  /** How much the track at a spot has gone up. */
  const raised = (x, y, up, off) => { let best = off, by = 0; pieces.near(x, y, off, ({ a, b }, d, t) => { if (d < best && abs(a.was + (b.was - a.was) * t - up) < 1.2) { best = d; by = a.up - a.was + (b.up - b.was - a.up + a.was) * t; } }); return by; };
  const lift = (line, off, over = 0) => { let any = false; for (const p of line) { const by = raised(p.x, p.y, p.up - over, off); if (by > 0.04) { p.up += by; any = true; } } return any; };
  return {
    ...rails,
    leveled: true,
    tracks: rails.tracks.map((t, i) => (lines[i]?.some((p) => p.up - p.was > 0.04) ? [t[0], ...packed(thin(lines[i], 0.07))] : t)),
    platforms: rails.platforms.map((flat) => { const ring = unpacked(flat); return lift(ring, 5, 0.76) ? packed(ring) : flat; }),
    ...(rails.routes && { routes: rails.routes.map((r) => { const line = dense(unpacked(r.line)); return lift(line, 2) ? { ...r, line: packed(thin(line, 0.07)) } : r; }) }),
    ...(rails.masts && { masts: posts(rails.masts, raised) }),
  };
}
/** The posts beside the tracks, as east, north and up from the one before, and the way they face. */
function posts(list, raised) {
  const out = []; let x = 0, y = 0, up = 0, last = 0;
  for (let i = 0; i < list.length; i += 4) { x += list[i]; y += list[i + 1]; up += list[i + 2]; const now = up + Math.round(raised(x / 10, y / 10, up / 10, 2) * 10); out.push(list[i], list[i + 1], now - last, list[i + 3]); last = now; }
  return out;
}
