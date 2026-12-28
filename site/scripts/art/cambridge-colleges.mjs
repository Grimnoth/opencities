// Draws Cambridge's colleges: node site/scripts/art/cambridge-colleges.mjs places/gb/cambridge, with the names of some at the end to do only those.
// The laser scan gives every roof, wall height, chimney and dormer. What the windows and parapets look like is known for each range, but their exact sizes are typical ones.
import { M, pinnacle, tower, turret } from "./college-kit.mjs";
import { RED, STONE, run } from "./cambridge.mjs";
import { C, around, gatehouse, lantern, lathe, ngon, portico, rad, side } from "./cambridge-kit.mjs";

const tudor = { kind: "tudor", doors: 4 }, red = { ...tudor, ...RED }, plain = { ...RED, kind: "plain" }, hall = { kind: "hall", roof: STONE.roof }, chapel = { kind: "chapel", roof: M.lead }, classic = { kind: "chapel", roof: M.lead, lights: 1, point: 0.5, wheel: false, transom: 0.5, w: 2.4, from: 0.26, to: 0.86, top: "cornice", buttress: 0, pinnacle: false }, georgian = { kind: "georgian", doors: 5 }, jacobean = { kind: "jacobean", doors: 4 }, victorian = { kind: "victorian", doors: 5 }, brick = { ...georgian, ...RED };
const NOTES = "Heights, roofs, chimneys and dormers are from the Environment Agency's laser scan of 2023, and the walls stand on OpenStreetMap's outlines. The windows, battlements and other details under about a meter are typical of their time, not measured.";
const college = (o) => ({ notes: NOTES, ...o });

const { PI, cos, sin } = Math, moved = (f, e) => ({ ...f, at: (s, y, o = 0) => f.at(s, y, o + e), plan: (s, o = 0) => f.plan(s, o + e) });
/** An open doorway from `a` to `b` along a wall, in a shallow porch of brick that goes from `from` to `to`. It shows the light at the far end, so people see that they can walk through. */
function doorway(d, f, a, b, from, to, high, top) {
  d.k.pane("stone #4a3a31", f, a, b, 0, high, 0.3);
  for (const [m, y0, y1] of [[C.path, 0, high * 0.3], [C.red, high * 0.3, high * 0.55], ["paint #bfd0dc", high * 0.55, high * 0.8]]) d.k.pane(m, f, a + (b - a) * 0.24, b - (b - a) * 0.24, y0, y1, 0.33);
  for (const [u0, u1, y0, y1] of [[from, a, -1, top], [b, to, -1, top], [a, b, high, top]]) d.k.block(C.red, f, u0, u1, y0, y1, 0, 0.4);
  for (const [u0, u1, y0, y1] of [[a - 0.18, a, 0, high + 0.18], [b, b + 0.18, 0, high + 0.18], [a, b, high, high + 0.18]]) d.k.block(C.trim, f, u0, u1, y0, y1, 0.4, 0.46);
  d.k.block(C.trim, f, from - 0.05, to + 0.05, top, top + 0.16, 0, 0.48);
}
/** The fountain in Great Court: an eight-sided pavilion of strapwork over its steps and basin. */
function fountain(d, c) {
  for (const [r, z] of [[4.2, 0.2], [3.7, 0.4], [3.2, 0.6]]) lathe(d, C.worn, c, 8, [[r, -0.5], [r, z]]); lathe(d, C.trim, c, 8, [[2.4, 0.5], [2.4, 1.4], [2.2, 1.4], [2.2, 1.1]]);
  for (const [i, f] of around(ngon(c, 2.5, 8)).entries()) { d.column(f, 0, 0, 0.6, 4.2, 0.16, { m: C.trim, n: 8 }); d.k.wall(C.trim, f, 0, f.long, 3.2, 5, 0, [{ u0: 0.22, u1: f.long - 0.22, y0: 3.2, y1: 4.2, deep: 0.3, arch: true, open: true }]); d.k.block(C.trim, f, -0.1, f.long + 0.1, 4.9, 5.2, -0.4, 0.15); d.k.slab(C.trim, f, [[f.long * 0.12, 5.2], [f.long * 0.88, 5.2], [f.long * 0.68, 5.9], [f.long * 0.5, 6.6], [f.long * 0.32, 5.9]], -0.15, 0); if (i % 2) d.urn(...f.plan(0), 5.2, 1); }
  lathe(d, C.trim, c, 8, [[2.2, 5.1], [1.5, 6.2], [0.9, 6.7], [0.8, 7.4], [0.9, 7.5], [0.4, 7.9], [0.15, 8.3]]); d.figure(...c, 8.2, 1.5, C.trim);
}
/** The fountain in the Front Court of King's College, with its founder on top. */
function founder(d, c) {
  lathe(d, C.path, c, 24, [[8.4, -0.4], [8.4, 0.08]]); lathe(d, C.trim, c, 16, [[5, 0], [5, 0.7], [4.7, 0.8], [4.6, 0.5]]); lathe(d, "glass #46606a", c, 16, [[4.62, 0.45], [4.62, 0.5]]);
  lathe(d, C.trim, c, 8, [[1.9, 0.4], [1.9, 1.6], [1.5, 1.8], [1.3, 3.2], [1.6, 3.4], [1.1, 3.7], [0.8, 4.6], [0.95, 4.8]]); for (const p of ngon(c, 1.6, 4)) d.figure(...p, 1.7, 1.5, "metal #54645c"); d.figure(...c, 4.8, 2.3, "metal #54645c");
}
/** The Gate of Honour of Gonville & Caius: an arch, a little temple over it, and a six-sided tower with a dome. */
function honour(d) {
  const f = side([-548, 515.4], [-543.1, 515.7]), g = side([-543.1, 517.3], [-548, 517]), u = f.long / 2, m = C.pale;
  for (const q of [f, g]) { d.k.wall(m, q, 0, q.long, -0.5, 4.6, 0, [{ u0: u - 1, u1: u + 1, y0: 0, y1: 3.4, deep: 0.8, arch: true, rise: 0.7, open: true }]); for (const s of [0.35, 1.05, q.long - 1.05, q.long - 0.35]) d.k.block(C.trim, q, s - 0.16, s + 0.16, 0, 4.2, 0, 0.14); d.cornice(q, 0, q.long, 4.7, { out: 0.35, h: 0.5, m: C.trim }); d.k.wall(m, q, 0.5, q.long - 0.5, 4.6, 7, -0.15, [{ u0: u - 0.4, u1: u + 0.4, y0: 4.9, y1: 6.6, deep: 0.3, arch: true, fill: (h, e) => d.k.pane(C.worn, q, h.u0, h.u1, h.y0, h.y1, e) }]); for (const s of [0.75, 1.5, q.long - 1.5, q.long - 0.75]) d.column(q, s, 0, 4.7, 6.8, 0.13, { cap: "ionic", m: C.trim, n: 8 }); d.pediment(q, u, q.long / 2 - 0.4, 7, 1, -0.9, 0, { m, trim: C.trim, thick: 0.18, out: 0.2 }); }
  for (const e of [side(g.plan(0), f.plan(f.long)), side(f.plan(0), g.plan(g.long))].map((q) => (q.long > 0 ? q : q))) d.k.pane(m, { ...e }, 0, e.long, -0.5, 7, 0);
  const c = [-545.55, 516.35]; lathe(d, m, c, 6, [[1.1, 7], [1.1, 9.4], [1.3, 9.5], [1.3, 9.7]]); for (const e of around(ngon(c, 1.11, 6))) d.k.pane(C.worn, e, e.long * 0.3, e.long * 0.7, 7.8, 9.1, 0.03); lathe(d, C.pale, c, 6, [[1.15, 9.6], [1, 10.3], [0.55, 10.9], [0.12, 11.2], [0.04, 11.9]]);
}
/** Wilkins' stone screen between King's College and King's Parade: a low wall with a row of open windows and a small spire on each pier. */
function screen(d) {
  for (const [a, b] of [[[-528.6, 385.2], [-531.7, 417]], [[-522.5, 330.2], [-525.6, 359.8]]]) for (const f of [side(a, b), side(b, a)]) {
    const n = Math.round(f.long / 4), w = f.long / n; d.k.wall(C.pale, f, 0, f.long, -1, 5.6, 0.3, Array.from({ length: n }, (_, i) => ({ u0: w * (i + 0.5) - 1.25, u1: w * (i + 0.5) + 1.25, y0: 1.5, y1: 4.8, deep: 0.3, arch: true, rise: 1.1, open: true })));
    for (let i = 0; i < n; i++) { const c = w * (i + 0.5); for (const u of [c - 0.42, c + 0.42]) d.k.block(C.trim, f, u - 0.07, u + 0.07, 1.5, 4.5, 0, 0.14); d.k.block(C.trim, f, w * i - 0.3, w * i + 0.3, -0.5, 5.8, 0.3, 0.55); if (f.t[1] > 0) pinnacle(d, f.plan(w * i), 0.28, 5.6, 2.4, C.trim); }
    d.band(f, 0, f.long, 5.4, 5.7, 0.15, C.trim, [0, 0], 0.3); if (f.t[1] > 0) d.curb(C.trim, f, 0, f.long, 5.7, 5.95, -0.3, 0.3); d.band(f, 0, f.long, -0.5, 0.6, 0.12, C.worn, [0, 0], 0.3);
  }
}
/** The Wren Library: an open cloister below, eleven tall windows between columns above, and four statues over the court. */
function wren(d, at) {
  const long = 60.4, wide = 14.2, t = [-0.225, -0.9744], n = [-0.9744, 0.225], c = at(-685.2, 671.7), a = [0, 1].map((i) => c[i] - (t[i] * long + n[i] * wide) / 2), s = (u, v) => [a[0] + t[0] * u + n[0] * v, a[1] + t[1] * u + n[1] * v];
  const plan = [s(0, 0), s(0, wide), s(long, wide), s(long, 0)], [end1, west, end2, east] = around(plan), H = 16.4, FLOOR = 7.2;
  for (const f of [east, west]) {
    const b = 11, w = (f.long - 1.6) / b, mid = (i) => 0.8 + w * (i + 0.5), front = f === east, holes = [];
    for (let i = 0; i < b; i++) { const c = mid(i); holes.push({ u0: c - 1.45, u1: c + 1.45, y0: 9.3, y1: 14.4, deep: 0.5, arch: true, rise: 1.45, fill: d.sash(f, 4, 7) }); if (front) holes.push({ u0: c - 1.6, u1: c + 1.6, y0: 0, y1: 5.6, deep: 1.2, arch: true, rise: 1.6, fill: (h, e) => { d.k.pane("stone #6f675a", f, h.u0, h.u1, h.y0, h.y1, e); } }); else holes.push(i === 1 || i === 5 || i === 9 ? { u0: c - 1.1, u1: c + 1.1, y0: 0, y1: 4.6, deep: 0.6, fill: (h, e) => d.k.pane(M.door, f, h.u0, h.u1, h.y0, h.y1, e) } : { u0: c - 0.8, u1: c + 0.8, y0: 2, y1: 4.4, deep: 0.4, fill: d.sash(f, 3, 4) }); }
    d.k.wall(C.pale, f, 0, f.long, -1.5, H, 0, holes); for (const h of holes) d.dress(f, h, 0, { m: C.trim, frame: 0.18, sill: h.y0 > 8, key: h.y0 > 8 ? 0.35 : 0 });
    if (front) for (let i = 0; i <= b; i++) { const u = 0.8 + w * i; d.column(f, u, 0.12, 0, 6.4, 0.42, { m: C.pale, trim: C.trim }); d.column(f, u, 0.1, 8, 15.4, 0.38, { cap: "ionic", m: C.pale, trim: C.trim }); if (i < b) d.k.block(C.trim, f, mid(i) - 1.6, mid(i) + 1.6, 3.9, 4.2, -0.5, 0); }
    d.cornice(f, 0, f.long, FLOOR + 0.6, { out: 0.6, h: 1, m: C.trim, ends: [1, 1] }); d.cornice(f, 0, f.long, H, { out: 0.8, h: 1.3, m: C.trim, teeth: 0.8, ends: [1, 1] }); d.balustrade(f, 0, f.long, H, H + 1.3, { m: C.trim, every: w, gap: 0.45 });
    if (front) for (let i = 4; i <= 7; i++) d.figure(...f.plan(0.8 + w * i, -0.2), H + 1.3, 2.6, C.trim);
  }
  for (const f of [end1, end2]) { const c = f.long / 2; d.k.wall(C.pale, f, 0, f.long, -1.5, H, 0, [{ u0: c - 1.5, u1: c + 1.5, y0: 9.3, y1: 14.4, deep: 0.5, arch: true, fill: d.sash(f, 4, 7) }]); d.cornice(f, 0, f.long, FLOOR + 0.6, { out: 0.6, h: 1, m: C.trim, ends: [1, 1] }); d.cornice(f, 0, f.long, H, { out: 0.8, h: 1.3, m: C.trim, ends: [1, 1] }); d.balustrade(f, 0, f.long, H, H + 1.3, { m: C.trim, gap: 0.45 }); }
  // A low hipped roof behind the balustrade.
  const e = 0.9, z = H + 0.2, r = 20.2, h = wide / 2, p = (u, v, y) => [...s(u, v), y]; d.roof(M.lead, p(e, e, z), p(long - e, e, z), p(long - h, h, r), p(h, h, r)); d.roof(M.lead, p(e, wide - e, z), p(long - e, wide - e, z), p(long - h, h, r), p(h, h, r)); d.roof(M.lead, p(e, e, z), p(e, wide - e, z), p(h, h, r)); d.roof(M.lead, p(long - e, e, z), p(long - e, wide - e, z), p(long - h, h, r)); d.k.lid(M.lead, plan, H + 0.05);
}

const LIST = {
  trinity: college({ building: "w151179441", name: "Trinity College Great Court", parts: [
    [tudor, ["w151179441", "w166155948", "w166155967", "w166155974", "w166155986", "w681114800", "w681114794", "w681114797"]], [{ ...hall }, ["w166155941"]], [chapel, ["w13858373"]], [jacobean, ["r9449786"]], [tudor, ["w680923100"]]],
    draw(d, at) {
      gatehouse(d, at(-507, 683.4), { faces: 0, w: 9.4, l: 8.6, top: 17.2, r: 1.45, up: 2.8, arch: 3.4, high: 5.6, m: "brick #a07a60" });
      gatehouse(d, at(-569.5, 608.5), { faces: 88, w: 8.6, l: 8.6, top: 13.7, r: 0.95, up: 1.5, arch: 3, high: 4.6, floors: 1 });
      // King Edward's Tower, with the clock that runners race around the court.
      const clock = gatehouse(d, at(-554.4, 714), { faces: 270, w: 7.6, top: 19.2, r: 1, up: 1.9, arch: 2.6, high: 4.6, arms: false }), f = clock.walls[0]; d.k.hoop("paint #26303c", f, [f.long / 2, 14.2], [[0.02, 0.2], [1.25, 0.2]].reverse(), 24); d.k.hoop("gold #b99650", f, [f.long / 2, 14.2], [[1.4, 0.1], [1.4, 0.24], [1.22, 0.24]], 24); lantern(d, at(-554.4, 714), 1.1, 19.3, 23.6);
      lantern(d, at(-602.9, 659.5), 1.5, 18.2, 25.2, { m: C.trim, n: 6 }); fountain(d, at(-553.4, 663.5));
    } }),
  nevile: college({ building: "r9449788", name: "Wren Library", parts: [
    [{ ...jacobean, top: "parapet", floors: 3, fronts: [{ near: [-655, 663], reach: 27, arcade: true }] }, ["r9449787", [[-674.1, 692.5], [-617.8, 678.4], [-616.0, 685.8], [-672.3, 699.9]]]], [{ ...plain, ...STONE }, [[[-658.6, 696.6], [-624.7, 688.1], [-623.0, 694.7], [-657.0, 703.2]]]], [{ ...tudor }, ["r9449789"]], [brick, ["w166155933", "w166155936", "w166155937"]]], also: ["r9449788", "w166155984"], draw: wren }),
  whewell: college({ building: "r2214089", name: "Whewell's Court", parts: [[tudor, ["r2214089"]], [tudor, ["r3240"]]] }),
  stjohns: college({ building: "w158913888", name: "St John's College", parts: [
    [red, ["w158913878", "w158913885"]], [red, ["w158913888"]], [red, ["w158913894", "w158913908", "w158913891"]], [{ ...hall, ...RED }, ["w158913875"]], [red, ["w158913910"]], [{ ...chapel, adjust: (list) => list.forEach((r) => { if (r.eave > 25) Object.assign(r, { eave: 16.6, ridge: 16.6, flat: true }); }) }, ["w158913949"]], [{ ...victorian }, ["w158913946"]]],
    draw(d, at) {
      gatehouse(d, at(-489.6, 755), { faces: -27, w: 10, l: 8.6, top: 15.6, r: 1.35, up: 2.6, arch: 3.2, high: 5.2, m: C.red });
      tower(d, { at: at(-513.4, 818.6), turn: -27 * rad, w: 12.2, z0: -1.5, z1: 41.2, corners: 1.5, pins: 5, mids: 1, lines: [17, 25.5, 39.4], stages: [{ y: 19, w: 2.2, h: 4.6, lights: 2, n: 2, edge: 0.16 }, { y: 27.4, w: 2.6, h: 10.6, lights: 2, kind: "bell", n: 2, edge: 0.15, transom: 0.5 }], top: "open", m: C.cream });
      lantern(d, at(-530.4, 801), 0.9, 14, 19.5);
    } }),
  newcourt: college({ building: "w158913912", name: "St John's College New Court", parts: [[tudor, ["w158913912"]], [{ kind: "cloister", top: "battlements" }, ["w158913917"]]],
    draw(d, at) {
      // The lantern over the middle, which students call the Wedding Cake.
      const c = at(-681.6, 872), turn = -15 * rad; tower(d, { at: c, turn, w: 8.4, z0: 18, z1: 23.6, stages: [{ y: 19.6, w: 1.5, h: 3, lights: 2, n: 3 }], pins: 3.4, mids: 1, top: "open" });
      lathe(d, C.cream, c, 8, [[2.6, 23], [2.6, 27]], turn); for (const p of ngon(c, 2.7, 8, turn)) pinnacle(d, p, 0.25, 25.4, 3, C.trim); lathe(d, C.lead, c, 8, [[2.7, 27], [2.1, 28.6], [1, 29.8], [0.3, 30.6], [0.05, 32]], turn);
      for (const [x, y] of [[-688, 883], [-668, 877.6], [-693.4, 864], [-672.2, 859]]) turret(d, at(x, y), 1.5, 12, 21.2, { m: C.cream, trim: C.trim, cap: "battlements" });
      gatehouse(d, at(-686.4, 842.6), { faces: 255, w: 7, l: 6.4, top: 8.8, r: 0.7, up: 1.6, arch: 3, high: 5, floors: 1, arms: false });
    } }),
  kings: college({ building: "w164708968", name: "King's College", parts: [
    [{ ...georgian }, ["w12688565"]], [tudor, ["w164708968", "w164848658", "w164830069", "w164848659", "w164848649", "w164830068"]], [{ ...tudor }, ["w164848632"]]], also: ["w164708972"],
    draw(d, at) {
      screen(d); founder(d, at(-572.6, 367.5)); const c = at(-527.6, 372.4);
      for (const y of [-8.6, 8.6]) tower(d, { at: [c[0] - y * sin(6.5 * rad), c[1] + y * cos(6.5 * rad)], turn: 6.5 * rad, w: 8.4, l: 7.6, z0: -1.5, z1: 10, stages: [{ y: 1.8, w: 2.6, h: 6.4, lights: 3, kind: "open", transom: 0.45 }], pins: 3, mids: 1 });
      gatehouse(d, c, { faces: 6, w: 10.6, l: 9, top: 11, r: 1.2, up: 3.4, cap: "dome", arch: 3.4, high: 5.6, floors: 1, arms: false, pins: 0 });
      lathe(d, C.trim, c, 8, [[2.3, 10.8], [2.3, 15.6], [2.6, 15.8], [2.6, 16.1]], 6 * rad); for (const f of around(ngon(c, 2.32, 8, 6 * rad))) d.k.pane(C.glass, f, f.long * 0.25, f.long * 0.75, 12, 15, 0.03); lathe(d, C.pale, c, 8, [[2.35, 16], [2.3, 17.2], [1.7, 18.6], [0.8, 19.6], [0.3, 20.4], [0.05, 22]], 6 * rad);
      for (const [x, y] of [[-559, 320.3], [-573, 318.8]]) lantern(d, at(x, y), 1.3, 17.2, 23.8, { m: C.trim, n: 6 });
      // The portico in the middle of Gibbs' Building, on both sides.
      const g = side([-611.9, 368.6], [-613.3, 356.6]); portico(d, side([-609.6, 356.4], [-608.2, 368.4]), 6, 11, 0, 14.4, { n: 4, out: 0.9, cap: "plain", rise: 2.6 }); portico(d, side([-622.2, 369.8], [-623.6, 357.8]), 6, 11, 0, 14.4, { n: 4, out: 0.9, cap: "plain", rise: 2.6 });
    } }),
  queens: college({ building: "w148215563", name: "Queens' College", parts: [
    [red, ["w148215563", "w148215564", "w148215565", "w148215562", "w148215550", "w148215567"]], [{ ...chapel, ...RED }, ["w148215571"]], [red, ["w148215548", "w148215552"]]],
    // The map has a covered way from the Mathematical Bridge through the range by the river.
    ways: [[3, 2.7, [-674.34, 138.32], [-664.24, 143.37]]],
    draw(d, at) { doorway(d, side([-673.8, 140], [-673, 138.7]), 0, 2.5, -0.4, 3.2, 2.6, 3.55); doorway(d, side([-665.3, 142.6], [-666.1, 143.8]), -1, 1.44, -1.4, 1.84, 2.6, 3.1); gatehouse(d, at(-595.6, 153.7), { faces: 14, w: 9, l: 8, top: 14.8, r: 1.35, up: 2.6, arch: 3, high: 5, m: C.red }); lantern(d, at(-607, 172.6), 0.8, 13, 19); } }),
  clare: college({ building: "w139308031", name: "Clare College", parts: [
    ...[["w139308031", "w139308035"], ["w139308032"], ["w139308028"]].map((ids) => [{ ...jacobean, top: "cornice", balustrade: true }, ids]), [classic, ["w139308033"]]],
    draw(d, at) { lantern(d, at(-642.3, 478.5), 2.6, 14, 21, { m: C.cream, base: 0.3 }); const t = tower(d, { at: at(-640.4, 456), turn: 12 * rad, w: 9, l: 9.6, z0: -1.5, z1: 15, m: C.cream, arch: { w: 3, h: 5, y: 0, rise: 1.5 }, top: "parapet", lines: [6.2, 10.8], stages: [{ y: 7, w: 1.5, h: 2.6, lights: 2, kind: "square", n: 3 }, { y: 11.4, w: 1.5, h: 2.4, lights: 2, kind: "square", n: 3 }] }); for (const f of [t.walls[0], t.walls[2]]) for (const u of [1.2, 2.6, f.long - 2.6, f.long - 1.2]) d.column(f, u, 0.45, 0.2, 6, 0.3, { cap: "plain", m: C.trim }); } }),
  trinityhall: college({ building: "w165737335", name: "Trinity Hall", parts: [
    [georgian, ["w165737335", "w165737331", "w165737338", "w165737336", "w151178512", "w165737328"]], [red, ["w165737340", "w165737326"]], [red, ["w151177819"]], [{ ...victorian, ...RED }, ["w165737334", "w165737333", "w165737329", "w165737330", "w165737339"]]] }),
  caius: college({ building: "w137017440", name: "Gonville & Caius College", parts: [
    [{ ...jacobean, dormers: true }, ["w137017440", "w137017443", "w13864058", "w137017439"]], [chapel, ["w137017451"]], [georgian, ["w137017454", "w137017445"]], [georgian, ["w137017426"]]],
    draw(d, at) {
      // Waterhouse's tower at the corner of the market, with its steep roof.
      const c = at(-490, 522.6), t = tower(d, { at: c, turn: -8 * rad, w: 7.4, z0: -1.5, z1: 21.6, stages: [{ y: 11, w: 1.5, h: 2.4, lights: 2, kind: "square", n: 2 }, { y: 17.4, w: 1.4, h: 3, lights: 2, n: 2 }], lines: [10.2, 16.6], turrets: { r: 0.95, up: 1.6, cap: "spire" }, top: "parapet" }); lathe(d, STONE.roof, c, 4, [[3.5, 21.6], [0.9, 28.4]], (45 - 8) * rad - PI / 4); lantern(d, c, 0.55, 28.3, 30.6);
      lantern(d, at(-525.5, 543), 1, 12.6, 20); honour(d);
    }, also: ["w137017447"] }),
  corpus: college({ building: "w148880402", name: "Corpus Christi College", parts: [
    [tudor, ["w148880379", "w148880386", "w148880387", "w148880390", "r2007578"]], [chapel, ["w148880405"]], [tudor, ["w148880402", "w148880396", "w148880393", "w148880391", "w148880395"]]],
    draw(d, at) { gatehouse(d, at(-488, 211.5), { faces: 189, w: 9.4, l: 8.6, top: 16.6, r: 1.1, up: 2, arch: 3, high: 5.4 }); } }),
  catharines: college({ building: "w157588872", name: "St Catharine's College", parts: [
    [{ ...brick, top: "eaves" }, ["w157588865", "w157588863", "w157588859", "w157588858", "w1386618897", "w157588902"]], [{ ...classic, ...RED }, ["w157588901"]]] }),
  pembroke: college({ reach: 4, building: "w136601297", name: "Pembroke College", parts: [
    [tudor, ["w136601297", "w136601301", "w140233528", "w136601296", "w15387748"]], [hall, ["w136601303"]], [classic, ["w136601302"]], [{ ...victorian, ...RED }, ["w15387749", "w31770339"]], [{ ...jacobean, dormers: true }, ["w136601299", "w136601300"]]],
    draw(d, at) {
      lantern(d, at(-437.8, 57.8), 1.5, 13, 21.4, { n: 6 });
      // The clock tower of the library, and the little spire of the Red Buildings.
      const c = at(-393.1, 63.7), t = tower(d, { at: c, turn: 25 * rad, w: 4.4, z0: -1.5, z1: 17.2, m: C.red, lines: [12.4], stages: [{ y: 5, w: 1.1, h: 1.8, lights: 1, kind: "square" }], top: "parapet" }); for (const f of t.walls) { d.k.hoop("paint #e9e4d6", f, [2.2, 14.8], [[1.1, 0.1], [0.02, 0.1]], 20); } lantern(d, c, 1.4, 17.6, 24);
      const e = at(-410.3, 29); lathe(d, C.red, e, 4, [[1.6, 10], [1.6, 16.6]], 20 * rad); lathe(d, STONE.roof, e, 4, [[1.9, 16.5], [0.08, 22]], 20 * rad);
    } }),
  peterhouse: college({ building: "w157556168", name: "Peterhouse", parts: [
    [georgian, ["w157556168", "w100408076", "w157556169", "w100408075"]], [{ ...chapel, top: "battlements" }, ["w23470613"]], [tudor, ["w23470484"]]] }),
  emmanuel: college({ building: "w161131062", name: "Emmanuel College", parts: [
    [georgian, ["w161131043", "w161131062", "w1258973305"]], [{ ...georgian, arcade: true, floors: 2 }, ["w161131044", "w161131045"]], [classic, ["w161131060"]], [tudor, ["w161131063", "w161131046", "w161131067", "w161131042"]], [{ ...plain }, ["w161131057"]]],
    draw(d, at) { lantern(d, at(-44.4, 314.2), 1.5, 13, 21.6); const f = side([-93, 293.4], [-86.8, 282.9]); portico(d, f, f.long / 2, 11, 0, 9.6, { n: 4, out: 1.6, rise: 2 }); } }),
  christs: college({ reach: 4, building: "w147487949", name: "Christ's College", parts: [
    [{ ...georgian, top: "battlements" }, ["w147487949", "w147487996", "w147487954", "w147488012"]], [chapel, ["w147488006"]], [hall, ["w147488010"]], [{ ...jacobean, top: "parapet" }, ["w147487969"]], [{ ...tudor }, ["w147487979"]]],
    draw(d, at) { gatehouse(d, at(-205.8, 478.2), { faces: 222, w: 8.6, l: 7.4, top: 12.4, r: 1.1, up: 2, arch: 2.8, high: 4.6, floors: 1 }); turret(d, at(-205.1, 516.5), 1.5, -1.5, 17.4, { m: C.cream, trim: C.trim, cap: "dome", lines: [6, 12] }); } }),
  sidney: college({ building: "w147456514", name: "Sidney Sussex College", parts: [
    [{ ...tudor, dormers: false }, ["w147456514", "w147456503", "w147456520", "w147456529", "w147456522"]], [{ ...chapel, buttress: 0, pinnacle: false }, ["w147456533"]], [{ ...jacobean, ...RED }, ["w13863631"]]] }),
  jesus: college({ reach: 4, building: "w161063746", name: "Jesus College", parts: [
    [red, ["r2153510", "w161063719", "w161063781", "w161063739", "w161063728", "w161063735"]], [red, ["w161063724"]], [{ ...chapel, pinnacle: false }, ["w161063775"]], [red, ["w161063746", "w161063754"]]],
    draw(d, at) {
      gatehouse(d, at(-106.6, 901), { faces: 262, w: 7.6, l: 7.2, top: 14.6, r: 0.8, up: 1.2, arch: 2.6, high: 4.6, m: C.red });
      tower(d, { at: at(-58.6, 890.7), turn: -2 * rad, w: 9.6, z0: 8, z1: 22.4, lines: [15.4], stages: [{ y: 10.8, w: 1.2, h: 3, lights: 1, n: 3 }, { y: 16.6, w: 1.7, h: 4.4, lights: 2, kind: "bell", n: 2 }], pins: 3, corners: 1, m: C.clunch });
    } }),
  magdalene: college({ building: "w137975134", name: "Magdalene College", parts: [
    [red, ["w137975134", "w137975131"]], [{ ...chapel, ...RED, pinnacle: false }, ["w137975137"]], [{ ...jacobean }, ["w23694476"]], [red, ["w137975128", "w23694402"]]] }),
  downing: college({ reach: 4, building: "w13221601", name: "Downing College", parts: [
    [{ ...georgian, top: "cornice", floors: 2 }, ["w13221601"]], [{ ...georgian, top: "cornice", floors: 2 }, ["w134800797"]]] }),
  newnham: college({ reach: 4, building: "w121538874", name: "Newnham College", parts: [
    [{ ...brick, top: "eaves" }, ["w121538874", "w121541418", "w160958904"]], [{ ...brick, top: "eaves" }, ["w125079761", "w125080874"]], [{ ...brick, top: "eaves" }, ["w160958903"]]],
    draw(d, at) { gatehouse(d, at(-1118.8, -154.4), { faces: 0, w: 14.4, l: 12.6, top: 13.6, r: 1.8, up: 1.6, cap: "dome", arch: 3.6, high: 4.6, m: C.red, trim: "stone #e2dccd" }); } }),
  selwyn: college({ reach: 4, building: "w112682547", name: "Selwyn College", parts: [
    [red, ["w112682547", "w112682559", "w112682573"]], [red, ["w112682566", "w138996685"]], [{ ...chapel, ...RED }, ["w112682557"]], [red, ["w112682552"]]],
    draw(d, at) { gatehouse(d, at(-1321, 0), { faces: 184, w: 10.4, l: 9.4, top: 16.6, r: 1.35, up: 2.8, arch: 3.2, high: 5.2, m: C.red }); lantern(d, at(-1286.3, -38.6), 1.1, 13.4, 20.4); for (const y of [-2.6, -10.6]) turret(d, at(-1256, y), 1.3, -1.5, 18.6, { m: C.red, trim: RED.trim, cap: "dome", lines: [6, 12] }); } }),
  girton: college({ building: "w155223719", name: "Girton College", parts: [
    [{ ...victorian, ...RED }, ["w155223719", "w155223721", "w155223722", "w155223723", "w155223724", "w155223765"]], [{ ...victorian, ...RED }, ["w155223732", "w155223735", "w155223737"]], [{ ...chapel, ...RED }, ["w155223752"]], [{ ...victorian, ...RED }, ["w155223757", "w155223728"]]],
    draw(d, at) { gatehouse(d, at(-2815.5, 3050), { faces: -127.8, w: 9.6, l: 9, top: 22, r: 1.2, up: 2.4, arch: 3.6, high: 5, floors: 3, arms: false, m: C.red }); lantern(d, at(-2781.7, 3096.4), 0.9, 15, 20); } }),
};
await run(LIST);
