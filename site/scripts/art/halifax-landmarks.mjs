// Landmarks of Halifax: the Town Clock, Province House, St. Paul's Church, City Hall, St. Mary's Cathedral Basilica, the Prince of Wales Tower, and on Georges Island Fort Charlotte's walls and the lighthouse.
// Plans follow OpenStreetMap, corrected with the national laser scan, which also gives the heights of walls, roofs and towers. What each building looks like comes from the national registers of historic places, named in each model's notes.
// St. Mary's front, the south end of Province House and Georges Island were compared with an openly licensed photo each, named in SOURCES.md. The others weren't, so their windows, doors, ledges and colors are estimated.
//   node site/scripts/art/halifax-landmarks.mjs places/ca/halifax            all of them
//   node site/scripts/art/halifax-landmarks.mjs places/ca/halifax town-clock only that one
// Run halifax-ground.mjs first, because the clock and the fort stand on finer ground.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CHARLOTTE, CITADEL, drawWalls, finish, folder, fort, only, spotOf } from "./halifax-kit.mjs";
import { bow, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, min, abs, floor, sqrt } = Math, pick = only ? process.argv[2] : process.argv[3];
const GLASS = "glass #3d464b", WHITE = "paint #e8e5dc", LEAD = "lead #6e7071", SLATE = "slate #565a5f", DOOR = "paint #4b3b30", COPPER = "copper #74897d", GOLD = "gold #b88a4c";
const SEEN = "the national laser scan", GUESS = "Windows, doors, ledges and colors are estimated, and no photo was compared.";
/** The middle of the squares that the scan was read on. */
const TOWN = [44.648, -63.5745], SOUTH = [44.644, -63.5733], POINT = [44.6216, -63.5697];

/** A model drawn along a building's own directions, u and v, and turned into place at the end. `k.top` is a roof point. */
function start() { const k = masonry(); return Object.assign(k, { box: (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], at: (u, v, z) => [u, z, -v] }); }
/** A window or a door as a hole in a wall. An arch that rises more than half its width is pointed. */
function win(k, g, u, foot, w, tall, { rise = 0, frame = WHITE, bars = 2, door = false, deep = 0.22, fill = GLASS } = {}) {
  return { u0: u - w / 2, u1: u + w / 2, y0: foot, y1: foot + tall, deep, arch: rise > 0, rise, side: frame, fill(h, d) {
    const head = h.y1 - rise, m = door ? DOOR : fill;
    k.pane(m, g, h.u0, h.u1, h.y0, head, d);
    if (rise) for (let i = 0; i < 10; i++) { const [a, b] = [i, i + 1].map((q) => bow(w / 2, rise, q / 10)); k.s.tri(m, g.at(u, head, d), g.at(u + b[0], head + b[1], d), g.at(u + a[0], head + a[1], d)); }
    if (door) return;
    for (let i = 1; i < bars; i++) k.block(frame, g, h.u0 + (w * i) / bars - 0.035, h.u0 + (w * i) / bars + 0.035, h.y0, head, d, d + 0.05);
    for (const t of [0, 0.5, 1]) { const y = h.y0 + (head - h.y0) * t; k.block(frame, g, h.u0, h.u1, max(h.y0, y - 0.04), min(head, y + 0.04), d, d + 0.05); }
  } };
}
/** An even row of them along a wall. */
const row = (k, g, n, foot, w, tall, o = {}, from = -g.long / 2, to = g.long / 2) => Array.from({ length: n }, (_, i) => win(k, g, from + ((to - from) * (i + 0.5)) / n, foot, w, tall, { ...o, ...(o.doorAt === i && { door: true }) }));
/** Stones around a window. */
const trim = (k, m, g, h, e = 0.16, d = 0.08) => { const head = h.y1 - (h.rise ?? 0), r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2; k.block(m, g, h.u0 - e, h.u0, h.y0, head, 0, d); k.block(m, g, h.u1, h.u1 + e, h.y0, head, 0, d); k.block(m, g, h.u0 - e * 1.3, h.u1 + e * 1.3, h.y0 - e, h.y0, 0, d * 1.6); if (!h.arch) k.block(m, g, h.u0 - e, h.u1 + e, h.y1, h.y1 + e, 0, d); else for (let i = 0; i < 10; i++) { const p = [i, i + 1].map((q) => bow(r, h.rise, q / 10)), o = [i, i + 1].map((q) => bow(r + e, h.rise + e, q / 10)), f = ([u, y], z) => g.at(c + u, head + y, z); k.s.quad(m, f(p[0], d), f(p[1], d), f(o[1], d), f(o[0], d)); k.s.quad(m, f(o[0], d), f(o[1], d), f(o[1], 0), f(o[0], 0)); } };
/** A gable roof over a box, with its ridge along u or v, and the walls under its ends. */
function gable(k, roof, wall, [u0, u1, v0, v1], eave, ridge, { along = "u", mid, over = 0.35, ends = [true, true] } = {}) {
  const { s, at } = k, long = along === "u", [a0, a1, b0, b1] = long ? [u0, u1, v0, v1] : [v0, v1, u0, u1], m = mid ?? (b0 + b1) / 2, p = (a, b, z) => (long ? at(a, b, z) : at(b, a, z)), q = long ? (m1, ...c) => s.quad(m1, ...c) : (m1, ...c) => s.quad(m1, ...c.reverse()), t = long ? (m1, ...c) => s.tri(m1, ...c) : (m1, ...c) => s.tri(m1, ...c.reverse());
  const lo0 = eave - ((ridge - eave) / (m - b0)) * over, lo1 = eave - ((ridge - eave) / (b1 - m)) * over, A = a0 - (ends[0] ? over : 0), B = a1 + (ends[1] ? over : 0), h = 0.12;
  q(roof, p(A, b0 - over, lo0 + h), p(B, b0 - over, lo0 + h), p(B, m, ridge + h), p(A, m, ridge + h)); q(roof, p(B, b1 + over, lo1 + h), p(A, b1 + over, lo1 + h), p(A, m, ridge + h), p(B, m, ridge + h));
  if (ends[0]) t(wall, p(a0, b1, eave), p(a0, b0, eave), p(a0, m, ridge)); if (ends[1]) t(wall, p(a1, b0, eave), p(a1, b1, eave), p(a1, m, ridge));
  for (const [e, a] of [[ends[0], A], [ends[1], B]]) if (e) for (const [b, z] of [[b0 - over, lo0], [b1 + over, lo1]]) s.bar(k.edge ?? WHITE, p(a, b, z), p(a, m, ridge), 0.18, 0.24);
}
/** A pediment on a wall: a low gable over a ledge. */
function pediment(k, m, g, half, foot, top, d) { k.block(m, g, -half, half, foot, foot + 0.45, -0.3, d + 0.35); k.slab(m, g, [[-half, foot + 0.45], [half, foot + 0.45], [0, top - 0.35]], -0.4, d); for (const e of [-1, 1]) k.s.bar(m, g.at(e * (half + 0.15), foot + 0.5, d - 0.05), g.at(0, top - 0.12, d - 0.05), 0.75, 0.32); }
/** A regular shape with `n` sides, one of them facing u. */
const ngon = (u, v, r, n = 8) => Array.from({ length: n }, (_, i) => { const a = ((i - 0.5) * 2 * PI) / n; return [u + (r * cos(a)) / cos(PI / n), v + (r * sin(a)) / cos(PI / n)]; });
const plain = (k, m, plan, y0, y1) => sides(plan).forEach((g) => k.wall(m, g, -g.long / 2, g.long / 2, y0, y1, 0, []));
const cornice = (k, m, plan, y, h, out) => k.ledge(m, plan, [[0, y - h], [out * 0.4, y - h * 0.6], [out, y - h * 0.35], [out, y], [0, y + 0.02]]);
/** A clock face with its hands at ten past ten. */
function clock(k, g, y, r, d, face = "paint #35508a", marks = GOLD) {
  const c = (q) => Array.from({ length: 28 }, (_, i) => [q * cos((i * PI) / 14), y + q * sin((i * PI) / 14)]);
  k.slab(face, g, c(r), d - 0.05, d); k.hoop(marks, g, [0, y], [[r * 1.08, d], [r * 1.08, d + 0.06], [r, d + 0.06]], 28);
  const spoke = (a, r0, r1, w, z) => { const t = [sin(a), cos(a)], n = [t[1], -t[0]], p = (q, e) => [t[0] * q + n[0] * e, y + t[1] * q + n[1] * e]; const l = [p(r0, w), p(r0, -w), p(r1, -w), p(r1, w)]; k.s.quad(marks, ...l.map(([u, h]) => g.at(u, h, z)).reverse()); k.s.quad(marks, ...l.map(([u, h]) => g.at(u, h, z))); };
  for (let i = 0; i < 12; i++) spoke((i * PI) / 6, r * 0.74, r * 0.93, r * 0.035, d + 0.03);
  spoke((-55 * PI) / 180, -r * 0.12, r * 0.5, r * 0.05, d + 0.05); spoke((60 * PI) / 180, -r * 0.12, r * 0.75, r * 0.035, d + 0.06);
}

const MODELS = {
  // ————— A white house on the hillside with a tower of three stages: twelve Doric columns in a ring, the clock, and an open arcade under a copper dome.
  async "town-clock"() {
    const k = start(), { s } = k, at = spotOf(CITADEL, [205.5, -7]), WALL = "paint #ebe8df", ROOF = "copper #7b8a80", plan = k.box(-5.5, 5.5, -8.1, 8.1), FOOT = 45.2, FLOOR = 48.6, EAVE = 52.9;
    // The house. Its long sides face the harbor and the fort.
    sides(plan).forEach((g, i) => {
      const L = g.long / 2, holes = i % 2 ? row(k, g, 5, 49.4, 1.05, 1.9, { frame: "paint #d9d5ca", doorAt: 2, bars: 3 }) : row(k, g, 3, 49.4, 1.05, 1.9, { frame: "paint #d9d5ca", bars: 3 });
      if (i % 2) { const h = holes[2]; h.y0 = FLOOR; h.y1 = FLOOR + 2.6; }
      k.wall("stone #8d8a83", g, -L, L, FOOT, FLOOR - 0.25, 0.12, []); k.wall(WALL, g, -L, L, FLOOR - 0.25, EAVE, 0, holes); holes.forEach((h) => trim(k, WALL, g, h, 0.14, 0.07));
      k.block(WALL, g, -L, L, FLOOR - 0.35, FLOOR - 0.2, 0, 0.18); for (const e of [-1, 1]) k.block(WALL, g, e * L - (e > 0 ? 0.45 : 0), e * L + (e > 0 ? 0 : 0.45), FLOOR, EAVE - 0.4, 0, 0.09);
      if (i % 2) pediment(k, WALL, g, 2, EAVE - 0.45, EAVE + 1.05, 0.3);
      // A few steps lead to the door on each long side, down to the slope.
      if (i % 2) { const low = i === 1 ? 46.4 : 47.9; for (let j = 0; j < 6; j++) k.block("stone #a19d94", g, -1.2, 1.2, low - 1, FLOOR - ((FLOOR - low) * j) / 6, j * 0.34, (j + 1) * 0.34); }
    });
    cornice(k, WALL, plan, EAVE, 0.45, 0.4);
    { const a = lift(grow(plan, 0.42), EAVE), b = lift(k.box(-2.6, 2.6, -5.2, 5.2), 54.05); s.skin(ROOF, [a, b]); }
    // The ring of columns.
    const C = [0, -0.4], ring = (m, r, y0, y1, n = 36) => k.turned(m, ...C, [[r, y0], [r, y1]], n);
    ring(WALL, 4.15, 53, 54.35); ring(WALL, 2.75, 54.35, 57.7);
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) * PI) / 6, [x, y] = [C[0] + 3.6 * cos(a), C[1] + 3.6 * sin(a)]; k.turned(WALL, x, y, [[0.3, 54.35], [0.3, 54.5], [0.23, 54.55], [0.19, 57.25], [0.3, 57.4], [0.32, 57.6]], 10); }
    for (let i = 0; i < 4; i++) { const g = sides(ngon(...C, 2.75, 4))[i]; k.block(DOOR, g, -0.5, 0.5, 54.4, 56.5, -0.2, 0.06); k.block(WALL, g, -0.65, 0.65, 56.5, 56.65, -0.2, 0.1); }
    k.turned(WALL, ...C, [[3.3, 57.58], [3.95, 57.6], [3.95, 58.05], [4.25, 58.25], [4.25, 58.4]], 36); k.turned(ROOF, ...C, [[4.2, 58.4], [2.9, 58.85]], 36);
    // The clock, on an octagon whose four sides toward the house's walls are the wide ones, and the arcade above it.
    const oct = (a, b) => [[a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a]].map(([x, y]) => [x + C[0], y + C[1]]);
    const mid = oct(2.75, 1.55), up = oct(2.05, 1.12);
    plain(k, WALL, mid, 58.5, 62); cornice(k, WALL, mid, 62.2, 0.5, 0.38); k.lid(ROOF, grow(mid, 0.36), 62.2);
    sides(mid).forEach((g, i) => { if (i % 2 === 0) { k.block(WALL, g, -1.4, 1.4, 58.85, 59, 0, 0.12); clock(k, g, 60.35, 1.08, 0.14); } else { const h = win(k, g, 0, 59.3, 0.7, 1.7, { rise: 0.35 }); k.block(WALL, g, -0.5, 0.5, 59.15, 59.27, 0, 0.1); k.pane(GLASS, g, h.u0, h.u1, h.y0, h.y1 - 0.35, 0.04); trim(k, "paint #d9d5ca", g, h, 0.1, 0.08); } });
    for (const g of sides(up)) { const w = g.long * 0.56, h = { ...win(k, g, 0, 62.75, w, 1.95, { rise: w / 2, frame: WALL }), deep: 0.28, fill: (q, d) => { k.pane("paint #4c5154", g, q.u0, q.u1, q.y0, q.y1, d); } }; k.wall(WALL, g, -g.long / 2, g.long / 2, 62.2, 65.1, 0, [h]); trim(k, WALL, g, h, 0.1, 0.06); }
    cornice(k, WALL, up, 65.4, 0.45, 0.32); k.lid(ROOF, grow(up, 0.3), 65.4);
    // The balustrade, the dome and the ball.
    for (const g of sides(grow(up, 0.1))) { const L = g.long / 2; k.block(WALL, g, -L, L, 65.95, 66.05, -0.12, 0); const n = max(3, Math.round(g.long / 0.32)); for (let i = 0; i <= n; i++) { const u = -L + (g.long * i) / n; k.block(WALL, g, u - 0.05, u + 0.05, 65.4, 65.95, -0.1, -0.02); } }
    k.turned(COPPER, ...C, [[1.8, 65.4], [1.8, 65.6], ...Array.from({ length: 7 }, (_, i) => [1.75 * cos((i * PI) / 14), 65.6 + 1.3 * sin((i * PI) / 14)]), [0.14, 67], [0.1, 67.1]], 24);
    k.turned(COPPER, ...C, [[0.05, 67.05], [0.2, 67.15], [0.24, 67.3], [0.16, 67.45], [0.02, 67.5]], 12);
    k.turn(21.7);
    await finish(k, at, { building: "w305642674", replaces: ["r13640380", "w305642673", "w971383247", "n962125376"], name: "Halifax Town Clock", notes: `Form and materials from the national register (pc.gc.ca/apps/dfhd/page_fhbro_eng.aspx?id=10277): a rectangular house, a ring of twelve Doric columns, an octagon with blue clock faces and copper hands, an arcade, and a copper dome with a balustrade and ball. The national laser scan gives the heights, and the 14 m from the columns' foot to the top is as on Wikipedia. The house stands 3 m southeast of its outline in OpenStreetMap, where the scan sees it. The clock faces' size, windows, doors, steps and pediments are estimated, and no photo was compared.` });
  },

  // ————— Province House, of Wallace sandstone, with six Ionic columns under the pediment on each long side, and a smaller pediment on each end.
  async "province-house"() {
    const k = start(), { s } = k, at = spotOf(TOWN, [84.9, -6.1]), STONE = "ashlar #b3a68d", TRIM = "stone #c0b49c", FOOT = 8.2, TOP = 24.1;
    k.edge = TRIM;
    const plan = [[-11.4, -22.1], [11.4, -22.1], [11.4, -12.8], [10.7, -12.8], [10.7, -7.2], [11.5, -7.2], [11.5, 7.5], [10.7, 7.5], [10.7, 13.2], [11.4, 13.2], [11.4, 22.1], [-11.4, 22.1], [-11.4, 13.2], [-10.7, 13.2], [-10.7, 7.5], [-11.5, 7.5], [-11.5, -7.2], [-10.7, -7.2], [-10.7, -12.8], [-11.4, -12.8]];
    /** Rough courses of stone with open joints, around the openings of the ground floor. */
    const courses = (g, u0, u1, holes, out, y0 = 9.4, y1 = 13.9) => { const n = Math.round((y1 - y0) / 0.45), t = (y1 - y0) / n; for (let j = 0; j < n; j++) { const a = y0 + t * j, b = a + t - 0.07, cut = holes.filter((h) => h.y0 < b && h.y1 > a).map((h) => { const spring = h.y1 - (h.rise ?? 0), over = max(0, a - spring), w = (h.u1 - h.u0) / 2, x = h.arch && over ? sqrt(max(0, w * w - over * over)) : w, c = (h.u0 + h.u1) / 2; return [c - x, c + x]; }).sort((p, q) => p[0] - q[0]); let u = u0; for (const [p, q] of [...cut, [u1, u1]]) { if (p - u > 0.05) k.block(STONE, g, u, p, a, b, out, out + 0.07); u = max(u, q); } } };
    /** An Ionic pilaster: a base, a flat shaft, and a capital with two scrolls. */
    const pilaster = (g, u, d = 0) => { k.block(TRIM, g, u - 0.62, u + 0.62, 14.4, 14.85, d, d + 0.34); k.block(TRIM, g, u - 0.48, u + 0.48, 14.85, 21.7, d, d + 0.2); scroll(g, u, d + 0.2); };
    const scroll = (g, u, d) => { k.block(TRIM, g, u - 0.6, u + 0.6, 22.05, 22.3, d - 0.2, d + 0.12); for (const e of [-0.5, 0.5]) { k.slab(TRIM, g, Array.from({ length: 10 }, (_, q) => [u + e + 0.23 * cos((q * PI) / 5), 21.88 + 0.23 * sin((q * PI) / 5)]), d - 0.2, d + 0.14); k.hoop(TRIM, g, [u + e, 21.88], [[0.13, d + 0.14], [0.13, d + 0.19], [0.05, d + 0.19]], 8); } };
    /** The small roof that runs back from a pediment into the big one. The scan sees it. */
    const behind = (g, half, eave, ridge, d, far) => { s.quad(SLATE, g.at(-half, eave, d), g.at(0, ridge, d), g.at(0, ridge, -far), g.at(-half, eave, 0)); s.quad(SLATE, g.at(half, eave, 0), g.at(0, ridge, -far), g.at(0, ridge, d), g.at(half, eave, d)); };
    const sill = (g, h, d = 0) => k.block(TRIM, g, h.u0 - 0.12, h.u1 + 0.12, h.y0 - 0.2, h.y0, d, d + 0.14);
    sides(plan).forEach((g) => {
      const L = g.long / 2; if (g.long < 2) { k.wall(STONE, g, -L, L, FOOT, TOP, 0, []); return; }
      const middle = g.long > 14 && g.long < 16, end = g.long > 8 && g.long < 9.6, short = g.long > 20;
      let low, up;
      const plain3 = (u, w) => [win(k, g, u, 15.3, w, 3.1, { bars: 3 }), win(k, g, u, 20, w, 2, { bars: 3 })], base = (u, w) => win(k, g, u, 10.7, w, 2.2, { bars: 3 });
      if (short) {
        // The two ends, after the photo: two windows, then a middle part with an arched one between narrow ones, a door below it, and two windows again.
        const outer = [-8.3, -5.4, 5.4, 8.3], near = [-1.5, 1.5];
        up = [...outer.flatMap((u) => plain3(u, 1.3)), ...near.flatMap((u) => plain3(u, 0.75)), win(k, g, 0, 15.3, 1.25, 4.2, { rise: 0.625, bars: 3 }), win(k, g, 0, 20, 1.25, 2, { bars: 3 })];
        low = [...outer.map((u) => base(u, 1.3)), ...near.map((u) => base(u, 0.75)), { ...win(k, g, 0, 9.9, 1.8, 3.7, { rise: 0.9, bars: 3 }) }];
      } else if (end) { up = [-2.2, 2.2].flatMap((u) => plain3(u, 1.3)); low = [-2.2, 2.2].map((u) => base(u, 1.3)); }
      else if (middle) { up = [-2, -1, 0, 1, 2].flatMap((j) => plain3(j * 2.7, 1.3)); low = []; }
      else {
        // Between the ends and the columns there is an empty arched niche between two windows.
        const niche = (y, tall) => ({ u0: -0.55, u1: 0.55, y0: y, y1: y + tall, deep: 0.35, arch: true, rise: 0.55, side: STONE, fill(h, d) { k.pane(STONE, g, h.u0, h.u1, h.y0, h.y1 - 0.55, d); for (let q = 0; q < 10; q++) { const [a, b] = [q, q + 1].map((t) => bow(0.55, 0.55, t / 10)); s.tri(STONE, g.at(0, h.y1 - 0.55, d), g.at(b[0], h.y1 - 0.55 + b[1], d), g.at(a[0], h.y1 - 0.55 + a[1], d)); } } });
        up = [...[-1.85, 1.85].flatMap((u) => plain3(u, 0.9)), niche(15.3, 3.4)]; low = [...[-1.85, 1.85].map((u) => base(u, 0.9)), niche(10.7, 2.7)];
      }
      k.wall(STONE, g, -L, L, FOOT, TOP, 0, [...low, ...up]); [...low, ...up].forEach((h) => sill(g, h));
      if (!middle) { courses(g, -L, L, low, 0); k.block(STONE, g, -L, L, FOOT, 9.35, 0, 0.16); }
      if (end) for (const e of [-1, 1]) pilaster(g, e * (L - 0.65));
      if (short) {
        for (const u of [-L + 0.65, -3.4, 3.4, L - 0.65]) pilaster(g, u);
        k.block(TRIM, g, -4.1, 4.1, 22.4, 23.9, 0, 0.3); pediment(k, TRIM, g, 4.1, 23.7, 26.1, 0.35); behind(g, 4.3, 24.15, 26.1, 0.3, 4.2);
      }
      if (middle) {
        // The columns stand on the ground floor, which comes forward to carry them, with five arches.
        const holes = [-2, -1, 0, 1, 2].map((j) => ({ ...win(k, g, j * 2.7, j ? 10.7 : 10, j ? 1.15 : 1.5, j ? 2.4 : 3.3, { rise: j ? 0.575 : 0.75, bars: 3, door: !j }) })).map((h) => ({ ...h, fill: (q, d) => h.fill(q, d) }));
        const f = { ...g, at: (u, y, d = 0) => g.at(u, y, d + 1.05) }; for (const h of holes) { const w = win(k, f, (h.u0 + h.u1) / 2, h.y0, h.u1 - h.u0, h.y1 - h.y0, { rise: h.rise, bars: 3, door: h.u1 - h.u0 > 1.4 }); h.fill = w.fill; }
        k.wall(STONE, f, -L, L, FOOT, 14.1, 0, holes); courses(f, -L, L, holes, 0); k.block(STONE, f, -L, L, FOOT, 9.35, 0, 0.16); for (const e of [-1, 1]) k.block(STONE, g, e > 0 ? L - 0.02 : -L, e > 0 ? L : -L + 0.02, FOOT, 14.1, 0, 1.05);
        for (let j = 0; j < 5; j++) k.block("stone #9d9688", g, -2 - j * 0.1, 2 + j * 0.1, FOOT, 10 - j * 0.32, 1.05 + j * 0.34, 1.4 + j * 0.34);
        for (let i = 0; i < 6; i++) { const u = -L + 0.75 + ((g.long - 1.5) * i) / 5, p = g.at(u, 0, 0.55); k.block(TRIM, g, u - 0.6, u + 0.6, 14.35, 14.55, 0, 1.12); k.turned(TRIM, p[0], -p[2], [[0.56, 14.55], [0.56, 14.7], [0.47, 14.85], [0.48, 17.5], [0.4, 21.7], [0.5, 21.9]], 14); scroll(g, u, 0.9); k.block(TRIM, g, u - 0.55, u + 0.55, 22.2, 22.4, 0, 1.08); }
        k.block(TRIM, g, -L, L, 14.05, 14.35, 0, 1.2); k.block(TRIM, g, -L, L, 22.4, 23.6, 0, 1.0); pediment(k, TRIM, g, L, 23.6, 27.1, 1.0); behind(g, L + 0.2, 24.15, 27.1, 0.95, 6.2);
      }
    });
    k.ledge(TRIM, plan, [[0, 13.95], [0.18, 14], [0.18, 14.35], [0, 14.45]]); k.ledge(TRIM, plan, [[0, 22.4], [0.12, 22.5], [0.12, 23.2], [0.5, 23.6], [0.55, 24], [0, 24.1]]);
    k.lid(LEAD, grow(plan, 0.5), 24.07);
    s.skin(SLATE, [lift(k.box(-11.7, 11.7, -22.4, 22.4), 24.08), lift(k.box(-3.6, 3.6, -14.3, 14.3), 28.15)]);
    for (const [v, z] of [[-6.4, 33.6], [1.6, 34.8], [8.2, 34.4]]) { k.square(STONE, 0.4, v, [[0.95, 27.5], [0.95, z - 0.5], [1.12, z - 0.35], [1.12, z]]); }
    k.turn(19.2);
    await finish(k, at, { building: "w553574574", name: "Province House", notes: `The register of historic places (historicplaces.ca, place 1682) names the sandstone, six Ionic columns under a pediment on each long front, and the truncated hipped roof. The national laser scan gives the heights of walls, roof and stacks. One end and the corner beside it were compared with a photo (https://commons.wikimedia.org/wiki/File:Province_House_(Nova_Scotia).jpg), and the sizes of openings are estimated from it. The other end and the wall behind the columns are taken to match.` });
  },

  // ————— St. Paul's: a wooden church of 1750 with a gable roof, aisles added in 1868, a chancel, and a steeple in stages at the end toward Grand Parade.
  async "st-pauls"() {
    const k = start(), { s } = k, at = spotOf(TOWN, [-6.5, -64.5]), WALL = "paint #e4e1d6", TRIM = "paint #d2cdbf", ROOF = "slate #5b5e61", FOOT = 18.6, MID = 0.9;
    const body = [-18.6, 13.8, -8.8, 10.6], EAVE = 29.2, RIDGE = 34.8;
    // The nave above the aisles, with its two ends.
    const nave = sides(k.box(...body));
    for (const i of [0, 2]) k.wall(WALL, nave[i], -nave[i].long / 2, nave[i].long / 2, FOOT, EAVE, 0, []);
    { const g = nave[3], L = g.long / 2, holes = [win(k, g, -L + 3.1, 22.2, 1.3, 2.5, { rise: 0.65 }), win(k, g, L - 3.1, 22.2, 1.3, 2.5, { rise: 0.65 }), win(k, g, -L + 3.1, 26.4, 1.3, 2.3, { rise: 0.65 }), win(k, g, L - 3.1, 26.4, 1.3, 2.3, { rise: 0.65 })]; k.wall(WALL, g, -L, L, FOOT, EAVE, 0, holes); holes.forEach((h) => trim(k, TRIM, g, h)); k.block(TRIM, g, -L, L, EAVE - 0.4, EAVE, 0, 0.35); }
    k.wall(WALL, nave[1], -nave[1].long / 2, nave[1].long / 2, FOOT, EAVE, 0, []);
    gable(k, ROOF, WALL, body, EAVE, RIDGE, { mid: MID });
    // The aisles, lower, under lean-to roofs.
    for (const [v0, v1, out] of [[-11.9, -8.8, 0], [10.6, 13.6, 2]]) {
      const box = [-13, 13.8, v0, v1], TOP = 25.2, HIGH = 26.7; sides(k.box(...box)).forEach((g, i) => { if (i === 2 - out) return; const L = g.long / 2, holes = i === out ? row(k, g, 7, 21.4, 1.35, 2.7, { rise: 0.675, bars: 3 }) : []; k.wall(WALL, g, -L, L, FOOT, TOP, 0, holes); holes.forEach((h) => trim(k, TRIM, g, h)); });
      const [lo, hi] = out ? [v1, v0] : [v0, v1], q = [k.at(-13.2, lo + (out ? 0.3 : -0.3), TOP), k.at(14, lo + (out ? 0.3 : -0.3), TOP), k.at(14, hi, HIGH), k.at(-13.2, hi, HIGH)]; s.quad(ROOF, ...(out ? q.reverse() : q));
      for (const u of [-13, 13.8]) { const t = [k.at(u, lo, TOP), k.at(u, hi, TOP), k.at(u, hi, HIGH)]; s.tri(WALL, ...t); s.tri(WALL, ...t.reverse()); }
      const g = sides(k.box(...body))[out], n = 7; for (let i = 0; i < n; i++) { const h = win(k, g, -g.long / 2 + 6 + ((g.long - 8) * (i + 0.5)) / n, 27.3, 1.1, 1.3, { rise: 0.3 }); k.pane(GLASS, g, h.u0, h.u1, h.y0, h.y1 - 0.3, 0.04); trim(k, TRIM, g, h, 0.12, 0.08); }
    }
    // The chancel, with a round-headed window in three parts.
    { const box = [13.8, 21.3, -6.9, 8.7]; sides(k.box(...box)).forEach((g, i) => { if (i === 3) return; const L = g.long / 2, holes = i === 1 ? [win(k, g, 0, 22.6, 2, 4.6, { rise: 1, bars: 3 }), win(k, g, -1.9, 22.6, 1, 3.2), win(k, g, 1.9, 22.6, 1, 3.2)] : row(k, g, 2, 22.4, 1.2, 2.6, { rise: 0.6 }); k.wall(WALL, g, -L, L, FOOT, 27.8, 0, holes); holes.forEach((h) => trim(k, TRIM, g, h)); }); gable(k, ROOF, WALL, box, 27.8, 31.8, { mid: MID, ends: [false, true] }); }
    // The porch and the steeple: a square tower, then stages with eight sides, clad in copper.
    { const p = k.box(-21.2, -18.6, -0.9, 2.7); sides(p).forEach((g, i) => { if (i === 1) return; k.wall(WALL, g, -g.long / 2, g.long / 2, FOOT, 24, 0, i === 3 ? [win(k, g, 0, 20.4, 1.7, 2.7, { door: true, rise: 0.85 })] : []); }); gable(k, ROOF, WALL, [-21.2, -18.6, -0.9, 2.7], 24, 25.3, { ends: [true, false] }); }
    const T = [-16.8, MID], tower = k.box(T[0] - 2.9, T[0] + 2.9, T[1] - 2.9, T[1] + 2.9);
    sides(tower).forEach((g) => { const h = [win(k, g, 0, 34.4, 1.2, 2, { rise: 0.6, fill: "paint #5d6263", bars: 1 })]; k.wall(WALL, g, -2.9, 2.9, 26, 37.4, 0, h); trim(k, TRIM, g, h[0]); }); cornice(k, TRIM, tower, 37.7, 0.55, 0.4); k.lid(COPPER, grow(tower, 0.38), 37.7);
    const stage = (r, y0, y1, w, tall) => { const p = ngon(...T, r); sides(p).forEach((g) => { const h = win(k, g, 0, y0 + 0.75, w, tall, { rise: w / 2, fill: "paint #5d6263", bars: 1 }); k.wall(WALL, g, -g.long / 2, g.long / 2, y0, y1, 0, [h]); }); cornice(k, TRIM, p, y1 + 0.25, 0.4, 0.3); k.turned(COPPER, ...T, [[r + 0.3, y1 + 0.25], [r * 0.72, y1 + 0.7]], 8); };
    stage(2.3, 37.7, 42, 0.95, 2.5); stage(1.55, 42.5, 45.9, 0.65, 1.9);
    k.turned(COPPER, ...T, [[1.45, 46.1], [1.4, 46.6], [1.05, 47.3], [0.5, 47.9], [0.22, 48.3], [0.1, 49.4]], 8); k.turned(GOLD, ...T, [[0.02, 49.2], [0.17, 49.4], [0.17, 49.55], [0.02, 49.75]], 8); s.bar(GOLD, k.at(T[0] - 0.55, T[1], 50), k.at(T[0] + 0.55, T[1], 50), 0.06, 0.22); k.turned(GOLD, ...T, [[0.035, 49.6], [0.03, 50.3]], 6);
    k.turn(-71);
    await finish(k, at, { building: "w4265152", name: "St. Paul's Church", notes: `The national register (pc.gc.ca/apps/dfhd/page_nhs_eng.aspx?id=297) names the wood, the gable roof and the many-sided steeple in stages, clad in copper. No published height was found, so walls, roofs and steeple follow ${SEEN}, which can miss the tip of a thin steeple. ${GUESS}` });
  },

  // ————— City Hall, with mansard roofs on the two end pavilions and a tall roof on its clock tower.
  async "city-hall"() {
    const k = start(), { s } = k, at = spotOf(TOWN, [-65.5, 102.2]), STONE = "ashlar #b5a68c", TRIM = "stone #a3866b", BASE = "stone #87827a", ROOF = "slate #55575d", FOOT = 12, EAVE = 30.4;
    k.edge = TRIM;
    const rows = [[14.2, 1.15, 1.9, 0, 0], [18.9, 1.25, 2.4, 0, 0], [23, 1.25, 2.6, 0, 0.625], [27.1, 1.2, 2, 0.6, 0]];
    /** One block of the building. The Parade, on the south, is a story higher than the street on the north. */
    const block = (box, n, roofTop, { skip = [], inset = 1.5 } = {}) => {
      const plan = k.box(...box);
      sides(plan).forEach((g, i) => { if (skip.includes(i)) return; const L = g.long / 2, c = i % 2 ? max(3, Math.round(g.long / 3.6)) : n, holes = rows.flatMap(([y, w, tall, rise, round], j) => (j === 0 && i === 0 ? [] : row(k, g, c, y, w, tall, { rise: rise || round }))); k.wall(BASE, g, -L, L, FOOT, 14, 0.15, []); k.wall(STONE, g, -L, L, 13.9, EAVE, 0, holes); holes.forEach((h) => trim(k, TRIM, g, h, 0.17, 0.09)); for (const y of [17.9, 22.3, 26.5]) k.mould(TRIM, g, -L, L, [[0, y], [0.16, y + 0.06], [0.16, y + 0.26], [0, y + 0.32]]); });
      cornice(k, TRIM, plan, EAVE + 0.15, 0.75, 0.6);
      s.skin(ROOF, [lift(grow(plan, 0.1), EAVE + 0.15), lift(grow(plan, -inset * 0.7), roofTop - 1.2), lift(grow(plan, -inset), roofTop)]);
      // Dormers with small pediments stand in the slopes.
      sides(plan).forEach((g, i) => { if (skip.includes(i)) return; const c = i % 2 ? 2 : max(2, n - 1); for (let j = 0; j < c; j++) { const u = -g.long / 2 + (g.long * (j + 0.5)) / c; k.block(TRIM, g, u - 0.75, u + 0.75, EAVE + 0.5, EAVE + 2.4, -1.7, -0.25); k.pane(GLASS, g, u - 0.45, u + 0.45, EAVE + 0.7, EAVE + 2.1, -0.23); k.slab(TRIM, g, [[u - 0.9, EAVE + 2.4], [u + 0.9, EAVE + 2.4], [u, EAVE + 3]], -1.7, -0.15); } });
    };
    block([-12, 12.2, -8.4, 9], 7, 34.7, { skip: [1, 3] });
    block([-22.4, -11.6, -11.3, 11.3], 3, 36.4); block([11.9, 22.4, -11.3, 11.3], 3, 36.4);
    block([-2, 3.2, 8, 11.2], 2, 35.6, { inset: 1.2 });
    // The way in from Grand Parade, between paired columns, and the tower over it.
    const T = [0.5, -6.6], h = 3.6, tower = k.box(T[0] - h, T[0] + h, T[1] - h - 0.2, T[1] + h);
    sides(tower).forEach((g, i) => {
      const L = g.long / 2, front = i === 0, from = front ? 13 : EAVE, holes = [...(front ? [win(k, g, 0, 18, 2.2, 3.6, { rise: 1.1, door: true }), win(k, g, -0.9, 23, 1.2, 2.6, { rise: 0.6 }), win(k, g, 0.9, 23, 1.2, 2.6, { rise: 0.6 }), win(k, g, -0.9, 27.1, 1.1, 2), win(k, g, 0.9, 27.1, 1.1, 2)] : []), win(k, g, -0.95, 32.4, 1.1, 3, { rise: 0.55 }), win(k, g, 0.95, 32.4, 1.1, 3, { rise: 0.55 })];
      k.wall(STONE, g, -L, L, from, 41, 0, holes); holes.forEach((q) => trim(k, TRIM, g, q, 0.17, 0.09)); for (const e of [-1, 1]) k.block(TRIM, g, e * L - (e > 0 ? 0.5 : 0), e * L + (e > 0 ? 0 : 0.5), EAVE + 0.4, 40.4, 0, 0.14); for (const y of [31.2, 36.4]) k.block(TRIM, g, -L, L, y, y + 0.35, 0, 0.22);
      clock(k, g, 38.6, 1.25, 0.1, "paint #e4dfd2", "paint #2f3032");
      if (front) for (const e of [-2.7, -1.95, 1.95, 2.7]) { const p = g.at(e, 0, 0.55); k.block(BASE, g, e - 0.32, e + 0.32, 16, 18.4, 0, 0.9); k.turned("stone #8f6d5a", p[0], -p[2], [[0.27, 18.4], [0.23, 18.55], [0.21, 21.6], [0.3, 21.8]], 10); }
      if (front) { k.block(TRIM, g, -3.2, 3.2, 21.8, 22.5, 0, 1); for (let j = 0; j < 4; j++) k.block(BASE, g, -2.4, 2.4, 16, 18 - j * 0.15, 0.9 + j * 0.35, 1.25 + j * 0.35); }
    });
    cornice(k, TRIM, tower, 41.3, 0.7, 0.6);
    s.skin(ROOF, [lift(grow(tower, 0.2), 41.3), lift(grow(tower, -0.55), 44), lift(grow(tower, -2.7), 51.6)]);
    sides(tower).forEach((g) => { k.block(TRIM, g, -0.8, 0.8, 41.4, 43.4, -1.6, 0); k.pane(GLASS, g, -0.45, 0.45, 41.8, 43, 0.02); k.slab(TRIM, g, [[-1, 43.4], [1, 43.4], [0, 44.3]], -1.6, 0.08); });
    k.square("metal #4d5053", ...T, [[0.95, 51.6], [0.95, 51.9], [0.7, 52]]); k.turned("metal #4d5053", ...T, [[0.09, 52], [0.04, 53.4]], 6);
    k.turn(19.6);
    await finish(k, at, { building: "w82668553", name: "Halifax City Hall", notes: `The national register (pc.gc.ca/apps/dfhd/page_nhs_eng.aspx?id=282) names three stories, the clock tower with a steep roof, round and flat window heads, end pavilions, the mansard roof with dormers and the paired columns. No published height was found: in ${SEEN} the tower ends about 35 m above Grand Parade, which is a story higher than the street behind. ${GUESS}` });
  },

  // ————— St. Mary's: a granite front with three gables and a granite spire, before an older church of dark ironstone.
  async "st-marys"() {
    const k = start(), { s } = k, at = spotOf(SOUTH, [1.6, 44.7]), GRANITE = "ashlar #a5a8aa", TRIM = "stone #b3b5b4", IRONSTONE = "stone #6b665f", FREE = "stone #a99a80", ROOF = "slate #55585c", FOOT = 22.8, MID = -1.9;
    k.edge = FREE;
    const body = [-25.3, 22, -12.6, 8.9], EAVE = 38, RIDGE = 45.5, nave = sides(k.box(...body));
    nave.forEach((g, i) => { if (i === 3) return; const L = g.long / 2, holes = i === 1 ? [] : row(k, g, 7, 29.6, 1.9, 6.4, { rise: 2.1, frame: FREE, bars: 3 }); k.wall(IRONSTONE, g, -L, L, FOOT, EAVE, 0, holes); holes.forEach((h) => trim(k, FREE, g, h, 0.25, 0.1)); if (i !== 1) for (let j = 0; j <= 7; j++) { const u = -L + (g.long * j) / 7; k.block(IRONSTONE, g, max(-L, u - 0.4), min(L, u + 0.4), FOOT, EAVE - 1.6, 0, 0.6); } });
    gable(k, ROOF, IRONSTONE, body, EAVE, RIDGE, { mid: MID, ends: [false, true] });
    // The lower building across the back, and the apse in its middle.
    { const box = [16.2, 26.7, -20.2, 16.6]; sides(k.box(...box)).forEach((g, i) => { const L = g.long / 2, holes = i % 2 ? [...row(k, g, i === 1 ? 8 : 0, 25.8, 1.1, 1.9), ...row(k, g, i === 1 ? 8 : 0, 28.7, 1.1, 1.6)] : row(k, g, 2, 26.2, 1.1, 2); k.wall(IRONSTONE, g, -L, L, FOOT, 30.8, 0, holes); }); gable(k, ROOF, IRONSTONE, box, 30.8, 35.4, { along: "v", mid: 20.6 }); }
    k.turned(IRONSTONE, 22, MID, [[4.6, FOOT], [4.6, 38]], 16); k.turned(ROOF, 22, MID, [[4.9, 38], [0.1, 43.5]], 16);
    // The front, drawn after a photo: three doors under pointed arches, a carved band, three windows full of tracery under steep gables, and four stepped buttresses with round pinnacles.
    const F = [-29.4, -25.2, -13.4, 10.1], front = k.box(...F), W = [-13.4, -5.9, 2.1, 10.1], TRACERY = "stone #cfc7af", OAK = "paint #75472b", PILLAR = "stone #8f7873", STAIN = "glass #333b46";
    /** A round pinnacle with a carved crown and a pointed top. */
    const pinnacle = (u, v, foot, top, r = 0.5) => { const h = top - foot; k.turned(TRIM, u, v, [[r, foot], [r, foot + h * 0.4], [r * 1.45, foot + h * 0.47], [r * 1.45, foot + h * 0.52], [r * 1.05, foot + h * 0.56], [r * 0.3, foot + h * 0.93], [r * 0.45, foot + h * 0.95], [0.03, top]], 8); };
    /** Sloping stones along the two edges of a gable. */
    const rake = (g, u, half, base, tip, w, d0, d1) => { const up = (w * (tip - base)) / half; for (const e of [-1, 1]) { const q = [[u + e * half, base], [u + e * (half + w), base], [u, tip + up], [u, tip]]; k.slab(TRIM, g, e > 0 ? q : q.reverse(), d0, d1); } };
    /** A ring of stone in a window. */
    const ring = (g, u, y, r, d, t = 0.12) => k.hoop(TRACERY, g, [u, y], [[r, d], [r, d + 0.12], [r - t, d + 0.12], [r - t, d]], 14);
    sides(front).forEach((g, i) => {
      const L = g.long / 2; if (i === 1) { k.wall(GRANITE, g, -L, L, 36, 41.6, 0, []); return; }
      if (i !== 3) { const h = [win(k, g, 0, 36.4, 1.3, 3.4, { rise: 1.2 })]; k.wall(GRANITE, g, -L, L, FOOT, 41.6, 0, h); trim(k, TRIM, g, h[0], 0.22, 0.12); return; }
      // On this side u runs the other way than v.
      const c = (F[2] + F[3]) / 2, low = [], high = [], bay = [0, 1, 2].map((j) => ({ u: c - (W[j] + W[j + 1]) / 2, big: j === 1 }));
      for (const { u, big } of bay) {
        const r = big ? 1.95 : 1.75, head = big ? 34.3 : 33.7, glass = big ? 1.9 : 1.3, top = big ? 42.3 : 39.9, sill = 36.4, mid = big ? 39.3 : 38;
        low.push({ u0: u - r, u1: u + r, y0: 26, y1: head, deep: 0.9, arch: true, rise: head - 30.5, side: TRIM, fill(h, d) {
          k.pane(TRIM, g, h.u0, h.u1, 26, 30.5, d); for (let q = 0; q < 10; q++) { const [m, n] = [q, q + 1].map((t) => bow(r, head - 30.5, t / 10)), [a, b] = [q, q + 1].map((t) => bow(r - 0.5, head - 31.2, t / 10)), f = ([x, y], z) => g.at(u + x, 30.5 + y, z); s.tri(TRACERY, f([0, 0], d), f(b, d), f(a, d)); s.quad(TRIM, f(a, d + 0.4), f(b, d + 0.4), f(n, d + 0.4), f(m, d + 0.4)); s.quad(TRIM, f(a, d), f(b, d), f(b, d + 0.4), f(a, d + 0.4)); }
          k.block(OAK, g, u - 1.3, u + 1.3, 26, 29.9, d, d + 0.08); k.block(DOOR, g, u - 0.04, u + 0.04, 26, 29.9, d, d + 0.12); for (const y of [27.1, 28.3]) k.block(DOOR, g, u - 1.3, u + 1.3, y, y + 0.1, d, d + 0.11); for (const e of [-0.97, -0.33, 0.33, 0.97]) k.block(GLASS, g, u + e - 0.2, u + e + 0.2, 29.25, 29.6, d, d + 0.1);
          k.block(TRIM, g, h.u0, h.u1, 29.9, 30.55, d, d + 0.4); k.slab(STAIN, g, Array.from({ length: 16 }, (_, q) => { const a = (q * PI) / 8, w = 0.72 + 0.16 * cos(4 * a); return [u + w * cos(a), 31.75 + w * sin(a)]; }), d, d + 0.05); ring(g, u, 31.75, 1, d);
        } });
        high.push({ u0: u - glass, u1: u + glass, y0: sill, y1: top, deep: 0.4, arch: true, rise: big ? 3.1 : 2.1, side: TRIM, fill(h, d) {
          const spring = h.y1 - h.rise; k.pane(STAIN, g, h.u0, h.u1, sill, spring, d); for (let q = 0; q < 10; q++) { const [m, n] = [q, q + 1].map((t) => bow(glass, h.rise, t / 10)); k.s.tri(STAIN, g.at(u, spring, d), g.at(u + n[0], spring + n[1], d), g.at(u + m[0], spring + m[1], d)); }
          const wide = big ? 0.8 : 0.52, far = big ? 1.27 : 0.86, small = big ? 0.52 : 0.38; ring(g, u, mid, wide, d, 0.14); for (let q = 0; q < 6; q++) { const a = ((q + 0.5) * PI) / 3; ring(g, u + far * cos(a), mid + far * sin(a), small, d); }
          if (big) { ring(g, u, 41.45, 0.42, d); for (const e of [-0.45, 0.45]) ring(g, u + e, 40.9, 0.3, d); } for (const e of [-1, 1]) for (const f of [0.35, 0.8]) ring(g, u + e * glass * f, sill + 0.42, big ? 0.36 : 0.28, d); for (let q = 0; q < 10; q++) { const [m, n] = [q, q + 1].map((t) => bow(glass - 0.06, h.rise - 0.06, t / 10)); s.bar(TRACERY, g.at(u + m[0], spring + m[1], d + 0.08), g.at(u + n[0], spring + n[1], d + 0.08), 0.14); } for (const e of [-1, 1]) k.block(TRACERY, g, u + e * (glass - 0.07) - 0.07, u + e * (glass - 0.07) + 0.07, sill, spring, d, d + 0.14); k.block(TRACERY, g, h.u0, h.u1, sill, sill + 0.14, d, d + 0.14);
        } });
      }
      // The wall climbs behind the middle gable, because its window reaches above the rest of the front.
      const m = bay[1].u, H = 1.96, all = [...low, ...high];
      k.wall(GRANITE, g, -L, m - H, FOOT, 41.6, 0, all); k.wall(GRANITE, g, m + H, L, FOOT, 41.6, 0, all);
      k.wall(GRANITE, g, m - H, m + H, 34.3, 42.5, 0, all); k.pane(GRANITE, g, m - H, m + H, FOOT, 26, 0);
      { const h = low[1], q = { ...h, y1: 34.3 }; for (const e of [-1, 1]) if (h.u1 - m < H) k.pane(GRANITE, g, ...(e < 0 ? [m - H, h.u0] : [h.u1, m + H]), 26, 34.3, 0); k.wall(GRANITE, g, h.u0, h.u1, 26, 34.3, 0, [q]); }
      for (const h of [...low, ...high]) { trim(k, TRIM, g, h, 0.32, 0.18); }
      for (const [j, { u, big }] of bay.entries()) {
        const side = [W[j], W[j + 1]].map((v) => c - v).sort((x, y) => x - y), [u0, u1] = [max(-L, side[0]) + 0.6, min(L, side[1]) - 0.6], tip = big ? 47.4 : 44.6, base = big ? 39.2 : 38.3, half = big ? 3.3 : 2.7, at = (y) => (half * (tip - y)) / (tip - base), from = big ? 42.5 : 41.6;
        k.block(TRIM, g, u0, u1, 35.75, 36.25, 0, 0.2); k.row(TRIM, g, u0, u1, 0.45, 0.24, 35.45, 35.75, 0, 0.14);
        k.slab(GRANITE, g, [[u - at(from), from], [u + at(from), from], [u, tip]], -0.9, 0); if (big) for (const e of [-1, 1]) k.slab(GRANITE, g, [[u + e * H, 41.6], [u + e * at(41.6), 41.6], [u + e * H, 42.5]], -0.9, 0);
        rake(g, u, half, base, tip, 0.2, 0, 0.26); rake(g, u, at(41.7), 41.7, tip, 0.14, -0.9, 0.1); for (const e of [-1, 1]) { for (let q = 1; q < 6; q++) { const y = base + ((tip - base) * q) / 6, a = g.at(u + e * (at(y) + 0.22), 0, 0.12); k.square(TRIM, a[0], -a[2], [[0.13, y], [0.13, y + 0.2]]); } }
        k.slab(TRACERY, g, big ? [[u - 0.75, 43.2], [u + 0.75, 43.2], [u, 45.4]] : [[u - 0.65, 40.7], [u + 0.65, 40.7], [u, 42.4]], 0, 0.07);
        { const a = g.at(u, 0, 0); k.turned(TRIM, a[0], -a[2], [[0.14, tip], [0.14, tip + 0.5], [0.4, tip + 0.65], [0.4, tip + 0.85], [0.15, tip + 1], [0.24, tip + 1.2], [0.02, tip + 1.4]], 8); }
        // Pillars beside the door on tall feet, and the steps.
        const r = big ? 1.95 : 1.75; for (const e of [-1, 1]) { const a = g.at(u + e * (r - 0.18), 0, -0.3); k.turned(TRIM, a[0], -a[2], [[0.3, 26], [0.3, 27.1], [0.19, 27.3]], 8); k.turned(PILLAR, a[0], -a[2], [[0.17, 27.2], [0.17, 30.1]], 10); k.turned(TRIM, a[0], -a[2], [[0.19, 30.05], [0.32, 30.4], [0.32, 30.6]], 8); k.hoop(TRIM, g, [u + e * (u1 - u0) * 0.37, 34.6], [[0.42, 0], [0.42, 0.1], [0.2, 0.1], [0.2, 0.02]], 12); }
        for (let q = 0; q < 4; q++) k.block("stone #a5a29b", g, u - r - 0.45, u + r + 0.45, 24, 26 - q * 0.35, q * 0.38, (q + 1) * 0.38);
        // A slate roof runs back from each gable.
        const v = c - u, ridge = big ? 45.2 : 42.8, wide = (u1 - u0) / 2 + 0.6; for (const e of [-1, 1]) { const q = [k.at(F[0] + 0.5, v + e * wide, 41.62), k.at(F[1], v + e * wide, 41.62), k.at(F[1], v, ridge), k.at(F[0] + 0.5, v, ridge)]; s.quad(ROOF, ...(e < 0 ? q : q.reverse())); } s.tri(ROOF, k.at(F[1], v - wide, 41.62), k.at(F[1], v + wide, 41.62), k.at(F[1], v, ridge));
      }
      for (const v of W) {
        const u = min(L - 0.75, max(0.75 - L, c - v)), step = (y0, y1, d0, d1, n = 4) => { for (let q = 0; q < n; q++) k.block(TRIM, g, u - 0.75, u + 0.75, y0 + ((y1 - y0) * q) / n, y0 + ((y1 - y0) * (q + 1)) / n, 0, d0 + ((d1 - d0) * (q + 0.5)) / n); };
        k.block(GRANITE, g, u - 0.9, u + 0.9, FOOT, 26.4, 0, 1.75); k.block(GRANITE, g, u - 0.75, u + 0.75, 26.4, 31, 0, 1.5); step(31, 33.8, 1.5, 0.9); k.block(GRANITE, g, u - 0.75, u + 0.75, 33.8, 39.2, 0, 0.9); step(39.2, 41.8, 0.9, 0.25); k.block(GRANITE, g, u - 0.75, u + 0.75, 39, 41.8, -0.8, 0.2);
        const p = g.at(u, 0, -0.1); pinnacle(p[0], -p[2], 41.7, 46.4, 0.55);
      }
    });
    k.lid(ROOF, front, 41.6); for (const v of [F[2] + 0.55, F[3] - 0.55]) pinnacle(F[1] - 0.6, v, 41.6, 45.4, 0.45);
    // The scan has a lower piece against each side of the front.
    for (const e of [-1, 1]) { const v = e < 0 ? F[2] : F[3], b = e < 0 ? [v - 2.4, v] : [v, v + 2.4]; plain(k, GRANITE, k.box(-28.4, -24.2, ...b), FOOT, 34); s.skin(TRIM, [lift(k.box(-28.4, -24.2, ...b), 34), lift(k.box(-28.4, -24.2, ...(e < 0 ? [v - 0.1, v] : [v, v + 0.1])), 36.6)]); }
    // The tower: three small arches, one tall opening with louvers on each side, gables with a round window, and a spire whose cross stands 189 feet above the sidewalk.
    const T = [-22.3, MID], tower = k.box(T[0] - 3.4, T[0] + 3.4, T[1] - 3.4, T[1] + 3.4), TIP = 25.8 + 57.6, SPRING = 58.4;
    sides(tower).forEach((g) => {
      const small = [-1.35, 0, 1.35].map((u) => win(k, g, u, 48.5, 0.75, 2.9, { rise: 0.75, frame: TRIM, fill: "paint #4e504f", bars: 1 })), h = win(k, g, 0, 52.7, 2.3, 4.6, { rise: 2, frame: TRIM, fill: "paint #55585a", bars: 1, deep: 0.45 });
      k.wall(GRANITE, g, -3.4, 3.4, 40, SPRING, 0, [...small, h]); small.forEach((q) => trim(k, TRIM, g, q, 0.16, 0.1)); trim(k, TRIM, g, h, 0.3, 0.16);
      for (let q = 0; q < 7; q++) k.block("paint #d5d2c8", g, -1.1, 1.1, 53 + q * 0.42, 53.2 + q * 0.42, -0.45, -0.25); k.block(TRACERY, g, -0.07, 0.07, 52.7, 56.4, -0.4, -0.2); for (const e of [-0.52, 0.52]) ring(g, e, 55.75, 0.45, -0.4); ring(g, 0, 56.5, 0.4, -0.4);
      k.block(TRIM, g, -2.6, 2.6, 52, 52.3, 0, 0.18); for (const e of [-1, 1]) { const a = e * 2.95; k.block(GRANITE, g, a - 0.62, a + 0.62, 40, 51.6, 0, 0.75); for (let q = 0; q < 4; q++) k.block(TRIM, g, a - 0.62, a + 0.62, 51.6 + q * 0.35, 51.95 + q * 0.35, 0, 0.68 - q * 0.1); k.block(GRANITE, g, a - 0.62, a + 0.62, 53, 56.8, 0, 0.35); for (let q = 0; q < 3; q++) k.block(TRIM, g, a - 0.62, a + 0.62, 56.8 + q * 0.35, 57.15 + q * 0.35, 0, 0.3 - q * 0.08); }
      k.slab(GRANITE, g, [[-2.2, SPRING], [2.2, SPRING], [0, 62.8]], -2.2, 0.12); rake(g, 0, 2.2, SPRING, 62.8, 0.18, -0.4, 0.26); k.hoop(TRIM, g, [0, 59.8], [[0.85, 0.12], [0.85, 0.24], [0.62, 0.24], [0.62, 0.12]], 16); k.slab(STAIN, g, Array.from({ length: 12 }, (_, q) => [0.62 * cos((q * PI) / 6), 59.8 + 0.62 * sin((q * PI) / 6)]), 0.1, 0.14); const p = g.at(0, 0, 0); k.square(TRIM, p[0], -p[2], [[0.12, 62.8], [0.12, 63.3], [0.26, 63.4], [0.02, 63.9]]);
    });
    cornice(k, TRIM, tower, SPRING + 0.1, 0.5, 0.25); k.lid(GRANITE, grow(tower, 0.23), SPRING + 0.1);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pinnacle(T[0] + a * 2.95, T[1] + b * 2.95, SPRING, 62.9, 0.5);
    const spire = (y) => 0.12 + (3.35 * (TIP - 1.5 - y)) / (TIP - 1.5 - SPRING), slope = (n, y, e = 0) => { const a = (n * PI) / 4, r = spire(y) + e; return k.at(T[0] + r * cos(a), T[1] + r * sin(a), y); };
    s.skin(GRANITE, [SPRING, TIP - 1.5].map((y) => Array.from({ length: 8 }, (_, n) => slope(n + 0.5, y))));
    // Knobs climb the eight edges, and small gabled openings stand on four sides.
    for (let n = 0; n < 8; n++) for (let y = 61; y < 80; y += 1.5) { const p = slope(n + 0.5, y, 0.05), t = 0.13; k.square(TRIM, p[0], -p[2], [[t, y - 0.12], [t, y + 0.14]]); }
    for (const g of sides(k.box(T[0] - 2.5, T[0] + 2.5, T[1] - 2.5, T[1] + 2.5))) { k.block(GRANITE, g, -0.55, 0.55, 65, 67.2, -1.3, 0); k.pane("paint #4e504f", g, -0.3, 0.3, 65.3, 67, 0.03); k.slab(TRIM, g, [[-0.75, 67.1], [0.75, 67.1], [0, 69]], -1.4, 0.08); }
    s.bar(TRIM, k.at(...T, TIP - 1.7), k.at(...T, TIP), 0.16); s.bar(TRIM, k.at(T[0], T[1] - 0.45, TIP - 0.55), k.at(T[0], T[1] + 0.45, TIP - 0.55), 0.16);
    k.turn(109.1);
    await finish(k, at, { building: "w553592157", name: "St. Mary's Cathedral Basilica", notes: `The cross stands 189 feet, or 57.6 m, above the sidewalk (historicplaces.ca, place 7218). Walls, roofs and the spire's slope follow ${SEEN}, which misses the thin tip. The front, tower and spire were compared with a photo (https://commons.wikimedia.org/wiki/File:Saint_Mary%27s_Cathedral_Basilica_(Halifax).jpg). Sizes of openings are estimated from it, and tracery and carvings are simpler. The windows and buttresses of the sides and the back are estimated.` });
  },

  // ————— The Prince of Wales Tower: a broad, low drum of rubble under the shallow cone that the scan sees on it.
  async "prince-of-wales-tower"() {
    const k = start(), { s } = k, at = spotOf(POINT, [1, -4.2]), STONE = "stone #7f776c", TRIM = "stone #948a7b", G = 37, N = 48, TOP = G + 7.92, r = (z) => 10.97 - ((z - G) / 7.92) * 0.45;
    // Four broad openings for guns, halfway between the galleries, and small ones under these.
    const ring = (z) => Array.from({ length: N }, (_, i) => { const a = ((i - 0.5) * 2 * PI) / N; return [r(z) * cos(a), z, -r(z) * sin(a)]; });
    s.skin(STONE, [ring(G - 1.5), ring(G + 2.5), ring(G + 5.9), ring(TOP)], { cap: false });
    k.turned(TRIM, 0, 0, [[r(G + 6), G + 5.9], [r(G + 6) + 0.22, G + 6], [r(G + 6) + 0.22, G + 6.25], [r(G + 6), G + 6.35]], N); k.turned(TRIM, 0, 0, [[r(TOP), TOP - 0.3], [r(TOP) + 0.12, TOP - 0.25], [r(TOP) + 0.12, TOP], [9.6, TOP]], N);
    const facing = (deg, z) => { const a = (deg * PI) / 180, c = [r(z) * cos(a), r(z) * sin(a)], t = [-sin(a), cos(a)]; return { at: (u, y, d = 0) => [c[0] + t[0] * u + cos(a) * d, y, -(c[1] + t[1] * u + sin(a) * d)] }; };
    for (const deg of [45, 135, 225, 315]) { const g = facing(deg, G + 6); k.block(TRIM, g, -1.7, 1.7, G + 5.6, TOP + 0.05, -0.4, 0.95); for (const e of [-1.45, -0.5, 0.5, 1.45]) k.block(TRIM, g, e - 0.2, e + 0.2, G + 4.9, G + 5.6, -0.4, 0.75); k.block("paint #2f2d2a", g, -0.55, 0.55, G + 3.2, G + 4.3, -0.3, 0.1); }
    // The way in is on the upper floor, up wooden stairs on the north side.
    { const g = facing(90, G + 3), W = "paint #7c6a54"; k.block(TRIM, g, -0.95, 0.95, G + 2.9, G + 5.35, -0.3, 0.2); k.block(DOOR, g, -0.6, 0.6, G + 3, G + 5.05, -0.2, 0.26); k.block(W, g, -1.3, 1.3, G + 2.75, G + 2.95, 0, 1.7); for (let j = 0; j < 13; j++) k.block(W, g, 1.3 + j * 0.3, 1.6 + j * 0.3, G + 2.65 - j * 0.21, G + 2.75 - j * 0.21, 0.4, 1.7); for (const d of [0.45, 1.65]) s.bar(W, g.at(1.3, G + 2.6, d), g.at(5.2, G - 0.1, d), 0.12, 0.25); for (const u of [-1.2, 1.2]) s.bar(W, g.at(u, G - 0.5, 1.6), g.at(u, G + 3.95, 1.6), 0.14); s.bar(W, g.at(-1.2, G + 3.9, 1.6), g.at(1.2, G + 3.9, 1.6), 0.1); s.bar(W, g.at(1.2, G + 3.9, 1.6), g.at(5.1, G + 1.1, 1.6), 0.1); s.bar(W, g.at(5.1, G - 0.4, 1.6), g.at(5.1, G + 1.1, 1.6), 0.12); }
    k.turned("metal #6d7173", 0, 0, [[10.35, TOP + 0.05], [10.35, TOP + 0.25], [1.2, 48.6], [0.9, 49], [0.05, 49.3]], N);
    await finish(k, at, { building: "w284932364", name: "Prince of Wales Tower", notes: `72 feet across and 26 feet high at the parapet, with walls that lean inward, a stone ledge, four galleries and wooden stairs on the north (historicplaces.ca, place 3175). The low cone on top isn't in that text. It was measured in ${SEEN}. Which way the galleries face, and the size of openings and stairs, are estimated, and no photo was compared.` });
  },

  // ————— Fort Charlotte on Georges Island: only the stone walls. The slopes are the map's own finer ground.
  async "fort-charlotte"() {
    const k = start(); let small = 2;
    if (!only) { const { hills } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")); if (!hills.fine) throw new Error("Run halifax-ground.mjs first."); small = (2 * hills.half) / (hills.across - 1) / 8; }
    drawWalls(k, await fort("charlotte"), small * 2.9, "paint #647b4c");
    // The white mast on top. The scan sees its lower 14 m, and in the photo it is a little taller than the lighthouse.
    { const [x, y, foot] = [75, -47, 24.4], M = "paint #e6e4dc"; k.turned(M, x, y, [[0.3, foot - 0.5], [0.22, foot + 12], [0.1, foot + 18]], 8); k.turned(M, x, y, [[0.2, foot + 10.6], [0.75, foot + 10.7], [0.75, foot + 10.9], [0.2, foot + 11]], 10); k.s.bar(M, [x - 1.3, foot + 10.1, -(y - 1.3)], [x + 1.3, foot + 10.1, -(y + 1.3)], 0.12); }
    await finish(k, CHARLOTTE, { building: "w71444162", name: "Fort Charlotte", open: true, hollow: true, fences: ["w349240413", "w349240441", "w355472598"], notes: `This draws the stone walls beside the ditch, along OpenStreetMap's lines, with heights from ${SEEN}. The scan has the mast's place and lower 14 m. Its full height is estimated from a photo (https://commons.wikimedia.org/wiki/File:Georges_island.jpg), as are the colors. Tunnels, guns and railings aren't drawn.` });
  },
  async "georges-lighthouse"() {
    const k = start(), at = spotOf(CHARLOTTE, [-50.4, -42.2]), G = 3.7, WALL = "paint #e9e7e0", RED = "paint #a83a32", at8 = (r, z) => lift(ngon(0, 0, r), z);
    k.s.skin("stone #a5a29a", [at8(3.0, G - 1.2), at8(3.0, G + 0.35)]); k.s.skin(WALL, [at8(2.6, G + 0.3), at8(1.6, G + 11.8)]);
    // The red stripe, on the side toward the harbor mouth.
    { const f = (r, z) => [[r * Math.tan(PI / 8) * 0.55, 1], [-r * Math.tan(PI / 8) * 0.55, 1]].map(([v]) => [r + 0.03, z, -v]), [a, b] = [f(2.6, G + 0.3), f(1.6, G + 11.8)]; k.s.quad(RED, a[1], a[0], b[0], b[1]); }
    k.s.skin(WALL, [at8(1.6, G + 11.6), at8(2.25, G + 12.2), at8(2.25, G + 12.45)]);
    for (const g of sides(ngon(0, 0, 2.15))) for (const y of [12.95, 13.45]) k.block(WALL, g, -g.long / 2, g.long / 2, G + y, G + y + 0.06, -0.06, 0);
    for (const p of ngon(0, 0, 2.12)) k.s.bar(WALL, [p[0], G + 12.4, -p[1]], [p[0], G + 13.5, -p[1]], 0.07);
    k.s.skin(WALL, [at8(1.15, G + 12.4), at8(1.15, G + 13.2)]); k.s.skin("lamp #dfe3da", [at8(1.05, G + 13.2), at8(1.05, G + 14.6)], { cap: false }); for (const p of ngon(0, 0, 1.08)) k.s.bar(WALL, [p[0], G + 13.2, -p[1]], [p[0], G + 14.6, -p[1]], 0.08);
    k.turned(RED, 0, 0, [[1.3, G + 14.6], [1.22, G + 14.75], [0.85, G + 15.25], [0.3, G + 15.55], [0.16, G + 15.7], [0.16, G + 15.9], [0.03, G + 16]], 16);
    k.turn(-72);
    await finish(k, at, { building: "w455598707", replaces: ["n850026052"], name: "Georges Island Lighthouse", notes: `An eight-sided tower of concrete, white with a red stripe and a red dome, 16 m tall (https://en.wikipedia.org/wiki/Georges_Island_Lighthouse), and ${SEEN} agrees. A photo from the northwest shows the white balcony and no stripe on that side (https://commons.wikimedia.org/wiki/File:Georges_island.jpg). The side with the stripe and the lantern's size are estimated.` });
  },
};
if (pick && !MODELS[pick]) throw new Error(`There is ${Object.keys(MODELS).join(", ")}.`);
for (const [name, draw] of Object.entries(MODELS)) if (!pick || pick === name) await draw();
