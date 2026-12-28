// Draws old college buildings from two things: their outlines on the map, and a laser scan that says how high every square meter stands.
// The scan gives the eaves and ridge of each range, its chimneys and its dormers. The script that uses this kit says what the walls are made of and which windows they have.
// Everything is in meters east and north of one spot, and heights are meters above the sea. `london-kit.mjs` has the windows, columns, cornices and domes.
import { bow, box as rectangle, grow } from "./masonry.mjs";
import { M, around, bays, mix, moved, side } from "./london-kit.mjs";
import { EMPTY, heights } from "../../../packages/opencities/src/builder/england.mjs";

const { PI, abs, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math, METERS = 111320;
export { M, around, bays, grow, mix, moved, rectangle, side };

// ---------- Outlines ----------
const twice = (r) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0);
export const areaOf = (r) => twice(r) / 2;
export const within = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[i], [bx, by] = r[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; } return c; };
/** A plan is a list of rings: outlines run counterclockwise and courts clockwise. */
export const inPlan = (p, plan) => plan.reduce((n, r) => n + (within(p, r) ? 1 : 0), 0) % 2 === 1;
const offLine = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = ((x - ax) * dx + (y - ay) * dy) / l, c = max(0, min(1, t)); return [hypot(x - ax - c * dx, y - ay - c * dy), t]; };
/** Leaves out corners that hardly bend a wall. */
export function straight(ring, off = 0.25) {
  let r = ring.filter((p, i) => hypot(p[0] - ring.at(i - 1)[0], p[1] - ring.at(i - 1)[1]) > 0.05);
  for (let again = true; again && r.length > 4; ) { again = false; let best = off, at = -1; r.forEach((p, i) => { const [d] = offLine(p, r.at(i - 1), r[(i + 1) % r.length]); if (d < best) [best, at] = [d, i]; }); if (at >= 0) { r = r.filter((_, i) => i !== at); again = true; } }
  return r;
}
/** Joins the outlines of buildings that touch into one plan, because the map often gives every staircase of a college its own. `list` holds plans. */
export function joined(list, near = 0.4) {
  const spots = [], snap = (p) => { let q = spots.find((s) => hypot(s[0] - p[0], s[1] - p[1]) < near); if (!q) spots.push((q = [...p])); return q; };
  const rings = list.flatMap((plan) => plan.map((r) => r.map(snap).filter((p, i, a) => p !== a.at(i - 1))));
  const lines = [];
  for (const r of rings) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (a === b) return; const cuts = spots.filter((p) => p !== a && p !== b).map((p) => [p, offLine(p, a, b)]).filter(([, [d, t]]) => d < near * 0.75 && t > 0 && t < 1).sort((p, q) => p[1][1] - q[1][1]).map(([p]) => p), all = [a, ...cuts, b]; for (let k = 0; k + 1 < all.length; k++) lines.push([all[k], all[k + 1]]); });
  const id = new Map(spots.map((s, i) => [s, i])), key = (a, b) => `${id.get(a)}>${id.get(b)}`, count = new Map();
  for (const [a, b] of lines) count.set(key(a, b), [a, b]);
  for (const [k, [a, b]] of [...count]) if (count.has(key(b, a))) { count.delete(k); count.delete(key(b, a)); }
  const from = new Map(); for (const [a, b] of count.values()) from.set(a, [...(from.get(a) ?? []), b]);
  const out = [];
  for (const start of [...from.keys()]) while (from.get(start)?.length) {
    const ring = [start]; let at = start, to = from.get(start).pop();
    while (to && to !== start && ring.length < 5000) {
      ring.push(to); const next = from.get(to) ?? []; if (!next.length) break;
      const w = Math.atan2(to[1] - at[1], to[0] - at[0]), turn = (p) => { let t = Math.atan2(p[1] - to[1], p[0] - to[0]) - w; while (t <= -PI) t += 2 * PI; while (t > PI) t -= 2 * PI; return t; };
      next.sort((p, q) => turn(p) - turn(q)); at = to; to = next.pop();
    }
    if (ring.length > 2 && abs(areaOf(ring)) > 2) out.push(straight(ring));
  }
  return out;
}

// ---------- The scan ----------
/** What stands around a spot, from England's laser scan. `top(x, y)` and `ground(x, y)` give meters above the sea. */
export async function surveyed(home, half, scan) {
  const [a, b] = await Promise.all([heights("last", home, half, 1, scan), heights("ground", home, half, 1, scan)]), n = a.n;
  const read = (g) => (x, y) => { const c = floor(x + half), r = floor(half - y), v = c < 0 || r < 0 || c >= n || r >= n ? EMPTY : g[r * n + c]; return v === EMPTY ? NaN : v / 10; };
  return { top: read(a.up), ground: read(b.up) };
}
/** The same scan seen from another spot, `x` and `y` meters away. */
export const seenFrom = (s, x, y) => ({ top: (a, b) => s.top(a + x, b + y), ground: (a, b) => s.ground(a + x, b + y) });
/** Outlines on the map can be a meter or two off. This finds the step that puts them on the walls that the scan shows. */
export function settled(scan, plan, most = 2.5) {
  const at = [], rings = plan.flatMap((r) => r.map((p, i) => side(p, r[(i + 1) % r.length]))).filter((f) => f.long > 2);
  for (const f of rings) for (let s = 1; s < f.long - 0.5; s += 1.5) at.push([f.plan(s, -1.6), f.plan(s, 1.6)]);
  let best = [-Infinity, 0, 0];
  for (let x = -most; x <= most; x += 0.5) for (let y = -most; y <= most; y += 0.5) { let sum = 0; for (const [i, o] of at) { const d = scan.top(i[0] + x, i[1] + y) - scan.top(o[0] + x, o[1] + y); if (d > 0) sum += min(d, 6); } sum -= hypot(x, y) * at.length * 0.04; if (sum > best[0]) best = [sum, x, y]; }
  return best.slice(1);
}
const ranked = (list, part) => { const l = [...list].filter(Number.isFinite).sort((a, b) => a - b); return l.length ? l[min(l.length - 1, floor(l.length * part))] : NaN; };

/** Fits a ridged roof across a strip of a building: the height of its ridge, and how much it falls for each meter to the side. */
function fitted(points) {
  let use = points, out = null;
  for (let turn = 0; turn < 4 && use.length > 5; turn++) {
    const n = use.length, mx = use.reduce((s, p) => s + p[0], 0) / n, mz = use.reduce((s, p) => s + p[1], 0) / n, a = use.reduce((s, p) => s + (p[0] - mx) * (p[1] - mz), 0), b = use.reduce((s, p) => s + (p[0] - mx) ** 2, 0) || 1, slope = -a / b, ridge = mz + slope * mx;
    const off = use.map(([d, z]) => abs(z - ridge + slope * d)), miss = ranked(off, 0.5) || 0;
    out = { ridge, slope, miss }; use = use.filter((_, i) => off[i] < max(0.5, miss * 2.5));
  }
  return out;
}

/**
 * Splits a plan into long strips with a roof each, as college ranges are, and reads each roof from the scan. Strips that cross make valleys and corners by themselves.
 * Each strip has a corner `o`, directions `t` along and `n` across, `long`, `wide`, `eave` and `ridge` in meters above the sea, and what stands at both ends.
 */
export function strips(plan, scan, { most = 17, least = 3.4, flat = 0.22, even = 0.9, extend = true } = {}) {
  const lines = plan.flatMap((r) => r.map((p, i) => side(p, r[(i + 1) % r.length]))).filter((f) => f.long > 2.2), found = [], CELL = 0.7;
  for (const f of lines) for (const g of lines) {
    if (f === g || f.t[0] * g.t[0] + f.t[1] * g.t[1] > -0.975) continue;
    const a = f.plan(0), n = [-f.out[0], -f.out[1]], on = (p) => [(p[0] - a[0]) * f.t[0] + (p[1] - a[1]) * f.t[1], (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]], [p, q] = [on(g.plan(0)), on(g.plan(g.long))], wide = (p[1] + q[1]) / 2;
    if (wide < least || wide > most) continue;
    let s0 = max(0, min(p[0], q[0])), s1 = min(f.long, max(p[0], q[0]));
    if (s1 - s0 < 2.2) continue;
    const at = (s, w) => [a[0] + f.t[0] * s + n[0] * w, a[1] + f.t[1] * s + n[1] * w], open = (s) => [0.12, 0.5, 0.88].every((k) => inPlan(at(s, wide * k), plan));
    let good = 0, all = 0; for (let s = s0 + 0.5; s < s1; s += 1) { all++; if (open(s)) good++; } if (good < all * 0.92) continue;
    // Into the corners, where another range crosses.
    if (extend) { for (let k = 0; k < wide + 2 && open(s0 - 0.35); k += 0.25) s0 -= 0.25; for (let k = 0; k < wide + 2 && open(s1 + 0.35); k += 0.25) s1 += 0.25; }
    const o = at(s0, 0), spot = (s, w) => [o[0] + f.t[0] * s + n[0] * w, o[1] + f.t[1] * s + n[1] * w], long = s1 - s0, points = [];
    for (let s = min(1.5, long / 3); s < long - min(1.4, long / 3); s += 1) for (let w = 1.1; w < wide - 1; w += 0.5) { const z = scan.top(...spot(s, w)), low = scan.ground(...spot(s, w)); if (z - low > 1.8) points.push([abs(w - wide / 2), z]); }
    const fit = fitted(points); if (!fit) continue;
    found.push({ o, t: f.t, n, long, wide, spot, ...fit, points: points.length, score: long * wide * (long > wide * 0.8 ? 1 : 0.55) / (0.45 + fit.miss) });
  }
  const seen = new Set(), use = [], cells = (r) => { const out = []; for (let s = CELL / 2; s < r.long; s += CELL) for (let w = CELL / 2; w < r.wide; w += CELL) out.push(r.spot(s, w).map((v) => floor(v / CELL)).join()); return out; };
  for (const r of found.sort((a, b) => b.score - a.score)) { const mine = cells(r), fresh = mine.filter((c) => !seen.has(c)); if (fresh.length < mine.length * 0.38 || fresh.length * CELL * CELL < 9) continue; mine.forEach((c) => seen.add(c)); use.push(r); }
  for (const r of use) {
    r.flat = r.slope < flat; if (r.flat) { r.ridge = r.eave = r.ridge - (r.slope * r.wide) / 4; }
    else { r.slope = min(r.slope, 1.75); r.eave = r.ridge - (r.slope * r.wide) / 2; }
  }
  // Ranges that were built to one height should have it exactly.
  for (const k of ["eave", "ridge"]) { let group = []; const level = () => { const w = group.reduce((s, r) => s + r.points, 0), z = group.reduce((s, r) => s + r[k] * r.points, 0) / w; for (const r of group) r[k] = z; group = []; }; for (const r of [...use].sort((a, b) => a[k] - b[k])) { if (group.length && r[k] - group[0][k] > even) level(); group.push(r); } if (group.length) level(); }
  // An end is a hip where the roof already falls before it reaches the wall.
  for (const r of use) r.ends = [0.9, r.long - 0.9].map((s) => { if (r.flat) return "flat"; const z = ranked([-1, 0, 1].flatMap((w) => [scan.top(...r.spot(s, r.wide / 2 + w * 0.6))]), 0.5); return z - r.eave < (r.ridge - r.eave) * 0.55 ? "hip" : "gable"; });
  return use;
}
/** How high a strip's roof is over a spot, or minus infinity outside it. */
export function roofAt(r, [x, y]) {
  const dx = x - r.o[0], dy = y - r.o[1], s = dx * r.t[0] + dy * r.t[1], w = dx * r.n[0] + dy * r.n[1];
  if (s < -0.05 || w < -0.05 || s > r.long + 0.05 || w > r.wide + 0.05) return -Infinity;
  if (r.flat) return r.eave;
  const k = (r.ridge - r.eave) / (r.wide / 2); let z = r.ridge - k * abs(w - r.wide / 2);
  if (r.ends[0] === "hip") z = min(z, r.eave + k * s); if (r.ends[1] === "hip") z = min(z, r.eave + k * (r.long - s));
  return z;
}

/** Things that stand out of a roof in the scan: chimneys near a ridge, dormers on a slope, and anything too large to be either. */
export function bumps(plan, ranges, scan, { over = 0.8 } = {}) {
  const xs = plan.flat().map((p) => p[0]), ys = plan.flat().map((p) => p[1]), x0 = floor(min(...xs)), y0 = floor(min(...ys)), W = ceil(max(...xs)) - x0 + 1, H = ceil(max(...ys)) - y0 + 1, up = new Map(), out = [], lines = plan.flatMap((r) => r.map((p, i) => [p, r[(i + 1) % r.length]]));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = [x0 + i + 0.5, y0 + j + 0.5]; if (!inPlan(p, plan) || lines.some(([a, b]) => offLine(p, a, b)[0] < 0.7)) continue; const roof = max(...ranges.map((r) => roofAt(r, p))), z = scan.top(...p); if (z - roof > over && roof > 0) up.set(j * W + i, { p, roof, z }); }
  for (const first of [...up.keys()]) {
    if (!up.has(first)) continue;
    const list = [], stack = [first]; while (stack.length) { const k = stack.pop(), v = up.get(k); if (!v) continue; up.delete(k); list.push(v); stack.push(k - 1, k + 1, k - W, k + W); }
    const n = list.length, c = [0, 1].map((k) => list.reduce((s, v) => s + v.p[k], 0) / n), z = max(...list.map((v) => v.z)), r = ranges.reduce((best, q) => (roofAt(q, c) > roofAt(best, c) ? q : best), ranges[0]), roof = max(roofAt(r, c), r.eave), across = (c[0] - r.o[0]) * r.n[0] + (c[1] - r.o[1]) * r.n[1] - r.wide / 2, along = (c[0] - r.o[0]) * r.t[0] + (c[1] - r.o[1]) * r.t[1];
    const spread = (d) => { const v = list.map((q) => (q.p[0] - c[0]) * d[0] + (q.p[1] - c[1]) * d[1]); return max(...v) - min(...v) + 1; }, size = [spread(r.t), spread(r.n)];
    const kind = n > 16 || max(...size) > 7 ? "large" : z > r.ridge + 0.5 || (z > r.ridge - 0.2 && abs(across) < 1.6) || r.flat ? "chimney" : z - roof > 0.9 && n > 1 ? "dormer" : null;
    if (kind) out.push({ kind, at: c, z, roof, r, across, along, size, n });
  }
  return out;
}

// ---------- Windows ----------
/** Glass behind stone bars, with a small arch over each light. */
export const mullions = (d, f, { lights = 2, transom = 0, m, glass = M.glass, arched = true, bar = 0.13 } = {}) => (h, e) => {
  const { k } = d, w = (h.u1 - h.u0) / lights, o = e + 0.1;
  k.pane(glass, f, h.u0, h.u1, h.y0, h.y1, e);
  for (let i = 1; i < lights; i++) k.pane(m, f, h.u0 + w * i - bar / 2, h.u0 + w * i + bar / 2, h.y0, h.y1, o);
  if (transom) { const y = mix(h.y0, h.y1, transom); k.pane(m, f, h.u0, h.u1, y - bar / 2, y + bar / 2, o); }
  if (arched) for (let i = 0; i < lights; i++) { const a = h.u0 + w * i, b = a + w, t = w * 0.42; k.s.tri(m, f.at(a, h.y1 - t, o), f.at(a + w * 0.36, h.y1, o), f.at(a, h.y1, o)); k.s.tri(m, f.at(b, h.y1 - t, o), f.at(b, h.y1, o), f.at(b - w * 0.36, h.y1, o)); }
};
/** Glass behind Gothic tracery: lights that end in arches, and a wheel or a row of small panes over them. */
export const tracery = (d, f, { lights = 3, m, glass = M.glass, transom = 0, bar = 0.14, wheel = true } = {}) => (h, e) => {
  const { k } = d, { s } = k, w = h.u1 - h.u0, r = w / 2, u = (h.u0 + h.u1) / 2, rise = h.rise ?? r, foot = h.y1 - rise, o = e + 0.12, part = w / lights;
  const edge = Array.from({ length: 11 }, (_, i) => { const [a, b] = bow(r, rise, i / 10); return [u + a, foot + b]; });
  k.pane(glass, f, h.u0, h.u1, h.y0, foot, e); for (let i = 0; i < 10; i++) s.tri(glass, f.at(u, foot, e), f.at(...edge[i + 1], e), f.at(...edge[i], e));
  const crown = (v) => { let y = foot; for (let i = 0; i <= 40; i++) { const [a, b] = bow(r, rise, i / 40); if (abs(a - v) < w / 40 + 0.01) y = max(y, foot + b); } return y; };
  const spring = foot - part * 0.35;
  for (let i = 1; i < lights; i++) { const v = u - r + part * i; k.pane(m, f, v - bar / 2, v + bar / 2, h.y0, wheel && lights > 1 ? spring + part * 0.5 : crown(v - u), o); }
  for (let i = 0; i < lights; i++) { const c = u - r + part * (i + 0.5); let last = null; for (let j = 0; j <= 6; j++) { const [a, b] = bow(part / 2, part * 0.75, j / 6), p = [c + a, spring + b]; if (last) s.quad(m, f.at(...last, o), f.at(...p, o), f.at(p[0], p[1] + bar, o), f.at(last[0], last[1] + bar, o)); last = p; } }
  if (transom) { const y = mix(h.y0, spring, transom); k.pane(m, f, h.u0, h.u1, y - bar / 2, y + bar / 2, o); }
  if (!wheel || lights < 2) return;
  const q = min(w * 0.24, rise * 0.34), cy = spring + part * 0.7 + q * 0.9; if (cy + q > h.y1 - 0.05) return;
  k.hoop(m, f, [u, cy], [[q, o], [q - bar, o]], 14); for (const a of [0.25, 0.75]) { const c = cos(a * PI) * q, y = sin(a * PI) * q, x = sin(a * PI) * bar * 0.4, z = cos(a * PI) * bar * 0.4; s.quad(m, f.at(u - c - x, cy - y + z, o), f.at(u - c + x, cy - y - z, o), f.at(u + c + x, cy + y - z, o), f.at(u + c - x, cy + y + z, o)); }
  if (lights > 2) for (const g of [-1, 1]) { const v = u + g * part * (lights / 2 - 1) * 1.0, t = crown(v - u); if (t > spring + part) k.pane(m, f, v - bar / 2, v + bar / 2, spring + part * 0.5, t, o); }
};
/** A stone lip over a window that turns down at both ends. */
const label = (d, m, f, h, o) => { const { k } = d, a = h.u0 - 0.16, b = h.u1 + 0.16, y = h.y1 + 0.1; k.block(m, f, a, b, y, y + 0.14, o, o + 0.14); for (const [p, q] of [[a, a + 0.13], [b - 0.13, b]]) k.block(m, f, p, q, y - 0.4, y, o, o + 0.12); };

/** What a wall looks like. Each kind sets how its windows are made, and a style can change any of it. */
export const KINDS = {
  tudor: { bay: 3.6, floor: 3.3, first: 1.0, tall: 1.55, w: 1.45, lights: 2, top: "battlements", string: true, windows: "mullions" },
  jacobean: { bay: 3.8, floor: 3.4, first: 1.0, tall: 1.8, w: 1.9, lights: 3, transom: 0.6, top: "eaves", string: true, windows: "mullions" },
  hall: { dormers: false, chimneys: false, bay: 4.6, w: 2.2, lights: 3, top: "battlements", windows: "tracery", from: 0.3, to: 0.9, buttress: 0.7, tall: 0, string: false },
  chapel: { dormers: false, chimneys: false, bay: 5.2, w: 2.8, lights: 3, top: "parapet", windows: "tracery", from: 0.2, to: 0.9, buttress: 1, pinnacle: true, string: false },
  cloister: { dormers: false, chimneys: false, bay: 4.2, w: 2.7, lights: 4, top: "eaves", windows: "tracery", from: 0.22, to: 0.92, point: 0.55, wheel: false, buttress: 0.6, string: false },
  georgian: { bay: 3.3, floor: 3.6, first: 1.0, tall: 2.1, w: 1.15, cols: 3, rows: 4, top: "cornice", string: true, windows: "sash" },
  victorian: { bay: 3.6, floor: 3.6, first: 1.1, tall: 2.0, w: 1.6, lights: 2, top: "eaves", string: true, windows: "pointed" },
  plain: { bay: 4, floor: 3.2, first: 1, tall: 1.5, w: 1.2, cols: 2, rows: 2, top: "eaves", string: false, windows: "sash" },
};

/** Which parts of a wall are free, and how high whatever covers the others is: [from, to, height or null]. */
function freed(f, others, scan) {
  const out = []; let last;
  for (let s = 0; s < f.long; s += 0.5) { const m = min(f.long, s + 0.25), p = f.plan(m, 0.55), hit = others.some((q) => inPlan(p, q)), z = hit ? scan.top(...f.plan(m, 1.6)) : null; if (last && (last[2] === null) === (z === null)) { last[1] = min(f.long, s + 0.5); if (z !== null) last[2] = min(last[2], z || last[2]); } else out.push((last = [s, min(f.long, s + 0.5), z])); }
  return out;
}

/**
 * Draws one range or group of ranges. `plan` comes from `joined`, `others` holds the plans that touch it, and `style` is one of KINDS with changes.
 * More of `style`: `wall`, `trim`, `dark` and `roof` materials, `doors` (every how many bays a court has one), `fronts` (other styles for the walls near a spot), `skip` (spots whose walls stay plain), `rise` (height of the parapet), `chimneys`, `dormers`, `floors`, `adjust` (a function that may change the strips that were found), `avoid` (spots without chimneys or dormers), `quoins`, `arcade` (arches on the ground floor), `pilasters` ("plain", "ionic" or "leaf"), `stripes` (bands of another color: [height, how tall, material]) and `extra` (a function that adds to a wall).
 */
export function range(d, plan, scan, others, style) {
  const { k } = d, st = { ...KINDS[style.kind ?? "tudor"], wall: M.block, trim: M.trim, dark: M.dark, roof: M.slate, rise: 1, chimneys: KINDS[style.kind ?? "tudor"].chimneys ?? true, dormers: KINDS[style.kind ?? "tudor"].dormers ?? true, ...style }, list = strips(plan, scan, st.strips);
  st.adjust?.(list);
  if (!list.length) { const z = ranked(plan[0].map((_, i) => { const f = side(plan[0][i], plan[0][(i + 1) % plan[0].length]); return scan.top(...f.plan(f.long / 2, -1.5)); }), 0.5); list.push({ o: [0, 0], t: [1, 0], n: [0, 1], long: 0, wide: 0, eave: z, ridge: z, flat: true, ends: ["flat", "flat"], spot: () => [1e6, 1e6], none: true }); }
  const parapet = st.top !== "eaves", low = min(...list.map((r) => r.eave)), stand = (p) => { const over = list.filter((r) => roofAt(r, p) > -Infinity); return over.length ? max(...over.map((r) => r.eave)) : low; };
  // A flat roof can't have eaves, so its walls end in a low parapet.
  const level = (p) => { const over = list.filter((r) => roofAt(r, p) > -Infinity).sort((a, b) => b.eave - a.eave); return over[0]?.flat ?? true; };
  const ground = (f, s) => { const z = scan.ground(...f.plan(s, 1.5)); return Number.isFinite(z) ? z : ranked(plan[0].map((p) => scan.ground(...p)), 0.5); };
  // A flat roof under everything, then the slopes.
  for (const ring of plan.filter((r) => areaOf(r) > 0)) d.deck(M.lead, grow(ring, -0.46), plan.filter((r) => areaOf(r) < 0 && within(r[0], ring)).map((r) => grow(r, -0.46)), low - 0.15);
  for (const r of list) if (!r.none) slopes(d, r, st, plan, list);
  for (const ring of plan) ring.forEach((p, i) => {
    const f = side(p, ring[(i + 1) % ring.length]); if (f.long < 0.25) return;
    const court = areaOf(ring) < 0, own = st.fronts?.find((q) => { const m = f.plan(f.long / 2); return hypot(m[0] - q.near[0], m[1] - q.near[1]) < (q.reach ?? 6); }), like = own ? { ...st, ...(own.kind && KINDS[own.kind]), wall: st.wall, trim: st.trim, dark: st.dark, ...own } : st, w = like.top === "eaves" && level(f.plan(f.long / 2, -0.9)) ? { ...like, top: "parapet", rise: 0.7 } : like;
    const top = max(...[0.25, 0.5, 0.75].map((q) => stand(f.plan(f.long * q, -0.9)))), cap = top + (w.top === "eaves" ? 0 : w.top === "battlements" || w.top === "open" ? 0.1 : w.top === "cornice" ? 0.3 : w.rise);
    for (const [a, b, over] of freed(f, others, scan)) {
      if (b - a < 0.3) continue;
      const foot = ground(f, (a + b) / 2), base = foot - 1.5;
      // The back of a wall that stands over its roof. Another building hides the front of the wall as far up as it goes.
      if (w.top !== "eaves" || over !== null) inner(d, f, a, b, top - 0.35, cap, w);
      if (over !== null) { k.pane(w.wall, f, a, b, max(base, min(over, top) - 1), cap, 0); if (w.top !== "eaves") d.curb(w.trim, f, a, b, cap, cap + 0.12, -0.4, 0.04); continue; }
      facade(d, f, a, b, foot, base, cap, w, { roofline: top, court, blank: b - a < 1.7 || w.skip?.some((q) => { const m = f.plan((a + b) / 2); return hypot(m[0] - q[0], m[1] - q[1]) < 4; }) });
      crown(d, f, a, b, cap, w);
    }
  });
  if (st.chimneys || st.dormers) for (const b of bumps(plan, list, scan, st.bumps)) {
    if (st.avoid?.some(([x, y, r = 4]) => hypot(b.at[0] - x, b.at[1] - y) < r)) continue;
    if (b.kind === "chimney" && st.chimneys) stack(d, b, st);
    if (b.kind === "dormer" && st.dormers) gablet(d, b, st);
    if (b.kind === "large" && st.tell) st.tell(b);
  }
  return list;
}

/** The two slopes of a strip, its hips, and a gable where it ends at a free wall. */
function slopes(d, r, st, plan, list) {
  const { k } = d, inset = st.top === "eaves" ? 0 : 0.35, at = (s, w, z) => [...r.spot(s, w), z], roof = (...p) => d.roof(st.roof, ...p), low = min(...list.map((q) => q.eave));
  // The wall under a roof that stands higher than the one beside it.
  const skirt = (a, b, c, e, z) => { if (z < low + 0.3) return; const q = [[a, c], [b, c], [b, e], [a, e]].map(([s, w]) => r.spot(s, w)); for (const f of around(areaOf(q) < 0 ? q.reverse() : q)) { const n = ceil(f.long), w = f.long / n; let from = null; for (let i = 0; i <= n; i++) { const free = i < n && inPlan(f.plan((i + 0.5) * w, 0.42), plan); if (free && from === null) from = i; if (!free && from !== null) { k.pane(st.wall, f, from * w, i * w, low - 0.3, z, 0); from = null; } } } };
  if (r.flat) { const z = r.eave + 0.02; skirt(0.5, r.long - 0.5, 0.5, r.wide - 0.5, z); d.roof(M.lead, at(0.2, 0.2, z), at(r.long - 0.2, 0.2, z), at(r.long - 0.2, r.wide - 0.2, z), at(0.2, r.wide - 0.2, z)); return; }
  const half = r.wide / 2, over = st.top === "eaves" ? 0.35 : 0, drop = (over * (r.ridge - r.eave)) / half, e = r.eave + (inset * (r.ridge - r.eave)) / half - drop, hip = r.ends.map((v) => (v === "hip" ? min(half, r.long / 2 - 0.05) : 0)), s0 = hip[0] ? inset - over : 0, s1 = r.long - (hip[1] ? inset - over : 0), a = inset - over, b = r.wide - a;
  roof(at(s0, a, e), at(s1, a, e), at(r.long - hip[1], half, r.ridge), at(hip[0], half, r.ridge)); roof(at(s1, b, e), at(s0, b, e), at(hip[0], half, r.ridge), at(r.long - hip[1], half, r.ridge));
  if (hip[0]) roof(at(s0, a, e), at(hip[0], half, r.ridge), at(s0, b, e)); if (hip[1]) roof(at(s1, b, e), at(r.long - hip[1], half, r.ridge), at(s1, a, e));
  skirt(0.5, r.long - 0.5, 0.5, r.wide - 0.5, e);
  d.bar(st.cap ?? st.roof, at(hip[0], half, r.ridge + 0.06), at(r.long - hip[1], half, r.ridge + 0.06), 0.3, 0.2);
  const others = list.filter((q) => q !== r);
  // The gables, with a stone edge that stands a little over the roof.
  r.ends.forEach((v, i) => {
    if (v !== "gable") return;
    const f = i ? side(r.spot(r.long, 0), r.spot(r.long, r.wide)) : side(r.spot(0, r.wide), r.spot(0, 0)), g = f.long / 2, lip = st.top === "eaves" ? 0.25 : 0.45, z0 = r.eave - 0.05, hidden = inPlan(f.plan(g, 0.8), plan);
    if (hidden && others.some((q) => roofAt(q, f.plan(g, 0.8)) > r.ridge - 0.5)) return;
    k.slab(st.wall, f, [[0, z0], [f.long, z0], [f.long, r.eave + lip], [g, r.ridge + lip + 0.15], [0, r.eave + lip]], -0.4, 0.004);
    d.face(st.wall, [-f.out[0], 0, f.out[1]], ...[[0, z0], [f.long, z0], [f.long, r.eave + lip], [g, r.ridge + lip + 0.15], [0, r.eave + lip]].map(([u, z]) => f.at(u, z, -0.4)));
    for (const q of [0, 1]) d.bar(st.trim, [...f.plan(q ? f.long + 0.05 : -0.05, -0.2), r.eave + lip], [...f.plan(g, -0.2), r.ridge + lip + 0.2], 0.5, 0.14);
    if (!hidden && r.ridge - r.eave > 2.4 && st.windows !== "none") { const h = { u0: g - 0.45, u1: g + 0.45, y0: r.eave + 0.5, y1: r.eave + 1.6 }; k.block(st.trim, f, h.u0 - 0.14, h.u1 + 0.14, h.y0 - 0.14, h.y1 + 0.14, 0, 0.06); mullions(d, f, { m: st.trim })(h, 0.075); }
    if (st.finial) d.ball(...f.plan(g, -0.2), r.ridge + lip + 0.2, 0.2, st.trim, 6);
  });
}
const inner = (d, f, a, b, y0, y1, w) => d.k.s.quad(w.wall, f.at(b, y0, -0.35), f.at(a, y0, -0.35), f.at(a, y1, -0.35), f.at(b, y1, -0.35));

/** One free piece of wall with its windows, doors, buttresses and ledges. */
function facade(d, f, a, b, foot, base, cap, w, { court, blank, roofline = cap }) {
  const { k } = d, long = b - a, tall = cap - foot, holes = [], put = [];
  if (!blank && w.windows !== "none" && tall > 2.6) {
    const n = max(1, Math.round((long - 0.6) / w.bay)), at = bays(a + 0.3, b - 0.3, n), wide = min(w.w, (long / n) * 0.72);
    if (w.windows === "tracery") at.forEach((u) => { const y0 = foot + tall * w.from, y1 = min(foot + tall * w.to, roofline - 0.45), rise = min(wide * (w.point ?? 0.8), (y1 - y0) * 0.6), lights = max(1, Math.round((w.lights * wide) / w.w)), h = { u0: u - wide / 2, u1: u + wide / 2, y0, y1, deep: 0.45, arch: true, rise, fill: tracery(d, f, { lights, m: w.trim, transom: w.transom, wheel: w.wheel }) }; holes.push(h); put.push(() => { k.block(w.trim, f, h.u0 - 0.12, h.u1 + 0.12, y0 - 0.22, y0, 0, 0.14); const r = wide / 2, o = 0.14; for (let i = 0; i < 8; i++) { const [p, q] = [i, i + 1].map((j) => { const [x, y] = bow(r + o, rise + o * 1.2, j / 8); return [u + x, y1 - rise + y]; }); k.s.quad(w.trim, f.at(...p, 0.12), f.at(...q, 0.12), f.at(q[0], q[1] + 0.16, 0.12), f.at(p[0], p[1] + 0.16, 0.12)); k.s.quad(w.trim, f.at(p[0], p[1] + 0.16, 0.12), f.at(q[0], q[1] + 0.16, 0.12), f.at(q[0], q[1] + 0.16, 0), f.at(p[0], p[1] + 0.16, 0)); } }); });
    else {
      const floors = w.floors ?? max(1, Math.round((tall - (w.top === "eaves" ? 0.2 : w.top === "battlements" ? 0.2 : w.rise)) / w.floor)), step = (tall - (w.top === "battlements" || w.top === "eaves" ? 0.1 : w.rise * 0.8)) / floors;
      for (let j = 0; j < floors; j++) at.forEach((u, i) => {
        const y0 = foot + step * j + min(w.first, step * 0.32), y1 = min(foot + step * (j + 1) - 0.45, y0 + min(w.tall * (w.scale?.[j] ?? 1), step * 0.66), roofline - 0.4);
        if (y1 - y0 < 0.5) return;
        if (!j && w.doors && (court || w.doors < 0) && n > 1 && (i + 1) % abs(w.doors) === 0) { const q = min(1.5, wide), h = { u0: u - q / 2, u1: u + q / 2, y0: foot - 0.05, y1: foot + 2.5, deep: 0.5, arch: true, rise: w.windows === "sash" ? q / 2 : q * 0.62, fill: (g, e) => k.pane(M.door, f, g.u0, g.u1, g.y0, g.y1, e) }; holes.push(h); put.push(() => { k.block(w.trim, f, h.u0 - 0.2, h.u0, h.y0, h.y1 - 0.3, 0, 0.1); k.block(w.trim, f, h.u1, h.u1 + 0.2, h.y0, h.y1 - 0.3, 0, 0.1); k.block(w.trim, f, h.u0 - 0.3, h.u1 + 0.3, h.y1 + 0.12, h.y1 + 0.28, 0, 0.18); }); return; }
        if (!j && w.arcade) { const q = (long / n) * 0.68, h = { u0: u - q / 2, u1: u + q / 2, y0: foot - 0.05, y1: foot + step * 0.84, deep: 1, arch: true, rise: q / 2, fill: (g, e) => k.pane(M.door, f, g.u0, g.u1, g.y0, g.y1, e) }; holes.push(h); put.push(() => d.dress(f, h, 0, { m: w.trim, sill: false, key: 0.3 })); return; }
        const h = { u0: u - wide / 2, u1: u + wide / 2, y0, y1, deep: 0.3 }, lights = max(1, Math.round((w.lights * wide) / w.w));
        if (w.windows === "sash") { h.deep = 0.18; h.fill = d.sash(f, w.cols ?? 3, w.rows ?? 4); put.push(() => d.dress(f, h, 0, { frame: w.frame ?? 0.16, m: w.trim, hood: w.hoods?.[j], sill: true })); }
        else if (w.windows === "pointed") { Object.assign(h, { arch: true, rise: wide * 0.62, fill: tracery(d, f, { lights, m: w.trim, bar: 0.12 }) }); put.push(() => k.block(w.trim, f, h.u0 - 0.12, h.u1 + 0.12, y0 - 0.16, y0, 0, 0.12)); }
        else { h.fill = mullions(d, f, { lights, m: w.trim, transom: w.transom, arched: w.arched ?? true }); put.push(() => { label(d, w.trim, f, h, 0); k.block(w.trim, f, h.u0 - 0.1, h.u1 + 0.1, y0 - 0.14, y0, 0, 0.1); }); }
        holes.push(h);
      });
      if (w.string) for (let j = 1; j < floors; j++) d.band(f, a, b, foot + step * j - 0.05, foot + step * j + 0.13, 0.1, w.trim, [0, 0]);
    }
    if (w.buttress) for (let i = 0; i <= n; i++) buttress(d, f, max(a + 0.35, min(b - 0.35, mix(a + 0.3, b - 0.3, i / n))), foot, cap, w);
    if (w.pilasters && w.windows !== "tracery") { const z = foot + (w.arcade ? tall / (w.floors ?? 2) : 0.6); for (let i = 0; i <= n; i++) d.pilaster(f, max(a + 0.35, min(b - 0.35, mix(a + 0.3, b - 0.3, i / n))), 0.62, z, cap - (w.top === "cornice" ? 0.6 : 0.1), { cap: w.pilasters, m: w.trim, trim: w.trim }); }
    w.extra?.(d, f, a, b, foot, cap, at);
  }
  k.wall(w.wall, f, a, b, base, cap, 0, holes); for (const p of put) p();
  // Bands of brick or stone in another color: [height above the ground, how tall, material].
  for (const [y, h, m] of w.stripes ?? []) if (foot + y + h < cap - 0.3) d.courses(m, f, a, b, foot + y, foot + y + h, { pitch: 9, out: 0.03, joint: 0, holes });
  // Larger stones at the corners of a wall.
  if (w.quoins) for (const [u, g] of [[0, 1], [f.long, -1]]) if (abs((g > 0 ? a : b) - u) < 0.1 && long > 2) for (let y = foot + 0.6, i = 0; y < cap - 0.5; y += 0.42, i++) { const l = i % 2 ? 0.55 : 0.34; k.block(w.trim, f, min(u, u + g * l), max(u, u + g * l), y, y + 0.36, 0, 0.05); }
  if (tall > 3) d.band(f, a, b, foot - 1.5, foot + 0.55, 0.12, w.dark, [0, 0]);
}
/** A buttress in two steps, with a small spire over it if the style has them. */
export function buttress(d, f, u, foot, cap, w) {
  const { k } = d, out = w.buttress, h = cap - foot, e = 0.36;
  let y = foot - 1.5;
  for (const [t, o] of [[0.5, out], [0.86, out * 0.62]]) { const top = foot + h * t, next = t < 0.8 ? out * 0.62 : 0; k.block(w.wall, f, u - e, u + e, y, top, 0, o); k.s.quad(w.trim, f.at(u - e - 0.04, top, o + 0.05), f.at(u + e + 0.04, top, o + 0.05), f.at(u + e + 0.04, top + (o - next) * 1.3, next), f.at(u - e - 0.04, top + (o - next) * 1.3, next)); for (const g of [-1, 1]) { const q = [f.at(u + g * e, top, o), f.at(u + g * e, top, next), f.at(u + g * e, top + (o - next) * 1.3, next)]; k.s.tri(w.wall, ...(g > 0 ? q : q.reverse())); } y = top; }
  if (w.pinnacle) pinnacle(d, f.plan(u, -0.05), 0.34, cap - 0.3, w.pinnacle === true ? 3 : w.pinnacle, w.trim, Math.atan2(f.t[1], f.t[0]));
}
/** A small square spire with a knob, turned to match the wall it stands on. */
export function pinnacle(d, [x, y], r, z, tall, m, turn = 0) {
  const sq = (q, h) => [225, 315, 45, 135].map((a) => { const b = (a * PI) / 180 + turn; return [x + q * Math.SQRT2 * cos(b), h, -(y + q * Math.SQRT2 * sin(b))]; }), body = z + tall * 0.42;
  d.k.s.skin(m, [sq(r, z), sq(r, body)]); d.k.s.skin(m, [sq(r * 1.25, body), sq(r * 1.25, body + 0.12), sq(r * 0.8, body + 0.14), sq(0.05, z + tall - 0.1)]); d.k.turned(m, x, y, [[0.03, z + tall - 0.4], [r * 0.42, z + tall - 0.22], [0.02, z + tall]], 5);
}
/** What runs along the top of a wall. */
function crown(d, f, a, b, y, w) {
  if (b - a < 0.8) { if (w.top !== "eaves") d.curb(w.wall, f, a, b, y, y + 0.7, -0.35, 0); return; }
  if (w.top === "battlements") { d.band(f, a, b, y - 0.1, y + 0.1, 0.14, w.trim); d.battlements(f, a, b, y + 0.05, { h: 0.6, low: 0.55, w: 1.05, gap: 0.65, m: w.wall, cap: w.trim }); }
  else if (w.top === "parapet") { d.band(f, a, b, y - w.rise - 0.1, y - w.rise + 0.12, 0.16, w.trim); d.curb(w.trim, f, a, b, y, y + 0.16, -0.4, 0.1); }
  else if (w.top === "open") { d.band(f, a, b, y - 0.1, y + 0.12, 0.18, w.trim); openwork(d, f, a, b, y, w.trim); }
  else if (w.top === "cornice") { d.cornice(f, a, b, y, { out: 0.45, h: 0.6, m: w.trim, teeth: w.teeth ?? 0 }); if (w.balustrade) d.balustrade(f, a, b, y, y + 1.05, { m: w.trim, every: 4.5, gap: 0.42 }); else d.curb(w.trim, f, a, b, y, y + 0.35, -0.35, 0); }
  else d.band(f, a, b, y - 0.22, y - 0.02, 0.18, w.trim);
}
/** A chimney where the scan has one. */
function stack(d, b, st) {
  const { r } = b, [s, w] = b.size.map((v) => max(0.75, min(2.6, v - 0.35))), along = s > w, l = along ? s : 0.8, q = along ? 0.8 : w, z = min(b.z + 0.25, b.roof + 5.5), m = st.stack ?? st.wall, p = (i, j) => [b.at[0] + r.t[0] * i + r.n[0] * j, b.at[1] + r.t[1] * i + r.n[1] * j], ring = (e) => [p(-l / 2 - e, -q / 2 - e), p(l / 2 + e, -q / 2 - e), p(l / 2 + e, q / 2 + e), p(-l / 2 - e, q / 2 + e)], ccw = (x) => (areaOf(x) < 0 ? [...x].reverse() : x);
  d.prism(m, null, ccw(ring(0)), min(b.roof, r.ridge) - 1.4, z - 0.2); d.prism(st.trim, st.trim, ccw(ring(0.08)), z - 0.2, z);
  const n = max(1, Math.round(max(l, q) / 0.65)); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * max(l, q); d.k.turned(st.pot ?? M.pot, ...p(along ? t : 0, along ? 0 : t), [[0.14, z], [0.11, z + 0.55], [0.13, z + 0.6]], 6); }
}
/** A dormer where the scan has one: a small window with its own gable, in the slope it stands on. */
function gablet(d, b, st) {
  const { r } = b, g = b.across < 0 ? -1 : 1, k0 = (r.ridge - r.eave) / (r.wide / 2), wide = max(1.25, min(2.3, b.size[0] - 0.2)), top = min(b.z, r.ridge - 0.15), low = max(r.eave + 0.25, top - 2.1), out = r.wide / 2 - (low - r.eave) / k0 + 0.15;
  const f = g < 0 ? side(r.spot(b.along - 3, r.wide / 2 - out), r.spot(b.along + 3, r.wide / 2 - out)) : side(r.spot(b.along + 3, r.wide / 2 + out), r.spot(b.along - 3, r.wide / 2 + out)), wall = top - wide * 0.38, back = -(top - low) / k0 - 0.1;
  if (wall - low < 0.7) return;
  const { k } = d, a = 3 - wide / 2, z = 3 + wide / 2; k.pane(st.dormer ?? st.wall, f, a, z, low - 0.3, wall, 0);
  (st.windows === "sash" ? d.sash(f, 2, 3) : mullions(d, f, { m: st.trim }))({ u0: a + 0.22, u1: z - 0.22, y0: low + 0.05, y1: wall - 0.12 }, 0.03);
  k.s.quad(st.dormer ?? st.wall, f.at(z, low - 0.3, 0), f.at(z, low - 0.3, back), f.at(z, wall, back), f.at(z, wall, 0)); k.s.quad(st.dormer ?? st.wall, f.at(a, low - 0.3, back), f.at(a, low - 0.3, 0), f.at(a, wall, 0), f.at(a, wall, back));
  k.s.tri(st.dormer ?? st.wall, f.at(a, wall, 0), f.at(z, wall, 0), f.at(3, top, 0));
  for (const p of [a - 0.12, z + 0.12]) { const t = [f.at(p, wall - 0.08, 0.12), f.at(3, top + 0.08, 0.12), f.at(3, top + 0.08, back), f.at(p, wall - 0.08, back)]; d.face(st.roof, [0, 1, 0], ...t); }
}

/** A parapet of stone openings with small blocks along its top. */
function openwork(d, f, a, b, z, trim) { d.curb(trim, f, a, b, z, z + 0.35, -0.3, 0); d.curb(trim, f, a, b, z + 1.35, z + 1.55, -0.32, 0.04); const n = max(1, Math.round((b - a) / 0.62)); for (let j = 0; j <= n; j++) d.curb(trim, f, mix(a + 0.05, b - 0.2, j / n), mix(a + 0.05, b - 0.2, j / n) + 0.15, z + 0.35, z + 1.35, -0.25, -0.02); const c = max(1, Math.round((b - a) / 1.9)); for (let j = 0; j < c; j++) { const u = mix(a, b, (j + 0.5) / c); d.curb(trim, f, u - 0.45, u + 0.45, z + 1.55, z + 2.2, -0.3, 0); } }

// ---------- Towers ----------
export const ngon = ([x, y], r, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + ((i - 0.5) / n) * 2 * PI, q = r / cos(PI / n); return [x + q * cos(a), y + q * sin(a)]; });
/** Many-sided stages on top of each other, from [distance to a side, height] steps. `turn` is in radians. */
export const lathe = (d, m, c, n, steps, turn = 0) => d.k.s.skin(m, steps.map(([r, h]) => ngon(c, max(r, 0.015), n, turn).map(([x, y]) => [x, h, -y])));
/** A corner turret with eight sides. `cap` is "dome", "spire" or "battlements". */
export function turret(d, c, r, z0, z1, { m, trim, cap = "battlements", roof = M.lead, turn = 0, lines = [] } = {}) {
  lathe(d, m, c, 8, [[r, z0], [r, z1]], turn); for (const z of [...lines, z1 - 0.2]) lathe(d, trim, c, 8, [[r, z - 0.12], [r + 0.13, z - 0.06], [r + 0.13, z + 0.08], [r, z + 0.16]], turn);
  if (cap === "battlements") for (const f of around(ngon(c, r + 0.04, 8, turn))) { d.curb(m, f, 0, f.long, z1, z1 + 0.4, -0.25, 0); d.curb(m, f, f.long * 0.22, f.long * 0.78, z1 + 0.4, z1 + 0.95, -0.25, 0); }
  if (cap === "dome") { lathe(d, roof, c, 8, [[r + 0.12, z1], [r + 0.1, z1 + 0.15], [r * 1.02, z1 + r * 0.55], [r * 0.8, z1 + r * 1.15], [r * 0.42, z1 + r * 1.6], [r * 0.12, z1 + r * 2], [0.05, z1 + r * 2.7]], turn); d.ball(...c, z1 + r * 2.5, 0.14, M.gold, 6); }
  if (cap === "spire") { lathe(d, m, c, 8, [[r * 0.95, z1], [0.06, z1 + r * 5]], turn); d.ball(...c, z1 + r * 4.9, 0.12, trim, 5); }
}
/**
 * A square tower. `at` is its middle, `turn` the direction of its first side's outward face in radians, `w` and `l` its size along and across that side, `z0` and `z1` its foot and the top of its wall.
 * `stages` lists { y, w, h, lights, kind, sides, n } windows, `lines` the heights of ledges, `arch` { w, h, sides } a gateway, `turrets` { r, up, cap } its corners, `top` "battlements", "parapet" or "open", and `pins` the height of spires on its corners.
 */
export function tower(d, { at, turn = 0, w, l = w, z0, z1, stages = [], lines = [], arch, turrets, top = "battlements", pins = 0, m = M.block, trim = M.trim, corners = 0, louvre = "slate #5b554b", mids = 0, lid = M.lead }) {
  const { k } = d, [ox, oy] = [cos(turn), sin(turn)], p = (a, b) => [at[0] + ox * b - oy * a, at[1] + oy * b + ox * a], plan = [p(-w / 2, l / 2), p(w / 2, l / 2), p(w / 2, -l / 2), p(-w / 2, -l / 2)].map((q) => q), ring = areaOf(plan) < 0 ? [...plan].reverse() : plan, walls = around(ring);
  // The first side is the one that faces `turn`.
  const first = walls.reduce((b, f, i) => (f.out[0] * ox + f.out[1] * oy > walls[b].out[0] * ox + walls[b].out[1] * oy ? i : b), 0);
  walls.forEach((f, i) => {
    const me = (i - first + 4) % 4, holes = [], after = [];
    if (arch && (arch.sides ?? [0, 2]).includes(me)) holes.push({ u0: f.long / 2 - arch.w / 2, u1: f.long / 2 + arch.w / 2, y0: arch.y ?? z0 + 1.5, y1: (arch.y ?? z0 + 1.5) + arch.h, deep: arch.deep ?? 0.8, arch: true, rise: arch.rise ?? arch.w * 0.6, open: arch.open, fill: arch.open ? null : (h, e) => k.pane(M.door, f, h.u0, h.u1, h.y0, h.y1, e) });
    for (const g of stages) { if (g.sides && !g.sides.includes(me)) continue; const n = g.n ?? 1; for (const u of n === 1 ? [f.long / 2] : bays(f.long * (g.edge ?? 0.12), f.long * (1 - (g.edge ?? 0.12)), n)) {
      const h = { u0: u - g.w / 2, u1: u + g.w / 2, y0: g.y, y1: g.y + g.h, deep: 0.45 }, glass = g.kind === "bell" ? louvre : M.glass;
      if (g.kind === "square") { h.fill = mullions(d, f, { lights: g.lights ?? 2, m: trim, transom: g.transom, glass }); after.push(() => label(d, trim, f, h, 0)); }
      else { Object.assign(h, { arch: true, rise: g.rise ?? g.w * 0.8, fill: tracery(d, f, { lights: g.lights ?? 2, m: trim, glass, transom: g.transom, wheel: g.wheel ?? true }) }); after.push(() => k.block(trim, f, h.u0 - 0.15, h.u1 + 0.15, h.y0 - 0.2, h.y0, 0, 0.16)); }
      holes.push(h);
    } }
    k.wall(m, f, 0, f.long, z0, z1, 0, holes); after.forEach((q) => q());
    for (const y of lines) d.band(f, 0, f.long, y - 0.1, y + 0.14, 0.14, trim, [1, 1]);
    if (corners) for (const [u, e] of [[corners / 2, 0], [f.long - corners / 2, 0]]) { let y = z0; for (const [t, o] of [[0.4, corners * 0.9], [0.72, corners * 0.62], [0.95, corners * 0.35]]) { const h = mix(z0, z1, t); k.block(m, f, u - corners / 2, u + corners / 2, y, h, e, o); k.s.quad(trim, f.at(u - corners / 2, h, o), f.at(u + corners / 2, h, o), f.at(u + corners / 2, h + o * 0.5, 0), f.at(u - corners / 2, h + o * 0.5, 0)); y = h; } }
    d.band(f, 0, f.long, z1 - 0.15, z1 + 0.12, 0.2, trim, [1, 1]);
    if (top === "battlements") d.battlements(f, 0, f.long, z1, { h: 0.75, low: 0.6, w: 1.05, gap: 0.7, m, cap: trim });
    if (top === "parapet") { d.curb(m, f, 0, f.long, z1, z1 + 0.9, -0.35, 0); d.curb(trim, f, 0, f.long, z1 + 0.9, z1 + 1.05, -0.4, 0.08); }
    // A parapet of stone openings, as on Magdalen Tower.
    if (top === "open") openwork(d, f, 0, f.long, z1, trim);
    for (let j = 1; j <= mids; j++) pinnacle(d, f.plan((f.long * j) / (mids + 1), -0.2), 0.3, z1, pins * 0.72, trim, turn);
  });
  k.lid(lid, ring, z1 - 0.05);
  if (turrets) for (const q of ring) turret(d, q, turrets.r, z0, z1 + turrets.up, { m, trim, cap: turrets.cap, turn, lines });
  else if (pins) for (const q of grow(ring, -0.4)) pinnacle(d, q, 0.5, z1, pins, trim, turn);
  return { plan: ring, walls: [0, 1, 2, 3].map((i) => walls[(first + i) % 4]), p };
}
/** An eight-sided stone spire with ribs and small windows in gables near its foot. */
export function spire(d, c, r, z0, z1, { m = M.block, trim = M.trim, turn = 0, rows = [], ribs = true } = {}) {
  lathe(d, m, c, 8, [[r, z0], [0.08, z1]], turn);
  const at = (z) => (r * (z1 - z)) / (z1 - z0), corners = (z) => ngon(c, at(z), 8, turn);
  if (ribs) { const [a, b] = [corners(z0), corners(z1 - 0.6)]; a.forEach((p, i) => d.bar(trim, [...p, z0], [...b[i], z1 - 0.6], 0.18)); }
  for (const { z, h, w, every = 2 } of rows) for (let i = 0; i < 8; i += every) { const a = turn + (i / 8) * 2 * PI, o = at(z) + 0.12, x = [c[0] + cos(a) * o, c[1] + sin(a) * o], f = side([x[0] + sin(a), x[1] - cos(a)], [x[0] - sin(a), x[1] + cos(a)]), back = -(o - at(z + h)); d.k.slab(trim, f, [[1 - w / 2, z], [1 + w / 2, z], [1 + w / 2, z + h * 0.6], [1, z + h], [1 - w / 2, z + h * 0.6]], back - 0.3, 0); d.k.pane(M.glass, f, 1 - w * 0.28, 1 + w * 0.28, z + 0.25, z + h * 0.58, 0.02); }
  d.k.turned(trim, ...c, [[0.05, z1 - 0.7], [0.26, z1 - 0.35], [0.05, z1]], 6);
}
