// Trasa W-Z in Warsaw, drawn in code and put on the map: both portals of the tunnel under Castle Square, the inside of the tunnel, the stairs from Mariensztat, and the viaduct beside the Copper-Roof Palace.
// Lines, stairs, tracks and lamps come from OpenStreetMap, heights from GUGiK's open ground and surface models.
// Run with: node site/scripts/art/warsaw-wz.mjs [names], after warsaw-wz-ground.mjs, which cuts the ground open where these walls stand.
import { model, putOnMap, viewedWith } from "./map-kit.mjs";
import { along, BORES, COUNTS, EAST, FLIGHTS, NORTHWALL, ROAD, SOUTHWALL, TOP, TOPCOUNTS, TUNNEL, WEST } from "./warsaw-wz-line.mjs";

const { PI, cos, sin, hypot, max, min, round, ceil, abs, floor } = Math;
/** The ground with the cuts in it, in meters above the sea. */
const ground = viewedWith("W-Z Route");
const STONE = "stone #b9b39f", SLABS = ["stone #d3cbb0", "stone #cbc4aa", "stone #d8d1b9"], SEAM = "stone #a19c89", CAP = "stone #c2bcab", OLD = "ashlar #8d8778", OLDCAP = "stone #a39d8d", BRICK = "brick #8a5442", STEP = "stone #a9a498", BASALT = "ashlar #9c968a", CONCRETE = "concrete #bdbbb5", ASPHALT = "concrete #55565a", PAVING = "stone #a8a49c", KERB = "stone #bfbbb2", COBBLE = "stone #7f7c77", HEDGE = "plain #42592f", LINE = "paint #e8e7e2", RAIL = "metal #8f9092", TRACK = "concrete #6a675f", POST = "metal #343c4a", WHITE = "paint #d5d7d8", BLACK = "metal #2b2d2f", TILE = "stone #cfcbbd", VAULT = "concrete #a9a69c", RIB = "concrete #4f4e4c", GLASS = "glass #a9bcc2", LAMP = "lamp #ffd9a0", ORANGE = "lamp #ffb765";
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const read = (list, v) => { for (let i = 1; i < list.length; i++) if (v <= list[i][0]) { const [a, b] = [list[i - 1], list[i]]; return a[1] + ((b[1] - a[1]) * max(0, v - a[0])) / (b[0] - a[0]); } return list.at(-1)[1]; };
/** One straight side with its open side on the right, going from a to b: `at(u, h, d)` is u meters along, h above the sea and d meters out. */
const side = (m, a, b) => { const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out = [t[1], -t[0]]; return { a, b, long, t, out, at: (u, h, d = 0) => m.p(a[0] + t[0] * u + out[0] * d, a[1] + t[1] * u + out[1] * d, h) }; };
const chain = (m, line) => line.slice(1).map((b, i) => side(m, line[i], b));

function kit(spot, light) {
  const m = model(spot), { s, k } = m;
  m.p = (x, y, h) => [x, h - LOW - m.foot, -y];
  /** A long block between two spots of a side, whose ends may differ in height. */
  m.beam = (name, f, u0, u1, [a0, b0], [a1, b1], d0, d1) => {
    s.quad(name, f.at(u0, a0, d1), f.at(u1, b0, d1), f.at(u1, b1, d1), f.at(u0, a1, d1));
    s.quad(name, f.at(u1, b0, d0), f.at(u0, a0, d0), f.at(u0, a1, d0), f.at(u1, b1, d0));
    s.quad(name, f.at(u0, a1, d1), f.at(u1, b1, d1), f.at(u1, b1, d0), f.at(u0, a1, d0));
    s.quad(name, f.at(u0, a0, d0), f.at(u1, b0, d0), f.at(u1, b0, d1), f.at(u0, a0, d1));
    s.quad(name, f.at(u1, b0, d1), f.at(u1, b0, d0), f.at(u1, b1, d0), f.at(u1, b1, d1));
    s.quad(name, f.at(u0, a0, d0), f.at(u0, a0, d1), f.at(u0, a1, d1), f.at(u0, a1, d0));
  };
  /** Stone balusters between square piers, under a rail. */
  m.balustrade = (f, [h0, h1], { d = 0, wide = 0.42, tall = 1.05, piers = 4.6, from = 0, to = f.long, name = CAP } = {}) => {
    const h = (u) => h0 + ((h1 - h0) * u) / f.long, x = (u) => [h(u), h(u)], lo = d - wide / 2, hi = d + wide / 2;
    const n = max(1, round((to - from) / piers)), step = (to - from) / n;
    m.beam(name, f, from, to, [h(from) - 0.05, h(to) - 0.05], [h(from) + 0.16, h(to) + 0.16], lo, hi);
    m.beam(name, f, from, to, [h(from) + tall - 0.18, h(to) + tall - 0.18], [h(from) + tall, h(to) + tall], lo - 0.03, hi + 0.03);
    if (light) { m.beam(name, f, from, to, [h(from) + 0.16, h(to) + 0.16], [h(from) + tall - 0.18, h(to) + tall - 0.18], d - 0.07, d + 0.07); return; }
    for (let i = 0; i <= n; i++) { const c = from + i * step, a = max(from, c - 0.29), b = min(to, c + 0.29); m.beam(name, f, a, b, [min(h(a), h(b)) - 0.05, min(h(a), h(b)) - 0.05], [max(h(a), h(b)) + tall + 0.03, max(h(a), h(b)) + tall + 0.03], lo - 0.05, hi + 0.05); }
    for (let i = 0; i < n; i++) {
      const a = from + i * step + 0.29, b = from + (i + 1) * step - 0.29, count = max(1, round((b - a) / 0.3));
      for (let j = 0; j < count; j++) {
        const u = a + ((b - a) * (j + 0.5)) / count, base = h(u) + 0.14, top = h(u) + tall - 0.16, g = top - base;
        s.skin(name, [[0.085, 0], [0.105, 0.3], [0.05, 0.72], [0.085, 1]].map(([r, v]) => Array.from({ length: 6 }, (_, q) => { const w = (q / 6) * 2 * PI; return f.at(u - r * cos(w), base + g * v, d + r * sin(w)); })).map((r) => [...r].reverse()), { cap: false });
      }
    }
  };
  /** A plain railing of upright bars. */
  m.railing = (f, [h0, h1], { d = 0, tall = 1.1, name = WHITE, gap = 0.16, thick = 0.022 } = {}) => {
    if (light) return;
    const h = (u) => h0 + ((h1 - h0) * u) / f.long;
    for (const v of [0.12, tall]) s.bar(name, f.at(0, h0 + v, d), f.at(f.long, h1 + v, d), 0.055);
    const n = max(1, round(f.long / gap)), each = max(1, round(2 / gap));
    for (let i = 0; i <= n; i++) { const u = (f.long * i) / n; s.bar(name, f.at(u, h(u), d), f.at(u, h(u) + tall, d), i % each && i !== n ? thick : 0.07); }
  };
  /** A wall in front of a cut, from below its foot to a little above the ground behind it. */
  m.retain = (line, { name = OLD, cap = OLDCAP, thick = 0.4, lip = 0.25, top, on } = {}) => {
    for (const f of chain(m, line)) {
      const n = light ? max(1, round(f.long / 14)) : max(1, round(f.long / 4)), xy = (u, d) => [f.a[0] + f.t[0] * u + f.out[0] * d, f.a[1] + f.t[1] * u + f.out[1] * d];
      const high = (u) => top?.(...xy(u, 0)) ?? max(ground(...xy(u, -0.4)), ground(...xy(u, -1.4))) + lip, low = (u) => min(ground(...xy(u, 0.6)), ground(...xy(u, 1.6))) - 0.7;
      for (let i = 0; i < n; i++) {
        const u = (f.long * i) / n, v = (f.long * (i + 1)) / n, e = min(0.3, (v - u) / 9), a = high(u + e), b = high(v - e), piece = { ...f, a: xy(u, 0), long: v - u, at: (w, h, d) => f.at(u + w, h, d) };
        m.beam(name, f, u, v, [low(u + e), low(v - e)], [a - 0.18, b - 0.18], -0.05, thick);
        m.beam(cap, f, u, v, [a - 0.18, b - 0.18], [a, b], -0.15, thick + 0.08);
        on?.(piece, [a, b]);
      }
    }
  };
  /** A strip along a middle line, from `d0` to `d1` meters left of it. */
  m.ribbon = (name, line, d0, d1, lift, thick = 0) => {
    const at = line.map((p, i) => { const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return [d0, d1].map((d) => (h) => m.p(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + h)); });
    for (let i = 0; i + 1 < at.length; i++) {
      const [[r, l], [r1, l1]] = [at[i], at[i + 1]];
      s.quad(name, r(lift), r1(lift), l1(lift), l(lift));
      if (thick) { s.quad(name, r(lift - thick), r1(lift - thick), r1(lift), r(lift)); s.quad(name, l1(lift - thick), l(lift - thick), l(lift), l1(lift)); s.quad(name, l(lift - thick), l1(lift - thick), r1(lift - thick), r(lift - thick)); }
    }
  };
  /** Paving laid on the drawn ground between two lines that run the same way. `kerb` raises its edges. */
  m.pave = (name, left, right, lift, { across = 4, step = 3, kerb = 0, level = false } = {}) => {
    const walk = (l) => { const at = [0]; for (let i = 1; i < l.length; i++) at.push(at[i - 1] + hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return [at.at(-1), (t) => { const v = t * at.at(-1); let i = 1; while (i < l.length - 1 && at[i] < v) i++; return mix(l[i - 1], l[i], (v - at[i - 1]) / (at[i] - at[i - 1] || 1)); }]; };
    const [a, on] = walk(left), [b, by] = walk(right), n = max(1, ceil(max(a, b) / (light ? 12 : step))), w = light ? min(across, 2) : across, up = light ? lift + 0.1 : lift;
    const rows = Array.from({ length: n + 1 }, (_, i) => { const [p, q] = [on(i / n), by(i / n)]; return Array.from({ length: w + 1 }, (_, j) => { const [x, y] = mix(p, q, j / w); return [x, y, (level ? roadUp(x) + 0.04 : ground(x, y)) + up]; }); });
    for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) s.quad(name, m.p(...rows[i][j + 1]), m.p(...rows[i + 1][j + 1]), m.p(...rows[i + 1][j]), m.p(...rows[i][j]));
    if (kerb && !light) for (const j of [0, w]) for (let i = 0; i < n; i++) { const [p, q] = [rows[i][j], rows[i + 1][j]], r = [m.p(p[0], p[1], p[2] - kerb), m.p(q[0], q[1], q[2] - kerb), m.p(...q), m.p(...p)]; s.quad(KERB, ...r); s.quad(KERB, ...[...r].reverse()); }
  };
  /** A flight of steps between two edges, each a pair of spots with one height. */
  m.steps = (name, [a, b, h0], [c, d, h1], n) => {
    if (light || !n) { s.quad(name, m.p(...a, h0 + 0.05), m.p(...c, h1 + 0.05), m.p(...d, h1 + 0.05), m.p(...b, h0 + 0.05)); s.quad(name, m.p(...b, h0 + 0.05), m.p(...d, h1 + 0.05), m.p(...c, h1 + 0.05), m.p(...a, h0 + 0.05)); return; }
    for (let i = 0; i < n; i++) {
      const [u, v, w, z] = [mix(a, c, i / n), mix(b, d, i / n), mix(a, c, (i + 1) / n), mix(b, d, (i + 1) / n)], y = h0 + ((h1 - h0) * (i + (h1 < h0 ? 0 : 1))) / n + 0.04, x = y - abs(h1 - h0) / n, [e, g] = h1 < h0 ? [w, z] : [u, v];
      for (const q of [[m.p(...u, y), m.p(...w, y), m.p(...z, y), m.p(...v, y)], [m.p(...e, x), m.p(...g, x), m.p(...g, y), m.p(...e, y)]]) { s.quad(name, ...q); s.quad(name, ...[...q].reverse()); }
    }
  };
  /** A tall street lamp: its foot, and the spots under its lights. */
  m.lamp = ([x, y], heads, tall = 9.6) => {
    if (light) return;
    const h = ground(x, y);
    s.skin(POST, [[0.14, 0], [0.14, 1.2], [0.09, 1.3], [0.065, tall]].map(([r, v]) => Array.from({ length: 8 }, (_, i) => m.p(x + r * cos((i / 4) * PI), y + r * sin((i / 4) * PI), h + v))));
    for (const [a, b] of heads) { const l = hypot(a, b), q = [x + a, y + b], e = [x + a + (a / l) * 0.75, y + b + (b / l) * 0.75]; s.bar(POST, m.p(x, y, h + tall - 0.1), m.p(...q, h + tall + 0.35), 0.06); s.bar(POST, m.p(...q, h + tall + 0.4), m.p(...e, h + tall + 0.45), 0.26, 0.12); s.bar(LAMP, m.p(...mix(q, e, 0.12), h + tall + 0.32), m.p(...mix(q, e, 0.9), h + tall + 0.36), 0.2, 0.05); }
  };
  return m;
}
const LOW = 73;

// ---------------------------------------------------------------- the tunnel
const ARCH = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [cos(a), TUNNEL.spring + (TUNNEL.top - TUNNEL.spring) * sin(a)]; });
const TRACKS = [[[11.7, 722.5], [47.8, 728.4], [78.7, 732.9], [101, 735.8], [138.4, 740], [173.2, 743.3], [205, 745.9]], [[11.1, 726], [47, 731.8], [78.1, 736.3], [101, 739.3], [137.7, 743.4], [173, 746.7], [204.7, 749.4]]];
const TRACKS_EAST = [[[205, 745.9], [246.1, 748.8], [294.7, 752.1], [311.8, 754.2], [325.1, 756.6], [338.7, 759.8], [360.3, 767.3], [383.4, 777.4], [401.6, 787.5], [417.9, 798.4], [435, 810.2], [534.1, 879.9], [539.2, 883.5]], [[204.7, 749.4], [245.9, 752.5], [293.8, 756.1], [312, 758.4], [327.2, 761], [337.4, 763.4], [359.2, 770.6], [381.8, 780.6], [399.8, 790.5], [416, 801.1], [432.9, 813.1], [532.1, 882.6], [537.2, 886.2]]];
const TRACKS_WEST = [[[-97, 704], [11.7, 722.5]], [[-97, 707], [11.1, 726]]];
const roadUp = (x) => read(ROAD.map(([a, , h]) => [a, h]), x);
/** Rails for one stretch, from x0 to x1, on the drawn ground or on the road's own height. */
function rails(m, tracks, x0, x1, own) {
  for (const t of tracks) {
    const line = [x0, ...t.map((p) => p[0]).filter((x) => x > x0 && x < x1), x1], xs = [];
    for (let i = 0; i + 1 < line.length; i++) { const n = ceil((line[i + 1] - line[i]) / (own ? 12 : 3)); for (let j = 0; j < n; j++) xs.push(line[i] + ((line[i + 1] - line[i]) * j) / n); }
    const pts = [...xs, x1].map((x) => { const y = along(t, x); return [x, y, roadUp(x) + (own ? 0 : 0.03)]; });
    for (const d of [-0.72, 0.72]) m.ribbon(RAIL, pts, d - 0.05, d + 0.05, 0.1);
  }
}
/** The inside of the tunnel between two shares of its length. Where the other half takes over, it goes on for 20 cm, so nothing shines through the joint. */
function bore(m, light, t0, t1) {
  const { s } = m, len = (l) => { const at = [0]; for (let i = 1; i < l.length; i++) at.push(at[i - 1] + hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return at; };
  const on = (l) => { const at = len(l); return (t) => { const v = t * at.at(-1); let i = 1; while (i < l.length - 1 && at[i] < v) i++; return mix(l[i - 1], l[i], (v - at[i - 1]) / (at[i] - at[i - 1])); }; };
  const south = on(SOUTHWALL), north = on(NORTHWALL), n = light ? 6 : 24, curve = ARCH(light ? 6 : 20), end = t1 < 1 ? t1 + 0.001 : t1, T = (i) => t0 + ((end - t0) * i) / n;
  const cross = (t, [c, h], r = 1) => { const [a, b] = [south(t), north(t)], p = mix(a, b, (1 + c * r) / 2); return m.p(...p, roadUp((a[0] + b[0]) / 2) + (r === 1 ? h : h - 0.3)); };
  const skin = (name, a, b, r, ring) => { for (let j = 0; j + 1 < ring.length; j++) s.quad(name, cross(b, ring[j], r), cross(a, ring[j], r), cross(a, ring[j + 1], r), cross(b, ring[j + 1], r)); };
  const low = [[-1, -0.1], [-1, TUNNEL.spring]], up = [[1, TUNNEL.spring], [1, -0.1]];
  for (let i = 0; i < n; i++) { const [a, b] = [T(i), T(i + 1)]; for (const r of [low, up]) skin(TILE, a, b, 1, r); skin(VAULT, a, b, 1, curve); }
  const long = 193, road = [], count = light ? 3 : 24;
  for (let i = 0; i <= count; i++) { const t = T((i * n) / count), p = mix(south(t), north(t), 0.5); road.push([...p, roadUp(p[0])]); }
  for (const [name, a, b] of [[ASPHALT, -7.4, -3.4], [TRACK, -3.4, 3.4], [ASPHALT, 3.4, 7.4]]) m.ribbon(name, road, a, b, 0.06);
  if (light) return;
  for (const d of [-7.7, 6.9]) m.ribbon(KERB, road, d, d + 0.8, 0.24, 0.25);
  // Dark ribs across the vault, a dark band above the tiles, and two rows of lamps.
  for (let v = ceil(t0 * 16) / 16; v <= t1 + 1e-6; v += 1 / 16) { const a = min(1, max(0, v - 0.0015)), b = min(1, max(0, v + 0.0015)); if (v > 0.02 && v < 0.98) skin(RIB, a, b, 0.985, [[-1, 0.2], ...curve, [1, 0.2]].map(([c, h]) => [c, h + 0.3 - 0.05])); }
  for (let i = 0; i < 46 * (t1 - t0); i++) for (const c of [-0.62, 0.62]) {
    const v = t0 + (i + 0.5) / 46, h = TUNNEL.spring + (TUNNEL.top - TUNNEL.spring) * Math.sqrt(1 - c * c) - 0.1, a = cross(v - 0.6 / long, [c, h]), b = cross(v + 0.6 / long, [c, h]);
    s.bar(ORANGE, a, b, 0.24, 0.1);
  }
  for (const d of [-3.6, 3.6]) m.ribbon(LINE, road, d - 0.07, d + 0.07, 0.09);
}
/** A stone front with the arch in it. The arch lies between two distances along the side. */
function front(m, light, f, [u0, u1], base, top, foot) {
  const { s, k } = m, c = (u0 + u1) / 2, r = (u1 - u0) / 2, curve = ARCH(light ? 8 : 28).map(([x, h]) => [c + r * x, base + h]), y = (h) => h - LOW - m.foot, g = { at: (u, v, d) => f.at(u, v + LOW + m.foot, d) };
  k.slab(SEAM, g, [[0, y(foot)], [u0, y(foot)], ...curve.map(([u, h]) => [u, y(h)]), [u1, y(foot)], [f.long, y(foot)], [f.long, y(top)], [0, y(top)]], 0, 0.3);
  const rim = (e) => ARCH(28).map(([x, h]) => { const a = (h - TUNNEL.spring) / (TUNNEL.top - TUNNEL.spring); return [c + (r + e) * x, base + TUNNEL.spring + (TUNNEL.top - TUNNEL.spring + e) * a]; });
  if (light) return;
  // The thin ring of wedge stones around the arch.
  const [a, b] = [rim(0), rim(0.55)];
  for (let i = 0; i < 28; i++) { const q = (e) => (d) => f.at(e[0], e[1], d), [p0, p1, p2, p3] = [a[i], b[i], b[i + 1], a[i + 1]].map(q), name = SLABS[i % 2 ? 1 : 2]; s.quad(name, p0(0.4), p3(0.4), p2(0.4), p1(0.4)); s.quad(name, p1(0.4), p2(0.4), p2(0.3), p1(0.3)); s.quad(name, p0(0), p3(0), p3(0.4), p0(0.4)); }
  // Pale slabs with narrow darker stones between them, half a step over in every other row.
  const open = (u, h) => { const x = abs(u - c); if (x > r + 0.6 || h < base - 1) return x < r + 0.6; if (h < base + TUNNEL.spring) return true; return hypot(x / (r + 0.55), (h - base - TUNNEL.spring) / (TUNNEL.top - TUNNEL.spring + 0.55)) < 1; };
  let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let j = 0, h = foot; h < top - 0.25; j++, h += 0.56) for (let u = (j % 2) * -0.62; u < f.long; u += 1.24) {
    const [p, q, v] = [max(0.02, u + 0.03), min(f.long - 0.02, u + 0.92), min(top - 0.02, h + 0.53)], name = SLABS[floor(chance() * 3)];
    if (q - p < 0.15 || [p, (p + q) / 2, q].some((x) => open(x, h) || open(x, v))) continue;
    s.quad(name, f.at(p, h, 0.325), f.at(q, h, 0.325), f.at(q, v, 0.325), f.at(p, v, 0.325));
  }
}
/** The round sign with the greatest height, over the arch. */
function sign(m, f, u, h, d) {
  const disc = (R, name, e) => { for (let i = 0; i < 20; i++) { const [a, b] = [i, i + 1].map((j) => (j / 20) * 2 * PI); m.s.tri(name, f.at(u, h, e), f.at(u + R * cos(a), h + R * sin(a), e), f.at(u + R * cos(b), h + R * sin(b), e)); } };
  disc(0.45, "paint #c2282d", d); disc(0.34, "paint #f0efe9", d + 0.02);
  // 3,4 m
  for (const [x0, y0, x1, y1] of [[-0.2, 0.12, -0.06, 0.12], [-0.06, 0.12, -0.06, -0.12], [-0.2, 0, -0.06, 0], [-0.2, -0.12, -0.06, -0.12], [0, -0.1, -0.01, -0.15], [0.05, 0.12, 0.05, -0.01], [0.05, -0.01, 0.2, -0.01], [0.16, 0.08, 0.16, -0.12]]) m.s.bar("paint #1c1c1c", f.at(u + x0, h + y0, d + 0.03), f.at(u + x1, h + y1, d + 0.03), 0.035);
}
/** A line beside the middle of the road, `d` meters to its left, from x0 to x1. */
const beside = (d, x0, x1) => { const xs = [x0, ...ROAD.map((p) => p[0]).filter((x) => x > x0 && x < x1), x1], pts = xs.map((x) => [x, along(ROAD, x)]); return pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d]; }); };
/** The road on the ground: the strip with the tracks, lanes on both sides, and lines between them. */
function street(m, light, x0, x1, [right, left]) {
  const strip = (name, a, b, lift, o) => m.pave(name, beside(b, x0, x1), beside(a, x0, x1), lift, { ...o, level: true });
  strip(TRACK, -3.4, 3.4, 0.07, { across: 2 }); strip(ASPHALT, right, -3.4, 0.07, { across: 2 }); strip(ASPHALT, 3.4, left, 0.07, { across: 2 });
  if (!light) for (const d of [-3.5, 3.5]) strip(LINE, d - 0.07, d + 0.07, 0.1, { across: 1 });
}
/** Wires over the tracks, held from the lamp posts. */
function wires(m, tracks, x0, x1, posts) {
  for (const t of tracks) { const xs = []; for (let x = x0; x < x1; x += 14) xs.push(x); xs.push(x1); for (let i = 0; i + 1 < xs.length; i++) { const at = (x) => { const y = along(t, x); return m.p(x, y, ground(x, y) + (x > 11 && x < 206.5 ? 0 : 5.6)); }; m.s.bar(BLACK, at(xs[i]), at(xs[i + 1]), 0.025); } }
  for (const [x, y] of posts) for (const t of tracks) { const v = along(t, x); m.s.bar(BLACK, m.p(x, y, ground(x, y) + 7), m.p(x, v, roadUp(x) + 5.75), 0.02); }
}

// ---------------------------------------------------------------- the west portal
function west(light) {
  const m = kit([-2, 716], light), f = side(m, [9.2, 736.4], [14.3, 707.6]), u = (y) => (736.4 - y) / (736.4 - 707.6) * f.long;
  front(m, light, f, [u(731.8), u(716.9)], ROAD[WEST][2], 106.75, 98.6);
  m.beam(CAP, f, -0.2, f.long + 0.2, [106.75, 106.75], [107.02, 107.02], -0.35, 0.5);
  m.balustrade(f, [107.02, 107.02], { d: 0.1, from: 0.2, to: f.long - 0.2 });
  // The banks beside the road are held by walls that grow lower away from the portal.
  m.retain([[-22.8, 755.7], [9.2, 736.4]], { on: (g, h) => m.balustrade(g, h, { d: 0.15, piers: 4 }) });
  m.retain([[14.3, 707.6], [-21.2, 653.3]], { on: (g, h) => m.railing(g, h, { d: 0.15, name: BLACK }) });
  m.retain([[-121.1, 719.5], [-107.4, 716.1], [-96.9, 716], [-85.3, 718.6], [-76.7, 722.7], [-69.8, 727.7], [-62.2, 736.1], [-55.7, 747.7]], { on: (g, h) => m.railing(g, h, { d: 0.15, name: BLACK }) });
  bore(m, light, 0, 0.5);
  street(m, light, -97, 10.8, [-7.8, 7.8]);
  for (const [a, b] of [[-8.7, -7.8], [7.8, 8.7]]) m.pave(PAVING, beside(b, -97, -24), beside(a, -97, -24), 0.18, { across: 1, kerb: 0.2 });
  // Beside the portal the road is wider, for cars that break down.
  m.pave(ASPHALT, [[-24, 726.4], [-17, 730.2], [-4, 732.6], [9.7, 734]], beside(7.8, -24, 10.6), 0.07, { across: 1, level: true }); m.pave(ASPHALT, beside(-7.8, -24, 13), [[-24, 710.4], [-15, 709.6], [-6, 711.2], [13.4, 712.6]], 0.07, { across: 1, level: true });
  if (light) return m;
  sign(m, f, f.long / 2 + 0.4, ROAD[WEST][2] + TUNNEL.top + 0.5, 0.42);
  rails(m, TRACKS_WEST, -97, 9, false); rails(m, TRACKS, 9, 108, true);
  const posts = [[-10.5, 730.8], [-5.7, 710.1], [-43.5, 721.1], [-39.7, 707.3]];
  for (const [x, y] of posts) { const v = y > along(ROAD, x) ? -1 : 1; m.lamp([x, y], [[-0.3 * v, 2.2 * v]]); }
  wires(m, TRACKS_WEST, -97, 10.5, posts);
  return m;
}

// ---------------------------------------------------------------- the east portal and the stairs
const EDGE = [[721.3, 207.95], [735, 205.9], [755.3, 204.3], [793, 201.7]];
/** Where the top of the wall steps down toward the Castle: north and height. */
const RIM = [[721.3, 105.25], [766, 105.2], [769.4, 104.3], [777, 104.25], [781, 103.1], [789, 103], [793, 102]];
function east(light) {
  const m = kit([215, 748], light), { s } = m, E = ROAD[EAST][2], at = (y) => [read(EDGE, y), y];
  const mid = side(m, at(735), at(755.3)), u = (y) => ((y - 735) / 20.3) * mid.long;
  front(m, light, mid, [u(740.2), u(755.25)], E, 105.05, 93.2);
  // The same stone goes on behind the stairs and toward the Castle.
  const plain = (a, b, top) => { const f = side(m, at(a), at(b)), n = light ? 1 : ceil((b - a) / 2); for (let i = 0; i < n; i++) { const [v, w] = [i / n, (i + 1) / n].map((t) => t * f.long), h = (q) => read(top, a + ((b - a) * q) / f.long); m.beam(light ? STONE : SEAM, f, v, w, [93, 93], [h(v) - 0.2, h(w) - 0.2], 0, 0.3); }
    if (light) return;
    let seed = 11; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let j = 0, h = 93.2; h < 105; j++, h += 0.56) for (let q = (j % 2) * -0.62; q < f.long; q += 1.24) { const [p, r] = [max(0.02, q + 0.03), min(f.long - 0.02, q + 0.92)], y = a + ((b - a) * r) / f.long; if (r - p < 0.15 || h + 0.53 > read(top, y) - 0.2) continue; s.quad(SLABS[floor(chance() * 3)], f.at(p, h, 0.325), f.at(r, h, 0.325), f.at(r, h + 0.53, 0.325), f.at(p, h + 0.53, 0.325)); } };
  plain(722.9, 735, RIM); plain(755.3, 793, RIM);
  const stops = [722.9, 735, 755.3, 766, 769.4, 777, 781, 789, 793];
  for (let i = 0; i + 1 < stops.length; i++) { const [a, b] = [stops[i], stops[i + 1]], f = side(m, at(a), at(b)), h = [read(RIM, a), read(RIM, b)]; m.beam(CAP, f, 0, f.long, h.map((v) => v - 0.2), h.map((v) => v + 0.05), -0.4, 0.5); m.balustrade(f, h.map((v) => v + 0.05), { d: 0.05, from: 0.1, to: f.long - 0.1 }); }
  bore(m, light, 0.5, 1);
  // The road and the open space in front of the tunnel, with the streets that join it on both sides.
  street(m, light, 205.4, 377, [-7.7, 7.9]);
  m.pave(ASPHALT, [[204.9, 755.8], [212.5, 758.1], [226.2, 760.7], [240.6, 767.1], [246, 763]], beside(7.9, 205, 246), 0.07, { across: 2 });
  m.pave(ASPHALT, beside(-7.7, 206, 248), [[206.6, 735.6], [218.1, 736.8], [230, 736.6], [238.9, 735.6], [248.4, 730]], 0.07, { across: 3 });
  m.pave(COBBLE, [[248.6, 740], [262, 738], [280, 735], [296, 735]], [[248.4, 730], [262, 726], [280, 722.5], [294, 722]], 0.07);
  m.pave(COBBLE, [[240.6, 767.1], [250, 770.6], [270, 771.6], [303, 774], [330, 778.5], [352, 785.4], [372, 792.5]], [[246, 763], [257, 765.1], [270, 765.9], [301.2, 767.5], [332.2, 773.2], [353, 779.6], [377, 789.6]], 0.07);
  m.pave(PAVING, [[204, 769], [220, 771], [240, 773.6]], [[204.9, 756], [220, 759.8], [240.4, 767.4]], 0.12, { kerb: 0.1 });
  const NORTH = [[247, 762.5], [257.1, 763.7], [270, 764.3], [301.4, 766], [332.6, 771.6], [353.7, 778], [377, 787.6]], SOUTH = [[249.1, 740.8], [262, 740.2], [309.5, 745], [332.9, 749.8], [354.8, 756], [381, 766.8]];
  m.pave(PAVING, NORTH, beside(7.9, 247, 377), 0.2, { across: 2, kerb: 0.16 }); m.pave(PAVING, beside(-7.7, 249.4, 377), SOUTH, 0.2, { across: 2, kerb: 0.16 });
  if (!light) {
    // Zebra crossing, and zigzags along the stops.
    for (let d = -7.2; d < 7.6; d += 1) m.pave(LINE, beside(d + 0.5, 243.6, 247.6), beside(d, 243.6, 247.6), 0.1, { across: 1, level: true });
    for (const d of [5.7, -5.6]) { const pts = Array.from({ length: 19 }, (_, i) => beside(d + (i % 2 ? 0.8 : -0.8), 256 + i * 2.7, 257 + i * 2.7)[0]); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * 0.07, ((b[0] - a[0]) / l) * 0.07]; m.pave(LINE, [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]], [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]]], 0.1, { across: 1, level: true }); } }
    // Hedges on the terraces of the Castle's garden.
    for (const [a, b] of [[[203.1, 785.6], [267.7, 792.4]], [[203.5, 779.1], [268.8, 785.9]], [[203.8, 772.2], [237.4, 775.1]], [[238.8, 775.5], [270.3, 779.1]], [[267.7, 792.4], [269.4, 777.6]]]) for (const f of chain(m, [a, b])) { const n = ceil(f.long / 4), h = (u) => ground(f.a[0] + f.t[0] * u, f.a[1] + f.t[1] * u); for (let i = 0; i < n; i++) { const [u, v] = [(f.long * i) / n, (f.long * (i + 1)) / n]; m.beam(HEDGE, f, u, v, [h(u) - 0.5, h(v) - 0.5], [h(u) + 0.9, h(v) + 0.9], -0.5, 0.5); } }
  }

  // The way to the escalators, under a flat roof beside the arch.
  { const f = side(m, at(758.6), at(771.5)); m.beam("glass #39444a", f, 0.3, f.long - 0.3, [94, 94], [96.8, 96.8], 0.3, 0.36); m.beam("concrete #77756f", f, 0, f.long, [96.8, 96.8], [97.25, 97.25], 0.3, 1.9); if (!light) { for (let i = 0; i <= 8; i++) s.bar("metal #8b8f92", f.at(0.3 + ((f.long - 0.6) * i) / 8, 94, 0.4), f.at(0.3 + ((f.long - 0.6) * i) / 8, 96.8, 0.4), 0.09); m.beam("lamp #dfe8ef", f, 0.6, f.long - 0.6, [96.74, 96.74], [96.79, 96.79], 1.2, 1.4); } }

  // Stairs. A wall with a balustrade follows them on the side of the road.
  for (let i = 1; i < TOP.length; i++) { const [y, h, a, b] = TOP[i], [v, g, c, d] = TOP[i - 1]; m.steps(STEP, [[c, v], [d, v], g], [[a, y], [b, y], h], TOPCOUNTS[i - 1]); }
  { const corners = [[206.25, 731.4], [208.6, 731.4], [209.1, FLIGHTS[0].in], [209.1, FLIGHTS[0].out], [205.9, 735]].map((p) => m.p(...p, 102.26)); for (let i = 1; i < 4; i++) { s.tri(STEP, corners[0], corners[i], corners[i + 1]); s.tri(STEP, corners[0], corners[i + 1], corners[i]); } }
  for (let i = 1; i < FLIGHTS.length; i++) { const [a, b] = [FLIGHTS[i - 1], FLIGHTS[i]]; m.steps(STEP, [[a.x, a.in], [a.x, a.out], a.up], [[b.x, b.in], [b.x, b.out], b.up], COUNTS[i - 1]); }
  const outer = [[206.05, 735.05, 102.2], ...FLIGHTS.map((f) => [f.x, f.out, f.up])].reverse();
  for (let i = 0; i + 1 < outer.length; i++) { const [a, b] = [outer[i], outer[i + 1]], f = side(m, a, b); m.beam(BASALT, f, 0, f.long, [92.8, 92.8], [a[2] - 0.05, b[2] - 0.05], -0.02, 0.45); m.beam(CAP, f, 0, f.long, [a[2] - 0.05, b[2] - 0.05], [a[2] + 0.14, b[2] + 0.14], -0.08, 0.55); m.balustrade(f, [a[2] + 0.14, b[2] + 0.14], { d: 0.22, tall: 0.98, piers: 4 }); }
  // On the other side, a darker wall holds the lawn.
  const inner = [[240.8, 731, 93.6], ...FLIGHTS.map((f) => [f.x, f.in, f.up]).reverse(), [208.6, 731.4, 102.2], [209.2, 728.7, 103.6], [209.85, 726.3, 103.6], [210.15, 722.8, 105.25]];
  for (let i = 0; i + 1 < inner.length; i++) { const [a, b] = [inner[i], inner[i + 1]], f = side(m, a, b), h = [a, b].map(([x, y, up]) => max(up + 1, ground(x - f.out[0] * 0.8, y - f.out[1] * 0.8) + 0.3)); m.beam(OLD, f, 0, f.long, [a[2] - 0.6, b[2] - 0.6], h, -0.4, 0.04); m.beam(OLDCAP, f, 0, f.long, h, h.map((v) => v + 0.16), -0.48, 0.12); }
  m.retain([[289.3, 709.6], [268.4, 721.7], [248.3, 728.6], [240.8, 731]], { lip: 0.35 });
  m.retain([[299.7, 684.9], [272.8, 701.9], [257, 713.1], [222.9, 726.1], [210.1, 725.3]], { name: BRICK, lip: 0.3, on: (g, h) => m.railing(g, h, { d: 0.15, name: BLACK, tall: 1.3 }) });

  // The stair from Castle Square down to the garden, behind the wall.
  const west2 = [[764.6, 196.6], [781, 195], [793, 194.2]], w = (y) => read(west2, y) + 0.3, e = (y) => read(EDGE, y) - 0.45;
  for (const [y0, y1, h0, h1, n] of [[766, 768, 105.2, 104.28, 6], [768, 777.4, 104.28, 104.24, 0], [777.4, 779.6, 104.24, 103.08, 8], [779.6, 789.6, 103.08, 103, 0], [789.6, 791.8, 103, 101.98, 7]]) m.steps(STEP, [[w(y0), y0], [e(y0), y0], h0], [[w(y1), y1], [e(y1), y1], h1], n);
  for (let i = 0; i + 1 < west2.length; i++) { const [b, a] = [west2[i], west2[i + 1]].map(([y, x]) => [x, y]), f = side(m, b, a), h = [b, a].map(([x, y]) => max(ground(x - 1.2, y), ground(x - 2.5, y)) + 0.12); m.beam(CAP, f, 0, f.long, h.map((v) => v - 2.6), h, -0.25, 0.25); m.balustrade(f, h, { from: 0.1, to: f.long - 0.1 }); }
  if (light) return m;
  sign(m, mid, (u(740.2) + u(755.25)) / 2 + 3.4, E + TUNNEL.top + 0.2, 0.42);
  rails(m, TRACKS, 108, 207.5, true); rails(m, TRACKS_EAST, 207.5, 376, false);
  // Lamps on both sides of the road, and the wires they hold.
  const twice = [[221.3, 761.5], [247.7, 760.4], [277.6, 762.5], [305.1, 765.1], [329.7, 770], [353.7, 777.1], [373.1, 784.7]], once = [[249.9, 741.6], [278.6, 743.5], [308.4, 745.7], [335.1, 751], [360.9, 759], [380.6, 767.4]];
  for (const p of twice) m.lamp(p, [[0.2, -2.3], [-0.2, 2.3]]);
  for (const p of once) m.lamp(p, [[-0.2, 2.3]]);
  wires(m, TRACKS_EAST, 207, 376, [...twice.slice(0, -1), ...once.slice(0, -1)]);
  // Glass shelters at the stops.
  for (const [x, y, long, way] of [[260.4, 762.9, 7.8, 1], [289.5, 765.1, 7.8, 1], [263.9, 742.4, 8, -1], [285.4, 744.8, 8, -1]]) {
    const t = [cos(0.075), sin(0.075)], f = side(m, [x - (t[0] * long) / 2 * way, y - (t[1] * long) / 2 * way], [x + (t[0] * long) / 2 * way, y + (t[1] * long) / 2 * way]), h = ground(x, y);
    m.beam("glass #b9cfd0", f, 0, long, [h + 2.55, h + 2.55], [h + 2.63, h + 2.63], -0.9, 0.95); m.beam(WHITE, f, 0, long, [h + 2.45, h + 2.45], [h + 2.56, h + 2.56], -0.95, -0.85);
    for (let i = 0; i <= 4; i++) { const v = 0.1 + ((long - 0.2) * i) / 4; s.bar("metal #7d8387", f.at(v, h, -0.8), f.at(v, h + 2.5, -0.8), 0.08); s.bar("metal #7d8387", f.at(v, h + 2.52, -0.85), f.at(v, h + 2.52, 0.9), 0.06); }
    m.beam(GLASS, f, 0.15, long - 0.15, [h + 0.25, h + 0.25], [h + 2.3, h + 2.3], -0.83, -0.81); m.beam("paint #6f5b47", f, 1, long - 2, [h + 0.42, h + 0.42], [h + 0.48, h + 0.48], -0.7, -0.25);
    m.beam("lamp #e8f0f2", f, long - 0.12, long, [h + 0.5, h + 0.5], [h + 2.2, h + 2.2], -0.7, 0.5);
  }
  return m;
}

// ---------------------------------------------------------------- the viaduct
function viaduct(light) {
  const m = kit([405, 791], light), { s } = m, HALF = 10.6;
  const at = (x) => [x, along(ROAD, x), roadUp(x)], line = (x0, x1, gap) => { const n = ceil((x1 - x0) / gap), out = []; for (let i = 0; i <= n; i++) out.push(at(x0 + ((x1 - x0) * i) / n)); return out; };
  // The middle line, evened out so the bend is round.
  const soft = (list) => list.map((p, i) => (i && i < list.length - 1 ? mix(mix(list[i - 1], list[i + 1], 0.5), p, 0.5) : p)), gap = light ? 14 : 4;
  const road = soft(soft(line(377, 517, gap))), whole = soft(soft(line(377, 537.5, gap))), last = road.findIndex((p) => p[0] > 434), span = road.slice(0, last + 1);
  const off = (list, d, up) => list.map((p, i) => { const a = list[max(0, i - 1)], b = list[min(list.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d, p[2] + up]; });
  m.ribbon(CONCRETE, span, -HALF, HALF, 0.05, 1.1);
  for (const [name, a, b] of [[ASPHALT, -8, -3.4], [TRACK, -3.4, 3.4], [ASPHALT, 3.4, 8]]) m.ribbon(name, whole, a, b, 0.12);
  for (const d of [-HALF, 8]) m.ribbon(PAVING, road, d, d + 2.6, 0.26, 0.24);
  // The way onto the ground at both ends, where the sidewalks go on.
  for (const way of [-1, 1]) {
    const edge = off(road, way * (HALF + 0.1), 0.26), list = way > 0 ? [...edge].reverse() : edge;
    for (const [i, a] of list.slice(0, -1).entries()) { const b = list[i + 1], f = side(m, a, b); m.beam(CONCRETE, f, 0, f.long, [a[2] - 1.35, b[2] - 1.35], [a[2] + 0.2, b[2] + 0.2], -0.35, 0.12); m.railing(f, [a[2] + 0.2, b[2] + 0.2], { d: -0.12 }); if (light) m.beam(WHITE, f, 0, f.long, [a[2] + 0.2, b[2] + 0.2], [a[2] + 0.75, b[2] + 0.75], -0.14, -0.1); }
  }
  // Slim uprights close together under both edges, and thicker posts in rows between them.
  const under = (x, y) => ground(x, y) - 0.4, post = (x, y, up, w, d, t) => { const f = side(m, [x - (t[0] * w) / 2, y - (t[1] * w) / 2], [x + (t[0] * w) / 2, y + (t[1] * w) / 2]); m.beam(CONCRETE, f, 0, w, [under(x, y), under(x, y)], [up, up], -d / 2, d / 2); };
  const fine = soft(soft(line(388, 434, light ? 9 : 2.3)));
  for (const [d, w, e, every] of [[-9.9, 0.4, 0.9, light ? 1 : 2], [9.9, 0.4, 0.9, 1], [-5, 0.8, 0.8, light ? 1 : 4], [0, 0.8, 0.8, light ? 1 : 4], [5, 0.8, 0.8, light ? 1 : 4]]) off(fine, d, -1).forEach((p, i, all) => { if (i % every) return; const q = all[min(all.length - 1, i + 1)], r = all[max(0, i - 1)], l = hypot(q[0] - r[0], q[1] - r[1]); post(p[0], p[1], p[2], w, e, [(q[0] - r[0]) / l, (q[1] - r[1]) / l]); });
  // Where the bridge meets the bank, and the wall between the stop and Nowy Zjazd.
  m.retain([[387.4, 769.4], [377.9, 788.6]], { name: CONCRETE, cap: CONCRETE, top: () => 92.3 });
  { const f = side(m, [427.8, 820.4], [440.1, 803.2]); m.beam(CONCRETE, side(m, [427.8, 820.4], [440.1, 803.2]), 0, f.long, [85, 85], [92.4, 92.4], -0.4, 0.2); }
  m.retain([[377.9, 788.6], [353.7, 778.4], [332.6, 772], [301.4, 766.4], [257, 764.1], [249.1, 762.8]], { name: CONCRETE, cap: CONCRETE, lip: 0.12, on: (g, h) => m.railing(g, h, { d: 0.1 }) });
  for (const f of chain(m, [[249.1, 740.6], [262, 740], [309.5, 744.8], [332.9, 749.6], [354.8, 755.8], [387.4, 769.6]])) { const n = ceil(f.long / 5); for (let i = 0; i < n; i++) { const g = side(m, mix(f.a, f.b, i / n), mix(f.a, f.b, (i + 1) / n)), h = [g.a, g.b].map(([x, y]) => ground(x + 0.0, y + 1.2)); m.beam(CONCRETE, g, 0, g.long, h.map((v) => v - 1), h.map((v) => v + 0.14), -0.2, 0.15); m.railing(g, h.map((v) => v + 0.14)); } }
  if (light) return m;
  for (const d of [-3.5, 3.5]) m.ribbon(LINE, whole, d - 0.07, d + 0.07, 0.15);
  for (const d of [-7.8, 7.8]) m.ribbon(LINE, whole, d - 0.06, d + 0.06, 0.15);
  for (const t of TRACKS_EAST) { const xs = line(377, 537, 4).map(([x]) => [x, along(t, x), roadUp(x)]), r = soft(soft(xs)); for (const d of [-0.72, 0.72]) m.ribbon(RAIL, r, d - 0.05, d + 0.05, 0.15); for (let i = 0; i + 1 < r.length; i += 2) { const a = r[i], b = r[min(r.length - 1, i + 2)]; s.bar(BLACK, m.p(a[0], a[1], a[2] + 5.7), m.p(b[0], b[1], b[2] + 5.7), 0.025); } }
  const lamps = [[401.9, 778.6, -1], [420.1, 790.3, -1], [441.4, 805, -1], [461.9, 819.3, -1], [392.2, 795.1, 1], [409.2, 806, 1], [430.4, 821, 1], [451.2, 836.2, 1], [478.9, 855.4, 1], [504.2, 872.7, 1], [489.8, 838.7, -1]];
  for (const [x, y, way] of lamps) {
    // The posts stand on the edge of the viaduct.
    const up = roadUp(x) + 0.26, n = [0.55 * way, -0.83 * way], g = m.lamp, h = 9.4;
    s.skin(POST, [[0.14, 0], [0.14, 1.2], [0.09, 1.3], [0.065, h]].map(([r, v]) => Array.from({ length: 8 }, (_, i) => m.p(x + r * cos((i / 4) * PI), y + r * sin((i / 4) * PI), up + v))));
    const q = [x + n[0] * 2.3, y + n[1] * 2.3], e = [x + n[0] * 3.05, y + n[1] * 3.05]; s.bar(POST, m.p(x, y, up + h - 0.1), m.p(...q, up + h + 0.35), 0.06); s.bar(POST, m.p(...q, up + h + 0.4), m.p(...e, up + h + 0.45), 0.26, 0.12); s.bar(LAMP, m.p(...mix(q, e, 0.12), up + h + 0.32), m.p(...mix(q, e, 0.9), up + h + 0.36), 0.2, 0.05);
  }
  return m;
}

// ---------------------------------------------------------------- on the map
const SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/warsaw-wz.mjs", SAME = "Lines, tracks and lamps are from OpenStreetMap. Heights are measured from the GUGiK ground and surface models of 2025. Colors, stonework and small details are estimated from openly licensed photos on Wikimedia Commons.";
// People walk and drive in among all three, on the ground, the floors of the cuts and the raised road, so none stops them as a building would.
const ALL = {
  "wz-tunnel-west": { make: west, open: true, name: "W-Z Route Tunnel, west portal", building: "w1028617351", notes: `The west portal of the tunnel under Krakowskie Przedmieście, the walls beside it, and the western half of the tunnel. The road inside is taken to fall evenly between the portals, and the shape of the vault is estimated: its sides stand where the map has them, and it is 5.9 m high in the middle. ${SAME}` },
  "wz-tunnel-east": { make: east, open: true, name: "W-Z Route Tunnel, east portal", building: "w1028615023", notes: `The east portal of the tunnel under Castle Square, the stairs from Mariensztat, the entrance to the escalators, the stops, and the eastern half of the tunnel. The number of steps is from OpenStreetMap. The road inside is taken to fall evenly between the portals, and the shape of the vault is estimated. The way to the escalators is closed. ${SAME}` },
  "wz-viaduct": { make: viaduct, open: true, name: "W-Z Route Viaduct", building: "w1028356258", notes: `The viaduct beside the Copper-Roof Palace and the walls along the street below. The posts under it are estimated. ${SAME}` },
};
const chosen = process.argv.slice(2);
for (const [id, o] of Object.entries(ALL)) if (!chosen.length || chosen.includes(id)) await putOnMap(id, o, SELF);
