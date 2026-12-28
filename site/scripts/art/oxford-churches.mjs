// Draws Oxford's churches and the chapels that stand out of its skyline: node site/scripts/art/oxford-churches.mjs places/gb/oxford, with names at the end to do only those.
// Every roof, wall and tower height is read from the laser scan of early 2023. Tracery, buttresses and pinnacles are drawn from what is known of each church, at likely sizes.
import { M, lathe, ngon, pinnacle, side, spire, turret } from "./college-kit.mjs";
import { church, great } from "./church-kit.mjs";
import { around, bays, grow } from "./london-kit.mjs";
import { OLD, STONE, run } from "./oxford.mjs";

const stone = { ...STONE, roof: M.lead }, old = { ...OLD, roof: M.lead }, { cos, sin, PI } = Math;
const NOTES = "Roofs, walls and towers have the heights of the Environment Agency's laser scan of early 2023. The tracery, buttresses and pinnacles are drawn at likely sizes, not measured.";
const holy = (o) => ({ notes: NOTES, ...o });
/** Pinnacles in a ring around a spire's foot. */
const crown = (d, c, r, n, z, tall, m, turn = 0, wide = 0.32) => { for (let i = 0; i < n; i++) { const a = turn + (i / n) * 2 * PI; pinnacle(d, [c[0] + r * cos(a), c[1] + r * sin(a)], wide, z, tall, m, a); } };

const LIST = {
  stmary: holy({ building: "w60903337", name: "University Church of St Mary the Virgin", also: ["w60903337"], draw(d) {
    const z = 62.5, aisle = { w: 2.6, y: 2.6, h: 4.6, lights: 4, rise: 1.5 }, c = church(d, { at: [-53.8, -25.4], turn: 12.7, z }, stone, [
      // The nave with its clerestory, and the chancel, which is as high.
      { u: [-22.6, 0.5], v: [-7.2, 0.8], h: [0, 14.2], ridge: 15, bays: 6, win: { w: 2.3, y: 9.7, h: 3.4, lights: 3, rise: 1.2 }, ends: { w: { w: 5.2, y: 3.4, h: 9.6, lights: 7, transom: 0.45 } }, top: "battlements", buttress: 0.5, plain: "we", pin: 2.6, cap: 14 },
      { u: [0.5, 26.6], v: [-8.4, 0.8], h: [0, 14.2], ridge: 15, bays: 5, win: { w: 2.7, y: 4.4, h: 8.2, lights: 3, transom: 0.45, rise: 1.8 }, ends: { e: { w: 5.4, y: 4, h: 9.2, lights: 7, transom: 0.45 } }, top: "battlements", buttress: 1.1, pin: 2.8 },
      { u: [-22.6, 4.4], v: [-13, -7.2], h: [0, 8.6], ridge: 9.3, roof: "lean", high: "n", bays: 6, win: { s: { ...aisle, n: 6 }, w: { ...aisle, n: 1 }, e: { ...aisle, n: 1 } }, buttress: 0.9, pin: 2.6, skip: "n", top: "battlements" },
      { u: [-22.6, -2.6], v: [0.8, 6.2], h: [0, 8.6], ridge: 9.3, roof: "lean", high: "s", bays: 5, win: { n: { ...aisle, n: 5 }, w: { ...aisle, n: 1 } }, buttress: 0.9, pin: 2.6, skip: "s", top: "battlements" },
      // The old Convocation House beside the tower, with rooms over it, and Brome's chapel.
      { u: [8.2, 25], v: [0.8, 13.9], h: [0, 9.6], ridge: 10.2, roof: "flat", bays: 4, win: { n: [{ w: 2, y: 1.4, h: 2.8, lights: 2 }, { w: 2.2, y: 5.2, h: 3.4, lights: 3 }], e: [{ w: 2, y: 1.4, h: 2.8, lights: 2, n: 3 }, { w: 2.2, y: 5.2, h: 3.4, lights: 3, n: 3 }] }, buttress: 0.7, skip: "s", top: "battlements" },
      { u: [-16.2, -1], v: [6.2, 13.9], h: [0, 8.6], ridge: 9, roof: "flat", bays: 3, win: { n: { ...aisle, n: 3 }, w: { ...aisle, n: 1 } }, buttress: 0.8, skip: "s", top: "battlements" },
    ]);
    // The tower stands beside the nave. Its spire rises out of a crowd of pinnacles and statues.
    const t = c.tower([3.4, 8.6], { w: 10, z1: 27, corners: 1.5, top: "open", lines: [9.5, 18], stages: [{ y: 3, h: 5, w: 2.6, lights: 3, sides: [1] }, { y: 11.5, h: 4, w: 1.6, lights: 2 }, { y: 19.4, h: 6, w: 2.1, n: 2, kind: "bell", transom: 0.5, edge: 0.18 }] }), top = z + 27, m = c.p([3.4, 8.6]), a = c.turn();
    for (const [i, e] of [[0, 4.3], [1, 3.4]]) crown(d, m, e * Math.SQRT2, 4, top - 0.2 + i * 0.6, 8.6 + i * 2.6, STONE.trim, a + PI / 4, 0.62 - i * 0.1);
    crown(d, m, 4.7, 4, top, 5.4, STONE.trim, a, 0.42); crown(d, m, 5.2, 8, top, 4.4, STONE.trim, a + PI / 8, 0.3);
    lathe(d, STONE.wall, m, 8, [[3.9, top], [3.8, top + 2.2]], a); spire(d, m, 3.75, top + 2.2, z + 57.3, { m: STONE.wall, trim: STONE.trim, turn: a, rows: [{ z: top + 2.4, h: 5.2, w: 1.5 }, { z: top + 9.4, h: 3, w: 0.95 }, { z: top + 15.4, h: 1.9, w: 0.6 }] });
    // The porch on the High Street has twisted columns and a broken pediment over them.
    const f = c.p, wall = d.k, front = side(f([-19, -15.6]), f([-12, -15.6]));
    for (const [u0, u1, y0, y1, e0, e1] of [[0, 7, -1.5, 7.6, -2.7, 0]]) { wall.wall(STONE.wall, front, u0, u1, z + y0, z + y1, 0, [{ u0: 2.3, u1: 4.7, y0: z + 0.2, y1: z + 4.4, deep: 1.2, arch: true, fill: (h, e) => wall.pane(M.door, front, h.u0, h.u1, h.y0, h.y1, e) }]); for (const u of [u0, u1]) wall.block(STONE.wall, front, u - 0.3, u + 0.3, z + y0, z + y1, e0, e1 - 0.01); wall.block(M.lead, front, u0 - 0.2, u1 + 0.2, z + y1, z + y1 + 0.25, e0, 0.3); }
    for (const u of [0.75, 1.7, 5.3, 6.25]) { const [x, y] = front.plan(u, 0.6); for (let i = 0; i < 16; i++) { const q = (j) => { const w = (j / 16) * 6 * PI; return [x + 0.1 * cos(w), y + 0.1 * sin(w), z + 1.3 + (j / 16) * 3.5]; }; d.limb(STONE.trim, q(i), q(i + 1), 0.24, 0.24, 8); } wall.block(STONE.trim, front, u - 0.4, u + 0.4, z - 1, z + 1.3, 0, 1); wall.block(STONE.trim, front, u - 0.36, u + 0.36, z + 4.8, z + 5.2, 0, 0.96); }
    for (const [p, q] of [[0.3, 2.1], [4.9, 6.7]]) d.cornice(front, p, q, z + 5.9, { out: 1.2, h: 0.7, m: STONE.trim }); d.pediment(front, 3.5, 3.1, z + 6, 1.7, 0, 0.7, { m: STONE.wall, trim: STONE.trim, curved: true, thick: 0.4, out: 0.35 }); d.figure(...front.plan(3.5, 0.75), z + 5.4, 2.1, STONE.trim);
  } }),
  cathedral: holy({ building: "w931780662", name: "Christ Church Cathedral", also: ["w931780662"], draw(d) {
    const z = 60.6, s = { ...old }, small = { w: 1.7, y: 2.2, h: 4, lights: 2, rise: 1.4 }, clear = { w: 1.6, y: 9.4, h: 2.8, lights: 2, rise: 1.2 }, c = church(d, { at: [-116.4, -320.6], turn: 0, z }, s, [
      { u: [-28, -4.4], v: [-5.2, 3.2], h: [0, 13], ridge: 14.2, bays: 5, win: clear, ends: { w: { w: 3.4, y: 3, h: 8, lights: 4 } }, top: "battlements" },
      { u: [3.6, 27.3], v: [-5.2, 3.2], h: [0, 13], ridge: 14.4, bays: 5, win: clear, ends: { e: { r: 2.1, y: 9.6, spokes: 10 } }, top: "battlements", buttress: 0.7, plain: "ns", pin: 3 },
      { u: [-5, 3.8], v: [3.2, 18.8], h: [0, 12.6], ridge: 14.3, along: "v", bays: 3, win: { ...clear, y: 9 }, ends: { n: { w: 4.6, y: 3.4, h: 8.2, lights: 5 } }, top: "battlements", buttress: 0.8, plain: "ew", pin: 2.6, skip: "s" },
      { u: [-5, 3.8], v: [-20.8, -5.2], h: [0, 12.8], ridge: 14.2, along: "v", bays: 3, win: { ...clear, y: 9 }, ends: { s: { w: 3.2, y: 7.4, h: 4.4, lights: 3 } }, top: "battlements", skip: "n" },
      { u: [-23, -5], v: [3.2, 7.4], h: [0, 8.2], ridge: 9.2, roof: "lean", high: "s", bays: 4, win: { n: { ...small, n: 4 }, w: { ...small, n: 1 } }, skip: "s", buttress: 0.6 },
      { u: [-22, -5], v: [-9.6, -5.2], h: [0, 8.2], ridge: 9.2, roof: "lean", high: "n", bays: 4, win: { s: { ...small, n: 4 }, w: { ...small, n: 1 } }, skip: "n" },
      { u: [3.8, 23.6], v: [3.2, 7.4], h: [0, 8.8], ridge: 9.8, roof: "lean", high: "s", bays: 4, win: { e: { ...small, n: 1 } }, skip: "sn" },
      { u: [3.8, 22.7], v: [7.4, 13], h: [0, 9.8], ridge: 12.2, bays: 4, win: { n: { ...small, n: 4 } }, ends: { e: { w: 3.2, y: 3, h: 5.8, lights: 4 } }, skip: "s", buttress: 0.7, pin: 2 },
      { u: [3.8, 22.6], v: [13, 20.8], h: [0, 9.6], ridge: 13.2, bays: 4, win: { n: { w: 2.3, y: 2.6, h: 5.6, lights: 3 } }, ends: { e: { w: 4.2, y: 3, h: 7, lights: 5 } }, skip: "s", buttress: 0.8, pin: 2 },
      { u: [3.8, 23.6], v: [-10.3, -5.2], h: [0, 7.8], ridge: 9, roof: "lean", high: "n", bays: 4, win: { s: { ...small, n: 4 }, e: { ...small, n: 1 } }, skip: "n", buttress: 0.6 },
    ]);
    // The two round-headed windows under the rose, and the stair turrets with pointed caps on both sides of them.
    const east = side(c.p([27.3, -5.2]), c.p([27.3, 3.2])); for (const u of [2.4, 6]) great(d, east, u, { w: 1.7, y: 2.6, h: 4.2, rise: 0.85, lights: 1 }, z, s); for (const v of [-5.2, 3.2]) turret(d, c.p([27.2, v]), 1.15, z - 1.5, z + 14.6, { m: s.wall, trim: s.trim, cap: "spire", lines: [z + 8, z + 11.5] });
    // The Norman tower with its later belfry, and one of the oldest spires in the land.
    const m = [-0.6, -0.9]; c.tower(m, { w: 8.6, z0: 12, z1: 24.6, top: "parapet", lines: [16.4], stages: [{ y: 13.6, h: 2.3, w: 0.9, n: 3, lights: 1, rise: 0.45 }, { y: 17.6, h: 5.2, w: 1.5, n: 2, kind: "bell", edge: 0.16, rise: 1.2 }] });
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) turret(d, c.p([m[0] + u * 4.1, m[1] + v * 4.1]), 1.05, z + 12, z + 26.2, { m: s.wall, trim: s.trim, cap: "spire", lines: [z + 16.4, z + 21] });
    spire(d, c.p(m), 3.9, z + 24.6, z + 43.9, { m: s.wall, trim: s.trim, rows: [{ z: z + 25, h: 4.6, w: 1.4 }] });
  } }),
  mertonchapel: holy({ building: "w39606739", name: "Merton College Chapel", also: ["w39606739", "w991996414"], draw(d) {
    const z = 59.6, side6 = { w: 2.7, y: 3.2, h: 7.4, lights: 3, rise: 2.2 }, s = { ...old, roof: OLD.roof }, c = church(d, { at: [33.1, -214.8], turn: 13.8, z }, s, [
      { u: [-8.6, 21.8], v: [-6.4, 6.2], h: [0, 11.6], ridge: 18, bays: 7, win: side6, ends: { e: { w: 7, y: 3.4, h: 10.6, lights: 7, rise: 5 } }, buttress: 1.3, skip: "w" },
      { u: [-21.4, -8.9], v: [6.2, 18.3], h: [0, 11.6], ridge: 18, along: "v", bays: 2, win: { ...side6, w: 2.4 }, ends: { n: { w: 5.6, y: 4.6, h: 9.2, lights: 6, transom: 0.5 } }, buttress: 1.2, skip: "s" },
      { u: [-20.6, -8.1], v: [-18.7, -6.4], h: [0, 11.6], ridge: 18, along: "v", bays: 2, win: { ...side6, w: 2.4 }, ends: { s: { w: 5.6, y: 4.6, h: 9.2, lights: 6, transom: 0.5 } }, buttress: 1.2, skip: "n" },
      { u: [-4.5, 8.2], v: [-15.6, -8.6], h: [0, 7], ridge: 9.8, bays: 3, win: { w: 1.8, y: 2, h: 3.6, lights: 2 }, buttress: 0.6 },
    ]);
    c.tower([-15.1, 0.4], { w: 11.6, z1: 29.6, corners: 1.7, top: "open", pins: 5, mids: 2, lines: [18.4, 28.2], stages: [{ y: 4.6, h: 10, w: 5.4, lights: 6, sides: [2], transom: 0.5 }, { y: 20, h: 7.4, w: 2.5, n: 2, lights: 3, kind: "bell", transom: 0.5, edge: 0.17 }] });
  } }),
  exeterchapel: holy({ building: "w60903334", name: "Exeter College Chapel", also: ["w60903334"], draw(d) {
    const z = 64.4, s = { ...stone, roof: M.slate, cap: M.lead }, c = church(d, { at: [-213.1, 103.6], turn: 15.5, z }, s, [
      { u: [-14.4, 9], v: [-6.1, 8], h: [0, 15.2], ridge: 24.4, bays: 5, win: { w: 2.9, y: 4.4, h: 9.6, lights: 4, rise: 2.5 }, ends: { w: { r: 2.9, y: 14.6, spokes: 12 } }, buttress: 1.5, pin: 4.6, skip: "e" },
      { apse: [9, 0.95], r: 7.05, sides: 5, h: [0, 15.2], ridge: 24.4, win: { w: 2.3, y: 4.4, h: 9.6, lights: 2, rise: 2.1 }, buttress: 1.4, pin: 4.6 },
    ]);
    const west = side(c.p([-14.4, 8]), c.p([-14.4, -6.1])); great(d, west, 7.05, { w: 3, y: 0.3, h: 5.4, lights: 2 }, z, s); turret(d, c.p([-14, -6.4]), 1.35, z - 1.5, z + 18, { m: s.wall, trim: s.trim, cap: "spire", lines: [z + 9, z + 15.2] });
    // The slender spire that rides on the roof.
    const m = c.p([-6.2, 0.95]); lathe(d, M.lead, m, 8, [[1.5, z + 22.6], [1.35, z + 25.2], [1.6, z + 25.4], [1.6, z + 25.7]]); for (const [i, q] of ngon(m, 1.3, 8).entries()) { d.bar(M.lead, [...q, z + 25.6], [...q, z + 30], 0.24); if (i % 2) pinnacle(d, [m[0] + (q[0] - m[0]) * 1.25, m[1] + (q[1] - m[1]) * 1.25], 0.16, z + 28.6, 4, M.lead); } lathe(d, M.lead, m, 8, [[1.2, z + 25.7], [0.4, z + 25.8], [0.4, z + 29.8], [1.75, z + 29.9], [1.75, z + 30.3], [1.1, z + 31], [0.05, z + 42]]); d.ball(...m, z + 41.6, 0.2, M.gold, 6);
  } }),
  keblechapel: holy({ building: "w90709819", name: "Keble College Chapel", also: ["w90709819"], draw(d) {
    const red = "brick #98503f", cream = "stone #dccdaa", blue = "brick #5e4a4c", z = 63.2, s = { wall: red, trim: cream, dark: blue, roof: M.slate, cap: M.lead, stripes: [[1.6, 0.35, cream], [3, 0.5, blue], [4.4, 0.35, cream], [6, 1, cream], [7.6, 0.5, blue], [9.4, 0.4, cream], [11.2, 0.5, blue], [13, 0.4, cream], [15, 0.5, blue], [17, 0.4, cream], [18.6, 0.6, cream], [19.5, 0.3, blue]] };
    const c = church(d, { at: [-329.2, 722.6], turn: 19.2, z }, s, [
      { u: [-15, 21], v: [-5.5, 9.8], h: [0, 20.4], ridge: 27.2, bays: 6, win: { w: 3, y: 10, h: 8.6, lights: 4, rise: 2.4 }, ends: { e: { w: 6.6, y: 9, h: 12, lights: 6, rise: 4.4 }, w: { w: 5.6, y: 9.6, h: 11.6, lights: 6, rise: 4 } }, buttress: 1.7, cap: 19.6, pin: 5.6 },
      { u: [-21, -15], v: [-8.7, 9.8], h: [0, 20.4], ridge: 25.4, along: "v", bays: 3, win: { w: 2.6, y: 10.4, h: 7.6, lights: 3, rise: 2 }, ends: { s: { w: 2.6, y: 10, h: 8.4, lights: 3 }, n: { w: 2.6, y: 10, h: 8.4, lights: 3 } }, buttress: 1.3, pin: 5 },
      { u: [-1.6, 8.2], v: [-9.8, -5.5], h: [0, 19.6], ridge: 25, along: "v", ends: { s: { w: 4.8, y: 9.4, h: 11, lights: 5, rise: 3.4 } }, buttress: 1.3, pin: 5, skip: "n" },
    ]);
    // Zigzags of cream brick in the gables.
    for (const [a, b, w, y] of [[[21, -5.5], [21, 9.8], 15.3, 22.4], [[-1.6, -9.8], [8.2, -9.8], 9.8, 21.6]]) { const f = side(c.p(a), c.p(b)); for (let i = 0; i < 8; i++) { const u = w / 2 + (i - 4) * 0.7, q = (j) => { const [x, h, n] = f.at(u + j * 0.7, z + y + ((i + j) % 2) * 0.6, 0.06); return [x, -n, h]; }; d.bar(cream, q(0), q(1), 0.1, 0.22); } }
  } }),
  allsaints: holy({ building: "w113000687", name: "Lincoln College Library", also: ["w113000687"], draw(d) {
    const z = 64.4, s = stone, { k } = d, c = church(d, { at: [-181.9, -64.5], turn: 13.1, z }, s, []), ring = [[-9.4, -8.1], [15.4, -8.1], [15.4, 8.1], [-9.4, 8.1]].map(c.p), y = z + 14.8;
    // A tall hall with pairs of flat columns between round-headed windows, and small windows in the attic over the cornice.
    for (const [i, f] of around(ring).entries()) {
      const long = i % 2 === 0, n = long ? 5 : 3, at = bays(long ? 0.8 : 1.2, f.long - (long ? 0.8 : 1.2), n), step = at[1] - at[0], rows = [{ y: [z + 3, z + 8.6], w: 1.9, at, arch: true, cols: 4, rows: 6, frame: 0.22, key: 0.4 }, { y: [z + 12.2, z + 14], w: 1.5, at, cols: 3, rows: 2, frame: 0.18 }];
      if (i !== 3) d.front(f, 0, f.long, z - 1.5, y, rows, { m: s.wall }); else k.pane(s.wall, f, 0, f.long, z - 1.5, y, 0);
      for (const e of [at[0] - step / 2, ...at.map((u) => u + step / 2)]) for (const g of [-0.42, 0.42]) { const u = Math.min(f.long - 0.4, Math.max(0.4, e + g)); if (!(i === 0 && u > at[1] && u < at[3])) d.pilaster(f, u, 0.62, z + 1.4, z + 10.4, { cap: "leaf", m: s.wall, trim: s.trim, out: 0.24 }); }
      d.band(f, 0, f.long, z - 1.5, z + 1.4, 0.3, s.trim, [1, 1]); d.cornice(f, 0, f.long, z + 11.7, { out: 0.7, h: 1.3, m: s.trim, teeth: 0.6, ends: [1, 1] }); d.cornice(f, 0, f.long, y, { out: 0.4, h: 0.5, m: s.trim, ends: [1, 1] }); d.balustrade(f, 0, f.long, y, y + 1.3, { m: s.trim, every: step });
      if (i === 0) { const m = f.long / 2, w = step * 1.02, list = [-1, -0.36, 0.36, 1].map((q) => m + q * w); d.columns(f, list, 1.7, z + 0.9, z + 10.4, 0.46, { cap: "leaf", m: s.wall, trim: s.trim }); k.block(s.trim, f, m - w - 0.6, m + w + 0.6, z + 10.4, z + 11.2, 0, 2.2); d.pediment(f, m, w + 0.7, z + 11.5, 1.9, 0, 2.2, { m: s.wall, trim: s.trim, teeth: 0.5 }); k.block(s.trim, f, m - w - 0.6, m + w + 0.6, z + 11.2, z + 11.5, 0, 2.6); d.steps(f, m - w - 0.8, m + w + 0.8, z, z + 0.9, 2.4, 0.34, s.dark); }
    }
    const up = ([u, v, h]) => [...c.p([u, v]), z + h]; for (const v of [-7.7, 7.7]) d.roof(M.lead, up([-9, v, 14.9]), up([15, v, 14.9]), up([8, 0, 18.2]), up([-9, 0, 18.2])); d.roof(M.lead, up([15, -7.7, 14.9]), up([15, 7.7, 14.9]), up([8, 0, 18.2]));
    // The tower, a round temple of columns over it, and the spire.
    const m = c.p([-11.6, -0.4]), t = c.tower([-11.6, -0.4], { w: 8.4, z1: 25.4, top: "none", lines: [14.8], stages: [{ y: 3, h: 6, w: 2, lights: 2, sides: [1, 2, 3], rise: 1 }, { y: 17.4, h: 5.6, w: 2.4, kind: "bell", rise: 1.2 }] });
    for (const f of t.walls) { for (const u of [0.55, 1.45, f.long - 1.45, f.long - 0.55]) d.pilaster(f, u, 0.6, z + 16, z + 24.2, { cap: "leaf", m: s.wall, trim: s.trim, out: 0.2 }); d.cornice(f, 0, f.long, z + 25.5, { out: 0.7, h: 1.2, m: s.trim, teeth: 0.5, ends: [1, 1] }); d.balustrade(f, 0, f.long, z + 25.5, z + 26.6, { m: s.trim, every: 4 }); }
    for (const q of grow(t.plan, -0.4)) d.urn(...q, z + 26.6, 1.7, s.trim);
    lathe(d, s.wall, m, 24, [[3.6, z + 25.4], [3.6, z + 26.8], [2.3, z + 26.85], [2.3, z + 32]]); d.ring(...m, 3.05, z + 26.8, z + 32, 12, 0.3, { m: s.wall, cap: "leaf" }); lathe(d, s.trim, m, 24, [[3.2, z + 32], [3.4, z + 32.2], [3.4, z + 32.7], [3.8, z + 32.9], [3.8, z + 33.2], [2.9, z + 33.3]]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; d.urn(m[0] + 3.4 * cos(a), m[1] + 3.4 * sin(a), z + 33.2, 1, s.trim); } lathe(d, s.wall, m, 8, [[2.5, z + 33.2], [2.4, z + 35], [2.6, z + 35.1], [2.6, z + 35.4], [1.9, z + 35.5]]); spire(d, m, 1.9, z + 35.4, z + 43.6, { m: s.wall, trim: s.trim, rows: [{ z: z + 35.6, h: 1.6, w: 0.7 }] });
  } }),
  staldate: holy({ building: "w255888551", name: "St Aldate's Church", also: ["w255888551"], draw(d) {
    const z = 60.8, w = { w: 2.3, y: 2.2, h: 4.6, lights: 3, rise: 1.7 }, big = { w: 3.4, y: 2.6, h: 5.6, lights: 5 }, s = { ...old, roof: OLD.roof }, c = church(d, { at: [-307.2, -293], turn: -2.3, z }, s, [
      { u: [-13, 10], v: [-5, 1.4], h: [0, 9], ridge: 12.4, ends: { w: big }, skip: "ns", win: w },
      { u: [-13, 10], v: [1.4, 7.4], h: [0, 8.2], ridge: 10.6, bays: 5, win: w, ends: { w: { ...big, w: 2.8 }, e: { ...big, w: 2.8 } }, skip: "s", buttress: 0.7 },
      { u: [-13, 10], v: [-13, -5], h: [0, 8.2], ridge: 11.2, bays: 5, win: w, ends: { w: big, e: big }, skip: "n", buttress: 0.7 },
      { u: [10, 20], v: [-5.5, 0.8], h: [0, 7.4], ridge: 10.6, bays: 2, win: w, ends: { e: { ...big, w: 3.6 } }, buttress: 0.7 },
      { u: [10, 16.7], v: [-13, -5.5], h: [0, 7], ridge: 10.2, bays: 2, win: w, ends: { e: big }, skip: "n" }, { u: [10, 16.7], v: [0.8, 7], h: [0, 7], ridge: 9.8, bays: 2, win: w, ends: { e: { ...big, w: 2.8 } }, skip: "s" },
      { u: [6, 19.6], v: [7, 13], h: [0, 4.6], roof: "flat", bays: 4, win: { w: 1.2, y: 1.2, h: 2.4, lights: 2 }, skip: "s" }, { u: [-20.2, -13], v: [-5.3, 9.3], h: [0, 3.8], roof: "flat", bays: 3, win: { w: 2, y: 0.4, h: 2.8, lights: 2 }, skip: "e" },
    ]);
    c.tower([-15.4, -1.6], { w: 6.4, z1: 19, corners: 1, pins: 3.4, lines: [8, 13], stages: [{ y: 14, h: 3.8, w: 2, lights: 2, kind: "bell" }] }); spire(d, c.p([-15.4, -1.6]), 2.5, z + 19, z + 33.6, { m: s.wall, trim: s.trim, turn: c.turn(), rows: [{ z: z + 19.6, h: 3, w: 1 }] });
  } }),
  stmichael: holy({ building: "w123090965", name: "St Michael at the North Gate", also: ["w123090965", "w110341979"], draw(d) {
    const z = 63.8, w = { w: 1.9, y: 1.8, h: 3.6, lights: 3, rise: 1.3 }, big = { w: 2.8, y: 2.2, h: 5, lights: 4 }, s = { ...old, roof: OLD.roof }, c = church(d, { at: [-368.9, 84.9], turn: 10.7, z }, s, [
      { u: [-8, 12.9], v: [-7.4, -1.1], h: [0, 8.2], ridge: 11.4, ends: { e: big }, skip: "n", bays: 5, win: w, buttress: 0.5, top: "battlements" }, { u: [0.2, 15], v: [-1.1, 4.9], h: [0, 7.4], ridge: 10.2, ends: { e: big }, bays: 3, win: w },
      { u: [-0.6, 4.8], v: [4.9, 12], h: [0, 8], ridge: 11.2, along: "v", ends: { n: big }, bays: 2, win: w, skip: "s" }, { u: [-8, 4.6], v: [-12.3, -7.4], h: [0, 8.4], ridge: 10.2, bays: 3, win: w, ends: { w: { ...big, w: 2.4 }, e: { ...big, w: 2.4 } }, skip: "n", buttress: 0.5, top: "battlements" }, { u: [-15, -0.6], v: [-1.1, 6], h: [0, 5.4], ridge: 7, bays: 4, win: { ...w, y: 1.2, h: 2.8 }, skip: "s" },
    ]);
    // The Saxon tower: plain rubble, with pairs of round-headed openings that share a turned stone post.
    const m = "stone #a89a7c", t = c.tower([-18.6, -4.9], { w: 6.9, l: 7.1, z1: 18.6, top: "none", m, trim: m, lid: M.lead }), two = [9.4, 14.6];
    for (const f of t.walls) { d.curb(m, f, 0, f.long, z + 18.6, z + 19.5, -0.4, 0); for (const y of two) { d.k.pane("slate #4f4a42", f, f.long / 2 - 1, f.long / 2 + 1, z + y, z + y + 1.9, 0.03); for (const g of [-0.5, 0.5]) { const u = f.long / 2 + g; d.k.slab("slate #4f4a42", f, Array.from({ length: 9 }, (_, i) => [u + 0.5 * cos((i / 8) * PI), z + y + 1.9 + 0.5 * sin((i / 8) * PI)]), 0, 0.03); d.k.hoop(s.trim, f, [u, z + y + 1.9], [[0.78, 0], [0.78, 0.12], [0.5, 0.12], [0.5, 0]], 10, 0, 0.5); } for (const u of [-1.28, 1.02]) d.k.block(s.trim, f, f.long / 2 + u, f.long / 2 + u + 0.26, z + y, z + y + 1.9, 0, 0.12); const [x, v] = f.plan(f.long / 2, 0.1); d.k.turned(s.trim, x, v, [[0.13, z + y], [0.2, z + y + 0.9], [0.13, z + y + 1.7], [0.24, z + y + 2]], 8); } d.k.block(m, f, 0, 0.7, z, z + 18.6, 0, 0.06); d.k.block(m, f, f.long - 0.7, f.long, z, z + 18.6, 0, 0.06); d.k.pane(M.glass, f, f.long / 2 - 0.3, f.long / 2 + 0.3, z + 5, z + 6.4, 0.04); }
  } }),
  stgiles: holy({ building: "w66710283", name: "St Giles' Church", also: ["w66710283"], draw(d) {
    const z = 63.4, w = { w: 1.5, y: 1.8, h: 3.2, lights: 3, rise: 1.2 }, big = { w: 2.8, y: 1.8, h: 4.8, lights: 3 }, s = { ...old, roof: OLD.roof }; church(d, { at: [-511.6, 690.7], turn: 12, z }, s, [
      { u: [-12, 6.4], v: [-0.8, 5.6], h: [0, 9.6], ridge: 11.4, bays: 5, win: { w: 0.8, y: 7.6, h: 1.6, lights: 1 }, skip: "w" }, { u: [6.4, 17.7], v: [-0.8, 5.4], h: [0, 6.6], ridge: 9.8, bays: 3, win: w, ends: { e: big }, skip: "w", buttress: 0.5, top: "eaves" }, { u: [-17.1, 17.7], v: [-6.8, -0.8], h: [0, 6.2], ridge: 8.6, bays: 8, win: { ...w, w: 1.2, lights: 2 }, ends: { e: big, w: big }, buttress: 0.5, top: "eaves" },
      ...[0, 1, 2, 3].map((i) => ({ u: [-11.6 + i * 4.5, -7.1 + i * 4.5], v: [5.6, 10.4], h: [0, 6.2], ridge: 8.8, along: "v", ends: { n: { ...big, w: 2 } }, skip: "s" + (i ? "w" : "") + (i < 3 ? "e" : ""), buttress: 0.5, plain: "ew", cross: false, top: "eaves" })), { u: [-17.7, -11.6], v: [5.6, 10.4], h: [0, 6], ridge: 7.4, bays: 1, win: w, top: "eaves" }, { u: [-8.1, -2.7], v: [-10.4, -6.8], h: [0, 4], ridge: 6.2, along: "v", ends: { s: { w: 2, y: 0.1, h: 3, lights: 1 } }, top: "eaves" },
    ]).tower([-14.8, 2.5], { w: 6.2, z1: 17.4, lines: [8, 12.4], corners: 0.8, stages: [{ y: 13.4, h: 3, w: 1.1, n: 2, lights: 1, kind: "bell", edge: 0.18, rise: 0.8 }, { y: 3, h: 4.4, w: 1.6, lights: 2, sides: [2] }] });
  } }),
  magdalenchurch: holy({ building: "w110348109", name: "St Mary Magdalen", also: ["w110348109"], draw(d) {
    const z = 64, w = { w: 2.2, y: 2, h: 4.4, lights: 3, rise: 1.6 }, big = { w: 3.4, y: 2.4, h: 5.8, lights: 5 }, s = { ...old, roof: OLD.roof }; church(d, { at: [-400.8, 178], turn: 7.6, z }, s, [
      { u: [-10.3, 12.2], v: [6.2, 13.5], h: [0, 8.2], ridge: 11.6, bays: 6, win: w, ends: { e: big, w: big }, skip: "s", buttress: 0.8, pin: 2.2 }, { u: [-4.8, 12.2], v: [0.2, 6.2], h: [0, 8], ridge: 10.6, ends: { e: { ...big, w: 3 } }, skip: "nsw" }, { u: [-10.3, 12.2], v: [-6, 0.2], h: [0, 8.4], ridge: 11.2, ends: { e: { ...big, w: 3 }, w: { ...big, w: 3 } }, skip: "ns" },
      { u: [-7.2, 12.2], v: [-12.2, -6], h: [0, 7.8], ridge: 8.4, roof: "lean", high: "n", bays: 5, win: { s: w, e: w, w }, skip: "n", buttress: 0.8, pin: 2, top: "battlements" },
    ]).tower([-8.4, 2.4], { w: 7.4, z1: 18.4, corners: 1.1, pins: 3.2, lines: [8.4, 13], stages: [{ y: 14, h: 3.4, w: 1.9, lights: 3, kind: "bell" }, { y: 3, h: 4.8, w: 2.2, lights: 3, sides: [2] }] });
  } }),
  wesley: holy({ building: "w93494710", name: "Wesley Memorial Church", also: ["w93494710"], draw(d) {
    const z = 64, w = { w: 2, y: 2.2, h: 4.8, lights: 3, rise: 1.6 }, s = { ...old, roof: M.slate, cap: M.lead }, c = church(d, { at: [-546.5, -1.2], turn: 22.2, z }, s, [
      { u: [-10.5, 17.1], v: [-4.9, 3.4], h: [0, 12], ridge: 16.6, bays: 5, win: { w: 1.6, y: 9.2, h: 2.2, lights: 2 }, ends: { e: { w: 5.6, y: 5.2, h: 8.8, lights: 6 }, w: { r: 2.2, y: 11 } }, buttress: 1, plain: "ns", pin: 3.4 }, { u: [-10.5, 17.1], v: [-8.2, -4.9], h: [0, 7.8], ridge: 10, roof: "lean", high: "n", bays: 5, win: { s: w, e: { ...w, w: 1.4, lights: 2 } }, skip: "n", buttress: 0.8, top: "eaves" }, { u: [-10.5, 13], v: [3.4, 8.1], h: [0, 6.6], ridge: 10, roof: "lean", high: "s", bays: 5, win: { n: { ...w, y: 1.6, h: 4 } }, skip: "s", buttress: 0.8, top: "eaves" }, { u: [-17.1, -10.5], v: [-7, 8.1], h: [0, 5.2], roof: "flat", bays: 3, win: { ...w, h: 2.6, y: 1.4 }, skip: "e" },
    ]);
    c.tower([14.4, 5.4], { w: 5.6, z1: 21.6, corners: 1.1, top: "none", pins: 5.4, lines: [8, 13.6], stages: [{ y: 14.8, h: 5.2, w: 1.9, lights: 2, kind: "bell" }, { y: 9, h: 3, w: 1.2, lights: 2 }] }); spire(d, c.p([14.4, 5.4]), 2.5, z + 21.5, z + 40, { m: s.wall, trim: s.trim, turn: c.turn(), rows: [{ z: z + 22, h: 3.4, w: 1 }, { z: z + 29, h: 1.6, w: 0.5 }] });
  } }),
  stpeter: holy({ building: "w62091706", name: "St Edmund Hall Library", also: ["w62091706"], draw(d) {
    // The old church of St Peter-in-the-East, which is now the library.
    const w = { w: 1.9, y: 2.4, h: 3.8, lights: 3, rise: 1.3 }, big = { w: 3.4, y: 2.6, h: 5.4, lights: 5 }; church(d, { at: [195.9, 63.5], turn: 14.2, z: 61.2 }, old, [
      { u: [-19, 19], v: [-7.4, 0.8], h: [0, 9.4], ridge: 11.4, bays: 7, win: w, ends: { e: big, w: big }, buttress: 0.7, top: "parapet" }, { u: [-10.4, 12.7], v: [0.8, 7.4], h: [0, 7.8], ridge: 10.6, bays: 5, win: w, skip: "sw", buttress: 0.7, top: "battlements" },
      { u: [0.7, 12.7], v: [7.4, 10.7], h: [0, 6.4], ridge: 8.6, bays: 2, win: w, skip: "s", top: "battlements" }, { u: [-8.9, -5.8], v: [-10.7, -7.4], h: [0, 5.6], ridge: 6.8, along: "v", ends: { s: { w: 1.5, y: 0.1, h: 2.8, lights: 1 } }, skip: "n", top: "battlements" },
    ]).tower([-14.6, 4.4], { w: 6.6, z1: 21.4, corners: 0.9, lines: [8.6, 14.6], stages: [{ y: 15.6, h: 3.4, w: 1.4, lights: 2, kind: "bell" }, { y: 3, h: 3.4, w: 1.4, lights: 2, sides: [2] }] });
  } }),
  barnabas: holy({ foot: 57.5, building: "w304699783", name: "St Barnabas Church", also: ["w304699783"], draw(d) {
    // A Romanesque church of cement over rubble with bands of brick, and a bell tower like those of Italy.
    const brick = "brick #a56a50", s = { wall: "stone #cbbfa6", trim: "stone #dcd2bc", dark: "stone #b0a48c", roof: M.slate, stripes: [[2.4, 0.25, brick], [4.4, 0.25, brick], [8, 0.25, brick], [11.6, 0.25, brick]] }, z = 57.5, w = { w: 1.2, y: 8.7, h: 2.4, lights: 1, rise: 0.6 };
    const c = church(d, { at: [-1154.7, 551.7], turn: 41, z }, s, [
      { u: [-19, 16.8], v: [-0.8, 9.8], h: [0, 12], ridge: 16.2, bays: 9, win: w, ends: { w: { r: 1.5, y: 12.6, spokes: 8 }, e: { r: 1.5, y: 12.6, spokes: 8 } }, top: "eaves" },
      { u: [-19, 5.2], v: [-5.4, -0.8], h: [0, 4.6], ridge: 6.8, roof: "lean", high: "n", bays: 6, win: { s: { ...w, y: 2 }, w: { ...w, y: 2, n: 1 } }, skip: "n", top: "eaves" },
      { apse: [-19, 4.2], r: 3.4, sides: 8, face: 180, h: [0, 6], ridge: 8.4 }, { apse: [16.8, 3.4], r: 4.4, sides: 8, h: [0, 7], ridge: 10 },
    ]), t = c.tower([10.8, -8.3], { w: 5.6, z1: 30.8, corners: 0.5, top: "parapet", lines: [12, 18, 24], stages: [{ y: 25.4, h: 3.4, w: 1.1, n: 3, lights: 1, kind: "bell", edge: 0.14, rise: 0.55 }, { y: 19.4, h: 2.8, w: 1, n: 2, lights: 1, kind: "bell", edge: 0.14, rise: 0.5 }, { y: 13.4, h: 2.4, w: 0.9, n: 1, lights: 1, rise: 0.45 }] });
    lathe(d, "tile #8d5b48", c.p([10.8, -8.3]), 4, [[3, z + 31.6], [0.05, z + 35]], c.turn()); void t;
  } }),
  philipjames: holy({ foot: 63.2, building: "w42504649", name: "St Philip and St James Church", also: ["w42504649"], draw(d) {
    const pink = "stone #b98d76", s = { ...stone, roof: "slate #80604f", stripes: [[3.2, 0.35, pink], [6.2, 0.35, pink], [9.4, 0.35, pink]] }, z = 63.2, w = { w: 1.5, y: 1.9, h: 2.9, lights: 2, rise: 1.2 }, spot = [8.5, -0.9];
    const c = church(d, { at: [-758.3, 1268.2], turn: 21, z }, s, [
      { u: [-18.9, 4.9], v: [-5, 3.3], h: [0, 12], ridge: 18, bays: 5, win: { w: 1.3, y: 7.8, h: 2.6, lights: 2, rise: 1 }, ends: { w: { w: 3.4, y: 4.6, h: 8, lights: 4 } }, skip: "e", top: "eaves", buttress: 0.5 },
      { u: [-18.9, 4.9], v: [3.3, 6.4], h: [0, 5.4], ridge: 7.4, roof: "lean", high: "s", bays: 5, win: { n: w, w: { ...w, n: 1 } }, skip: "s", top: "eaves", buttress: 0.7 }, { u: [-18.9, 4.9], v: [-8.1, -5], h: [0, 5.4], ridge: 7.4, roof: "lean", high: "n", bays: 5, win: { s: w, w: { ...w, n: 1 } }, skip: "n", top: "eaves", buttress: 0.7 },
      { u: [4.9, 12], v: [-10.8, 7.9], h: [0, 9], ridge: 13, along: "v", ends: { n: { w: 3, y: 3, h: 6, lights: 4 }, s: { w: 3, y: 3, h: 6, lights: 4 } }, top: "eaves", buttress: 0.7 },
      { u: [7, 12.4], v: [-8.3, 2.9], h: [0, 11.6], ridge: 17.6, skip: "we", plain: "ns", top: "eaves" }, { apse: [12.4, -2.7], r: 5.6, sides: 7, h: [0, 11.6], ridge: 17.6, win: { w: 1.5, y: 5.6, h: 4.6, lights: 2, rise: 1.2 }, buttress: 0.7 },
    ]);
    c.tower(spot, { w: 7.8, z1: 27.6, corners: 1, top: "parapet", lines: [18.6], stages: [{ y: 20.2, h: 5.4, w: 1.9, n: 2, lights: 2, kind: "bell", edge: 0.18 }] });
    spire(d, c.p(spot), 3.6, z + 27.6, z + 43.4, { m: STONE.wall, trim: STONE.trim, turn: c.turn(), rows: [{ z: z + 28.4, h: 2.8, w: 1 }, { z: z + 34, h: 1.8, w: 0.6 }] }); crown(d, c.p(spot), 4.4, 4, z + 27.6, 3.6, STONE.trim, c.turn(45), 0.5);
  } }),
};
await run(LIST);
