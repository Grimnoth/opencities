// Five landmarks of Cebu City: the Basilica del Santo Niño, the cathedral, Magellan's Cross, Fort San Pedro and the
// Provincial Capitol. Original geometry on OpenStreetMap's outlines, from written descriptions. The
// fronts of the Basilica, the Capitol and the fort's gate were also compared with a photo of each.
// All: node site/scripts/art/cebu-landmarks.mjs places/ph/cebu     One: add its id, such as cebu-fort-san-pedro.
// Only the .glb files: GLB=/folder node site/scripts/art/cebu-landmarks.mjs
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, min, round } = Math;
const CORAL = "ashlar #b3a68e", CORAL_TRIM = "stone #c6bba4", CORAL_DARK = "ashlar #94886f";
const GRAY = "ashlar #b7b4a9", GRAY_TRIM = "stone #c6c4b9", GRAY_DARK = "ashlar #98958b", GRAY_TILE = "slate #86574c", MAROON = "slate #8a4242", HOLE = "paint #1f201f";
const GREEN = "stone #c0cbb5", GOLD = "metal #c0953a", COPPER = "metal #4d7f70", BRONZE = "metal #6d6552";
const PLASTER = "stone #d9d1bf", PLASTER_TRIM = "stone #e6e0d2", WHITE = "stone #ebe9e3", WHITE_TRIM = "stone #f3f1ec";
const RED = "slate #9a4a38", TILE = "slate #8f5340", ROOF = "slate #83594a", DECK = "concrete #a7a294";
const DARK = "glass #39423f", WOOD = "paint #5b3f2c", IRON = "metal #3f4342";

const turned = (count, r, [x, y] = [0, 0], from = 0) => Array.from({ length: count }, (_, i) => { const a = from + (i * 2 * PI) / count; return [x + r * cos(a), y + r * sin(a)]; });
const facing = (plan, [x, y]) => sides(plan).reduce((best, f) => (f.out[0] * x + f.out[1] * y > best.out[0] * x + best.out[1] * y ? f : best));

/** The parts the five share, on one set of masonry tools. */
function kit() {
  const k = masonry(), { s } = k;
  // tools.mjs draws a bar's faces from inside, which leaves it dark. Here each one is turned around.
  const { bar } = s;
  s.bar = (m, ...o) => { const from = s.sets.get(m)?.length ?? 0; bar(m, ...o); const list = s.sets.get(m); for (let i = from; i < list.length; i += 9) for (let j = 3; j < 6; j++) [list[i + j], list[i + j + 3]] = [list[i + j + 3], list[i + j]]; };
  /** A window or door with a frame. `rise` arches its head. */
  const opening = (u, y, wide, tall, { rise = 0, trim, fill = DARK, bars = 0, sill = true, deep = 0.35 }) => ({
    u0: u - wide / 2, u1: u + wide / 2, y0: y, y1: y + tall, deep, arch: rise > 0, rise, side: trim,
    fill(h, depth) {
      const { f } = h, head = h.y1 - rise, a = h.u0, b = h.u1;
      k.pane(fill, f, a, b, y, head, depth);
      const arc = (i, e, d) => { const [q, v] = bow(wide / 2 + e, rise + e, i / 10); return f.at(u + q, head + v, d); };
      for (let i = 0; rise && i < 10; i++) {
        s.tri(fill, f.at(u, head, depth), arc(i + 1, 0, depth), arc(i, 0, depth));
        s.quad(trim, arc(i, 0, 0.09), arc(i + 1, 0, 0.09), arc(i + 1, 0.2, 0.09), arc(i, 0.2, 0.09));
      }
      if (!rise) k.block(trim, f, a - 0.2, b + 0.2, head, head + 0.2, 0, 0.1);
      for (const [p, q] of [[a - 0.2, a], [b, b + 0.2]]) k.block(trim, f, p, q, y, head, 0, 0.09);
      if (sill) k.block(trim, f, a - 0.28, b + 0.28, y - 0.2, y, 0, 0.2);
      for (let i = 1; i <= bars; i++) k.pane(trim, f, a + (i * wide) / (bars + 1) - 0.045, a + (i * wide) / (bars + 1) + 0.045, y, head, depth + 0.03);
      if (bars) k.pane(trim, f, a, b, y + (head - y) * 0.6, y + (head - y) * 0.6 + 0.09, depth + 0.035);
    },
  });
  const wall = (m, f, y0, y1, holes = [], u0 = -f.long / 2, u1 = f.long / 2, d = 0) => k.wall(m, f, u0, u1, y0, y1, d, holes.map((h) => ({ ...h, f, fill: h.fill && ((q, e) => h.fill({ ...q, f }, e)) })));
  /** Walls with even rows of windows. `rows` lists [sill, height, width, arch]. `blind(f, u)` leaves one out. */
  const block = (m, trim, plan, y0, y1, rows, { pitch = 3.4, bars = 1, blind = () => false, cornice = true } = {}) => {
    for (const f of sides(plan)) {
      const n = Math.floor((f.long - 0.8) / pitch), step = f.long / max(n, 1), holes = [];
      for (const [y, tall, wide, rise = 0] of rows) for (let i = 0; i < n; i++) { const u = -f.long / 2 + step * (i + 0.5); if (!blind(f, u)) holes.push(opening(u, y, wide, tall, { rise, trim, bars })); }
      wall(m, f, y0, y1, holes);
    }
    if (cornice) k.ledge(trim, plan, [[0, y1 - 0.5], [0.25, y1 - 0.3], [0.3, y1 - 0.05], [0, y1]]);
  };
  /** A pitched roof over a box, with the ridge along x or y. `m2` closes its ends, or they slope when `hip` is above zero. */
  const roof = (m, m2, [x0, x1, y0, y1], low, high, along, { out = 0.6, hip = 0 } = {}) => {
    const p = (x, y, z) => [x, z, -y];
    const [a0, a1, b0, b1] = along === "x" ? [x0, x1, y0, y1] : [y0, y1, x0, x1], c = (b0 + b1) / 2, at = (a, b, z) => (along === "x" ? p(a, b, z) : p(b, a, z));
    const e0 = a0 - (hip ? out : 0.15), e1 = a1 + (hip ? out : 0.15), drop = ((high - low) / (b1 - b0)) * 2 * out, l = low - drop;
    const face = (...q) => { const [u, v, w] = q, n = (v[2] - u[2]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[2] - u[2]); const r = n > 0 ? q : [...q].reverse(); r.length === 4 ? s.quad(m, ...r) : s.tri(m, ...r); };
    face(at(e0, b0 - out, l), at(e1, b0 - out, l), at(e1 - hip, c, high), at(e0 + hip, c, high));
    face(at(e1, b1 + out, l), at(e0, b1 + out, l), at(e0 + hip, c, high), at(e1 - hip, c, high));
    for (const [e, d] of [[e0, 1], [e1, -1]]) {
      if (hip) { face(at(e, b0 - out, l), at(e, b1 + out, l), at(e + d * hip, c, high)); continue; }
      const w = e + d * 0.15, t = [at(w, b0, low), at(w, b1, low), at(w, c, high)];
      s.tri(m2, ...t); s.tri(m2, t[0], t[2], t[1]);
    }
    s.bar(m, at(e0 + hip, c, high), at(e1 - hip, c, high), 0.4, 0.25);
    // Eaves seen from below.
    const rim = along === "x" ? box(e0, e1, b0 - out, b1 + out) : box(b0 - out, b1 + out, e0, e1);
    k.lid(m2, rim, l - 0.02, true);
  };
  const cross = (m, x, y, base, tall, dir = [0, 1]) => {
    s.bar(m, [x, base, -y], [x, base + tall, -y], tall * 0.09);
    const w = tall * 0.28, h = base + tall * 0.68;
    s.bar(m, [x - dir[0] * w, h, -(y - dir[1] * w)], [x + dir[0] * w, h, -(y + dir[1] * w)], tall * 0.09);
  };
  const pinnacle = (m, x, y, base, tall, r = 0.38) => k.turned(m, x, y, [[r, base], [r, base + tall * 0.25], [r * 0.5, base + tall * 0.34], [r * 0.95, base + tall * 0.52], [r * 0.7, base + tall * 0.68], [0.02, base + tall]], 10);
  const rail = (m, plan, y, tall = 1, pitch = 0.55) => {
    for (const f of sides(plan)) { const h = f.long / 2; k.row(m, f, -h, h, pitch, 0.2, y + 0.15, y + tall - 0.2, -0.3, -0.08); }
    s.skin(m, [lift(plan, y), lift(plan, y + 0.15)], { cap: false });
    k.ledge(m, grow(plan, -0.4), [[0, y + 0.15], [0.4, y + 0.15]]);
    k.ledge(m, plan, [[-0.42, y + tall - 0.2], [0.06, y + tall - 0.2], [0.06, y + tall], [-0.42, y + tall], [-0.42, y + tall - 0.2]]);
  };
  return { k, s, opening, wall, block, roof, cross, pinnacle, rail };
}

// ---------------------------------------------------------------------------------------------------------------
/** x runs out of the front, to the east-southeast, and y to the viewer's right. */
function basilica() {
  const { k, s, opening, wall, block, roof, cross } = kit();
  const FRONT = 33.7, NAVE = [4.9, 20.9], EAVE = 10, HIGH = 10.8, lay = { trim: GRAY_TRIM };
  const hole = (u, y, wide, tall, deep, fill, side = GRAY) => ({ u0: u - wide / 2, u1: u + wide / 2, y0: y, y1: y + tall, deep, side, fill: (h, d) => k.pane(fill, h.f, h.u0, h.u1, h.y0, h.y1, d) });
  // A door whose head has three lobes, over a square opening of 3.8 by 5.5 m times `n`.
  const lobes = []; for (let i = 0; i <= 8; i++) { const a = PI - (i * PI) / 16; lobes.push([-0.88 + 1.02 * cos(a), 3.6 + 0.9 * sin(a)]); }
  for (let i = 1; i <= 8; i++) { const a = PI * 0.96 - (i * 0.46 * PI) / 8; lobes.push([0.92 * cos(a), 4.5 + 0.92 * sin(a)]); }
  const lobed = (f, c, n, d) => {
    for (const e of [-1, 1]) {
      const half = lobes.map(([u, v]) => [c - u * e * n, 0.1 + v * n]);
      k.slab(GRAY, f, [...half, [c, 0.1 + 5.52 * n], [c + 1.92 * e * n, 0.1 + 5.52 * n]], d - 0.4 * n, d + 0.02);
      for (let i = 0; i + 1 < half.length; i++) s.bar(GRAY_TRIM, f.at(...half[i], d + 0.05), f.at(...half[i + 1], d + 0.05), 0.24 * n, 0.3);
      const [a, b] = [c + e * 2.05 * n - 0.17 * n, c + e * 2.05 * n + 0.17 * n], y = 0.1 + 3.6 * n; k.block(GRAY_TRIM, f, a, b, 0, y, d, d + 0.16); k.block(GRAY_TRIM, f, a - 0.09, b + 0.09, y - 0.15, y + 0.05, d, d + 0.26);
    }
  };
  // The convent's two floors around its court. It is as high as the first cornice of the church.
  const wings = [[-31, 33.4, -29, -16.2, "x"], [16.4, 33.4, -16.2, 4.4, "y"], [-31, -18, -16.2, 4.4, "y"]];
  const whole = [[-31, -29], [33.4, -29], [33.4, 4.4], [16.4, 4.4], [16.4, -16.2], [-18, -16.2], [-18, 4.4], [-31, 4.4]];
  for (const f of sides(whole)) {
    const plaza = f.out[0] > 0.9 && f.mid[0] > 30, L = f.long / 2, holes = [], strips = [];
    if (plaza) {
      // From the church's corner: a door below an arched window, then large square-headed windows.
      const us = [10.6, 16, 21.4, 26.8, 31.4].map((e) => L - e);
      for (const u of us) holes.push(opening(u, 1.5, 1.35, 2.3, { ...lay, bars: 3 }), opening(u, 5.7, 1.6, 2.7, { ...lay, bars: 2 }));
      holes.push(hole(L - 3.9, 0.1, 3.8 * 0.64, 5.5 * 0.64, 0.6, HOLE), opening(L - 3.9, 6.4, 1.3, 2.4, { ...lay, rise: 0.65, bars: 3 }), hole(L - 3.9, 4.75, 0.7, 0.8, 0.3, HOLE));
      strips.push(L - 7.4, L - 13.3, L - 18.7, L - 24.1, L - 29.2);
    } else if (!(f.out[1] > 0.9 && f.mid[1] > 4)) {
      const n = Math.floor((f.long - 0.8) / 4.6), step = f.long / n;
      for (let i = 0; i < n; i++) { const u = -L + step * (i + 0.5); holes.push(opening(u, 1.5, 1.35, 2.3, { ...lay, bars: 3 }), opening(u, 5.7, 1.6, 2.7, { ...lay, bars: 2 })); }
    }
    wall(GRAY, f, 0, HIGH, holes);
    if (plaza) lobed(f, L - 3.9, 0.64, 0);
    for (const u of strips) k.block(GRAY, f, u - 0.6, u + 0.6, 0, HIGH - 0.8, 0, 0.12);
  }
  k.ledge(GRAY_TRIM, whole, [[0, HIGH - 0.95], [0.14, HIGH - 0.8], [0.2, HIGH - 0.45], [0.55, HIGH - 0.3], [0.55, HIGH], [0, HIGH]]);
  for (const [a, b, c, d, way] of wings) roof(GRAY_TILE, GRAY, [a, b, c, d], HIGH, 13.7, way, { hip: way === "x" ? 6 : 0.001, out: 0.7 });
  // The church: a nave, a crossing and a room behind each arm.
  const nave = box(-31.3, FRONT - 1, ...NAVE), arms = box(-14.3, 4.7, -1.7, 28.9), room = box(-32, -19, 20.5, 28.8);
  const within = (p, [x, , z], e = 0.2) => x > p[0][0] - e && x < p[1][0] + e && -z > p[0][1] - e && -z < p[2][1] + e;
  // The square bell tower stands in line with the front.
  const SIDE = 5.2, foot = box(FRONT - SIDE, FRONT, 24.95 - SIDE, 24.95), x = FRONT - SIDE / 2, y = 24.95 - SIDE / 2;
  block(GRAY, GRAY_TRIM, nave, 0, EAVE, [[5.6, 2.2, 1.5]], { pitch: 4.6, blind: (f, u) => f.out[0] > 0.9 || within(arms, f.at(u, 0), 1) || within(foot, f.at(u, 0), 1) || (f.out[1] < -0.9 && f.at(u, 0)[0] > 15) });
  block(GRAY, GRAY_TRIM, arms, 0, EAVE, [[5.6, 2.2, 1.5]], { pitch: 4.6, blind: (f, u) => within(nave, f.at(u, 0), 0.9) });
  block(GRAY, GRAY_TRIM, room, 0, 7, [[1, 2, 1.3], [4.4, 1.7, 1.3]], { blind: (f, u) => within(nave, f.at(u, 0), 0.9) });
  roof(GRAY_TILE, GRAY, [-32, -19, 20.9, 28.8], 7, 9.4, "x", { hip: 3 });
  roof(GRAY_TILE, GRAY, [-31.3, FRONT - 1, ...NAVE], EAVE, 13.6, "x");
  roof(GRAY_TILE, GRAY, [-14.3, 4.7, -1.7, 28.9], EAVE, 13.55, "y");
  // Stepped buttresses along the side.
  const north = facing(nave, [0, 1]);
  for (const x of [8, 12.6, 17.2, 21.8]) { const u = (north.mid[0] - x); k.block(GRAY_DARK, north, u - 0.6, u + 0.6, 0, 4.2, 0, 1.5); k.block(GRAY_DARK, north, u - 0.6, u + 0.6, 4.2, 7.6, 0, 0.8); }
  // The front: two floors between flat pilasters, running on across the tower. u = 0 is the middle of the main door.
  const front = facing(box(FRONT - 1.2, FRONT, 4.4, 20.9), [1, 0]), L = -8.25, R = 12.3, C = 11.2, face = 0.35, top = face + 0.02;
  wall(GRAY, front, 0, C, [hole(0, 0.1, 3.8, 5.5, 0.9, HOLE), ...[-5.9, 5.8].map((u) => opening(u, 7.65, 1.3, 2.25, { ...lay, rise: 0.65, fill: HOLE, sill: false, deep: 0.5 })), opening(0, 7.7, 1.15, 1.7, { ...lay, rise: 0.57, fill: GRAY_DARK, sill: false, deep: 0.3 })], L, R, face);
  for (const [u, lo, hi] of [[L, face, -1.1], [R, -1.1, face]]) s.quad(GRAY, front.at(u, 0, hi), front.at(u, 0, lo), front.at(u, C, lo), front.at(u, C, hi));
  lobed(front, 0, 1, face);
  k.block(GRAY_TRIM, front, -0.2, 0.2, 5.45, 5.95, face, face + 0.25);
  for (const u of [-7.85, -3.45, 3.45, 8.1, 11.75]) {
    k.block(GRAY_TRIM, front, u - 0.55, u + 0.55, 0, 1.75, face, face + 0.3); k.block(GRAY_TRIM, front, u - 0.4, u + 0.4, 1.75, 5.75, face, face + 0.18);
    k.block(GRAY_TRIM, front, u - 0.48, u + 0.48, 5.75, 6.7, face, face + 0.26); k.block(GRAY_TRIM, front, u - 0.5, u + 0.5, 7.5, 7.95, face, face + 0.3); k.block(GRAY_TRIM, front, u - 0.34, u + 0.34, 7.95, 10.4, face, face + 0.18); k.block(GRAY_TRIM, front, u - 0.46, u + 0.46, 10.4, 10.65, face, face + 0.28);
  }
  k.mould(GRAY_TRIM, front, L, R, [[face, 5.75], [face + 0.2, 5.85], [face + 0.2, 6], [face, 6.05]]);
  for (const [v, d] of [[6.75, 0.6], [10.5, 0.55]]) k.mould(GRAY_TRIM, front, L - 0.2, R + 0.2, [[face, v], [face + d * 0.5, v + 0.25], [face + d, v + 0.4], [face + d, v + 0.65], [face, v + 0.74]]);
  // Carved panels, drawn only as framed fields.
  for (const [u, v, w, h] of [[-5.9, 2.7, 1.7, 2.7], [5.8, 2.7, 1.5, 2.7], [10, 2.7, 1.3, 2.6], [10, 7.75, 1.1, 1.6]]) { k.block(GRAY_TRIM, front, u - w / 2, u + w / 2, v, v + h, face, face + 0.14); k.block(GRAY_DARK, front, u - w / 2 + 0.22, u + w / 2 - 0.22, v + 0.22, v + h - 0.22, face, face + 0.16); }
  k.hoop(GRAY_TRIM, front, [10, 9.65], [[0.34, face], [0.3, face + 0.1], [0.18, face + 0.1], [0.18, face]], 14); k.hoop(HOLE, front, [10, 9.65], [[0.18, face + 0.03], [0.01, face + 0.03]], 14);
  // The niche above the door, with small pillars, scrolls and its own gable.
  for (const e of [-1, 1]) { k.block(GRAY_TRIM, front, e * 1.35 - 0.2, e * 1.35 + 0.2, 7.5, 9.25, face, face + 0.3); k.slab(GRAY_TRIM, front, (e > 0 ? [[1.55, 7.5], [2.4, 7.5], [2.35, 8.1], [1.9, 8.4], [1.7, 9.1], [1.55, 9.2]] : [[-1.55, 7.5], [-1.55, 9.2], [-1.7, 9.1], [-1.9, 8.4], [-2.35, 8.1], [-2.4, 7.5]]), face, face + 0.16); k.block(GRAY_TRIM, front, e * 1.35 - 0.13, e * 1.35 + 0.13, 9.45, 10.05, face, face + 0.26); }
  k.block(GRAY_TRIM, front, -1.65, 1.65, 9.25, 9.45, face, face + 0.4); k.slab(GRAY_TRIM, front, [[-1, 9.45], [1, 9.45], [0, 10.25]], face, face + 0.3);
  // A wide gable with a smaller one inside it.
  k.slab(GRAY, front, [[-7.75, C], [7.75, C], [0, 16.2]], -0.7, face);
  for (const e of [-1, 1]) { s.bar(GRAY_TRIM, front.at(e * 7.8, C + 0.1, face), front.at(0, 16.3, face), 0.5, 0.45); s.bar(GRAY_TRIM, front.at(e * 3.7, C + 0.12, face), front.at(0, 13.75, face), 0.36, 0.5); }
  for (const [u, v, r] of [[0, 15.05, 0.34], [-3.4, 13, 0.3], [3.4, 13, 0.3], [0, 12.4, 0.5]]) k.hoop(GRAY_TRIM, front, [u, v], [[r, face], [r * 0.92, face + 0.12], [r * 0.6, face + 0.12], [r * 0.5, face + 0.04], [0.01, face + 0.1]], 16);
  // On its top a small block with a cap, a cross and a weathervane.
  { const [a, , z] = front.at(0, 0, -0.35), c = [a, -z];
    k.square(GRAY, ...c, [[1, 15.4], [1, 16.7], [1.18, 16.85], [1.18, 17.05], [0.85, 17.1], [0.85, 17.4], [0.12, 17.9]]); cross(IRON, ...c, 17.8, 1.7); s.bar(IRON, [a, 18.55, z + 0.5], [a, 18.55, z - 0.55], 0.06); }
  // An urn at the left corner, and one between the gable and the tower.
  for (const u of [-7.95, 8.1]) { const [a, , z] = front.at(u, 0, 0); k.square(GRAY_TRIM, a, -z, [[0.55, C - 0.05], [0.55, C + 0.75], [0.62, C + 0.8], [0.45, C + 0.9], [0.18, C + 1.7]]); k.turned(GRAY_TRIM, a, -z, [[0.2, C + 1.65], [0.42, C + 1.8], [0.42, C + 2.35], [0.2, C + 2.5]], 10); }
  // The bell tower: one floor above the front, with flat corners, two cornices and a balustrade.
  for (const f of sides(foot)) {
    wall(GRAY, f, 0, 17.4, [opening(0, 13.3, 1, 2.45, { ...lay, rise: 0.5, fill: IRON, deep: 0.9 }), ...(f.out[1] > 0.9 ? [opening(0, 7.7, 1, 2.1, { ...lay, rise: 0.5 })] : [])]);
    for (const e of [-1, 1]) { const u = e * (SIDE / 2 - 0.4); k.block(GRAY_TRIM, f, u - 0.36, u + 0.36, C, 16, 0, 0.16); k.block(GRAY_TRIM, f, u - 0.44, u + 0.44, 15.05, 15.25, 0, 0.26); k.block(GRAY_TRIM, f, u - 0.44, u + 0.44, 16, 16.3, 0, 0.32); }
  }
  k.ledge(GRAY_TRIM, foot, [[0, 12.1], [0.16, 12.2], [0.16, 12.35], [0, 12.45]]); k.ledge(GRAY_TRIM, foot, [[0, 16], [0.18, 16.1], [0.18, 16.3], [0, 16.35]]);
  k.ledge(GRAY_TRIM, foot, [[0, 16.85], [0.2, 17], [0.5, 17.2], [0.5, 17.42], [-0.2, 17.45]]); k.lid(GRAY, foot, 17.42);
  const walk = grow(foot, 0.05); for (const f of sides(walk)) { const h = f.long / 2 - 0.5; for (let i = 0; i < 9; i++) { const [a, , z] = f.at(-h + (h * (2 * i + 1)) / 9, 0, -0.2); k.turned(GRAY_TRIM, a, -z, [[0.09, 17.5], [0.15, 17.75], [0.07, 18], [0.12, 18.2]], 8); } k.block(GRAY_TRIM, f, -h, h, 18.2, 18.42, -0.36, 0); }
  for (const [a, b] of grow(foot, -0.22)) { k.square(GRAY_TRIM, a, b, [[0.3, 17.4], [0.3, 18.45], [0.38, 18.5], [0.38, 18.58]]); k.turned(GRAY_TRIM, a, b, [[0.08, 18.55], [0.12, 18.7], [0.26, 18.95], [0.22, 19.15], [0.05, 19.2]], 8); }
  // A low red dome with eight sides and a small open lantern.
  const eight = (r, y0) => lift(turned(8, r, [x, y], PI / 8), y0);
  s.skin(MAROON, [[2.32, 17.4], [2.32, 18.1], [2.2, 18.75], [1.9, 19.35], [1.4, 19.85], [0.7, 20.15]].map(([r, h]) => eight(r, h)));
  for (const [a, b] of turned(8, 0.62, [x, y], PI / 8)) k.square(GRAY_TRIM, a, b, [[0.11, 20], [0.11, 21.1]]);
  s.skin(GRAY_TRIM, [[0.74, 20.05], [0.74, 20.2], [0.6, 20.22]].map(([r, h]) => eight(r, h))); s.skin(GRAY_TRIM, [[0.72, 21.05], [0.76, 21.35], [0.98, 21.7], [0.98, 21.8]].map(([r, h]) => eight(r, h)), { base: true });
  s.skin(MAROON, [[0.9, 21.8], [0.6, 22.05], [0.25, 22.2], [0.22, 22.5], [0.05, 22.6]].map(([r, h]) => eight(r, h))); cross(GRAY_TRIM, x, y, 22.5, 1.75);
  k.turn(-20.9);
  return k;
}

// ---------------------------------------------------------------------------------------------------------------
/** x runs out of the front, to the east-southeast, and y to the viewer's right. */
function cathedral() {
  const { k, s, opening, wall, block, roof, cross, pinnacle } = kit();
  const FRONT = 41.7, EAVE = 10.4;
  const body = [[-49, -4.6], [-12, -4.6], [-12, -14], [24.3, -14], [24.3, -17.9], [FRONT - 0.9, -17.9], [FRONT - 0.9, 22.9], [-11.8, 22.9], [-11.8, 15], [-49, 15]];
  const low = 7.6, nave = box(-49, FRONT - 1.35, -4.6, 15), cross0 = box(-11.9, 3, -14, 22.9);
  block(PLASTER, PLASTER_TRIM, body, 0, low, [[2, 3.4, 1.5, 0.75]], { pitch: 5, blind: (f) => f.out[0] > 0.9 && f.mid[0] < 0 });
  for (const f of sides(nave)) { const n = Math.floor(f.long / 5), step = f.long / n; wall(PLASTER, f, low - 2.6, EAVE, Array.from({ length: Math.abs(f.out[1]) > 0.9 ? n : 0 }, (_, i) => opening(-f.long / 2 + step * (i + 0.5), low + 0.9, 1.3, 1.2, { trim: PLASTER_TRIM, bars: 1 }))); }
  for (const f of sides(cross0)) wall(PLASTER, f, low - 0.2, EAVE);
  k.ledge(PLASTER_TRIM, nave, [[0, EAVE - 0.5], [0.3, EAVE - 0.2], [0.3, EAVE], [0, EAVE]]);
  // The aisles lean on the nave.
  const lean = (x0, x1, ya, yb) => { const q = [[x0, low, -ya], [x1, low, -ya], [x1, low + 1.4, -yb], [x0, low + 1.4, -yb]]; ya < yb ? s.quad(ROOF, ...q) : s.quad(ROOF, q[1], q[0], q[3], q[2]); };
  lean(3, 24.3, -14.5, -4.6); lean(24.3, FRONT - 0.6, -18.4, -4.6); lean(3, FRONT - 0.6, 23.4, 15); k.lid(DECK, body, low - 0.02);
  roof(ROOF, PLASTER, [-49, FRONT - 0.9, -4.6, 15], EAVE, 14, "x"); roof(ROOF, PLASTER, [-11.9, 3, -14, 22.9], EAVE, 13.95, "y");
  // The front, as wide as the church: two floors, a parapet, and a carved gable in the middle. Measured in a photo taken from in front, with the map's 40.8 m as the scale.
  const Y0 = -17.9, Y1 = 22.9, HALF = (Y1 - Y0) / 2, LOW = 6.7, HIGH = 13.1, TOP = 14.5, wall0 = box(FRONT - 1.4, FRONT, Y0, Y1), front = facing(wall0, [1, 0]), lay = { trim: PLASTER_TRIM };
  const arched = (u, y, w, tall) => opening(u, y, w, tall, { ...lay, rise: w / 2, bars: 1 });
  wall(PLASTER, front, 0, HIGH, [opening(0.4, 0.1, 4, 4.8, { ...lay, rise: 2, fill: WOOD, sill: false, deep: 0.9 }), opening(14.4, 0.4, 2, 3.8, { ...lay, rise: 1, fill: WOOD, sill: false }), ...[-17.2, -12.4].flatMap((u) => [arched(u, 1.2, 1.4, 2.8), arched(u, 7.9, 1.4, 2.7)]), arched(14.4, 7.9, 1.1, 2.4), ...[-5.6, 5.8].map((u) => opening(u, 2, 1.4, 2, lay)), opening(0, 9.1, 1.4, 1.9, { ...lay, fill: PLASTER_TRIM, deep: 0.35 })]);
  for (const f of sides(wall0)) if (f.out[0] < 0.9) wall(PLASTER, f, 0, HIGH);
  // Windows with six sides.
  for (const u of [-5.5, 5.8]) { const ring = (r) => Array.from({ length: 6 }, (_, n) => { const a = PI / 2 + (n * PI) / 3; return [u + r * cos(a), 10 + r * sin(a)]; }); k.slab(PLASTER_TRIM, front, ring(0.95), 0, 0.12); k.slab(DARK, front, ring(0.62), 0.05, 0.15); }
  const column = (u, y0, y1) => { k.block(PLASTER_TRIM, front, u - 0.4, u + 0.4, y0, y0 + 0.9, 0, 0.6); const [x, , z] = front.at(u, 0, 0.3); k.turned(PLASTER_TRIM, x, -z, [[0.38, y0 + 0.9], [0.31, y0 + 1.1], [0.28, y1 - 0.7], [0.3, y1 - 0.6], [0.44, y1 - 0.15], [0.44, y1]], 12); };
  for (const e of [-1, 1]) { for (const u of [2.7, 3.5, 7.8, 8.6]) column(e * u, 0, LOW - 0.6); for (const u of [2.7, 3.5, 7.9]) column(e * u, LOW + 0.1, HIGH - 0.6); }
  for (const u of [16, HALF - 0.45]) for (const [lo, hi] of [[0, LOW - 0.6], [LOW, HIGH - 0.6]]) k.block(PLASTER_TRIM, front, u - 0.4, u + 0.4, lo, hi, 0, 0.18);
  for (const [y, d] of [[LOW - 0.6, 0.5], [HIGH - 0.6, 0.55]]) { k.mould(PLASTER_TRIM, front, -HALF, HALF, [[0, y], [d * 0.5, y + 0.2], [d, y + 0.3], [d, y + 0.5], [0, y + 0.6]]); for (const [a, b] of [[-9, -7.4], [-3.9, -2.3], [2.3, 3.9], [7.4, 9]]) k.block(PLASTER_TRIM, front, a, b, y - 0.02, y + 0.55, 0, d + 0.25); }
  for (const u of [-19.2, -15.3, -14.1, -10.4]) for (const y of [4.1, 10.8]) k.hoop(PLASTER_TRIM, front, [u, y], [[0.28, 0], [0.24, 0.1], [0.02, 0.1]], 12);
  // The parapet, with small knobs.
  k.block(PLASTER, front, -HALF, HALF, HIGH, TOP - 0.15, -1.3, -0.05); k.block(PLASTER_TRIM, front, -HALF, HALF, TOP - 0.15, TOP, -1.3, 0.12);
  for (const [a, b] of [[-HALF + 0.3, -8.9], [8.9, HALF - 0.3]]) { const n = Math.round((b - a) / 0.8); for (let i = 0; i <= n; i++) { const [x, , z] = front.at(a + ((b - a) * i) / n, 0, -0.4); k.turned(PLASTER_TRIM, x, -z, [[0.14, TOP], [0.2, TOP + 0.15], [0.02, TOP + 0.38]], 6); } }
  // The gable: a round middle between two lower curves that end in scrolls.
  const lobes = [[-8.8, HIGH]], arc = (c, y, rx, ry, a, b, n = 14) => { for (let i = 0; i <= n; i++) { const t = (a + ((b - a) * i) / n) * PI; lobes.push([c + rx * cos(t), y + ry * sin(t)]); } };
  arc(-4.2, HIGH, 4.6, 3.4, 0.95, 0.55, 10); arc(0, 16.6, 3.5, 3.4, 0.98, 0.02, 18); arc(4.2, HIGH, 4.6, 3.4, 0.45, 0.05, 10); lobes.push([8.8, HIGH]);
  k.slab(PLASTER, front, [...lobes].reverse(), -0.9, 0.05);
  for (let i = 0; i + 1 < lobes.length; i++) s.bar(PLASTER_TRIM, front.at(...lobes[i], 0), front.at(...lobes[i + 1], 0), 0.4, 0.45);
  for (const e of [-1, 1]) { k.hoop(PLASTER_TRIM, front, [e * 8.2, 14.4], [[1.05, 0.02], [1, 0.4], [0.6, 0.4], [0.5, 0.2], [0.3, 0.42], [0.02, 0.42]], 20); k.hoop(PLASTER_TRIM, front, [e * 3.9, 14.6], [[0.72, 0.05], [0.68, 0.22], [0.45, 0.22]], 18); k.hoop(DARK, front, [e * 3.9, 14.6], [[0.45, 0.08], [0.02, 0.08]], 18); const [x, , z] = front.at(e * 4.3, 0, -0.4); pinnacle(PLASTER_TRIM, x, -z, 16.4, 1.1, 0.5); }
  for (const [y, r, m] of [[14.9, 0.55, DARK], [17.6, 0.85, PLASTER_TRIM]]) { k.hoop(PLASTER_TRIM, front, [0, y], [[r + 0.3, 0.05], [r + 0.26, 0.26], [r, 0.26]], 24); k.hoop(m, front, [0, y], [[r, 0.1], [0.02, 0.1]], 24); }
  { const [x, , z] = front.at(0, 0, -0.4); k.turned(PLASTER_TRIM, x, -z, [[1, 19.9], [0.8, 20.3], [0.4, 20.5], [0.42, 20.8], [0.1, 21.1]], 12); cross(PLASTER_TRIM, x, -z, 21, 2); }
  for (let i = 0; i < 3; i++) k.block(PLASTER_TRIM, front, -3.4 + i * 0.3, 4.2 - i * 0.3, 0, 0.12 * (i + 1), 0, 1.7 - i * 0.5);
  const rail = (f, a, b, y, h) => { const n = Math.max(2, Math.round((b - a) / 0.45)); for (let i = 0; i < n; i++) { const [x, , z] = f.at(a + ((b - a) * (i + 0.5)) / n, 0, -0.2); k.turned(PLASTER_TRIM, x, -z, [[0.09, y], [0.15, y + h * 0.35], [0.07, y + h * 0.6], [0.12, y + h * 0.8]], 6); } k.block(PLASTER_TRIM, f, a, b, y + h * 0.8, y + h, -0.36, 0); };
  // The bell tower at the viewer's left: a square foot, two eight-sided floors with bells, a balustrade, a low red dome and a white lantern.
  const foot = box(FRONT - 9.4, FRONT - 0.1, -27.6, -17.9), c = [FRONT - 4.8, -22.75], floors = [[0, 8.3], [8.3, 15.6], [15.6, 22.3]];
  for (const [i, [lo, hi]] of floors.entries()) {
    const p = i ? turned(8, (i === 1 ? 4.2 : 3.75) / cos(PI / 8), c, PI / 8) : foot;
    if (i) k.ledge(PLASTER_TRIM, p, [[0.35, lo - 0.02], [0.3, lo + 0.5], [0, lo + 0.65]]);
    for (const [j, f] of sides(p).entries()) {
      wall(PLASTER, f, lo, hi, i === 0 ? [opening(0, 3.6, 1.3, 2, lay)] : [opening(0, lo + 1.6, i === 1 ? 1.9 : 1.3, i === 1 ? 3.7 : 3.2, { ...lay, rise: i === 1 ? 0.95 : 0.65, fill: IRON, deep: 0.7 })]);
      if (i) rail(f, i === 1 ? -0.95 : -0.65, i === 1 ? 0.95 : 0.65, lo + 1.6, 0.8);
      // One clock, over the opening that faces the square.
      if (i === 2 && f.out[0] > 0.99) { const y = lo + 5.2; k.hoop(PLASTER_TRIM, f, [0, y], [[0.72, 0], [0.7, 0.16], [0.58, 0.16]], 24); k.hoop(WHITE_TRIM, f, [0, y], [[0.58, 0.14], [0.02, 0.14]], 24); for (const [a, b, w] of [[0, 0.45, 0.07], [0.28, 0.12, 0.09]]) s.bar(IRON, f.at(0, y, 0.18), f.at(a, y + b, 0.18), w, 0.03); }
      if (!i) for (const e of [-1, 1]) k.block(PLASTER_TRIM, f, e * (f.long / 2 - 0.45) - 0.4, e * (f.long / 2 - 0.45) + 0.4, 0, hi - 0.6, 0, 0.18);
      if (i === 2) rail(f, -f.long / 2 + 0.1, f.long / 2 - 0.1, hi, 0.9);
    }
    k.ledge(PLASTER_TRIM, p, [[0, hi - 0.6], [0.2, hi - 0.45], [0.45, hi - 0.2], [0.45, hi], [0, hi]]); k.lid(DECK, p, hi);
  }
  for (const y of [-27.2]) pinnacle(PLASTER_TRIM, FRONT - 0.6, y, 8.3, 1.4, 0.5);
  k.turned(RED, ...c, [[2.9, 22.25], [2.85, 22.8], [2.5, 23.4], [1.8, 23.95], [0.9, 24.25]], 20); k.turned(PLASTER, ...c, [[0.95, 24], [0.8, 24.3], [0.78, 25.6], [0.95, 25.7], [0.9, 25.85], [0.15, 26.1]], 12); cross(IRON, ...c, 26, 2);
  k.turn(-21.9);
  return k;
}

// ---------------------------------------------------------------------------------------------------------------
/** Eight open arches of coral stone around the cross, with red tiles above. */
function kiosk() {
  const { k, s, wall, pinnacle } = kit(), plan = turned(8, 6.45, [0, 0], 0.035), TOP = 4.7;
  k.lid(CORAL_TRIM, grow(plan, 0.35), 0.3); s.skin(CORAL_DARK, [lift(grow(plan, 0.35), 0), lift(grow(plan, 0.35), 0.3)], { cap: false });
  for (const [i, f] of sides(plan).entries()) {
    const wide = 2.9, hole = { u0: -wide / 2, u1: wide / 2, y0: 0.3, y1: 3.9, deep: 0.6, arch: true, rise: 1.45, open: true, side: CORAL_TRIM };
    wall(CORAL, f, 0.3, TOP, [hole]);
    // The same wall from inside, half a meter back.
    const g = { ...f, at: (u, y, d = 0) => f.at(-u, y, -0.6 - d) }, inner = f.long / 2 - 0.25;
    k.wall(CORAL, g, -inner, inner, 0.3, TOP, 0, [{ ...hole, deep: 0 }]);
    const arc = (j, e, d) => { const [u, y] = bow(wide / 2 + e, 1.45 + e, j / 14); return f.at(u, 2.45 + y, d); };
    for (let j = 0; j < 14; j++) { s.quad(CORAL_TRIM, arc(j, 0, 0.1), arc(j + 1, 0, 0.1), arc(j + 1, 0.24, 0.1), arc(j, 0.24, 0.1)); s.quad(CORAL_TRIM, arc(j, 0.24, 0.1), arc(j + 1, 0.24, 0.1), arc(j + 1, 0.24, 0), arc(j, 0.24, 0)); }
    for (const e of [-1, 1]) k.block(CORAL_TRIM, f, e * 1.62 - 0.2, e * 1.62 + 0.2, 2.2, 2.5, 0, 0.16);
    // Iron grilles stand in every arch but one. Which one is open is a guess.
    const gate = i === 5; if (!gate) { for (let u = -1.35; u < 1.4; u += 0.18) s.bar(IRON, f.at(u, 0.3, -0.3), f.at(u, 1.75, -0.3), 0.035); for (const y of [0.45, 1.6]) s.bar(IRON, f.at(-1.45, y, -0.3), f.at(1.45, y, -0.3), 0.06); }
    const [a, b] = plan[i]; k.turned(CORAL_TRIM, a * 0.995, b * 0.995, [[0.42, 0.3], [0.42, 0.75], [0.33, 0.85], [0.31, 4], [0.42, 4.2], [0.42, TOP - 0.05]], 10);
  }
  k.ledge(CORAL_TRIM, plan, [[0, TOP - 0.45], [0.2, TOP - 0.3], [0.5, TOP - 0.1], [0.5, TOP + 0.1], [0, TOP + 0.12]]);
  k.lid(PLASTER, grow(plan, -0.5), TOP, true);
  s.skin(TILE, [[1.05, TOP + 0.05], [0.95, TOP + 0.17]].map(([e, y]) => lift(turned(8, 6.45 + e - 0.35, [0, 0], 0.035), y)).concat([lift(turned(8, 3.7, [0, 0], 0.035), 6.75), lift(turned(8, 0.42, [0, 0], 0.035), 8.05)]), { base: true });
  for (const a of plan.map(([x, y]) => Math.atan2(y, x))) { const at = (r, y) => [r * cos(a), y, -r * sin(a)]; s.bar(TILE, at(7.0, TOP + 0.2), at(3.7, 6.8), 0.26, 0.18); s.bar(TILE, at(3.7, 6.8), at(0.42, 8.1), 0.26, 0.18); }
  pinnacle(CORAL_TRIM, 0, 0, 8.0, 1.0, 0.36);
  // The cross on its stepped base.
  k.lid(CORAL_TRIM, turned(8, 1.7), 0.62); s.skin(CORAL_TRIM, [lift(turned(8, 1.7), 0.3), lift(turned(8, 1.7), 0.62)], { cap: false });
  k.square(CORAL, 0, 0, [[0.75, 0.62], [0.75, 1.25], [0.6, 1.32]]);
  s.bar(WOOD, [0, 1.3, 0], [0, 4.35, 0], 0.26); s.bar(WOOD, [-0.95, 3.5, 0], [0.95, 3.5, 0], 0.26);
  return k;
}

// ---------------------------------------------------------------------------------------------------------------
/** A small triangle of coral stone. The rampart and its bastions run around a court. */
function fort() {
  // Its coral stone is weathered dark grey, and only the frame of the gate is pale.
  const CORAL = "ashlar #69665b", CORAL_TRIM = "stone #7f7a6d", CORAL_DARK = "ashlar #57544b", FRAME = "ashlar #a8a294", FRAME_TRIM = "stone #b3ad9f";
  const { k, s, opening, wall, block, roof } = kit(), WALK = 4.9, TOP = 6.1;
  const along = [0.627, 0.779], into = [0.779, -0.627], from = ([x, y], a, b) => [x + along[0] * a + into[0] * b, y + along[1] * a + into[1] * b];
  const GATE = [-18.6, -2.9], a = from(GATE, -1.6, 0), b = from(GATE, 1.6, 0), a1 = from(GATE, -1.6, 16), b1 = from(GATE, 1.6, 16);
  // Both sides of the wall and the passage make one line without a hole.
  const outer = [[-31, -18], [-34.8, -14.6], [-53.7, -33.1], [-53.9, -34.4], [-53, -35.3], [-30.5, -39.2], [-29, -34.5], [26.7, -46.4], [24.7, -56], [53.9, -64.7], [51.1, -55.1], [48.9, -47.7], [44, -35.5], [37, -37.5], [26.4, 25.7], [25.2, 33], [29.9, 33.4], [28, 61.8], [27.3, 63.6], [25.4, 64.7], [23.3, 63.2], [0.8, 30], [4.6, 26.2]];
  const inner = [[0.1, -5.5], [2, -3.3], [-3.5, 4.2], [12, 22.4], [14.9, 25.7], [19.9, 26.2], [23, 26.5], [33.2, -38.4], [27.3, -42.9], [23.7, -42.2], [23.9, -41.3], [-1.4, -35.7], [-15.8, -32.4], [-27.5, -29.8], [-31.7, -28.9], [-27, -23.4], [-16.6, -29.4], [-10.7, -19.4], [-19.3, -14.4], [-16.9, -11.6], [-10, -17.4]];
  const ring = [a, ...outer, b, b1, ...inner, a1];
  for (const f of sides(ring)) { if (f.long < 0.05) continue; wall(CORAL, f, 0, WALK); }
  k.lid(CORAL_TRIM, ring, WALK);
  // Over the passage, with a round arch at each end.
  const over = [a, a1, b1, b]; k.lid(CORAL_TRIM, over, WALK); k.lid(CORAL_DARK, over, 3.7, true);
  for (const f of [sides([b, a])[0], sides([a1, b1])[0]]) wall(CORAL, f, 0, WALK, [{ u0: -1.45, u1: 1.45, y0: 0, y1: 3.6, deep: 0.8, arch: true, rise: 1.45, open: true, side: CORAL_TRIM }]);
  // The parapet along the outer edge, with gaps for cannons on the bastions.
  const rim = outer;
  const inset = grow(rim, -0.95);
  rim.forEach((p, i) => {
    const n = (i + 1) % rim.length, q = rim[n], f = sides([p, q])[0], g = sides([inset[n], inset[i]])[0], long = f.long;
    const bastion = [p, q].every(([x, y]) => (x < -29.5 && y < -14) || (x > 24.5 && y < -35) || (y > 29.5)), count = bastion && long > 8 ? Math.floor(long / 5) : 0, step = long / max(count, 1);
    const holes = Array.from({ length: count }, (_, j) => ({ u0: -long / 2 + step * (j + 0.5) - 0.45, u1: -long / 2 + step * (j + 0.5) + 0.45 }));
    let u = -long / 2;
    const part = (u0, u1) => { if (u1 - u0 < 0.05) return; k.pane(CORAL, f, u0, u1, WALK, TOP, 0); const t = (v) => (v + long / 2) / long, m = (v) => [inset[i][0] + (inset[n][0] - inset[i][0]) * t(v), inset[i][1] + (inset[n][1] - inset[i][1]) * t(v)], [c, d] = [m(u0), m(u1)], up = ([x, y], z) => [x, z, -y];
      s.quad(CORAL, up(d, WALK), up(c, WALK), up(c, TOP), up(d, TOP)); s.quad(CORAL_TRIM, f.at(u0, TOP), f.at(u1, TOP), up(d, TOP), up(c, TOP)); s.quad(CORAL, up(c, WALK), f.at(u0, WALK), f.at(u0, TOP), up(c, TOP)); s.quad(CORAL, f.at(u1, WALK), up(d, WALK), up(d, TOP), f.at(u1, TOP)); };
    for (const h of holes) { part(u, h.u0); u = h.u1; }
    part(u, long / 2);
    // The photo shows none on the wall of the gate, the last one here.
    if (long > 1.5 && n) k.mould(CORAL_TRIM, f, -long / 2, long / 2, [[0, WALK - 0.2], [0.18, WALK - 0.1], [0.18, WALK + 0.06], [0, WALK + 0.14]]);
  });
  // Round watchtowers at two of the corners, on corbels.
  for (const [x, y] of [[-49.9, -33.2], [25.2, 61.6]]) {
    const p = turned(12, 1.6, [x, y]);
    for (const [i, f] of sides(p).entries()) wall(CORAL, f, WALK, 7.7, i % 3 === 0 ? [opening(0, 6.1, 0.3, 0.8, { trim: CORAL_TRIM, sill: false })] : []);
    k.ledge(CORAL_TRIM, p, [[0, 7.5], [0.22, 7.65], [0.22, 7.8], [0, 7.85]]);
    k.turned(CORAL, x, y, [[1.65, 7.8], [1.4, 8.3], [0.8, 8.72], [0.2, 8.85], [0.22, 8.95], [0.04, 9.1]], 12);
  }
  // Two floors over the gate and the lieutenant's rooms beside it, under tiled roofs.
  const house = (corner, long, deep, low, eave, ridge, base) => {
    const h = kit(), p = box(0, long, -deep, 0);
    h.block(CORAL, CORAL_TRIM, p, base, eave, [[low, 1.5, 1.1]], { pitch: 2.9 }); h.roof(TILE, CORAL, [0, long, -deep, 0], eave, ridge, "x", { hip: 2.4 });
    const angle = Math.atan2(along[1], along[0]), c = cos(angle), e = sin(angle);
    for (const [m, list] of h.s.sets) for (let i = 0; i < list.length; i += 9) { const q = [0, 3, 6].map((j) => { const x = list[i + j], y = -list[i + j + 2]; return [corner[0] + x * c - y * e, list[i + j + 1], -(corner[1] + x * e + y * c)]; }); s.tri(m, ...q); }
  };
  house([-16.9, -11.6], 15.6, 8.7, 5.4, 7.5, 9, WALK);
  house([-26.6, -23.9], 11.4, 9.6, 5.4, 7.1, 8.6, WALK);
  // The gate's front, measured in a photo from outside with the wall's 6.1 m as the scale. `u` runs along the wall and `d` into the fort.
  const plan = (u0, u1, d0, d1) => [from(GATE, u0, d0), from(GATE, u0, d1), from(GATE, u1, d1), from(GATE, u1, d0)], solid = (m, u0, u1, d0, d1, y0, y1) => { for (const g of sides(plan(u0, u1, d0, d1))) wall(m, g, y0, y1); k.lid(CORAL_TRIM, plan(u0, u1, d0, d1), y1); };
  // Two broad piers, each with a post at both ends of its top, and between them three open arches.
  for (const e of [-1, 1]) {
    const pier = (u0, u1, d0, d1, y0, y1) => solid(CORAL, min(e * u0, e * u1), max(e * u0, e * u1), d0, d1, y0, y1);
    pier(3.3, 5.4, -0.35, 0.9, 0, 8.95); pier(3.3, 3.8, -0.35, 0.5, 8.95, 9.4); pier(4.8, 5.4, -0.35, 0.5, 8.95, 9.35);
    // The tall pillars.
    pier(0.8, 1.7, 0, 0.9, 9.1, 11.5);
  }
  for (const [n, g] of sides(plan(-3.3, 3.3, 0, 0.9)).entries()) if (n % 2) wall(CORAL, g, WALK, 9.1, [-2.4, 0, 2.4].map((u) => ({ u0: u - 0.67, u1: u + 0.67, y0: 7.27, y1: 8.73, deep: 0.9, arch: true, rise: 0.6, open: true, side: CORAL_TRIM })));
  k.lid(CORAL_TRIM, plan(-3.3, 3.3, 0, 0.9), 9.1);
  // Behind them a stone wall of the same height, which slopes down on both sides. How far behind is estimated.
  for (const [d, turn] of [[2.6, 1], [3.4, -1]]) {
    const q = [[-10.8, 6], [10.8, 6], [6.3, 8.9], [-6.3, 8.9]].map(([u, y]) => { const [x, n] = from(GATE, u, d); return [x, y, -n]; }), low = [[-10.8, WALK], [10.8, WALK], [10.8, 6], [-10.8, 6]].map(([u, y]) => { const [x, n] = from(GATE, u, d); return [x, y, -n]; });
    for (const c of [q, low]) turn < 0 ? s.quad(CORAL, ...c) : s.quad(CORAL, ...[...c].reverse());
  }
  { const at = (u, d, y) => { const [x, n] = from(GATE, u, d); return [x, y, -n]; }, top = [[-10.8, 6], [-6.3, 8.9], [6.3, 8.9], [10.8, 6]]; top.slice(1).forEach(([u, y], n) => { const [v, z] = top[n]; s.quad(CORAL_TRIM, at(v, 2.6, z), at(v, 3.4, z), at(u, 3.4, y), at(u, 2.6, y)); }); for (const [u, e] of [[-10.8, 1], [10.8, -1]]) { const c = [at(u, 2.6, WALK), at(u, 2.6, 6), at(u, 3.4, 6), at(u, 3.4, WALK)]; s.quad(CORAL, ...(e > 0 ? c : c.reverse())); } }
  // The pale frame: pilasters, a panel with an arched relief, and a pediment with a small niche.
  const face = sides([from(GATE, 5, 0), from(GATE, -5, 0)])[0];
  for (const e of [-1, 1]) { const q = (u0, u1) => [min(e * u0, e * u1), max(e * u0, e * u1)]; k.block(FRAME, face, ...q(1.45, 2.1), 0, 3.7, 0, 0.35); k.block(FRAME_TRIM, face, ...q(1.38, 2.2), 3.7, 4.15, 0, 0.45); k.block(FRAME_TRIM, face, ...q(1.4, 2.16), 0, 0.35, 0, 0.42); k.block(FRAME, face, ...q(2.1, 2.4), 0, 6.3, 0, 0.2); }
  for (let i = 0; i < 12; i++) { const [p, q] = [bow(1.45, 1.45, i / 12), bow(1.45, 1.45, (i + 1) / 12)].sort((v, w) => v[0] - w[0]); k.slab(FRAME, face, [[p[0], 2.15 + p[1]], [q[0], 2.15 + q[1]], [q[0], 3.65], [p[0], 3.65]], 0, 0.2); }
  k.block(FRAME, face, -1.45, 1.45, 3.62, 4.2, 0, 0.2); k.block(FRAME, face, -2.3, 2.3, 4.15, 6.3, 0, 0.3); k.block(FRAME_TRIM, face, -2.35, 2.35, 4.15, 4.65, 0, 0.38);
  k.slab(FRAME_TRIM, face, [[-0.65, 4.3], [0.65, 4.3], [0.65, 5.4], [0.5, 5.75], [0.2, 5.95], [-0.2, 5.95], [-0.5, 5.75], [-0.65, 5.4]], 0.3, 0.44);
  k.block(FRAME_TRIM, face, -2.45, 2.45, 6.3, 6.6, 0, 0.6);
  k.slab(FRAME, face, [[-2.3, 6.6], [2.3, 6.6], [0, 7.9]], -0.1, 0.35);
  for (const e of [-1, 1]) { const c = [[e * 2.5, 6.55], [e * 2.5, 6.78], [0, 8.15], [0, 7.86]]; k.slab(FRAME_TRIM, face, e > 0 ? c : [...c].reverse(), -0.1, 0.6); }
  k.block(HOLE, face, -0.3, 0.3, 6.65, 7.3, 0.35, 0.38); k.block(GOLD, face, -0.12, 0.12, 6.7, 7.1, 0.38, 0.46);
  k.block(WHITE, face, -0.42, 0.42, 3.72, 4.12, 0.38, 0.44);
  // The flagpole behind the arches. Its top is above the photo's sharp part, so the height is estimated.
  { const [x, y] = from(GATE, 0, 1.8); k.turned(WHITE, x, y, [[0.07, WALK], [0.05, 10], [0.03, 13.5]], 8); }
  // Old cannons on the walls, where the map has them.
  for (const [x, y, out] of [[-40, -30, 225], [-36, -19, 135], [27, 49, 0], [8, 36, 135], [13, 44, 145], [16, 50, 145], [41, -41, 40], [43, -57, 250], [47, -53, 340], [30, -52, 200]]) {
    const t = (out * PI) / 180, d = [cos(t), sin(t)]; s.bar(IRON, [x - d[0] * 0.9, WALK + 0.55, -(y - d[1] * 0.9)], [x + d[0] * 1.1, WALK + 0.7, -(y + d[1] * 1.1)], 0.34); s.box(WOOD, x - d[0] * 0.3, -(y - d[1] * 0.3), 0.8, 0.8, WALK, WALK + 0.42);
  }
  return k;
}

// ---------------------------------------------------------------------------------------------------------------
/** x runs along the front to the viewer's right and y to the back. The front looks down Osmeña Boulevard. */
function capitol() {
  const { k, s, opening, wall, block } = kit(), MID = -8.2, m = (x) => MID + x;
  // Wide windows of three lights between tall pilasters, on a ground floor with grooves.
  const PITCH = 4, rows3 = [[0.8, 2, 1.2], [4.1, 3, 2.2], [8.7, 1.7, 2.2]], o = { pitch: PITCH, bars: 2, cornice: false };
  const parapet = (plan, y, tall = 0.9) => { for (const f of sides(plan)) k.block(WHITE, f, -f.long / 2, f.long / 2, y, y + tall, -0.35, 0.02); k.lid(DECK, plan, y + 0.05); };
  const pilasters = (plan, y1, skip = () => false) => { for (const f of sides(plan)) { const n = Math.floor((f.long - 0.8) / PITCH), step = f.long / max(n, 1); if (n > 1) for (let i = 0; i <= n; i++) { const u = -f.long / 2 + step * i, w = i % n ? 0.55 : 0.4, c = i ? (i === n ? u - 0.4 : u) : u + 0.4; if (!skip(f, u)) { k.block(WHITE_TRIM, f, c - w, c + w, 3.75, y1, 0, 0.32); k.block(WHITE_TRIM, f, c - w - 0.06, c + w + 0.06, y1 - 0.22, y1, 0, 0.4); } } } };
  const bands = (plan, y1, top) => { k.ledge(WHITE_TRIM, plan, [[0, 3.6], [0.2, 3.65], [0.2, 3.8], [0, 3.85]]); k.ledge(WHITE_TRIM, plan, [[0.3, y1], [0.38, y1 + 0.1], [0.38, y1 + 0.4], [0.5, y1 + 0.5], [0.5, y1 + 0.6], [0, y1 + 0.62]]); k.ledge(WHITE, plan, [[0, y1 + 1.7], [0.36, y1 + 1.72], [0.36, y1 + 1.95], [0, y1 + 2]]); k.ledge(WHITE_TRIM, plan, [[0.02, top - 0.2], [0.1, top - 0.16], [0.1, top], [-0.2, top]]); };
  // The main block with its two rear wings, one line around all.
  const H = 13.9, main = [[m(-39.5), -3.3], [m(39.5), -3.3], [m(39.5), 8.5], [m(36.8), 8.5], [m(36.8), 41.8], [m(26.2), 41.8], [m(26.2), 8.5], [m(9.3), 8.5], [m(9.3), 17.3], [m(14.7), 17.3], [m(14.7), 33.3], [m(-14.7), 33.3], [m(-14.7), 17.3], [m(-9.3), 17.3], [m(-9.3), 8.5], [m(-26.2), 8.5], [m(-26.2), 41.8], [m(-36.8), 41.8], [m(-36.8), 8.5], [m(-39.5), 8.5]];
  const hidden = (f, u) => f.out[1] < -0.9 && f.mid[1] < 0 && Math.abs(f.at(u, 0)[0] - MID) < 10.6;
  block(WHITE, WHITE_TRIM, main, 0, H, rows3, { ...o, blind: hidden }); parapet(main, H); pilasters(main, 10.7, hidden); bands(main, 10.7, H + 0.9);
  for (const f of sides(main)) if (f.out[1] < -0.9) for (const y of [0.9, 1.8, 2.7]) k.mould(WHITE_TRIM, f, -f.long / 2, f.long / 2, [[0.02, y], [0.06, y + 0.03], [0.06, y + 0.07], [0.02, y + 0.1]]);
  // Two lower wings come forward around the court.
  for (const e of [-1, 1]) {
    const p = [[39.5, -3], [51.7, -3], [51.7, -30.5], [56.5, -30.5], [56.5, -27.1], [67.4, -27.1], [67.4, -18.5], [62.4, -18.5], [62.4, 7], [39.5, 7]].map(([x, y]) => [m(e * x), y]), plan = e > 0 ? p : p.reverse();
    block(WHITE, WHITE_TRIM, plan, 0, 10, rows3.slice(0, 2), { ...o, blind: (f) => f.long > 9 && f.long < 11 && f.out[0] * e < -0.9 }); parapet(plan, 10); pilasters(plan, 7.7); bands(plan, 7.7, 10.9);
  }
  // The middle: a front that curves inward between two plain, high pylons.
  const T = 15.9, R = 5.6, DEEP = 4.8, FRONT = -12.8, CORNICE = 12.9, turn = [-90, -78, -66, -55, -31, -12, 12, 31, 55, 66, 78, 90];
  const arc = turn.map((d) => { const a = (d * PI) / 180; return [m(R * sin(a)), FRONT - 0.001 + DEEP * cos(a)]; });
  const mid = [[m(-9.6), FRONT], ...arc, [m(9.6), FRONT], [m(9.6), -2.9], [m(9.6), 8.8], [m(-9.6), 8.8]];
  const lattice = (f, w, y0, y1) => { const n = 5, r = 5; for (let i = 0; i <= n; i++) { const u = -w / 2 + (w * i) / n; k.pane(WHITE_TRIM, f, u - 0.05, u + 0.05, y0, y1, -0.2); } for (let i = 0; i <= r; i++) { const y = y0 + ((y1 - y0) * i) / r; k.pane(WHITE_TRIM, f, -w / 2, w / 2, y - 0.05, y + 0.05, -0.2); } };
  for (const [i, f] of sides(mid).entries()) {
    const j = i - 1, bay = j === 3 || j === 5 || j === 7, w = 1.85;
    wall(WHITE, f, 0, T, bay ? [opening(0, 5, w, 1.6, { trim: WHITE_TRIM, bars: 1 }), opening(0, 8.1, w, 2.1, { trim: WHITE_TRIM })] : []);
    if (bay) { lattice(f, w, 8.1, 10.2); k.hoop(BRONZE, f, [0, 7.3], [[0.38, 0], [0.34, 0.1], [0.02, 0.12]], 8); }
    if (j === 4 || j === 6 || j === 2 || j === 8) { const q = j === 4 || j === 6 ? 0.55 : 0.4; k.block(WHITE_TRIM, f, -q, q, 4.6, 10.6, 0, 0.28); k.block(WHITE_TRIM, f, -q - 0.08, q + 0.08, 10.45, 10.7, 0, 0.36); }
    // Beside the curve each pylon has a flat pillar with a carved head. A gilded figure stands on it.
    if (i === 0 || i === 12) {
      const u = i ? f.long / -2 + 0.65 : f.long / 2 - 0.65; k.block(WHITE_TRIM, f, u - 0.55, u + 0.55, 0, 12.3, 0, 0.3); k.block(WHITE_TRIM, f, u - 0.62, u + 0.62, 12.3, 13.5, 0, 0.6);
      const [x, , z] = f.at(u, 0, 0.3); k.turned(GOLD, x, -z, [[0.5, 13.5], [0.42, 14.2], [0.3, 14.75], [0.44, 15.2], [0.4, 15.5], [0.13, 15.62], [0.21, 15.8], [0.18, 16.02], [0.03, 16.1]], 12);
      for (const e of [-1, 1]) s.bar(GOLD, f.at(u + e * 0.36, 15.4, 0.35), f.at(u + e * 0.6, e * (i ? 1 : -1) > 0 ? 14.7 : 15.75, 0.5), 0.16);
    }
  }
  k.ledge(WHITE_TRIM, mid, [[0, CORNICE - 0.35], [0.2, CORNICE - 0.2], [0.45, CORNICE + 0.15], [0.45, CORNICE + 0.4], [0, CORNICE + 0.45]]);
  k.ledge(WHITE_TRIM, mid, [[0, T - 0.75], [0.18, T - 0.65], [0.18, T - 0.45], [0, T - 0.4]]); k.lid(DECK, mid, T - 0.3);
  for (const f of sides(mid)) k.block(WHITE_TRIM, f, -f.long / 2, f.long / 2, T - 0.3, T, -0.25, 0.04);
  for (let i = 0; i + 1 < arc.length; i++) { const f = sides([arc[i], arc[i + 1]])[0]; k.mould(WHITE_TRIM, f, -f.long / 2, f.long / 2, [[0, 10.7], [0.14, 10.8], [0.14, 11.1], [0.24, 11.4], [0, 11.6]]); }
  // The entrance: a low block of pale green stone with three doors, a step in front of the pylons.
  const deck = [...arc].reverse(); k.lid(WHITE, deck, 4.6);
  const hall = box(m(-7.35), m(7.35), FRONT - 1.3, FRONT + 0.05), door = 3.9;
  for (const f of sides(hall)) wall(GREEN, f, 0, 4.7, f.out[1] < -0.9 ? [-door, 0, door].map((u) => ({ u0: u - 0.95, u1: u + 0.95, y0: 0.45, y1: 3.45, deep: 0.8, side: WHITE_TRIM, fill: (h, d) => { k.pane(HOLE, h.f, h.u0, h.u1, h.y0, h.y1, d); for (const e of [-1, 1]) k.block(WOOD, h.f, u + e * 0.9 - 0.05, u + e * 0.9 + 0.05, h.y0, h.y1, d, -0.1); } })) : []);
  k.ledge(WHITE_TRIM, hall, [[0, 4.55], [0.1, 4.6], [0.1, 4.8], [-0.3, 4.8]]); k.lid(WHITE, hall, 4.78);
  const hf = facing(hall, [0, -1]); k.block(GREEN, hf, -7.35, 7.35, 4, 4.08, 0, 0.08);
  for (const u of [-door, 0, door]) { for (const e of [-1, 1]) k.block(WHITE_TRIM, hf, u + e * 1.12 - 0.17, u + e * 1.12 + 0.17, 0.4, 3.75, 0, 0.12); k.block(WHITE_TRIM, hf, u - 0.95, u + 0.95, 3.45, 3.75, 0, 0.12); k.hoop(BRONZE, hf, [u, 4.08], [[0.37, 0.08], [0.33, 0.16], [0.02, 0.16]], 16); }
  for (const u of [-1.95, 1.95]) k.block(IRON, hf, u - 0.36, u + 0.36, 1.35, 2.25, 0, 0.06);
  for (let i = 0; i < 3; i++) s.box(WHITE_TRIM, m(0), -(FRONT - 1.3 - 0.6 + i * 0.2), 17.2 - i * 0.7, 1.4 - i * 0.4, 0, 0.15 * (i + 1));
  for (const e of [-1, 1]) s.box(GREEN, m(e * 8.75), -(FRONT - 0.9), 1.7, 1.7, 0, 0.95);
  // The plain dome over an eight-sided drum with closed panels.
  const c = [m(0.4), 0.2], drum = turned(8, 6.2, c, PI / 8);
  s.skin(WHITE, [lift(turned(8, 6.9, c, PI / 8), T - 0.4), lift(turned(8, 6.9, c, PI / 8), T + 0.35)]);
  for (const f of sides(drum)) { wall(WHITE, f, T + 0.3, 18.6); k.block(WHITE_TRIM, f, -1.7, 1.7, T + 0.8, 18, 0, 0.07); for (const u of [-1.75, 1.75]) k.block(IRON, f, u - 0.2, u + 0.2, 18.2, 18.45, 0, 0.05); }
  k.turned(WHITE, ...c, [[5.7, 18.5], [6.02, 18.6], [6.02, 18.85], [5.8, 18.9], ...Array.from({ length: 13 }, (_, i) => { const t = (i / 13) * (PI / 2); return [5.8 * cos(t), 18.95 + 5.2 * sin(t)]; }), [0.5, 24.13]], 40);
  k.turned(COPPER, ...c, [[0.42, 24.1], [0.36, 24.45], [0.2, 24.7], [0.03, 24.75]], 10);
  k.turn(19.4);
  return k;
}

// ---------------------------------------------------------------------------------------------------------------
/** Carries every wall that ends at the street on below it, by `down` meters, because the ground falls away along a wide building. */
function deepen(s, down) {
  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => p.slice(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.abs(n[1]) < 0.05 * Math.hypot(...n)) for (const k of [1, 4, 7]) if (Math.abs(p[i + k]) < 0.03) p[i + k] = -down;
  }
}
const OSM = { license: "ODbL-1.0", credit: "© OpenStreetMap contributors", by: "gdilla" };
const NO_PHOTO = "Not compared with a photo: proportions, windows and colors are estimated.";
const LANDMARKS = {
  "basilica-del-santo-nino": { make: basilica, deep: 1.2, name: "Basilica Minore del Santo Niño", building: "r18267945", at: [10.29433735, 123.9018811], source: "https://www.openstreetmap.org/relation/18267945",
    notes: `Drawn on OpenStreetMap's outline. The church is as wide as there. How far back it goes is estimated. The buttresses follow https://theoldchurches.com/?p=220. The front's shape, colors and proportions were compared with https://commons.wikimedia.org/wiki/File:Basilica_Minore_del_Santo_Ni%C3%B1o_de_Cebu_(Osme%C3%B1a_Boulevard,_Cebu_City;_09-05-2022).jpg. No height was found: all are estimated from that photo, checked against Google's Open Buildings heights of 2023. The other sides, the church's roofs and the court weren't compared with a photo.` },
  "cebu-metropolitan-cathedral": { make: cathedral, deep: 1.9, name: "Cebu Metropolitan Cathedral", building: "w226499154", replaces: ["w1345304233", "w1345304228"], at: [10.29586325, 123.9027286], source: "https://www.openstreetmap.org/way/226499154",
    notes: `Drawn on OpenStreetMap's outlines. The front, its gable, columns and windows, and the bell tower were measured by eye in an open photo taken from in front, https://commons.wikimedia.org/wiki/File:Cathedral01.jpg, with the map's 40.8 m of front as the scale. No height for today's building was found. The photo gives about 28 m for the tower with its cross. The carvings on the gable are left out. The sides, the back and the roofs are estimated and weren't compared with a photo.` },
  "magellans-cross-pavilion": { make: kiosk, deep: 0.8, name: "Magellan's Cross Pavilion", building: "w94081127", gate: { width: 2.6, height: 3.6, from: [-2.66, -7.12], to: [-0.84, -2.25] }, at: [10.2935702, 123.9019584], source: "https://www.openstreetmap.org/way/94081127",
    notes: `Original geometry on OpenStreetMap's outline. The eight sides, coral stone, red tiles and iron gates follow https://santoninodecebubasilica.org/?p=2789. No source gives a height, so the 9 m are estimated. The mural on its ceiling is left out. ${NO_PHOTO}` },
  "cebu-fort-san-pedro": { make: fort, deep: 3.3, name: "Fort San Pedro", building: "r4674040", hollow: true, at: [10.29261365, 123.905789], source: "https://www.openstreetmap.org/relation/4674040",
    // Its passage, from 1 m outside the wall to 1 m inside the court.
    gate: { width: 2.7, height: 3.4, from: [-19.38, -2.27], to: [-5.51, -13.43] },
    notes: `Original geometry on OpenStreetMap's outlines of the walls, bastions, watchtowers and rooms. The walls' 6.1 m and the towers' 9.1 m are from https://suroy.ph/fort-san-pedro/. The gate's front, with its arches, two pillars and pale frame, and the dark stone were compared with https://commons.wikimedia.org/wiki/File:Fuerza_de_San_Pedro.jpg, and its heights measured there against the wall. The rooms by the gate, their roofs and the parapet are estimated. The bastions and the court weren't compared with a photo.` },
  "cebu-provincial-capitol": { make: capitol, deep: 2.5, name: "Cebu Provincial Capitol", building: "w1229889605", at: [10.31680905, 123.8907653], source: "https://www.openstreetmap.org/way/1229889605",
    notes: `Drawn on OpenStreetMap's outlines, made even on both sides. The floors, wings and dome on an eight-sided drum follow https://en.wikipedia.org/wiki/Cebu_Provincial_Capitol. The middle of the front, its colors and its proportions were compared with https://commons.wikimedia.org/wiki/File:Cebu_Capitol_Compund.jpg. No height was found: all are estimated from that photo, checked against Google's Open Buildings heights of 2023. The two gilded figures are plain shapes and the inscription is left out. The low wings, the sides and the back weren't compared with a photo.` },
};

const [folder, only] = process.env.GLB ? [undefined, process.argv[2]] : process.argv.slice(2);
if (!folder && !process.env.GLB) throw new Error("Give a place folder, or GLB=/folder to save only the .glb files.");
if (only && !LANDMARKS[only]) throw new Error(`Unknown landmark. Choose one of: ${Object.keys(LANDMARKS).join(", ")}`);
const out = process.env.GLB ?? mkdtempSync(join(tmpdir(), "cebu-"));
mkdirSync(out, { recursive: true });
try {
  for (const [id, { make, gate, deep, ...o }] of Object.entries(LANDMARKS)) {
    if (only && only !== id) continue;
    const file = join(out, `${id}.glb`); const m = make(); deepen(m.s, deep); writeFileSync(file, m.save());
    const where = ([e, n]) => [o.at[0] + n / 110574, o.at[1] + e / (111320 * cos((o.at[0] * PI) / 180))].map((v) => round(v * 1e6) / 1e6);
    if (folder) await addLandmark(folder, file, { id, ...OSM, ...o, ...(gate && { gates: [{ width: gate.width, height: gate.height, ends: [where(gate.from), where(gate.to)] }] }) }, console.log);
  }
} finally { if (!process.env.GLB) rmSync(out, { recursive: true }); }
