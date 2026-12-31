// Finds how a roof stands on every part of a house, from a laser scan: two slopes, four slopes, one slope or none. A house with wings is cut where that explains the measured heights best.
// `fitRoofs` in prague.mjs gives one roof to a whole outline. This is for old towns of steep small roofs, where that would be a flat lid over an L-shaped house.
import { area, inside, tidy } from "./geo.mjs";

const GABLE = 3, HIP = 1, SLOPE = 4, { abs, max, min, hypot, atan2, cos, sin, PI } = Math;
/** The steepest single slope, as rise over run. A steeper one is a house on two levels or the wall of its neighbor, and would leave a tall wall without windows. */
const SHED = 0.6;
/** Square meters inside an outline in meters. `area` in geo.mjs counts in the map's half meters. */
const size = (ring) => area(ring) * 4;
/** The best heights for a roof whose shape is known: `on` is 0 at the gutter and 1 at the ridge. Chimneys and dormers count little, because the worst tenth is left out. */
function level(spots, on) {
  let use = spots.map((q) => [on(q), q[2]]), e = 0, r = 0;
  for (let again = 0; again < 2; again++) {
    let x = 0, y = 0, xx = 0, xy = 0; const n = use.length;
    for (const [a, h] of use) { x += a; y += h; xx += a * a; xy += a * h; }
    r = max(0, (n * xy - x * y) / (n * xx - x * x || 1)); e = (y - r * x) / n;
    if (!again) use = use.map((q) => [...q, abs(e + r * q[0] - q[1])]).sort((a, b) => a[2] - b[2]).slice(0, Math.ceil(n * 0.9));
  }
  return { eaves: e, rise: r, off: use.reduce((s, [a, h]) => s + abs(e + r * a - h), 0) / use.length };
}
/** The way the longest wall runs, which the viewer's ridges follow too, and how far the outline reaches along and across it. */
function frame(ring) {
  let long = 0, d = [1, 0];
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l > long) [long, d] = [l, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]]; });
  const reach = (u) => { const at = ring.map((p) => p[0] * u[0] + p[1] * u[1]); return [min(...at), max(...at)]; };
  let [along, across] = [d, [-d[1], d[0]]];
  if (reach(across)[1] - reach(across)[0] > reach(along)[1] - reach(along)[0]) [along, across] = [across, along];
  return { along, across, l: reach(along), w: reach(across), reach };
}
/** The one roof that comes closest to the scan. */
function best(ring, spots, { typical, hips }) {
  const { along, across, l, w, reach } = frame(ring), dot = (q, u) => q[0] * u[0] + q[1] * u[1], half = ([a, b]) => (b - a) / 2 || 1, mid = ([a, b]) => (a + b) / 2;
  const tent = (u, [a, b]) => (q) => 1 - abs(dot(q, u) - (a + b) / 2) / ((b - a) / 2 || 1), all = [];
  const sorted = spots.map((q) => q[2]).sort((a, b) => a - b), flat = sorted[sorted.length >> 1], add = (kind, turn, on, run, handicap = 1) => { const f = level(spots, on); if (f.rise < run * 1.6) all.push({ kind, turn, ...f, score: f.off * handicap }); };
  // Even the steepest slates stand at less than 60 degrees. Anything steeper is the wall of a taller house beside this one.
  add(GABLE, 0, tent(across, w), half(w)); add(GABLE, 1, tent(along, l), half(l), 1.04);
  // The viewer draws a ridge along a long house, and a point over a square one.
  const L = half(l), W = half(w), ridge = L > W * 1.4 ? L - W : 0;
  if (hips) add(HIP, 0, (q) => { const u = abs(dot(q, along) - mid(l)), v = abs(dot(q, across) - mid(w)); return ridge ? max(0, 1 - max(v, u - ridge) / W) : max(0, 1 - max(v / W, u / L)); }, half(w), 1.02);
  // One slope: the plane through all spots says which way it leans.
  let sx = 0, sy = 0, sh = 0, xx = 0, yy = 0, xy = 0, xh = 0, yh = 0; const n = spots.length;
  for (const [x, y, h] of spots) { sx += x; sy += y; sh += h; } sx /= n; sy /= n; sh /= n;
  for (const [x, y, h] of spots) { const a = x - sx, b = y - sy, c = h - sh; xx += a * a; yy += b * b; xy += a * b; xh += a * c; yh += b * c; }
  const det = xx * yy - xy * xy; if (det > 1e-6) { const gx = (xh * yy - yh * xy) / det, gy = (yh * xx - xh * xy) / det, g = hypot(gx, gy); if (g > 0.12) { const down = [-gx / g, -gy / g], [low, high] = reach(down); if (g < SHED && g * (high - low) < 4.5) add(SLOPE, ((atan2(down[0], down[1]) * 180) / PI + 360) % 360, (q) => (high - dot(q, down)) / (high - low || 1), high - low, 1.2); } }
  const [f] = all.sort((a, b) => a.score - b.score), plain = { kind: 0, turn: 0, eaves: flat, rise: 0, off: sorted.reduce((s, h) => s + min(3, abs(h - flat)), 0) / n };
  if (f && f.rise >= 0.7 && f.off <= plain.off * 0.85) return f;
  // Dormers and chimneys can hide the slopes of a small house. Its ridge is still the measured one, under a typical pitch.
  if (typical && plain.off > 0.9 && size(ring) < 200) { const top = sorted[Math.floor(n * 0.9)], rise = min(half(w) * 0.8, top - sorted[Math.floor(n * 0.1)]); if (rise >= 0.7) return { kind: hips && full(ring) < 0.75 ? HIP : GABLE, turn: 0, eaves: top - rise, rise, off: plain.off, score: plain.off }; }
  return { ...plain, score: plain.off };
}
/** How far from a cut a corner may lie and still count as on it, in meters. A cut along one of the house's own walls misses it by a little, because stops and the map's corners are rounded. */
const NEAR = 0.5;
/** The two parts of an outline on both sides of a line, or none where a side would fall apart, as when the line crosses both arms of a U. */
function part(ring, u, at) {
  const off = (q) => { const v = q[0] * u[0] + q[1] * u[1] - at; return abs(v) < NEAR ? 0 : v; }, spot = (q, v) => ({ q, side: Math.sign(v) });
  const all = ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], p = off(a), q = off(b), t = p / (p - q); return p * q < 0 ? [spot(a, p), spot([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 0)] : [spot(a, p)]; });
  const starts = (s) => all.flatMap((v, i) => (v.side === s && all.at(i - 1).side !== s ? [i] : [])), [from, ...more] = starts(1); if (from === undefined || more.length || starts(-1).length !== 1) return [];
  // Around the house come one side, the corners on the cut, the other side and the corners on the cut again. The parts meet between the two closest of those corners that see each other, so a wall along the cut belongs to one part only.
  const turned = [...all.slice(from), ...all.slice(0, from)], cut = (a, b) => turned.slice(a, b).map((v) => v.q), one = turned.findIndex((v) => v.side < 1), two = turned.findIndex((v) => v.side < 0), three = turned.findLastIndex((v) => v.side < 0) + 1, pairs = [];
  for (let i = one; i < two; i++) for (let j = three; j < turned.length; j++) { const a = turned[i].q, b = turned[j].q; pairs.push([hypot(a[0] - b[0], a[1] - b[1]), i, j]); }
  const pair = pairs.sort((a, b) => a[0] - b[0]).find(([, i, j]) => open(ring, turned[i].q, turned[j].q)); if (!pair) return [];
  const [, i, j] = pair; return [tidy(cut(i, j + 1)), tidy([...cut(0, i + 1), ...cut(j)])];
}
/** Whether a straight line between two spots on an outline stays inside it, without touching a wall on the way. */
function open(ring, a, b) {
  const side = (p, q, r) => { const v = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return abs(v) < 1e-6 ? 0 : Math.sign(v); }, on = (q) => side(a, b, q) === 0 && (q[0] - a[0]) * (q[0] - b[0]) + (q[1] - a[1]) * (q[1] - b[1]) < -1e-6;
  return inside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ring) && !ring.some((p, i) => { const q = ring[(i + 1) % ring.length]; return on(p) || (side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0); });
}
const full = (ring) => { const { l, w } = frame(ring); return size(ring) / ((l[1] - l[0]) * (w[1] - w[0]) || 1); };
/**
 * The parts of a roof as { ring, kind, turn, eaves, rise }, in meters. `ring` is an outline without its repeated last corner, and `spots` holds [east, north, height] inside it.
 * An outline is cut only where the scan then fits clearly better, and never into slivers. With `typical`, a small house whose slopes the scan can't tell gets a usual pitch under its measured ridge.
 * A part that fills its box and is off by less than `good` meters on average is left whole. A cut has to take away 15% of what is off. Both limits come from comparing 5,700 roofs of Terrasson-Lavilledieu with their scan.
 * Without `hips`, for a house in a row, no roof slopes toward a neighbor. The parts of a cut house never do either.
 */
export function roofParts(ring, spots, { most = 6, good = 0.3, typical = false, hips = true } = {}) {
  const whole = tidy(ring); spots = spots.filter((q) => Number.isFinite(q[2])); if (!whole || size(whole) < 1 || spots.length < 12) return null;
  // A few hundred spots say as much about a large hall as all of them.
  if (spots.length > 500) { const step = spots.length / 400; spots = Array.from({ length: 400 }, (_, i) => spots[Math.floor(i * step)]); }
  const parts = [{ ring: whole, spots, ...best(whole, spots, { typical, hips }) }];
  while (parts.length < most) {
    let gain = 0, chosen = null;
    for (const p of parts) {
      if (p.done || p.spots.length < 40) continue;
      const cost = p.off * p.spots.length; if (p.off < good && full(p.ring) > 0.8) { p.done = true; continue; }
      const { along, across, l, w } = frame(p.ring); let top = null;
      for (const [u, [a, b]] of [[along, l], [across, w]]) {
        const own = p.spots.map((q) => q[0] * u[0] + q[1] * u[1]), stops = new Set(); for (const q of p.ring) stops.add(Math.round((q[0] * u[0] + q[1] * u[1]) * 2) / 2); for (let s = a + 3; s <= b - 3; s += max(1, (b - a) / 24)) stops.add(Math.round(s * 2) / 2);
        for (const s of stops) {
          if (s < a + 2.5 || s > b - 2.5) continue;
          const one = [], two = []; own.forEach((v, i) => (v < s ? one : two).push(p.spots[i])); if (one.length < 14 || two.length < 14) continue;
          const [x, y] = part(p.ring, u, s); if (!x || !y || size(x) < 12 || size(y) < 12) continue;
          const f = best(x, one, { typical }), g = best(y, two, { typical }), sum = f.off * one.length + g.off * two.length; if (!top || sum < top.sum) top = { sum, out: [{ ring: x, spots: one, ...f }, { ring: y, spots: two, ...g }] };
        }
      }
      if (!top || top.sum > cost * 0.85) { p.done = true; continue; }
      if (cost - top.sum > gain) [gain, chosen] = [cost - top.sum, [p, top.out]];
    }
    if (!chosen) break;
    parts.splice(parts.indexOf(chosen[0]), 1, ...chosen[1]);
  }
  return parts;
}
