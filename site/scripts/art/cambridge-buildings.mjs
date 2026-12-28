// Draws the Fitzwilliam Museum, the Senate House and the Old Schools in Cambridge, and the bridges along the Backs.
// Run: node site/scripts/art/cambridge-buildings.mjs places/gb/cambridge [name ...]
// Or, to look at one first: node site/scripts/art/cambridge-buildings.mjs --save folder fitzwilliam
// Places, sizes and heights come from the laser scan of 2023. How each front is divided is drawn from what is written about it, so details under about a meter are estimates.
import { CENTER, EAST, METERS, STONE, run } from "./cambridge.mjs";
import { C, M, around, gatehouse, lathe, mix, ngon, portico, rad, side, tower, upright } from "./cambridge-kit.mjs";
import { pinnacle } from "./college-kit.mjs";

const { PI, asin, atan2, ceil, cos, hypot, max, min, round, sin, sqrt } = Math;
/** A plan of its own: `p(u, v)` is a spot, with u along the front and v toward the back. The front runs from `c` in the direction of `turn` degrees. */
const frame = ([x, y], turn) => { const a = turn * rad, u = [cos(a), sin(a)], v = [-u[1], u[0]], p = (i, j) => [x + u[0] * i + v[0] * j, y + u[1] * i + v[1] * j]; return { p, box: (u0, u1, v0, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)] }; };
const spot = ([x, y]) => [CENTER[0] + y / METERS, CENTER[1] + x / EAST].map((v) => round(v * 1e6) / 1e6);

// ---------- The Fitzwilliam Museum ----------
function fitzwilliam(d, at) {
  // u runs along Trumpington Street from south to north, and v away from the street.
  const { p, box } = frame(at(-348.5, -100.2), 131.3), m = C.pale, t = C.trim, FOOT = 2.2, EAVE = 18.4, body = box(-0.2, 43.4, 0, 34);
  const wall = (f, holes, from, to, by) => { d.k.wall(m, f, 0, f.long, FOOT, EAVE - 1.4, 0, holes); d.k.wall(C.worn, f, 0, f.long, -1.2, FOOT, 0.35, []); d.curb(t, f, 0, f.long, FOOT - 0.25, FOOT + 0.1, 0, 0.5); for (let i = 0; i <= by; i++) d.pilaster(f, mix(from, to, i / by), 1.25, FOOT, EAVE - 3, { cap: "leaf", m, trim: t, out: 0.3 }); d.cornice(f, 0, f.long, EAVE - 1.4, { out: 1, h: 2.1, m: t, teeth: 0.9, ends: [1, 1] }); d.balustrade(f, 0, f.long, EAVE - 1.4, EAVE + 0.3, { m: t, every: 4.4, gap: 0.5 }); };
  // The side toward the street is drawn first: `box` gives front, south, back and north.
  const [front, south, back, north] = around(body);
  const niche = (f, c, w = 2) => ({ u0: c - w / 2, u1: c + w / 2, y0: 5, y1: 10.6, deep: 0.7, arch: true, fill: (h, e) => { d.k.pane(C.worn, f, h.u0, h.u1, h.y0, h.y1, e); d.figure(...f.plan(c, -0.35), 5, 3.4, t); } }), blind = (f, c, w = 2.4) => ({ u0: c - w / 2, u1: c + w / 2, y0: 5.2, y1: 10.4, deep: 0.35, fill: (h, e) => d.k.pane(C.worn, f, h.u0, h.u1, h.y0, h.y1, e) });
  for (const f of [south, back, north]) { const n = 7, w = (f.long - 1.6) / n; wall(f, Array.from({ length: n }, (_, i) => blind(f, 0.8 + w * (i + 0.5))), 0.8, f.long - 0.8, n); for (let i = 0; i < n; i++) d.k.slab(t, f, [[0.8 + w * (i + 0.5) - 1.7, 10.8], [0.8 + w * (i + 0.5) + 1.7, 10.8], [0.8 + w * (i + 0.5), 11.8]], 0, 0.35); }
  const mid = 21.6, door = { u0: mid - 1.6, u1: mid + 1.6, y0: FOOT, y1: 9.2, deep: 0.8, fill: (h, e) => d.k.pane("metal #5b4a35", front, h.u0, h.u1, h.y0, h.y1, e) };
  d.k.wall(m, front, 0, front.long, FOOT, EAVE - 1.4, 0, [door, ...[13.2, 17.2, 26, 30].map((c) => niche(front, c)), ...[6.2, 37].map((c) => niche(front, c))]); d.dress(front, door, 0, { m: t, frame: 0.4, hood: 0.8 }); d.cornice(front, 0, front.long, EAVE - 1.4, { out: 1, h: 2.1, m: t, teeth: 0.9, ends: [1, 1] }); d.balustrade(front, 0, front.long, EAVE - 1.4, EAVE + 0.3, { m: t, every: 4.4, gap: 0.5 });
  d.k.lid(M.lead, body, EAVE - 1.2);
  // The portico: eight columns with leafy tops, a coffered ceiling behind them, and a triangle full of statues.
  const out = 7, half = 12.6, top = 15.1, list = Array.from({ length: 8 }, (_, i) => mix(mid - half + 1, mid + half - 1, i / 7));
  d.columns(front, list, out - 1, FOOT, top - 2.1, 0.72, { cap: "leaf", m, trim: t, n: 20 }); for (const e of [out - 4.2, 1.2]) d.columns(front, [list[0], list[7]], e, FOOT, top - 2.1, 0.72, { cap: "leaf", m, trim: t });
  d.k.block(m, front, mid - half, mid + half, top - 2.1, top - 0.6, out - 1.8, out); for (const g of [-1, 1]) { const u = mid + g * (half - 0.9); d.k.block(m, front, u - 0.9, u + 0.9, top - 2.1, top - 0.6, 0, out); }
  d.k.block(C.worn, front, mid - half, mid + half, top - 0.9, top - 0.6, 0, out); d.k.row(t, front, mid - half, mid + half, 0.8, 0.4, top - 1, top - 0.62, out, out + 0.45); d.k.block(t, front, mid - half - 0.7, mid + half + 0.7, top - 0.62, top, 0, out + 0.7);
  d.pediment(front, mid, half + 0.1, top, 4.2, 0, out - 0.4, { m, trim: t, thick: 0.6, out: 0.6, teeth: 0.8 });
  for (const [u, h] of [[-8.6, 1], [-6.6, 1.5], [-4.6, 2], [-2.4, 2.6], [0, 3.1], [2.4, 2.6], [4.6, 2], [6.6, 1.5], [8.6, 1]]) d.figure(...front.plan(mid + u, out - 0.25), top + 0.1, h, t);
for (const g of [-1, 1]) { const q = (u, z, e) => [...front.plan(mid + u, e), z], w = g * (half + 0.7); d.roof(M.lead, q(w, top + 0.4, out + 0.3), q(0, top + 4.8, out + 0.3), q(0, top + 4.8, -0.5), q(w, top + 0.4, -0.5)); }
  // Steps between two heavy blocks, each with a lion.
  d.k.block(C.worn, front, mid - half - 0.6, mid + half + 0.6, -1.2, FOOT - 0.02, 0, out + 0.5); for (let i = 0; i < 12; i++) d.k.block(t, front, mid - half + 1.6, mid + half - 1.6, -1.2, FOOT - 0.18 * (i + 1), out, out + 0.85 + i * 0.32);
  for (const [a, b] of [[-0.2, 6.6], [36.6, 43.4]]) {
    const w = around(box(a, b, -5.6, 0.1)); for (const [i, f] of w.entries()) if (i !== 2) { const c = f.long / 2; d.k.wall(C.worn, f, 0, f.long, -1.2, FOOT, 0.2, []); d.k.wall(m, f, 0, f.long, FOOT, 14.6, 0, [i ? blind(f, c, 1.8) : niche(f, c)]); for (const u of [0.7, f.long - 0.7]) d.pilaster(f, u, 1.2, FOOT, 12.9, { cap: "leaf", m, trim: t, out: 0.25 }); d.cornice(f, 0, f.long, 14.6, { out: 0.8, h: 1.7, m: t, teeth: 0.9, ends: [1, 1] }); d.parapet(f, 0, f.long, 14.6, 16.2, { m, cap: t }); }
    d.k.lid(M.lead, box(a, b, -5.6, 0.1), 14.7);
  }
  // The taller rooms behind, and the lantern over the great staircase.
  for (const [a, b, e, g, z] of [[1, 12.6, 15, 31, 22.1], [14.4, 29.6, 18.4, 31.2, 22.2], [31, 42.4, 15, 31, 22.2]]) { for (const f of around(box(a, b, e, g))) { d.k.wall(m, f, 0, f.long, EAVE - 1.3, z, 0, []); d.cornice(f, 0, f.long, z, { out: 0.35, h: 0.5, m: t, ends: [1, 1] }); } d.k.lid(M.lead, box(a, b, e, g), z); const c = [(a + b) / 2, (e + g) / 2], o = box(c[0] - (b - a) * 0.3, c[0] + (b - a) * 0.3, c[1] - (g - e) * 0.32, c[1] + (g - e) * 0.32); for (const f of around(o)) d.k.pane("glass #8d9aa2", f, 0, f.long, z, z + 0.7, 0); d.k.lid("glass #9aa7ae", o, z + 0.7); }
  const c = p(21.8, 12.6); lathe(d, m, c, 8, [[4, EAVE - 1.3], [4, 21.6], [4.4, 21.8], [4.4, 22.3]]); for (const f of around(ngon(c, 4.02, 8))) d.k.pane(M.glass, f, 0.6, f.long - 0.6, 18.6, 21.2, 0.02); lathe(d, M.lead, c, 16, [[4.1, 22.2], [3.9, 23.6], [3, 25], [1.6, 25.8], [0.5, 26.1], [0.1, 26.8]]);
  // Railings along the street, on a low wall.
  const e = side(p(-6, -13.5), p(50, -13.5)); for (const [a, b] of [[0, mid - 1], [mid + 13, e.long]]) { d.curb(t, e, a, b, -0.5, 0.7, -0.25, 0.25); d.k.row("paint #2e3532", e, a, b, 0.32, 0.06, 0.7, 2.2, -0.03, 0.03); d.curb("paint #2e3532", e, a, b, 2, 2.08, -0.05, 0.05); }
}

// ---------- The Senate House ----------
function senate(d, at) {
  const L = 34, W = 15.6, { p, box } = frame(at(-517.7 + cos(95 * rad) * -W / 2 - cos(5 * rad) * L / 2, 508.3 - sin(95 * rad) * W / 2 - sin(5 * rad) * L / 2), 5), m = C.pale, t = C.trim, H = 12.9, all = around(box(0, L, 0, W));
  for (const [i, f] of all.entries()) {
    const long = i % 2 === 0, n = long ? 9 : 3, w = (f.long - 1.4) / n, mid = (j) => 0.7 + w * (j + 0.5), proud = long ? [3, 5] : [0, 2], holes = [];
    for (let j = 0; j < n; j++) { const c = mid(j), door = (long && j === 4) || (!long && j === 1 && i === 1); holes.push(door ? { u0: c - 0.95, u1: c + 0.95, y0: 0.9, y1: 4.9, deep: 0.5, fill: (h, e) => d.k.pane(M.door, f, h.u0, h.u1, h.y0, h.y1, e) } : { u0: c - 0.8, u1: c + 0.8, y0: 1.9, y1: 5.1, deep: 0.35, fill: d.sash(f, 4, 6) }, { u0: c - 0.8, u1: c + 0.8, y0: 6.9, y1: 10.1, deep: 0.35, arch: true, fill: d.sash(f, 4, 6) }); }
    d.k.wall(m, f, 0, f.long, -1, H - 0.8, 0, holes); d.band(f, 0, f.long, 0.4, 0.9, 0.35, t, [1, 1]);
    holes.forEach((h, j) => { d.dress(f, h, 0, { m: t, frame: 0.2, sill: h.y0 > 1, key: h.arch ? 0.4 : 0 }); if (!h.arch) { const c = (h.u0 + h.u1) / 2; if (j % 4 === 0) d.pediment(f, c, 1.2, h.y1 + 0.35, 0.55, 0, 0.3, { m, trim: t, thick: 0.14, out: 0.12 }); else d.pediment(f, c, 1.2, h.y1 + 0.35, 0.45, 0, 0.3, { m, trim: t, thick: 0.14, out: 0.12, curved: true }); } });
    for (let j = 0; j <= n; j++) { const u = 0.7 + w * j, big = j >= proud[0] && j <= proud[1] + 1 && (long || i === 1); if (big && (long || i === 1)) d.column(f, u, 0.5, 0.9, H - 2.3, 0.5, { cap: "leaf", m, trim: t }); else d.pilaster(f, u, 0.95, 0.9, H - 2.3, { cap: "leaf", m, trim: t, out: 0.25 }); }
    d.cornice(f, 0, f.long, H, { out: 0.9, h: 2, m: t, teeth: 0.7, ends: [1, 1] });
    if (long || i === 1) { const a = 0.7 + w * proud[0] - 0.8, b = 0.7 + w * (proud[1] + 1) + 0.8; d.k.block(m, f, a, b, H - 2.3, H - 0.3, 0, 1.05); d.k.block(t, f, a - 0.4, b + 0.4, H - 0.35, H + 0.02, 0, 1.7); d.pediment(f, (a + b) / 2, (b - a) / 2, H, (b - a) * 0.16, -1.2, 1.05, { m, trim: t, thick: 0.35, out: 0.55, teeth: 0.6 }); d.balustrade(f, 0, a, H, H + 1.4, { m: t, every: w, gap: 0.42 }); d.balustrade(f, b, f.long, H, H + 1.4, { m: t, every: w, gap: 0.42 }); } else d.balustrade(f, 0, f.long, H, H + 1.4, { m: t, every: w, gap: 0.42 });
    for (const u of [0.35, f.long - 0.35]) d.urn(...f.plan(u, -0.2), H + 1.4, 1.5, t);
  }
  const q = (u, v, z) => [...p(u, v), z], e = 1, z = H + 0.1, r = 14.3; d.k.lid(M.lead, box(0, L, 0, W), z - 0.1); d.roof(M.lead, q(e, e, z), q(L - e, e, z), q(L - 8, W / 2, r), q(8, W / 2, r)); d.roof(M.lead, q(L - e, W - e, z), q(e, W - e, z), q(8, W / 2, r), q(L - 8, W / 2, r)); d.roof(M.lead, q(e, W - e, z), q(e, e, z), q(8, W / 2, r)); d.roof(M.lead, q(L - e, e, z), q(L - e, W - e, z), q(L - 8, W / 2, r));
  // The railings around its lawn, among the oldest iron ones in the land.
  for (const [a, b] of [[[-498, 516], [-496.6, 497]], [[-496.6, 497], [-499.8, 463.4]], [[-499.8, 463.4], [-535, 465.6]]]) { const f = side(at(...a), at(...b)); d.curb(t, f, 0, f.long, -0.5, 0.45, -0.2, 0.2); d.k.row("paint #23282a", f, 0, f.long, 0.36, 0.07, 0.45, 2.3, -0.035, 0.035); d.curb("paint #23282a", f, 0, f.long, 2, 2.08, -0.05, 0.05); }
}

// ---------- The Old Schools ----------
function schools(d, at) {
  // The east front, with five open arches below and a library above.
  const { p, box } = frame(at(-539.6, 467.6), 93.6), L = 22.4, W = 11.5, m = C.pale, t = C.trim, H = 13.4, all = around(box(0, L, 0, W)), f = all[0], w = (L - 3.4) / 5, mid = (i) => 1.7 + w * (i + 0.5), holes = [];
  for (let i = 0; i < 5; i++) { const c = mid(i), big = i === 2; holes.push({ u0: c - 1.25, u1: c + 1.25, y0: 0, y1: 5, deep: 1.4, arch: true, open: false, fill: (h, e) => d.k.pane("stone #6f675a", f, h.u0, h.u1, h.y0, h.y1, e) }, big ? { u0: c - 1, u1: c + 1, y0: 7, y1: 11.4, deep: 0.4, arch: true, fill: d.sash(f, 4, 7) } : { u0: c - 0.85, u1: c + 0.85, y0: 7, y1: 10.7, deep: 0.4, arch: true, fill: d.sash(f, 4, 6) }); }
  d.k.wall(m, f, 0, L, -1, H - 0.8, 0, holes); for (const h of holes) d.dress(f, h, 0, { m: t, frame: 0.22, sill: h.y0 > 1, key: 0.45 }); d.courses(m, f, 0, L, 0, 5.6, { pitch: 0.62, holes }); d.band(f, 0, L, 5.7, 6.3, 0.25, t, [1, 1]);
  for (const u of [0.7, mid(2) - 1.9, mid(2) + 1.9, L - 0.7]) d.pilaster(f, u, 0.8, 6.3, H - 1.6, { cap: "leaf", m, trim: t, out: 0.22 }); d.cornice(f, 0, L, H, { out: 0.8, h: 1.6, m: t, teeth: 0.7, ends: [1, 1] }); d.balustrade(f, 0, L, H, H + 1.4, { m: t, every: w, gap: 0.42 }); for (const u of [0.4, 6.6, L - 6.6, L - 0.4]) d.urn(...f.plan(u, -0.2), H + 1.4, 1.6, t);
  for (const g of all.slice(1)) { const n = max(2, round(g.long / 4)), hs = Array.from({ length: n }, (_, i) => ({ u0: (g.long * (i + 0.5)) / n - 0.7, u1: (g.long * (i + 0.5)) / n + 0.7, y0: 7, y1: 10.4, deep: 0.35, fill: d.sash(g, 3, 6) })); d.k.wall(m, g, 0, g.long, -1, H, 0, hs); d.cornice(g, 0, g.long, H, { out: 0.4, h: 0.7, m: t, ends: [1, 1] }); d.parapet(g, 0, g.long, H, H + 0.9, { m, cap: t }); }
  const q = (u, v, z) => [...p(u, v), z], z = H + 0.1, r = 16.2; d.k.lid(M.lead, box(0, L, 0, W), z); d.roof(STONE.roof, q(0.5, 1.2, z), q(L - 0.5, 1.2, z), q(L - 5, W / 2, r), q(5, W / 2, r)); d.roof(STONE.roof, q(L - 0.5, W - 0.8, z), q(0.5, W - 0.8, z), q(5, W / 2, r), q(L - 5, W / 2, r)); d.roof(STONE.roof, q(0.5, W - 0.8, z), q(0.5, 1.2, z), q(5, W / 2, r)); d.roof(STONE.roof, q(L - 0.5, 1.2, z), q(L - 0.5, W - 0.8, z), q(L - 5, W / 2, r));
}

// ---------- Bridges ----------
/**
 * A stone bridge over the river, whose water lies as high as its banks on this map. `a` and `b` are the two ends, `arches` the width of each arch, `rise` how high the road is in the middle, and `ramp` how far it reaches onto each bank.
 * `top` is "balustrade" or "wall", `balls` puts stone balls on it, and `spring` is where the arches begin.
 */
const bridge = ({ a, b, arches, width, rise, ramp = 7, pier = 1.6, spring = 0.35, crown = 0.55, top = "wall", balls = false, high = 1, m = C.cream, trim = C.trim, piers = true, extra }) => {
  const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], L = long + ramp * 2, foot = [a[0] - t[0] * ramp, a[1] - t[1] * ramp], end = [b[0] + t[0] * ramp, b[1] + t[1] * ramp], up = (s) => rise * (1 - (1 - min(1, max(0, s / L)) * 2) ** 2) ** 0.8 + 0.12;
  const at = (s) => [foot[0] + t[0] * s, foot[1] + t[1] * s], n = 14, road = { height: 0.2, width: width + 1.2, ends: [spot(foot), spot(end)], along: Array.from({ length: n + 1 }, (_, i) => [...spot(at((L * i) / n)), round(up((L * i) / n) * 100) / 100]) };
  const draw = (d) => {
    const w = width / 2 + 0.35, o = [-t[1], t[0]], q = (s, e) => [at(s)[0] + o[0] * e, at(s)[1] + o[1] * e], sum = arches.reduce((x, y) => x + y, 0) + pier * (arches.length - 1), first = (L - sum) / 2, spans = arches.map((x, i) => { const s = first + arches.slice(0, i).reduce((p, v) => p + v + pier, 0); return [s, s + x]; });
    // The lower edge of the wall: down in the water at a pier, and round over an arch.
    const under = (s) => { for (const [x, y] of spans) if (s > x && s < y) { const c = (x + y) / 2, r = (y - x) / 2, h = max(0.4, up(c) - crown - spring); return spring + h * sqrt(max(0, 1 - ((s - c) / r) ** 2)); } return -0.9; };
    const stops = [...new Set([...Array.from({ length: 41 }, (_, i) => (L * i) / 40), ...spans.flatMap(([x, y]) => Array.from({ length: 25 }, (_, i) => mix(x, y, 0.5 - cos((i / 24) * PI) / 2)))].map((v) => round(v * 1e3) / 1e3))].sort((x, y) => x - y), line = up;
    for (const [f, dir] of [[side(q(0, -w), q(L, -w)), 1], [side(q(L, w), q(0, w)), -1]]) {
      const u = (s) => (dir > 0 ? s : L - s), P = (s, y, e = 0) => f.at(u(s), y, e), quad = (mm, x, y, y0, y1, z0, z1, e = 0, g = e) => { const k = [P(x, y0, e), P(y, y1, e), P(y, z1, g), P(x, z0, g)]; d.k.s.quad(mm, ...(dir > 0 ? k : k.reverse())); };
      for (let i = 0; i + 1 < stops.length; i++) {
        const [x, y] = [stops[i], stops[i + 1]], c = (x + y) / 2, inside = spans.some(([k, l]) => c > k && c < l), lo = (s) => (inside ? max(under(s), spring) : -0.9);
        quad(m, x, y, lo(x), lo(y), line(x), line(y));
        // A ledge at the height of the road.
        quad(trim, x, y, line(x) - 0.22, line(y) - 0.22, line(x) + 0.08, line(y) + 0.08, 0.14); quad(trim, x, y, line(x) + 0.08, line(y) + 0.08, line(x) + 0.08, line(y) + 0.08, 0.14, 0); quad(trim, x, y, line(x) - 0.22, line(y) - 0.22, line(x) - 0.22, line(y) - 0.22, 0, 0.14);
        if (inside) { const a1 = min(line(x) - 0.25, lo(x) + 0.42), a2 = min(line(y) - 0.25, lo(y) + 0.42); quad(trim, x, y, lo(x), lo(y), a1, a2, 0.07); if (dir > 0) { const s0 = f.at(u(x), lo(x), 0), s1 = f.at(u(y), lo(y), 0), z = 2 * w, r0 = f.at(u(x), lo(x), -z), r1 = f.at(u(y), lo(y), -z); d.k.s.quad(C.worn, s1, s0, r0, r1); } }
        if (top === "wall") for (const [e0, e1, face] of [[0, 0, 1], [-0.35, -0.35, -1]]) { const k = [P(x, line(x) + 0.05, e0), P(y, line(y) + 0.05, e0), P(y, line(y) + high, e1), P(x, line(x) + high, e1)]; d.k.s.quad(m, ...(dir * face > 0 ? k : k.reverse())); }
        // The coping, or the rail over the balusters.
        const z = high; for (const [e0, y0, e1, y1] of [[0.08, z, 0.08, z + 0.2], [0.08, z + 0.2, -0.43, z + 0.2], [-0.43, z + 0.2, -0.43, z], [-0.43, z, 0.08, z]]) { const k = [P(x, line(x) + y0, e0), P(y, line(y) + y0, e0), P(y, line(y) + y1, e1), P(x, line(x) + y1, e1)]; d.k.s.quad(trim, ...(dir > 0 ? k : k.reverse())); }
      }
      for (let i = 0; i < spans.length - 1 && piers; i++) { const c = (spans[i][1] + spans[i + 1][0]) / 2, r = pier / 2, e = 1.1, y = 1.7, b0 = P(c - r, -0.9), b1 = P(c + r, -0.9), tip = P(c, -0.9, e), h = (v, z) => [v[0], z, v[2]], tri = (...k) => d.k.s.tri(m, ...(dir > 0 ? k : k.reverse())); d.k.s.quad(m, ...(dir > 0 ? [b0, tip, h(tip, y), h(b0, y)] : [h(b0, y), h(tip, y), tip, b0])); d.k.s.quad(m, ...(dir > 0 ? [tip, b1, h(b1, y), h(tip, y)] : [h(tip, y), h(b1, y), b1, tip])); tri(h(b0, y), h(tip, y), P(c, y + 0.7)); tri(h(tip, y), h(b1, y), P(c, y + 0.7)); }
      const posts = balls ? 7 : 5; for (let i = 0; i < posts; i++) { const s = mix(0.4, L - 0.4, i / (posts - 1)), y = line(s), c = u(s); d.k.block(m, f, c - 0.28, c + 0.28, y - 0.05, y + high + 0.32, -0.48, 0.13); if (balls) d.ball(...f.plan(c, -0.18), y + high + 0.3, 0.36, trim); }
      if (top === "balustrade") { const k = ceil(L / 0.42); for (let i = 0; i < k; i++) { const s = (L * (i + 0.5)) / k, y = line(s), [x, , z] = f.at(u(s), 0, -0.18); d.k.turned(trim, x, -z, [[0.12, y + 0.05], [0.12, y + 0.16], [0.07, y + 0.24], [0.14, y + 0.42], [0.06, y + high - 0.14], [0.11, y + high + 0.01]], 6); } }
    }
    for (let i = 0; i + 1 < stops.length; i++) { const [x, y] = [stops[i], stops[i + 1]], g = (s, e) => { const [k, l] = q(s, e); return [k, line(s) - 0.08, -l]; }; d.k.s.quad(C.path, g(x, -w), g(y, -w), g(y, w), g(x, w)); }
    extra?.(d, { q, L, w, up });
  };
  return { road, draw };
};
/** The wooden bridge of Queens' College. Its long timbers each touch the arch in one place, and shorter ones run from there to the rail like the spokes of a wheel. */
const mathematical = () => {
  const a = [-685.6, 130.7], b = [-672.4, 139.1], ramp = 4.2, long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], o = [-t[1], t[0]], half = long / 2, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], R = 11.2, RISE = 2.35, low = RISE - R, wood = "paint #5d4636", plank = "paint #7a6350";
  const arch = (s) => low + sqrt(max(0, R * R - s * s)), deck = (s) => max(0.12, Math.abs(s) < half ? arch(s) + 0.42 : max(0.12, arch(half) + 0.42 - (Math.abs(s) - half) * 0.32)), S = half + ramp, P = (s, z, e) => [mid[0] + t[0] * s + o[0] * e, z, -(mid[1] + t[1] * s + o[1] * e)], n = 14;
  const road = { height: 0.2, width: 2.6, ends: [spot([mid[0] - t[0] * S, mid[1] - t[1] * S]), spot([mid[0] + t[0] * S, mid[1] + t[1] * S])], along: Array.from({ length: n + 1 }, (_, i) => { const s = mix(-S, S, i / n); return [...spot([mid[0] + t[0] * s, mid[1] + t[1] * s]), round(deck(s) * 100) / 100]; }) };
  const draw = (d) => {
    const top = asin(half / R), K = 7, bar = (x, y, w, h) => d.k.s.bar(wood, x, y, w, h), on = (g, r) => [R * sin(g) + (r - R) * sin(g), low + r * cos(g)], turns = Array.from({ length: K }, (_, i) => mix(-top * 0.86, top * 0.86, i / (K - 1))), gap = turns[1] - turns[0], RAIL = R + 1.75;
    for (const e of [-1.35, 1.35]) {
      for (const [i, g] of turns.entries()) {
        // A pair of posts around each long timber, out from the middle of the circle.
        for (const k of [-0.14, 0.14]) { const [s0, z0] = on(g, R - 0.35), [s1, z1] = on(g, RAIL + 0.12); bar(P(s0, z0, e + k), P(s1, z1, e + k), 0.16, 0.16); }
        const reach = gap * 1.55, l = R * Math.tan(reach), [cs, cz] = on(g, R), dir = [cos(g), -sin(g)], ends = [-1, 1].map((q) => { let k = l * q; const s = cs + dir[0] * k; if (Math.abs(s) > half + 0.3) k = (Math.sign(s) * (half + 0.3) - cs) / dir[0]; return P(cs + dir[0] * k, cz + dir[1] * k, e + (i % 2 ? 0.05 : -0.05)); }); bar(...ends, 0.13, 0.26);
      }
      // The rail follows the posts in straight pieces, down to the banks.
      const line = [[-S, deck(-S) + 1.15], ...turns.map((g) => on(g, RAIL)), [S, deck(S) + 1.15]]; for (let i = 0; i + 1 < line.length; i++) { bar(P(...line[i], e), P(...line[i + 1], e), 0.2, 0.14); const lower = (q) => P(q[0], (q[1] + deck(q[0])) / 2 + 0.1, e); bar(lower(line[i]), lower(line[i + 1]), 0.09, 0.12); }
      for (const g of [-1, 1]) { const s = g * S; bar(P(s, -0.4, e), P(s, deck(s) + 1.35, e), 0.24, 0.24); const h = g * (half + 0.4); bar(P(h, -0.6, e), P(h, deck(h) + 1.3, e), 0.24, 0.24); }
    }
    const N = 44; for (let i = 0; i < N; i++) { const s0 = mix(-S, S, i / N), s1 = mix(-S, S, (i + 0.86) / N), z = (deck(s0) + deck(s1)) / 2; bar(P((s0 + s1) / 2, z - 0.12, -1.25), P((s0 + s1) / 2, z - 0.12, 1.25), (s1 - s0), 0.1); d.k.s.quad(plank, P(s0, deck(s0) - 0.05, -1.25), P(s1, deck(s1) - 0.05, -1.25), P(s1, deck(s1) - 0.05, 1.25), P(s0, deck(s0) - 0.05, 1.25)); }
    for (const g of turns) { const [s, z] = on(g, R + 0.1); bar(P(s, z, -1.7), P(s, z, 1.7), 0.18, 0.2); }
    // Brick piers at the banks.
    for (const g of [-1, 1]) { const c = (s, e) => { const [x, , y] = P(s, 0, e); return [x, -y]; }, r = [c(g * (half - 0.1), -1.8), c(g * (half + 1.3), -1.8), c(g * (half + 1.3), 1.8), c(g * (half - 0.1), 1.8)]; if (g < 0) r.reverse(); for (const f of around(r)) d.k.wall(C.dark, f, 0, f.long, -0.9, deck(half) - 0.35, 0, []); d.k.lid(C.trim, r, deck(half) - 0.34); }
  };
  return { road, draw };
};
/** The covered bridge of St John's College: one pointed arch, with a row of tall open windows on both sides. */
const sighs = () => {
  const a = [-618.8, 821.6], b = [-636.4, 827], long = hypot(b[0] - a[0], b[1] - a[1]), turn = atan2(b[1] - a[1], b[0] - a[0]) / rad, { box } = frame(a, turn), W = 2.1, FLOOR = 3.3, TOP = 6.7, m = C.cream, t = C.trim;
  const road = { height: 0.2, width: 3, ends: [spot(a), spot(b)], along: [[...spot(a), FLOOR], [...spot(b), FLOOR]] };
  const draw = (d) => {
    const f = side(...box(0, long, -W, W).slice(0, 2)), g = side(...box(0, long, -W, W).slice(2, 4)), n = 5, w = (long - 2.4) / n, r = long / 2 - 1.1, rise = 2.5, intrados = (u) => { const s = Math.min(1, Math.abs(u - long / 2) / r); return s >= 1 ? -0.9 : 0.2 + rise * (1 - s ** 2.6) ** 0.5 + 0.22 * (1 - s); };
    for (const q of [f, g]) {
      const N = 48; for (let i = 0; i < N; i++) { const x = (long * i) / N, y = (long * (i + 1)) / N, lo = (u) => intrados(u), z = FLOOR - 0.1; d.k.s.quad(m, q.at(x, lo(x), 0), q.at(y, lo(y), 0), q.at(y, z, 0), q.at(x, z, 0)); if (lo(x) > 0 || lo(y) > 0) { d.k.s.quad(t, q.at(x, max(0, lo(x)), 0.12), q.at(y, max(0, lo(y)), 0.12), q.at(y, max(0, lo(y)) + 0.3, 0.12), q.at(x, max(0, lo(x)) + 0.3, 0.12)); if (q === f) d.k.s.quad(C.worn, q.at(y, lo(y), 0), q.at(x, lo(x), 0), q.at(x, lo(x), -2 * W), q.at(y, lo(y), -2 * W)); } }
      const holes = Array.from({ length: n }, (_, i) => { const c = 1.2 + w * (i + 0.5); return { u0: c - w * 0.36, u1: c + w * 0.36, y0: FLOOR + 0.85, y1: FLOOR + 2.95, deep: 0.35, arch: true, rise: w * 0.3, open: true }; });
      d.k.wall(m, q, 0, long, FLOOR - 0.1, TOP - 0.4, 0, holes);
      // Stone bars in the windows. They have no glass.
      for (const h of holes) { const c = (h.u0 + h.u1) / 2; for (const u of [mix(h.u0, h.u1, 1 / 3), mix(h.u0, h.u1, 2 / 3)]) d.k.block(t, q, u - 0.05, u + 0.05, h.y0, h.y1 - 0.12, -0.25, -0.1); d.k.block(t, q, h.u0, h.u1, h.y0 + 1.2, h.y0 + 1.3, -0.25, -0.1); d.k.hoop(t, q, [c, h.y1 - 0.62], [[0.3, -0.25], [0.3, -0.1], [0.2, -0.1], [0.2, -0.25]], 12); for (const e of [-1, 1]) d.k.block(t, q, c + e * (w * 0.36 + 0.08) - 0.06, c + e * (w * 0.36 + 0.08) + 0.06, h.y0, h.y1 - 0.5, 0, 0.1); }
      d.band(q, 0, long, FLOOR - 0.15, FLOOR + 0.12, 0.16, t); d.band(q, 0, long, FLOOR + 0.55, FLOOR + 0.72, 0.1, t); d.band(q, 0, long, TOP - 0.55, TOP - 0.3, 0.18, t);
      d.battlements(q, 0, long, TOP - 0.4, { m, cap: t, low: 0.35, h: 0.5, w: 0.8, gap: 0.55 });
      for (let i = 0; i <= n; i++) { const u = 1.2 + w * i; d.k.block(m, q, u - 0.28, u + 0.28, max(-0.9, intrados(u)), TOP - 0.3, 0, 0.42); pinnacle(d, q.plan(u, 0.2), 0.24, TOP - 0.35, 2, t); }
      for (const u of [0.1, long - 0.1]) d.k.block(m, q, u - 1.05, u + 1.05, -0.9, FLOOR - 0.3, 0, 0.45);
    }
    for (const u of [0, long]) { const q = u ? side(box(0, long, -W, W)[1], box(0, long, -W, W)[2]) : side(box(0, long, -W, W)[3], box(0, long, -W, W)[0]); d.k.wall(m, q, 0, q.long, FLOOR, TOP, 0, [{ u0: 0.7, u1: q.long - 0.7, y0: FLOOR, y1: FLOOR + 2.7, deep: 0.3, arch: true, open: true }]); }
    d.k.lid(C.path, box(0, long, -W, W), FLOOR - 0.08); d.k.lid(M.lead, box(0, long, -W, W), TOP - 0.35);
  };
  return { road, draw };
};

const NOTE = "Sizes and heights are from the laser scan of 2023. How the front is divided, statues and carving are estimated.", OVER = "Its place is from OpenStreetMap, and its size from the laser scan of 2023. The map draws the river as high as its banks, so the arch starts at the water. The shape of the arches, the railing and carving are estimated.";
const over = (id, name, make, notes = OVER) => { const { road, draw } = make, ends = road.ends.map(([lat, lon]) => [(lon - CENTER[1]) * EAST, (lat - CENTER[0]) * METERS]); return { building: id, name, road, step: [0, 0], open: true, notes, also: [[...ends, [ends[1][0] + 0.1, ends[1][1] + 0.1]]], draw }; };
const plain = { ...STONE, kind: "plain", wall: C.cream };
await run({
  fitzwilliam: { building: "w5649709", name: "Fitzwilliam Museum", step: [2, -1.5], notes: NOTE, parts: [[plain, [[[-366.6, -114.6], [-347.1, -134.6], [-345.1, -136.9], [-336.2, -129.2], [-332.2, -124.7], [-310.1, -152.4], [-308.3, -154.4], [-313.1, -158.5], [-318.2, -165], [-342, -185.7], [-337.8, -191.9], [-344.6, -185.7], [-356.4, -195.9], [-366.3, -184.5], [-364.3, -182.8], [-371.2, -174.8], [-368.3, -172.3], [-377, -162.3], [-373.7, -159.4], [-377.2, -155.4], [-361.3, -142.6], [-363.8, -139.8], [-358.4, -135.2], [-372.7, -118.8]].reverse()]]], draw: fitzwilliam },
  senate: { building: "w5094870", name: "Senate House", step: [1.3, 3.3], notes: NOTE, draw: senate },
  schools: { building: "w135762297", name: "The Old Schools", step: [1.5, 2], notes: NOTE, parts: [[{ ...STONE, kind: "tudor" }, ["w135762296"]]], also: ["w135762298"], draw: schools },
  mathematical: over("w148215555", "Mathematical Bridge", mathematical()),
  sighs: over("w172186487", "Bridge of Sighs", sighs()),
  clare: over("w25757308", "Clare Bridge", bridge({ a: [-736.9, 446.7], b: [-759.2, 444.4], arches: [5.6, 6.2, 5.6], width: 3.4, rise: 3, top: "balustrade", balls: true })),
  trinity: over("w166155996", "Trinity Bridge", bridge({ a: [-770.9, 631.4], b: [-750.6, 629.6], arches: [5.8, 6.6, 5.8], width: 4.4, rise: 2.9, spring: 0.25 })),
  kitchen: over("w26201064", "Wren Bridge", bridge({ a: [-629.3, 782.6], b: [-647, 787.4], arches: [4.6, 5.4, 4.6], width: 3.8, rise: 2.9, ramp: 5, top: "balustrade", balls: false })),
  kings: over("w12727892", "King's College Bridge", bridge({ a: [-728.5, 312.3], b: [-754.4, 308.2], arches: [16.5], width: 3.8, rise: 3.1, spring: 0.2, crown: 0.5 })),
});
