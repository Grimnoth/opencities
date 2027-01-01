// Stanford Memorial Church: the mosaic front on the Main Quad, the nave, the square crossing tower, and the three rounded arms behind it.
// Plan, roofs and heights follow the USGS laser scan of 2020 (public domain). The front, openings, carving and colors are estimated from openly licensed photos on Wikimedia Commons and the Historic American Buildings Survey (CA-2172-A).
// Run with: node --experimental-strip-types site/scripts/art/stanford-memorial-church.mjs
import { box, grow, sides } from "./masonry.mjs";
import { CARVED, CUT, DARK, DOOR, FLOOR, GLASS, STONE, TURN, WOOD, campus, curve, face, latlon, put } from "./stanford-kit.mjs";
import { canvas, figure, palm } from "./stanford-mosaic.mjs";

const { PI, abs, cos, hypot, max, min, sin, sqrt } = Math;
const RED = "slate #b0563c", LEAD = "metal #5b5f60", STAIN = "glass #2f4a63", GOLD = "gold #c9a45a";
/** The middle of the court, and the church's place on its plan. The paving in front is 27.4 m above the sea. */
const QUAD = [37.427506, -122.170245], HERE = [0.4, -64], ZERO = 27.4, FOOT = -1.2;

/** The crowd on the hill, in its own meters: 20.2 wide, with y = 0 at 7 m above the paving. */
function sermon() {
  const c = canvas(20.4, 14.4, 1020, "#d4bc80");
  c.fill("#cbb175", -10.2, 10.2, 11.2, 14.4, (x, y) => (Math.floor(x * 3) + Math.floor(y * 3)) % 2 === 0);
  // Hills, then the grass of the slope.
  c.fill("#9db0a6", -4.6, -0.6, 8, 11, (x, y) => y < 8.4 + 1.9 * cos((x + 2.6) * 0.75)); c.fill("#a3a676", -10.2, 10.2, 0, 11, (x, y) => y < 9 - abs(x) * 0.32 + 0.35 * sin(x * 1.7)); c.fill("#8f9464", -10.2, 10.2, 0, 9, (x, y) => y < 7.4 - abs(x) * 0.4 + 0.3 * sin(x * 2.3 + 1)); c.fill("#ab9d6c", -10.2, 10.2, 0, 7, (x, y) => y < 5.6 - abs(x) * 0.28 + 0.25 * sin(x * 3.1));
  c.fill("#7d8a58", 3.8, 10.2, 5, 12, (x, y) => y < 10.8 - (x - 3.8) * 0.75 && y > 9.6 - (x - 3.8) * 0.95);
  palm(c, -2.9, 8.7, 2.2); palm(c, 1.5, 8.9, 2.9); palm(c, 2.2, 8.7, 2.3); palm(c, 3.1, 8.5, 2.6); palm(c, -4.3, 8, 1.7);
  for (const [i, w] of [2.6, 2.2, 1.8].entries()) c.fill(["#d9cfb3", "#e6dcc2", "#efe7d2"][i], -w, w, 7.35 + i * 0.22, 7.57 + i * 0.22);
  // People on both sides, larger toward the front.
  const crowd = [];
  for (let i = 0; i < 9; i++) crowd.push([-1.2 - i * 0.62, 8.1 - i * 0.34, 1.75], [1.0 + i * 0.66, 8.15 - i * 0.36, 1.75]);
  for (let i = 0; i < 7; i++) crowd.push([-2.9 - i * 0.74, 6.6 - i * 0.18, 2.05], [2.5 + i * 0.78, 6.6 - i * 0.2, 2.05]);
  for (let i = 0; i < 4; i++) crowd.push([-9.6 + (i % 2) * 0.95, 0.35 + i * 1.35, 2.2], [8.7 + (i % 2) * 0.95, 0.35 + i * 1.35, 2.2]);
  crowd.sort((a, b) => b[1] - a[1]).forEach(([x, y, t], i) => figure(c, x, y, t, i, { lean: x < 0 ? 0.12 : -0.12 }));
  c.oval("#ecd28a", -0.1, 10.15, 0.42); figure(c, -0.1, 8, 2.3, 8, { raise: true });
  c.fill("#3f5f86", -0.45, 0.35, 8.3, 9.6, (x, y) => x + 0.1 > (y - 8.1) * 0.28 - 0.1 && x < 0.22);
  return c.save();
}
/** Vines on gold with a pair of angels in each gap, over the three doors. */
function vines() {
  const c = canvas(20.4, 4.4, 1020, "#cdb883");
  for (let i = -13; i <= 13; i++) for (let j = 0; j < 6; j++) { const x = i * 0.78 + (j % 2) * 0.39, y = 0.3 + j * 0.78; c.oval("#8f9267", x, y, 0.33); c.oval("#cdb883", x, y, 0.27); c.oval("#a39c6c", x + 0.05, y, 0.17); c.oval("#d6c491", x + 0.07, y, 0.11); }
  for (const x of [-9.1, -2.95, 2.95, 9.1]) { c.oval("#aeb9b0", x, 3, 0.8, 0.95); figure(c, x - 0.25, 2.2, 1.5, 0); figure(c, x + 0.25, 2.2, 1.5, 3); for (const e of [-1, 1]) c.oval("#e9e0c8", x + e * 0.62, 3.1, 0.18, 0.5); }
  return c.save();
}

function draw(fine) {
  const c = campus(fine), { k, s, o } = c, n = fine ? 28 : 12;
  front(); nave(); arms(); tower(); extras();
  k.move(0, 0, HERE[1]);
  k.turn(TURN);
  return k;

  /** Stone around a bend, cut into short pieces. */
  function round(f, y0, y1, holes, step = 1.3) {
    const w = f.long / 2, cuts = [-w, ...holes.flatMap((h) => [h.u0 - 0.05, h.u1 + 0.05]), w];
    for (let i = 0; i + 1 < cuts.length; i++) { const m = i % 2 ? 1 : max(1, Math.ceil((cuts[i + 1] - cuts[i]) / (fine ? step : 5))); for (let j = 0; j < m; j++) { const a = cuts[i] + ((cuts[i + 1] - cuts[i]) * j) / m, b = cuts[i] + ((cuts[i + 1] - cuts[i]) * (j + 1)) / m; k.wall(STONE, f, a, b, y0, y1, 0, i % 2 ? holes.filter((h) => h.u0 > a && h.u1 < b) : []); } }
  }
  /** One tall round-headed window, and a pair of small ones over it. */
  function tall(f, u, y, w, h, deep = 0.45) { return { u0: u - w / 2, u1: u + w / 2, y0: y, y1: y + h, deep, arch: true, side: CUT, fill(_, d) { c.arch(STAIN, f, u, w / 2, y + h - w / 2, y, d, 10); if (w > 1) for (const t of [y + h * 0.33, y + h * 0.62]) k.pane(LEAD, f, u - w / 2, u + w / 2, t, t + 0.07, d + 0.02); } }; }
  function bay(f, middles, low, high, bend) {
    const lower = low ? middles.map((u) => tall(f, u, ...low)) : [], split = 10.2, w = f.long / 2;
    const upper = middles.flatMap((u) => [-0.62, 0.62].map((e) => tall(f, u + e, ...high, 0.35)));
    const lay = (y0, y1, holes) => (bend ? round(f, y0, y1, holes) : k.wall(STONE, f, -w, w, y0, y1, 0, holes));
    if (!fine) { lay(FOOT, 14.7, []); for (const u of middles) { if (low) c.arch(STAIN, f, u, low[1] / 2, low[0] + low[2] - low[1] / 2, low[0], 0.06, 5); c.arch(STAIN, f, u, 0.95, high[0] + high[2] - 0.95, high[0], 0.06, 4); } return; }
    lay(FOOT, split, lower); lay(split, 14.7, upper);
    const parts = bend ? 18 : 1;
    for (let i = 0; i < parts; i++) for (const [y, h] of [[split - 0.1, 0.3], [2.3, 0.25]]) k.mould(CUT, f, -w + (2 * w * i) / parts, -w + (2 * w * (i + 1)) / parts, [[0, y], [0.16, y + 0.06], [0.16, y + h], [0, y + h + 0.08]]);
    for (const u of middles) if (low) k.hoop(CUT, f, [u, low[0] + low[2] - low[1] / 2], [[low[1] / 2 + 0.42, 0], [low[1] / 2 + 0.42, 0.06], [low[1] / 2, 0.06]], 14, 0, 0.5);
  }

  function front() {
    const f = face([10.25, -40], [-10.25, -40]), gable = (e = 0) => [[-10.25, 6.7], [10.25, 6.7], [10.25, 13.8 + e], [0, 21.4 + e], [-10.25, 13.8 + e]];
    const doors = [[-5.35, 1.22, 2.55], [0, 1.6, 2.55], [5.35, 1.22, 2.55]], outer = [[-5.35, 2.55], [0, 2.95], [5.35, 2.55]];
    k.slab(STONE, f, gable(), -0.9, 0);
    if (fine) {
      k.wall(STONE, f, -10.25, 10.25, FOOT, 6.7, 0, doors.map(([u, r, y]) => ({ u0: u - r, u1: u + r, y0: 0.32, y1: y + r, deep: 2.2, arch: true, side: CUT, fill(_, d) { c.arch(DARK, f, u, r, y, 0.3, d, 10); k.pane(DOOR, f, u - r * 0.72, u + r * 0.72, 0.3, 2.9, d + 0.05); k.pane(DARK, f, u - 0.04, u + 0.04, 0.3, 2.9, d + 0.08); } })));
      for (const [i, [u, r]] of outer.entries()) {
        const y = doors[i][2], q = doors[i][1];
        k.hoop(CARVED, f, [u, y], [[r, 0], [r, 0.3], [r - 0.12, 0.36], [q + 0.62, 0.3], [q + 0.55, 0.16], [q + 0.1, 0.12], [q, 0]], 26, 0, 0.5);
        // Carving on the wide ring.
        for (let j = 0; j < 22; j++) { const a = ((j + 0.5) / 22) * PI, m = (r + q + 0.55) / 2; k.hoop(CUT, f, [u + m * cos(a), y + m * sin(a)], [[0.17, 0.34], [0.12, 0.4], [0.05, 0.36]], 6); }
        for (const e of [-1, 1]) { const p = f.at(u + e * (q + 0.2), 0, 0.12); k.turned(CARVED, p[0], -p[2], [[0.24, 0], [0.24, 0.35], [0.15, 0.45], [0.14, 2.15], [0.25, 2.5]], 10); }
      }
      // Fluted piers between the doors.
      for (const [a, b] of [[-2.75, -1.95], [1.95, 2.75], [-7.7, -7], [7, 7.7]]) { k.block(CUT, f, a, b, 0, 2.2, 0, 0.3); k.block(CARVED, f, a - 0.16, b + 0.16, 2.2, 2.6, 0, 0.42); k.block(CUT, f, a - 0.1, b + 0.1, FOOT, 0.35, 0, 0.42); for (let u = a + 0.12; u < b; u += 0.16) k.pane(STONE, f, u, u + 0.06, 0.45, 2.1, 0.31); }
      for (const [a, b] of [[-10.25, -7.7], [7.7, 10.25]]) k.block(CARVED, f, a, b, 2.2, 2.55, 0, 0.14);
      for (let i = 0; i < 2; i++) k.block(FLOOR, f, -8.6 - i * 0.4, 8.6 + i * 0.4, FOOT, 0.3 - i * 0.15, 0, 0.9 + i * 0.4);
    } else { k.pane(STONE, f, -10.25, 10.25, FOOT, 6.7, 0); for (const [i, [u, r]] of outer.entries()) { c.arch(CARVED, f, u, r, 2.55, 0, 0.1, 6); c.arch(DARK, f, u, doors[i][1], 2.55, 0, 0.2, 6); } }
    // Pictures fill the wall between the arches and the ledge, and the whole gable.
    const low = k.addPicture(vines(), "stone", false), high = k.addPicture(sermon(), "stone", false), strips = fine ? 80 : 24;
    if (fine) {
      const under = (u) => max(2.55, ...outer.map(([m, r]) => (abs(u - m) < r ? 2.55 + sqrt(r * r - (u - m) ** 2) : 0)));
      for (let i = 0; i < strips; i++) { const [a, b] = [i, i + 1].map((q) => -10.2 + (20.4 * q) / strips), y = min(under(a), under(b)); if (y < 6.5) k.picture(low, f, [0, 4.55], 0.04, [[a, under(a) - 4.55], [b, under(b) - 4.55], [b, 2.05], [a, 2.05]], [20.4, 4.4]); }
      k.picture(high, f, [0, 14.2], 0.04, [[-10.15, -7.1], [10.15, -7.1], [10.15, -0.45], [0, 7.05], [-10.15, -0.45]], [20.4, 14.4]);
    } else {
      // Bands of color stand for the crowd from far away.
      k.slab("stone #cbb47c", f, [[-10.1, 14], [10.1, 14], [0, 21.1]], 0, 0.05); k.slab("stone #b3a076", f, [[-10.1, 7], [10.1, 7], [10.1, 13.7], [6, 16.7], [-6, 16.7], [-10.1, 13.7]], 0, 0.08);
    }
    // The ledge with its small arches.
    for (const [m, y0, y1, d] of [[CARVED, 6.55, 6.75, 0.2], [CUT, 6.75, 7, 0.36], [CARVED, 7, 7.12, 0.26]]) k.block(m, f, -10.4, 10.4, y0, y1, 0, d);
    if (fine) k.row(CUT, f, -10.3, 10.3, 0.62, 0.22, 6.2, 6.55, 0, 0.24);
    // The window group: a panelled base, small lights on columns, the great window, and carved arches over all.
    k.block(CUT, f, -7.6, 7.6, 7.12, 8.6, 0, 0.3); k.block(CARVED, f, -7.75, 7.75, 8.6, 8.85, 0, 0.42);
    if (fine) for (const [a, b] of [[-7.3, -6.2], [-5.95, -4.85], [-4.6, -3.5], [-2, 2], [3.5, 4.6], [4.85, 5.95], [6.2, 7.3]]) { k.pane(STONE, f, a, b, 7.4, 8.35, 0.31); }
    k.block(CUT, f, -7.6, 7.6, 8.85, 11.4, 0, 0.12);
    for (const e of [-1, 1]) for (const m of [4.2, 5.45, 6.7]) { c.arch(STAIN, f, e * m, 0.39, 11.1, 8.85, 0.15, fine ? 8 : 3); if (fine) k.hoop(CUT, f, [e * m, 11.1], [[0.62, 0.12], [0.62, 0.3], [0.39, 0.3], [0.39, 0.12]], 10, 0, 0.5); }
    if (fine) for (const e of [-1, 1]) for (const m of [3.58, 4.82, 6.07, 7.32]) { const p = f.at(e * m, 0, 0.28); k.turned(CARVED, p[0], -p[2], [[0.2, 8.85], [0.12, 9.05], [0.11, 10.75], [0.22, 11.05]], 8); }
    c.arch(STAIN, f, 0, 1.97, 11.12, 8.85, 0.16, fine ? 20 : 8);
    if (fine) { for (const u of [-1.2, -0.45, 0.4, 1.15]) k.pane(LEAD, f, u, u + 0.06, 8.85, 11.12 + sqrt(max(0, 1.97 ** 2 - u * u)) * 0.96, 0.19); for (const y of [9.6, 10.35, 11.1]) k.pane(LEAD, f, -1.97, 1.97, y, y + 0.06, 0.19); k.hoop(LEAD, f, [0, 11.12], [[1.15, 0.2], [1.08, 0.2]], 20, 0, 0.5); }
    for (const e of [-1, 1]) { k.block(CARVED, f, e * 3 - 0.55, e * 3 + 0.55, 8.85, 11.1, 0, 0.3); if (fine) for (const u of [-0.35, -0.12, 0.12, 0.35]) k.pane(CUT, f, e * 3 + u - 0.04, e * 3 + u + 0.04, 9, 10.8, 0.31); }
    // The outline of the carved band: two low shoulders and a high round middle.
    const mid = fine ? 28 : 10, shoulder = [[7.85, 11.35], [7.85, 12], [7.4, 12.5], [3.35, 12.5]], arc = (r, i) => [r * cos((i / mid) * PI), 11.25 + r * sin((i / mid) * PI)];
    for (const e of [-1, 1]) { const p = [[3, 11.35], ...shoulder].map(([u, y]) => [e * u, y]); k.slab(CARVED, f, e > 0 ? p : [...p].reverse(), 0, 0.34); }
    k.hoop(CARVED, f, [0, 11.25], [[3.35, 0], [3.35, 0.42], [3.1, 0.5], [2.45, 0.42], [2.3, 0.3], [1.97, 0.16]], mid, 0, 0.5);
    if (fine) { for (let i = 0; i < 24; i++) { const [u, y] = [2.78 * cos(((i + 0.5) / 24) * PI), 11.25 + 2.78 * sin(((i + 0.5) / 24) * PI)]; k.hoop(CUT, f, [u, y], [[0.17, 0.47], [0.11, 0.53], [0.04, 0.48]], 6); } for (const e of [-1, 1]) for (let i = 0; i < 10; i++) k.hoop(CUT, f, [e * (3.7 + i * 0.42), 11.95], [[0.18, 0.35], [0.12, 0.41], [0.04, 0.36]], 6); }
    // The gable's edges, their end blocks, and the cross.
    for (const e of [-1, 1]) {
      const a = [e * 10.5, 13.75], b = [0, 21.55], strip = [[a[0], a[1] - 0.25], [b[0], b[1] - 0.25], [b[0], b[1] + 0.25], [a[0], a[1] + 0.25]];
      k.slab(CUT, f, e < 0 ? strip : [...strip].reverse(), -1, 0.28);
      k.block(CARVED, f, min(e * 9.95, e * 10.75), max(e * 9.95, e * 10.75), 12.5, 13.95, -0.6, 0.4);
      if (fine) for (let i = 1; i < 34; i++) { const t = i / 34, p = f.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.33, 0.12); s.bar(CARVED, p, [p[0], p[1] - 0.18, p[2]], 0.14); }
    }
    k.hoop(CARVED, f, [0, 22], [[0.6, -0.5], [0.6, 0], [0.25, 0], [0.25, -0.5]], fine ? 20 : 8); k.hoop(CARVED, f, [0, 22], [[0.25, -0.5], [0.6, -0.5]], fine ? 20 : 8);
    k.block(CARVED, f, -0.16, 0.16, 22.5, 24.2, -0.4, -0.1); k.block(CARVED, f, -0.72, 0.72, 23.3, 23.62, -0.4, -0.1);
    if (fine) for (const [u, y] of [[-0.72, 23.46], [0.72, 23.46], [0, 24.15]]) k.block(CARVED, f, u - 0.24, u + 0.24, y - 0.24, y + 0.24, -0.42, -0.08);
  }

  function nave() {
    const slope = (x) => 21.1 - abs(x) * 0.7;
    // The wide part behind the front, with its two stair turrets.
    for (const [w, y0, y1, holes] of [[10.6, -50.6, -40.4, []], [8.9, -68.5, -50.6, c.spread(-8, 5, 4.2)]]) {
      for (const e of [1, -1]) { const f = e > 0 ? face([w, y0], [w, y1]) : face([-w, y1], [-w, y0]); if (holes.length) bay(f, holes.map((u) => e * u), null, [11.2, 0.75, 2.2]); else k.pane(STONE, f, -f.long / 2, f.long / 2, FOOT, slope(w), 0); }
      o.ridge("v", y0 - (w > 10 ? 0 : 0.2), y1, [[-w - 0.45, slope(w + 0.45)], [0, 21.1], [w + 0.45, slope(w + 0.45)]], { mat: RED, under: WOOD, thick: 0.25 });
      if (w > 10) { const b = face([-w, y0], [w, y0]); k.slab(STONE, b, [[-w, FOOT], [w, FOOT], [w, slope(w)], [0, 20.9], [-w, slope(w)]], -0.2, 0); }
    }
    for (const e of [-1, 1]) {
      k.turned(STONE, e * 10, -48.3, [[2.05, FOOT], [2.05, 14.2]], fine ? 18 : 8); k.turned(RED, e * 10, -48.3, [[2.35, 14.15], [1.2, 16.1], [0.05, 17.4]], fine ? 18 : 8);
      // The low aisle beside the nave.
      const f = e > 0 ? face([11.7, -63.8], [11.7, -50.6]) : face([-11.7, -50.6], [-11.7, -63.8]);
      c.wall(f, -6.6, 6.6, FOOT, 8.9, c.spread(-6, 6, 3).map((u) => tall(f, u, 3.2, 1, 3.2)));
      const at = (x, y, z) => [e * x, z, -y], q = [at(12.1, -63.8, 8.85), at(12.1, -50.6, 8.85), at(8.8, -50.6, 10.6), at(8.8, -63.8, 10.6)];
      s.quad(RED, ...(e > 0 ? q : [...q].reverse())); const g = [at(12.1, -63.8, 8.65), at(12.1, -50.6, 8.65), at(12.1, -50.6, 8.85), at(12.1, -63.8, 8.85)]; s.quad(WOOD, ...(e > 0 ? g : [...g].reverse()));
    }
  }

  function arms() {
    const eave = 14.75, top = 21, R = 9.3, r = 8.75, m = fine ? 26 : 10;
    // West, east and south: straight walls, then half a circle. `d` is the way out in degrees.
    for (const [x, y, d, start, high] of [[15, -77.7, 0, 9, top], [-15, -77.7, 180, 9, top], [0, -90.2, 270, 3, 20.6]]) {
      const t = (d * PI) / 180, out = [cos(t), sin(t)], side = [-sin(t), cos(t)], P = (a, b) => [x + out[0] * a + side[0] * b, y + out[1] * a + side[1] * b], back = d === 270 ? -3 : -(15 - 9);
      const bend = curve([x, y], r, d - 90, d + 90);
      bay(bend, c.spread(-bend.long / 2, bend.long / 2, bend.long / 5), [3.6, 1.75, 5.4], [11, 0.78, 2.4], true);
      for (const f of [face(P(back, -r), P(0, -r)), face(P(0, r), P(back, r))]) k.pane(STONE, f, -f.long / 2, f.long / 2, FOOT, eave, 0);
      const at = ([p, q], z) => [p, z, -q], rim = Array.from({ length: m + 1 }, (_, i) => { const a = ((i / m - 0.5) * PI); return P(R * cos(a), R * sin(a)); }), tip = P(0, 0), root = P(back - 0.5, 0);
      s.quad(RED, at(P(back - 0.5, -R), eave), at(rim[0], eave), at(tip, high), at(root, high)); s.quad(RED, at(rim[m], eave), at(P(back - 0.5, R), eave), at(root, high), at(tip, high));
      // The half cone swells a little, as the scan shows.
      const half = rim.map(([p, q]) => [(p + tip[0]) / 2, (q + tip[1]) / 2]), rise = (i) => eave + (high - eave) * (i % m ? 0.53 : 0.5);
      const line = [P(back - 0.5, -R), ...rim, P(back - 0.5, R)];
      for (let i = 0; i < m; i++) { s.quad(RED, at(rim[i], eave), at(rim[i + 1], eave), at(half[i + 1], rise(i + 1)), at(half[i], rise(i))); s.tri(RED, at(half[i], rise(i)), at(half[i + 1], rise(i + 1)), at(tip, high)); }
      for (let i = 0; i + 1 < line.length; i++) { s.quad(WOOD, at(line[i], eave - 0.25), at(line[i + 1], eave - 0.25), at(line[i + 1], eave), at(line[i], eave)); }
      if (fine) for (let i = 0; i <= m * 2; i++) { const a = (i / (m * 2) - 0.5) * PI; s.bar(WOOD, at(P(8.7 * cos(a), 8.7 * sin(a)), eave - 0.33), at(P(9.22 * cos(a), 9.22 * sin(a)), eave - 0.33), 0.13, 0.16); }
      k.lid(WOOD, line, eave - 0.24, true);
    }
    // Four flat corners between the arms.
    for (const e of [-1, 1]) for (const [y0, y1] of [[-69.6, -63.6], [-92, -86]]) {
      const plan = e > 0 ? box(8.2, 14, y0, y1) : box(-14, -8.2, y0, y1);
      for (const f of sides(plan)) c.wall(f, -f.long / 2, f.long / 2, FOOT, 14.3, f.out[0] * e > 0.5 || abs(f.out[1]) > 0.5 ? [tall(f, 0, 4.4, 0.8, 2.4), tall(f, 0, 10.6, 0.7, 2)] : []);
      k.ledge(CUT, plan, [[0, 13.8], [0.25, 14], [0.25, 14.45], [-0.3, 14.45], [-0.3, 14.1]]); k.lid(FLOOR, plan, 14.1);
    }
  }

  function tower() {
    const H = 8.95, mid = -77.7, plan = box(-H, H, mid - H - 0.4, mid + H);
    for (const f of sides(plan)) {
      const w = f.long / 2;
      c.wall(f, -w, w, 14, 22.3, [-7.6, -6.7, 6.7, 7.6].map((u) => tall(f, u, 19.2, 0.5, 2)));
      if (fine) { k.mould(CUT, f, -w, w, [[0, 21.55], [0.2, 21.7], [0.2, 21.95], [0, 22]]); k.row(WOOD, f, -w, w, 0.8, 0.16, 22.1, 22.28, 0, 0.45); }
    }
    c.hip([-9.45, 9.45, mid - 9.85, mid + 9.45], 22.5, 0.58, { top: 26, mat: RED });
    // The louvered lantern with its glass roof.
    k.ledge(LEAD, box(-3.5, 3.5, mid - 3.7, mid + 3.3), [[0, 25.6], [0, 26.6]]);
    if (fine) for (const f of sides(box(-3.5, 3.5, mid - 3.7, mid + 3.3))) for (let y = 26; y < 26.6; y += 0.17) k.pane(DARK, f, -3.4, 3.4, y, y + 0.07, 0.02);
    c.hip([-3.65, 3.65, mid - 3.85, mid + 3.45], 26.62, 0.42, { mat: "glass #8b9a9c", thick: 0.1, bars: false });
    if (fine) for (let i = -3; i <= 3; i++) for (const e of [-1, 1]) { s.bar(LEAD, [i, 26.68, -(mid - 0.2 + e * 3.65)], [0, 28.12, -(mid - 0.2)], 0.07); s.bar(LEAD, [e * 3.65, 26.68, -(mid - 0.2 + i)], [0, 28.12, -(mid - 0.2)], 0.07); }
    k.turned(LEAD, 0, mid - 0.2, [[0.4, 28], [0.3, 28.3], [0.02, 28.5]], 8);
  }

  function extras() {
    const cone = (x, y, r, eave, top) => { const f = curve([x, y], r, 0, 360), list = r > 3 ? c.spread(-f.long / 2, f.long / 2, 3.4).map((u) => tall(f, u, 1.8, 0.8, 2)) : []; if (fine) round(f, FOOT, eave, list, 1); else k.turned(STONE, x, y, [[r, FOOT], [r, eave]], 8); k.turned(RED, x, y, [[r + 0.4, eave - 0.15], [r + 0.4, eave], [0.05, top]], fine ? 24 : 8); };
    // The round vestry and the walk that leads to it, then the small round porches.
    cone(-22, -94.4, 5, 5.3, 9.2);
    const w = face([-16.4, -92.8], [-13.8, -88]), b = face([-16.6, -85.4], [-19.6, -90]);
    for (const f of [w, b]) c.wall(f, -f.long / 2, f.long / 2, FOOT, 5.2, []);
    const at = (x, y, z) => [x, z, -y]; s.quad(RED, at(-16.2, -93, 5.2), at(-13.4, -87.8, 5.2), at(-14.8, -86.6, 7.8), at(-18.6, -91.6, 7.8)); s.quad(RED, at(-16.2, -85, 5.2), at(-20, -90, 5.2), at(-18.6, -91.6, 7.8), at(-14.8, -86.6, 7.8));
    for (const e of [-1, 1]) { cone(e * 15.6, -67, 1.9, 5, 7.2); cone(e * 9.7, -93.2, 1.7, 5.2, 7.6); }
  }
}

await put("stanford-memorial-church", latlon(QUAD, HERE), ZERO, draw, { building: "w836474103", name: "Memorial Church", facts: { w836474103: "Memorial Church" }, notes: "Plan, roofs and heights follow the USGS laser scan of 2020. Arches, windows and carving are estimated from openly licensed photos on Wikimedia Commons. The mosaic is our own drawing in its colors, and copies no photo." });
