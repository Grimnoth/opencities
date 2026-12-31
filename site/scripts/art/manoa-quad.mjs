// The five halls around the old quad at Mānoa: Hawaiʻi, Dean, Gartley, George and Crawford.
// Outlines, roofs, floors and steps are measured in the 2020 USGS laser scan. Fronts follow the photos named in `notes`.
import { mix } from "./london-kit.mjs";
import { DARK, around, belt, build, crown, groups, rail, side, spread, turns, windows } from "./honolulu-kit.mjs";

const WALL = "stone #d6c9ae", FOOT = "stone #b4946a", TRIM = "stone #d9c6a2", WHITE = "stone #ebe5d6", SOFFIT = "stone #c3ab84", ROOF = "concrete #b9b2a3", STEP = "stone #cdbd98", CONCRETE = "concrete #aaa598", IRON = "metal #3b3a37", DOOR = "paint #3a3029", GREEN = "glass #3c4b45";
const both = [-1, 1];

/** A cornice on brackets under a flat roof, and the roof. */
function eaves(d, plan, y, { out = 0.9, h = 0.95, teeth = 0.95 } = {}) {
  crown(d, plan, y, { out, h, teeth, m: SOFFIT });
  belt(d, plan, y - h - 0.45, y - h, 0.1, TRIM);
  d.k.lid(ROOF, plan, y + 0.02);
}
/** A flight of steps away from a wall between `a` and `b`, with low walls on both sides, and handrails. */
function flight(d, f, a, b, top, foot, d0, d1, { m = STEP, cheek = FOOT, wide = 0.55, slope = false, rails = [] } = {}) {
  const n = Math.max(1, Math.round((top - foot) / 0.16)), deep = (d1 - d0) / n, at = (s, e, z) => [...f.plan(s, e), z];
  d.steps(f, a, b, foot, top, d0, deep, m);
  for (const [s, t] of [[a - wide, a], [b, b + wide]]) {
    if (slope) { const z = (e) => mix(top, foot, (e - d0) / (d1 - d0)) + 0.55; for (const [q, r] of [[s, 1], [t, -1]]) d.face(cheek, [-f.t[0] * r, 0, f.t[1] * r], f.at(q, foot - 1, d0), f.at(q, foot - 1, d1 + 0.3), f.at(q, foot + 0.5, d1 + 0.3), f.at(q, z(d0), d0)); d.face(cheek, [0, 1, 0], f.at(s, z(d0), d0), f.at(t, z(d0), d0), f.at(t, foot + 0.5, d1 + 0.3), f.at(s, foot + 0.5, d1 + 0.3)); d.pane(cheek, f, s, t, foot - 1, foot + 0.5, d1 + 0.3); }
    else { const half = mix(d0, d1, 0.45); d.block(cheek, f, s, t, foot - 1, top, d0, half); d.block(cheek, f, s, t, foot - 1, mix(foot, top, 0.45), half, d1 + 0.1); }
  }
  for (const s of rails) rail(d, IRON, at(s, d0 + 0.2, top), at(s, d1, foot));
}
/** A flat hood on two brackets. */
function hood(d, f, c, w, y, out, m = TRIM) { d.block(m, f, c - w / 2, c + w / 2, y, y + 0.28, 0, out); d.block(FOOT, f, c - w / 2 - 0.08, c + w / 2 + 0.08, y + 0.28, y + 0.38, 0, out + 0.08); for (const g of both) d.block(m, f, c + g * (w / 2 - 0.35) - 0.14, c + g * (w / 2 - 0.35) + 0.14, y - 0.55, y, 0, out * 0.6); }
/** Glass doors in a wall. */
const doors = (d, w, y0, y1, at, o = {}) => windows(d, [y0, y1], w, at, { cols: 2, rows: 3, sill: false, glass: "glass #2e3336", ...o });

// ---------- Hawaiʻi Hall ----------
const HH = { ground: 28.2, floor: 30.4, eave: 38.9 };
function hawaii(d) {
  const { ground, floor, eave } = HH, low = eave - 1.4, u0 = -11.1, u1 = 11.8, p0 = -7.8, p1 = 8.4, v = [-33.4, -18.6, 11.1, 26.3], back = 3.4;
  const plan = [[u0, v[0]], [u1, v[0]], [u1, v[1]], [p1, v[1]], [p1, v[2]], [u1, v[2]], [u1, v[3]], [8.2, v[3]], [8.2, 33.8], [-7.8, 33.8], [-7.8, v[3]], [u0, v[3]], [u0, v[2]], [p0, v[2]], [p0, v[1]], [u0, v[1]]];
  eaves(d, plan, eave);
  const upper = [35, 37.1], lower = [31.3, 33.6], cellar = [28.75, 29.7];
  around(plan).forEach((f, i) => {
    if (i === 3 || i === 13) return;
    const l = f.long, c = l / 2, wing = i === 1 || i === 5 || i === 11 || i === 15, end = i === 0, annex = i === 8, few = l < 4;
    const at = wing ? [...groups([c - 4.4, c + 4.4], 2, 1.9), c] : end || annex ? spread(c, end ? 7 : 5, 2.9) : few ? [c] : spread(c, 2, 2.4), w = few ? 1.6 : 1.25;
    d.front(f, 0, l, floor, low, [windows(d, upper, w, at), windows(d, lower, w, at)], { m: WALL });
    d.front(f, 0, l, ground - 2, floor, [windows(d, cellar, few ? 1.4 : 1.1, at, { rows: 1, sill: false })], { m: FOOT, from: 0.06 });
  });
  belt(d, plan, floor - 0.25, floor, 0.14, TRIM);
  // A low gable stands over the middle of each wing.
  for (const i of [1, 5, 11, 15]) { const f = around(plan)[i], c = f.long / 2; d.slab(WALL, f, [[c - 5.6, eave], [c + 5.6, eave], [c + 5.6, eave + 0.35], [c, eave + 1.1], [c - 5.6, eave + 0.35]], -0.55, -0.25); for (const g of both) d.k.s.bar(TRIM, f.at(c, eave + 1.13, -0.4), f.at(c + g * 5.7, eave + 0.38, -0.4), 0.42, 0.14); }
  for (const west of [true, false]) {
    const f = west ? side([p0, v[2]], [p0, v[1]]) : side([p1, v[1]], [p1, v[2]]), l = f.long, c = l / 2, pitch = 3.5, cols = spread(c, 8, pitch), mids = spread(c, 7, pitch);
    // The beam over the columns, the ceiling, the floor and the wall behind.
    d.curb(TRIM, f, 0, l, low - 0.05, eave - 0.9, -0.95, 0);
    d.face(WHITE, [0, -1, 0], f.at(0, low + 0.35, 0), f.at(l, low + 0.35, 0), f.at(l, low + 0.35, -back), f.at(0, low + 0.35, -back));
    d.face(STEP, [0, 1, 0], f.at(0, floor, 0.05), f.at(l, floor, 0.05), f.at(l, floor, -back), f.at(0, floor, -back));
    d.front(f, 0, l, ground - 2, floor, [windows(d, cellar, 1.7, mids.filter((s) => Math.abs(s - c) > 6), { rows: 1, cols: 2, sill: false })], { m: FOOT, from: 0 });
    const b = side(f.plan(0, -back), f.plan(l, -back)), up = west ? mids : groups(mids, 2, 1.55), door = west ? mids.slice(2, 5) : [c];
    d.front(b, 0, l, floor, low + 0.4, [windows(d, upper, west ? 1.3 : 1.05, up), windows(d, lower, west ? 1.3 : 1.05, up.filter((s) => door.every((q) => Math.abs(s - q) > 1.3))), doors(d, west ? 1.9 : 1.5, floor, floor + 2.9, door)], { m: WALL });
    if (west) for (const s of cols) d.pilaster(b, s, 0.75, floor, low + 0.1, { m: WHITE, trim: SOFFIT, out: 0.14 });
    for (const [p, g] of [[0, 1], [l, -1]]) d.face(WALL, [f.t[0] * g, 0, -f.t[1] * g], f.at(p, floor, 0), f.at(p, floor, -back), f.at(p, low, -back), f.at(p, low, 0));
    d.columns(f, cols, -0.48, floor, low - 0.03, 0.43, { m: WHITE, trim: SOFFIT, n: 18 });
    for (const s of cols) d.block(FOOT, f, s - 0.6, s + 0.6, ground - 1, floor, 0, 0.12);
    // White balusters between the outer columns. The steps take the three middle bays.
    cols.slice(0, 7).forEach((s, i) => { if (i < 2 || i > 4) d.balustrade(f, s + 0.45, cols[i + 1] - 0.45, floor, floor + 0.95, { d0: -0.6, d1: -0.3, m: WHITE, piers: false, gap: 0.42 }); });
    flight(d, f, c - pitch * 1.5 + 0.3, c + pitch * 1.5 - 0.3, floor, ground, 0, 4, { m: west ? "stone #dccb9f" : CONCRETE, wide: 1.1, rails: [c - 4.7, c - 1.7, c + 1.7, c + 4.7] });
    // The stepped wall over the middle. The west one carries a crest.
    d.parapet(f, c - 7.6, c + 7.6, eave, eave + 0.95, { d0: -0.6, d1: -0.2, m: west ? WHITE : WALL, cap: TRIM });
    d.parapet(f, c - 3.4, c + 3.4, eave + 0.9, eave + 1.5, { d0: -0.6, d1: -0.2, m: west ? WHITE : WALL, cap: TRIM });
    if (west) { d.curb(WHITE, f, c - 0.75, c + 0.75, eave + 0.95, eave + 2.05, -0.65, -0.08); d.block(WHITE, f, c - 0.95, c + 0.95, eave + 2.05, eave + 2.2, -0.7, 0); const [x, , z] = f.at(c, 0, -0.36); d.k.turned(WHITE, x, -z, [[0.5, eave + 2.2], [0.62, eave + 2.45], [0.3, eave + 2.6], [0.02, eave + 2.75]], 8); }
    else d.slab(WHITE, f, [[c - 2.6, eave + 0.15], [c + 2.6, eave + 0.15], [c + 2.6, eave + 0.8], [c - 2.6, eave + 0.8]], -0.25, -0.14);
  }
}

// ---------- Dean Hall ----------
function dean(d) {
  const ground = 27.5, floor = 30.2, eave = 38.8, c = 0.95, [a, b] = [-15.9, 17.8], [p, q] = [c - 8, c + 8];
  const plan = [[a, -9.7], [p, -9.7], [p, -9], [q, -9], [q, -9.7], [b, -9.7], [b, 7.8], [q, 7.8], [q, 7.1], [p, 7.1], [p, 7.8], [a, 7.8]];
  eaves(d, plan, eave);
  belt(d, plan, floor - 0.3, floor, 0.14, SOFFIT);
  turns(plan).forEach(({ f }) => d.curb(TRIM, f, -0.05, f.long + 0.05, eave, eave + 0.6, -0.35, -0.05));
  const upper = [34.9, 37], lower = [30.95, 33.4], cellar = [28.1, 29.6];
  around(plan).forEach((f, i) => {
    const l = f.long; if (l < 1) { d.pane(WALL, f, 0, l, floor, eave - 1.4, 0); d.pane(FOOT, f, 0, l, ground - 2, floor, 0); return; }
    const mid = i === 2 || i === 8, at = mid ? groups([l / 2 - 5.3, l / 2, l / 2 + 5.3], 3, 1.55) : i === 5 || i === 11 ? groups([l / 2 - 4.4, l / 2 + 4.4], 3, 1.65) : spread(l / 2, 3, 1.75), door = i === 8 ? [l / 2] : [], street = i === 2 ? [l / 2] : [];
    d.front(f, 0, l, floor, eave - 1.4, [windows(d, upper, 1.2, at), windows(d, lower, 1.2, at.filter((s) => !door.some((e) => Math.abs(s - e) < 1)), { rows: 3 }), doors(d, 1.2, floor, floor + 2.5, door, { glass: DOOR })], { m: WALL });
    d.front(f, 0, l, ground - 2, floor, [windows(d, cellar, 1.2, at.filter((s) => ![...door, ...street].some((e) => Math.abs(s - e) < 2.2)), { cols: 1, rows: 6, sill: false }), doors(d, 2, ground - 0.4, ground + 1.9, street)], { m: FOOT, from: 0.08 });
    const piers = mid ? [0.45, l / 2 - 2.65, l / 2 + 2.65, l - 0.45] : i === 5 || i === 11 ? [0.45, l / 2, l - 0.45] : [0.45, l - 0.45];
    for (const s of piers) d.pilaster(f, s, 0.8, floor, eave - 1.4, { m: WHITE, trim: TRIM, out: 0.12 });
    if (i === 8) { hood(d, f, l / 2, 2.6, floor + 2.75, 1.4); flight(d, f, l / 2 - 1, l / 2 + 1, floor, 27.95, 0, 5, { cheek: TRIM, wide: 0.4, slope: true }); }
    if (i === 2) hood(d, f, l / 2, 3.6, 29.95, 2.2);
  });
}

// ---------- Gartley Hall ----------
function gartley(d) {
  const ground = 27.2, floor = 29.7, eave = 38.3, c = 6, a = -14.4, b = 26.4, N = 11.2, S = -10, set = 0.75;
  const xs = [a, a + 7.6, c - 4.1, c + 4.1, b - 7.6, b];
  const plan = [[xs[0], S], [xs[1], S], [xs[1], S + set], [xs[2], S + set], [xs[2], S], [xs[3], S], [xs[3], S + set], [xs[4], S + set], [xs[4], S], [xs[5], S], [xs[5], N], [xs[4], N], [xs[4], N - set], [xs[3], N - set], [xs[3], N], [xs[2], N], [xs[2], N - set], [xs[1], N - set], [xs[1], N], [xs[0], N]];
  eaves(d, plan, eave, { h: 0.85, teeth: 0.6 });
  belt(d, plan, floor - 0.25, floor, 0.12, SOFFIT);
  turns(plan).forEach(({ f }) => d.curb(TRIM, f, -0.05, f.long + 0.05, eave, eave + 0.55, -0.7, -0.3));
  const upper = [34.2, 36.3], lower = [30.6, 33], cellar = [28.1, 29], w = 1.9, green = { cols: 3, rows: 3, glass: GREEN, bars: "paint #55604f" };
  around(plan).forEach((f, i) => {
    const l = f.long; if (l < 1) { d.pane(WALL, f, 0, l, floor, eave - 1.3, 0); d.pane(FOOT, f, 0, l, ground - 2, floor, 0); return; }
    const entry = i === 4 || i === 14, end = i === 0 || i === 8 || i === 10 || i === 18, flank = i === 9 || i === 19;
    if (entry || end) {
      // A pavilion: two broad piers with sunken panels, and between them two slim columns in front of a deep wall.
      const m = l / 2, p = 1.7, deep = entry ? 1.6 : 0.7, back = side(f.plan(p, -deep), f.plan(l - p, -deep)), h = back.long / 2;
      for (const [s, t] of [[0, p], [l - p, l]]) { d.pane(WALL, f, s, t, floor, eave - 1.3, 0); for (const [y0, y1] of [[floor + 0.7, floor + 1.7], [floor + 2.1, eave - 2.3]]) d.dress(f, { u0: s + 0.4, u1: t - 0.4, y0, y1 }, 0, { frame: 0.1, sill: false, m: TRIM, out: 0.08 }); }
      d.pane(TRIM, f, p, l - p, eave - 1.75, eave - 1.3, 0);
      for (const [s, g] of [[p, 1], [l - p, -1]]) d.face(WALL, [f.t[0] * g, 0, -f.t[1] * g], f.at(s, floor, 0), f.at(s, floor, -deep), f.at(s, eave - 1.7, -deep), f.at(s, eave - 1.7, 0));
      d.face(WHITE, [0, -1, 0], f.at(p, eave - 1.75, 0), f.at(l - p, eave - 1.75, 0), f.at(l - p, eave - 1.75, -deep), f.at(p, eave - 1.75, -deep)); d.face(STEP, [0, 1, 0], f.at(p, floor, 0), f.at(l - p, floor, 0), f.at(l - p, floor, -deep), f.at(p, floor, -deep));
      d.front(back, 0, back.long, floor, eave - 1.7, [windows(d, upper, 2, [h], green), entry ? doors(d, 1.9, floor, floor + 2.8, [h]) : windows(d, lower, 2, [h], green)], { m: WALL });
      d.columns(f, [m - 1.55, m + 1.55], -0.42, floor, eave - 1.75, 0.34, { m: WHITE, trim: SOFFIT, n: 14 });
      if (entry) { d.block(TRIM, back, h - 1.3, h + 1.3, 33.4, 33.65, 0, 0.5); if (i === 14) d.balustrade(back, h - 1.2, h + 1.2, 33.65, 34.4, { d0: 0.2, d1: 0.45, piers: false, m: WHITE }); }
      d.front(f, 0, l, ground - 2, floor, [windows(d, cellar, 1, entry ? [] : spread(m, 2, 2.6), { cols: 1, rows: 1, sill: false })], { m: FOOT, from: 0.06 });
      if (entry) flight(d, f, m - 1.8, m + 1.8, floor, i === 14 ? 28.3 : 26.9, 0, i === 14 ? 3 : 3.6, { m: CONCRETE, wide: 1.3, rails: [m - 0.7, m + 0.7] });
      return;
    }
    const at = flank ? groups([l / 2 - 6.4, l / 2, l / 2 + 6.4], 2, 2.4) : spread(l / 2, 3, 2.75);
    d.front(f, 0, l, floor, eave - 1.3, [windows(d, upper, w, at, green), windows(d, lower, w, at, green)], { m: WALL });
    d.front(f, 0, l, ground - 2, floor, [windows(d, cellar, 1.5, at, { rows: 1, cols: 3, sill: false })], { m: FOOT, from: 0.06 });
  });
}

// ---------- George Hall ----------
function george(d) {
  const ground = 30.9, floor = 32, main = 35.6, eave = 42.6, S = -27.1, W = -20.2, E = 19.2;
  const plan = [[W, S], [E, S], [E, 4.2], [9.1, 4.2], [9.1, -8.2], [-10, -8.2], [-10, 19.4], [E, 19.4], [E, 31.9], [W, 31.9]];
  // The gallery behind the columns is cut into the south front.
  const ga = 8.4, gb = 31, deep = 3.2;
  eaves(d, plan, eave, { out: 0.85, h: 0.9, teeth: 0.7 });
  belt(d, plan, main - 0.35, main, 0.16, TRIM);
  const grille = (f, s) => { d.block(TRIM, f, s - 1, s + 1, 40.15, 40.95, 0, 0.07); for (const e of both) { const x = s + e * 0.48; d.pane(DARK, f, x - 0.38, x + 0.38, 40.22, 40.88, 0.08); for (const g of both) d.k.s.bar(TRIM, f.at(x - 0.38, 40.55 - g * 0.33, 0.1), f.at(x + 0.38, 40.55 + g * 0.33, 0.1), 0.09); } };
  const tall = (at) => windows(d, [36.5, 39.4], 1.7, at, { cols: 3, rows: 4, frame: 0.16, hood: "flat", m: TRIM });
  around(plan).forEach((f, i) => {
    const l = f.long, n = Math.max(2, Math.floor(l / 3.4)), all = spread(l / 2, n, l / n), front = i === 0, at = front ? [1.7, 4.2, 6.7, l - 6.7, l - 4.2, l - 1.7] : all;
    if (front) for (const [s, t] of [[0, ga], [gb, l]]) d.front(f, s, t, main, eave - 1.3, [tall(at.filter((q) => q > s && q < t))], { m: WALL });
    else d.front(f, 0, l, main, eave - 1.3, i === 1 || i === 9 ? [tall(at)] : [windows(d, [39.2, 40.9], 1.7, at, { cols: 3 }), windows(d, [36.4, 38.2], 1.7, at, { cols: 3 })], { m: WALL });
    if (front || i === 1 || i === 9) { const p = front ? [0.45, 2.95, 5.45, 7.95, l - 7.95, l - 5.45, l - 2.95, l - 0.45] : [0.45, ...all.slice(1).map((q) => q - l / n / 2), l - 0.45]; for (const s of p) d.pilaster(f, s, 0.6, main, 39.95, { m: WHITE, trim: TRIM, out: 0.13 }); for (const s of at) grille(f, s); }
    const low = front ? [1.7, 4.8, 8.6, 11.4, l - 11.4, l - 8.6, l - 4.8, l - 1.7] : all;
    d.front(f, 0, l, floor, main, [windows(d, [33, 34.7], 1.6, low, { cols: 3, rows: 3 }), doors(d, 1.9, floor, 34.6, front ? spread(l / 2, 3, 3.3) : [])], { m: "stone #c9b48f" });
    d.pane(FOOT, f, 0, l, ground - 3, floor, 0.1); d.face(FOOT, [0, 1, 0], f.at(0, floor, 0), f.at(l, floor, 0), f.at(l, floor, 0.1), f.at(0, floor, 0.1));
  });
  const f = side([W, S], [E, S]), l = f.long, c = l / 2, w = gb - ga, b = side(f.plan(ga, -deep), f.plan(gb, -deep)), arches = spread(w / 2, 7, 3.05);
  d.front(b, 0, w, main, eave - 1.3, [{ ...windows(d, [36.2, 38.5], 1.75, arches, { cols: 3, rows: 2, sill: false }), arch: true, frame: 0.14, m: TRIM, fill: (g) => d.sash(g, 3, 2, { m: DARK, glass: "glass #343b40" }) }, windows(d, [39.6, 40.8], 1.6, arches, { cols: 3, rows: 1, sill: false })], { m: WALL });
  d.block(WHITE, b, 0, w, 38.95, 39.5, 0, 0.9);
  d.face(STEP, [0, 1, 0], f.at(ga, main, 0), f.at(gb, main, 0), f.at(gb, main, -deep), f.at(ga, main, -deep)); d.face(WHITE, [0, -1, 0], f.at(ga, eave - 1.3, 0), f.at(gb, eave - 1.3, 0), f.at(gb, eave - 1.3, -deep), f.at(ga, eave - 1.3, -deep));
  for (const [s, g] of [[ga, 1], [gb, -1]]) d.face(WALL, [g, 0, 0], f.at(s, main, 0), f.at(s, main, -deep), f.at(s, eave - 1.3, -deep), f.at(s, eave - 1.3, 0));
  d.curb(TRIM, f, ga, gb, eave - 1.75, eave - 1.3, -0.75, 0);
  d.columns(f, spread(c, 8, 3.05), -0.4, main, eave - 1.75, 0.34, { m: WHITE, trim: SOFFIT });
  for (const y of [main + 0.5, main + 0.95]) d.k.s.bar(IRON, f.at(ga, y, -0.4), f.at(gb, y, -0.4), 0.05);
  // The porch: three shallow arches on carved brackets, and wide steps.
  const p0 = c - 5.1, p1 = c + 5.1, out = 2.1, y1 = 35.45, porch = spread(c, 3, 3.3);
  d.k.wall(TRIM, f, p0, p1, 34.1, y1, out, porch.map((s) => ({ u0: s - 1.45, u1: s + 1.45, y0: 34.1, y1: 35, deep: 0.4, arch: true, rise: 0.75, open: true })));
  for (const [s, g] of [[p0, -1], [p1, 1]]) d.face(TRIM, [g, 0, 0], f.at(s, 34.1, 0), f.at(s, 34.1, out), f.at(s, y1, out), f.at(s, y1, 0));
  d.face(ROOF, [0, 1, 0], f.at(p0, y1, 0), f.at(p1, y1, 0), f.at(p1, y1, out), f.at(p0, y1, out)); d.face(WHITE, [0, -1, 0], f.at(p0, 35.1, 0), f.at(p1, 35.1, 0), f.at(p1, 35.1, out), f.at(p0, 35.1, out));
  for (const s of spread(c, 4, 3.3)) { d.curb(WHITE, f, s - 0.32, s + 0.32, floor, 34.1, out - 0.65, out - 0.05); d.block(SOFFIT, f, s - 0.42, s + 0.42, 33.75, 34.1, out - 0.7, out + 0.15); d.block(SOFFIT, f, s - 0.25, s + 0.25, 34.1, 34.6, out, out + 0.25); }
  d.steps(f, p0 - 1.2, p1 + 1.2, 30.9, floor, out, 0.38, CONCRETE); d.block(CONCRETE, f, p0 - 1.2, p1 + 1.2, ground - 1, floor, 0, out);
  for (const s of [c - 1.65, c + 1.65]) rail(d, IRON, [...f.plan(s, out + 0.1), floor], [...f.plan(s, out + 2.6), 30.9]);
}

// ---------- Crawford Hall ----------
function crawford(d) {
  const ground = 30, floor = 30.8, second = 34.5, eave = 43.2, c = 1, W = -17.2, E = 19.2, S = -22.1, N = 3.7, L = -8.3, R = 10.3, C = -7;
  const plan = [[W, S], [c - 9.4, S], [c - 9.4, S + 0.35], [c + 9.4, S + 0.35], [c + 9.4, S], [E, S], [E, N], [R, N], [R, C], [L, C], [L, N], [W, N]];
  eaves(d, plan, eave, { h: 0.95, teeth: 0.8 });
  belt(d, plan, second - 0.3, second, 0.14, SOFFIT);
  // A raised wall over the middle hides the machines on the roof.
  const f0 = side([c - 9.4, S + 0.35], [c + 9.4, S + 0.35]), f1 = side([R, C], [L, C]);
  d.parapet(f0, 0.4, f0.long - 0.4, eave, 44.4, { m: WALL, cap: TRIM, d0: -0.6, d1: -0.2 }); d.parapet(f1, 0, f1.long, eave, 44.4, { m: WALL, cap: TRIM, d0: -0.6, d1: -0.2 });
  const rows = [[39.3, 41.1], [35.6, 37.6], [32, 33.8]];
  around(plan).forEach((f, i) => {
    const l = f.long; if (l < 1) { d.pane(WALL, f, 0, l, second, eave - 1.4, 0); d.pane(FOOT, f, 0, l, ground - 2, second, 0); return; }
    const mid = i === 2, court = i === 8, n = l > 20 ? 4 : 0, at = mid ? groups([l / 2 - 6.3, l / 2, l / 2 + 6.3], 2, 2.5) : court ? [2, 4.6, l / 2, l - 4.6, l - 2] : n ? groups(spread(l / 2, n, l / n), 2, 2) : spread(l / 2, 3, l < 10 ? 2 : 2.3), door = mid || court ? [l / 2] : [];
    const wide = (s) => (court && Math.abs(s - l / 2) < 0.1 ? 2.4 : 1.35);
    const of = (y, list) => [windows(d, y, 1.35, list.filter((s) => wide(s) < 2)), windows(d, y, 2.4, list.filter((s) => wide(s) > 2), { cols: 3 })];
    d.front(f, 0, l, second, eave - 1.4, [...of(rows[0], at), ...of(rows[1], at)], { m: WALL });
    d.front(f, 0, l, ground - 2.5, second, [windows(d, rows[2], 1.35, at.filter((s) => !door.some((e) => Math.abs(s - e) < 2.6)), { cols: 2 }), doors(d, 2, floor, floor + 2.6, door)], { m: mid || court ? "stone #cdb68f" : "stone #cdb68f", from: 0.05 });
    const piers = mid ? [0.5, l / 2 - 3.2, l / 2 + 3.2, l - 0.5] : court ? [3.3, l / 2 - 2, l / 2 + 2, l - 3.3] : n ? [0.5, ...spread(l / 2, n - 1, l / n), l - 0.5] : [0.5, l - 0.5];
    for (const s of piers) d.pilaster(f, s, 0.85, second, eave - 1.4, { m: WHITE, trim: TRIM, out: 0.12 });
    if (mid) { d.block(TRIM, f, l / 2 - 3.5, l / 2 + 3.5, 34, 34.4, 0, 3); for (const g of both) d.curb(WHITE, f, l / 2 + g * 3 - 0.2, l / 2 + g * 3 + 0.2, floor, 34, 2.5, 2.9); d.block(CONCRETE, f, l / 2 - 3.5, l / 2 + 3.5, ground - 1, floor - 0.1, 0, 3); d.steps(f, l / 2 - 2.4, l / 2 + 2.4, 29.9, floor - 0.1, 3, 0.35, CONCRETE); }
    if (court) { hood(d, f, l / 2, 5, 33.9, 1.3); d.block(CONCRETE, f, l / 2 - 1.8, l / 2 + 1.8, ground - 1, floor, 0, 1.4); }
  });
}

const photos = (slug) => `Fronts, colors and windows follow the photos on https://manoa.hawaii.edu/campus-environments/${slug}/`, scan = "Outline, roof, floors and steps are measured in the 2020 USGS laser scan.";
await build([
  { id: "hawaii-hall", building: "w381176384", name: "Hawaiʻi Hall", mid: [2181, 221], draw: hawaii, notes: `${scan} ${photos("hawai%ca%bbi-hall")} and https://commons.wikimedia.org/wiki/File:Hawaii_Hall,_University_of_Hawai%CA%BBi_west_side.jpg. The windows of the north end are estimated.` },
  { id: "dean-hall", building: "w381176746", name: "Dean Hall", mid: [2124, 176], draw: dean, notes: `${scan} ${photos("dean-hall")}. The windows of the two short sides are estimated.` },
  { id: "gartley-hall", building: "w381176745", name: "Gartley Hall", mid: [2052, 172], draw: gartley, notes: `${scan} ${photos("gartley-hall")}. The windows of the two short sides are estimated.` },
  { id: "george-hall", building: "w381143683", name: "George Hall", mid: [2055, 271], draw: george, notes: `${scan} ${photos("george-hall")}. The windows around the court and on the north side are estimated.` },
  { id: "crawford-hall", building: "w381143685", name: "Crawford Hall", mid: [2121, 268], draw: crawford, notes: `${scan} ${photos("crawford-hall")}. The windows of the outer short sides are estimated.` },
]);
