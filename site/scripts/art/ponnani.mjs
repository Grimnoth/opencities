// Ponnani's landmarks: original shapes drawn from OpenStreetMap outlines and openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/ponnani.mjs places/in/ponnani OUT_FOLDER [name ...]
// It saves a .glb file for each in OUT_FOLDER and puts it on the map. DRAW_ONLY=1 leaves the map alone.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix, rect, round as ring, shape as plain } from "./tools.mjs";

const { PI, cos, hypot, round, sin } = Math;
const [folder, out, ...only] = process.argv.slice(2);
if (!out) throw new Error("Say which place, and where to put the models");

/** The shared tools, with a bar whose faces look outward. */
function shape() {
  const s = plain(), bar = s.bar;
  s.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
  return s;
}
/** Adds a shape that was drawn around its own middle to a bigger one, `degrees` turned and moved east and south. */
function put(s, part, east, south, degrees = 0, up = 0) {
  part.turn(degrees);
  for (const [m, p] of part.sets) for (let i = 0; i < p.length; i += 9) {
    const at = (k) => [p[i + k] + east, p[i + k + 1] + up, p[i + k + 2] + south];
    s.tri(m, at(0), at(3), at(6));
  }
}

// ---- The temple at Thirunavaya ----
const TILE = "tile #7a5140", LATERITE = "ashlar #74574a", GRANITE = "ashlar #57534d", LATTICE = "paint #211d1a", PANEL = "stone #77726a", YELLOW = "paint #cf9f2c", BLUE = "paint #3c6da0", DOOR = "paint #3a2822";
const CREAM = "stone #ecdfae", RED = "stone #a8433c", TIN = "metal #9c4840", RIM = "metal #b23a36", BLACK = "stone #353537", GRAY = "ashlar #5b5a5a", SHEET = "metal #8d8b85", POST = "stone #e6cf8f";

/** A brass finial: a bowl, a waist, a bulb and a point. */
function finial(s, x, y, z, h, m = "copper #6d6045") {
  s.skin(m, [[0.7, 0], [0.9, 0.1], [0.4, 0.22], [1, 0.38], [0.85, 0.52], [0.35, 0.64], [0.55, 0.72], [0.12, 0.86], [0.03, 1]].map(([w, t]) => ring(h * 0.24 * w, y + h * t, 10, x, z)));
}

/** A stack of bowls on a square foot, for oil lamps. */
function lampPillar(s, x, z, high, m, tiers = 9) {
  s.box(GRANITE, x, z, 1.4, 1.4, 0, 0.35); s.box(GRANITE, x, z, 1.1, 1.1, 0.35, 0.75);
  s.skin(m, [ring(0.13, 0.75, 8, x, z), ring(0.08, high, 8, x, z)]);
  for (let i = 0; i < tiers; i++) { const y = mix(0.95, high - 0.15, i / (tiers - 1)), r = mix(0.46, 0.28, i / (tiers - 1)); s.skin(m, [ring(r * 0.4, y, 12, x, z), ring(r, y + 0.1, 12, x, z), ring(r, y + 0.15, 12, x, z)], { base: true }); }
}

/** A gable that looks along +x, with colored boards along its edges and a roof that runs back to `back`. */
function gable(s, { x, back, half, y0, y1, roof, board, inside, wide = 0.26 }) {
  s.tri(inside, [x - 0.35, y0, half], [x - 0.35, y0, -half], [x - 0.35, y1, 0]);
  s.quad(roof, [back, y0, half * 1.08], [x, y0, half * 1.08], [x, y1 + 0.05, 0], [back, y1 + 0.05, 0]);
  s.quad(roof, [x, y0, -half * 1.08], [back, y0, -half * 1.08], [back, y1 + 0.05, 0], [x, y1 + 0.05, 0]);
  for (const k of [-1, 1]) s.bar(board, [x, y0 - 0.12, k * half * 1.14], [x, y1 + 0.05, 0], 0.09, wide);
  s.bar(board, [x, y1 - 0.1, 0], [x, y1 + 0.5, 0], 0.09);
}

/** A gate hall that looks along +x: a middle part that stands forward with a closed door, and two lower wings with stone half-columns. */
function gateHall({ long, mid = 6.6, deep = 5 }) {
  const s = shape(), front = deep / 2, wing = (long - mid) / 2;
  const base = (z, d, x1) => { const x = (x1 - front) / 2, w = x1 + front; s.box(BLACK, x, z, w + 0.5, d + 0.5, 0, 0.6); s.box(RED, x, z, w + 0.2, d + 0.2, 0.6, 1.05); s.box(CREAM, x, z, w, d, 1.05, 3.1); };
  for (const k of [-1, 1]) base(k * (mid + wing) / 2, wing, front);
  base(0, mid, front + 0.7);
  // The door, drawn closed, on both sides.
  for (const [x, w] of [[front + 0.72, 0.12], [-front - 0.02, 0.12]]) { s.box(CREAM, x, 0, w * 2 + 0.5, 2.5, 0, 2.9); s.box(DOOR, x + Math.sign(x) * 0.36, 0, w, 1.7, 0.1, 2.5); for (const y of [0.7, 1.3, 1.9]) s.box("paint #55403a", x + Math.sign(x) * 0.44, 0, 0.06, 1.6, y, y + 0.07); }
  // Half-columns: a foot, a shaft and a wide head.
  const column = (x, z) => { s.box(GRAY, x, z, 0.24, 0.62, 0.6, 1.2); s.box(GRAY, x, z, 0.2, 0.36, 1.2, 2.35); s.box(GRAY, x, z, 0.3, 0.7, 2.35, 2.62); s.box(GRAY, x, z, 0.24, 0.46, 2.62, 3.05); };
  for (const k of [-1, 1]) {
    for (const z of [1.75, 2.9]) column(front + 0.78, k * z);
    const n = Math.max(2, round(wing / 1.7));
    for (let i = 0; i < n; i++) column(front + 0.08, k * mix(mid / 2 + 0.7, long / 2 - 0.4, i / (n - 1)));
  }
  const roof = (x, z, w, d, eave, ridge) => {
    s.skin(RIM, [rect(x, z, w, d, eave - 0.22), rect(x, z, w, d, eave)], { base: true, cap: false });
    const flat = Math.min(w, d) * 0.96; s.skin(TIN, [rect(x, z, w, d, eave), rect(x, z, Math.max(0.1, w - flat), Math.max(0.1, d - flat), ridge)]);
  };
  roof(0, 0, deep + 1.8, long + 1.8, 3.1, 4.3);
  roof(0.35, 0, deep + 2.5, mid + 1.5, 3.3, 4.75);
  const g = shape(); gable(g, { x: front + 1.62, back: 0.6, half: 1.25, y0: 3.32, y1: 4.7, roof: TIN, board: RIM, inside: RED }); put(s, g, 0, 0);
  return s;
}

/** The ring of low halls around the shrine: walls of wooden lamp racks on a stone foot, under one old tile roof. */
function ringHall(size, deep = 4.6) {
  const s = shape(), h = size / 2, foot = 0.85, eave = 3.05, over = 0.75, ridge = 4.75;
  // The foot reaches out under the racks like a bench.
  for (const [w, y0, y1] of [[1.6, 0, 0.3], [1.25, 0.3, 0.62], [1.45, 0.62, foot]]) s.box(GRANITE, 0, 0, size + w, size + w, y0, y1);
  s.skin(PANEL, [rect(0, 0, size, size, foot), rect(0, 0, size, size, eave + 0.3)], { cap: false });
  for (let side = 0; side < 4; side++) {
    const p = shape(), n = round(size / 0.62);
    for (let i = 0; i <= 9; i++) p.box(LATTICE, h + 0.06, 0, 0.12, size + 0.24, foot + i * 0.235, foot + i * 0.235 + 0.09);
    for (let i = 0; i <= n; i++) p.box(LATTICE, h + 0.05, mix(-h, h, i / n), 0.1, 0.09, foot, eave + 0.1);
    // Two little gables near the corners, over the eave.
    for (const k of [-1, 1]) { const g = shape(); gable(g, { x: h + 0.55, back: h - 1.6, half: 0.85, y0: 3.3, y1: 4.55, roof: TILE, board: YELLOW, inside: BLUE, wide: 0.24 }); put(p, g, 0, k * (h - 2.1)); }
    // The roof: up to the ridge from outside, and down into the court.
    const a = h + over, r = h - deep / 2, c = h - deep - 0.4;
    p.quad(TILE, [a, eave, a], [a, eave, -a], [r, ridge, -r], [r, ridge, r]);
    p.quad(TILE, [c, eave + 0.1, -c], [c, eave + 0.1, c], [r, ridge, r], [r, ridge, -r]);
    p.bar(LATTICE, [a - 0.03, eave - 0.06, -a], [a - 0.03, eave - 0.06, a], 0.08, 0.16);
    p.bar("tile #6a4638", [r, ridge + 0.03, -r], [r, ridge + 0.03, r], 0.3, 0.2);
    p.quad(LATTICE, [h - deep, 0.4, -(h - deep)], [h - deep, 0.4, h - deep], [h - deep, eave + 0.3, h - deep], [h - deep, eave + 0.3, -(h - deep)]);
    put(s, p, 0, 0, side * 90);
  }
  return s;
}

/** An entrance porch that looks along +x: a tile skirt on wooden posts, with a painted gable above. The door is closed. */
function porch() {
  const s = shape();
  s.box(GRANITE, 0.9, 1.9, 2.6, 1.5, 0, 0.8); s.box(GRANITE, 0.9, -1.9, 2.6, 1.5, 0, 0.8);
  s.box(DOOR, 0.35, 0, 0.3, 2.6, 0, 2.7);
  for (const k of [-1, 1]) s.box(LATTICE, 1.8, k * 1.55, 0.26, 0.26, 0.8, 2.75);
  s.skin(BLUE, [rect(0.9, 0, 3.5, 5.5, 2.5), rect(0.9, 0, 3.5, 5.5, 2.62)], { base: true, cap: false });
  s.skin(TILE, [rect(0.9, 0, 3.5, 5.5, 2.62), rect(0.2, 0, 2.1, 3.8, 3.35)]);
  for (const z of [-1.1, -0.45, 0.45, 1.1]) s.skin(BLUE, [ring(0.13, 3.2, 8, 1.35, z), ring(0.08, 3.6, 8, 1.35, z), ring(0.14, 4.1, 8, 1.35, z)]);
  gable(s, { x: 1.75, back: -2.6, half: 1.95, y0: 3.3, y1: 5.05, roof: TILE, board: YELLOW, inside: "paint #2c4a68", wide: 0.3 });
  return s;
}

/** The shrine in the court: a square stone room with a weathered band under a tall pyramid of metal sheets. */
function shrine() {
  const s = shape(), stone = "ashlar #8a827a", dark = "stone #57504a";
  s.box(GRANITE, 0, 0, 7.6, 7.6, 0, 1); s.box(stone, 0, 0, 6.2, 6.2, 1, 6.6);
  s.skin(dark, [rect(0, 0, 6.4, 6.4, 6.6), rect(0, 0, 7.2, 7.2, 7.8)], { base: true });
  for (let side = 0; side < 4; side++) { const p = shape(); for (let i = 0; i < 7; i++) p.bar(stone, [3.2, 6.7, mix(-2.9, 2.9, i / 6)], [3.65, 7.7, mix(-3.1, 3.1, i / 6)], 0.26, 0.3); put(s, p, 0, 0, side * 90); }
  s.skin(dark, [rect(0, 0, 8.4, 8.4, 7.72), rect(0, 0, 8.4, 8.4, 7.86)], { base: true, cap: false });
  s.skin("metal #77756f", [rect(0, 0, 8.4, 8.4, 7.86), rect(0, 0, 0.35, 0.35, 10.9)]);
  finial(s, 0, 10.8, 0, 1.25);
  return s;
}

function temple() {
  const s = shape(), axis = 8, mid = -4;
  // The compound wall of laterite, on the map's outline, with a sloping top.
  const corners = [[-34, 27], [34.4, 33.3], [33, -30], [-31, -28]];
  const wall = ([x0, z0], [x1, z1]) => {
    const long = hypot(x1 - x0, z1 - z0), w = shape();
    w.box(LATERITE, 0, 0, long + 0.7, 0.75, 0, 2.5);
    w.skin("ashlar #5f4a42", [rect(0, 0, long + 0.95, 1, 2.5), rect(0, 0, long + 0.95, 1, 2.65), rect(0, 0, long + 0.7, 0.3, 3)], { base: true });
    put(s, w, (x0 + x1) / 2, (z0 + z1) / 2, (Math.atan2(-(z1 - z0), x1 - x0) * 180) / PI);
  };
  const on = ([a, b], z) => [mix(a[0], b[0], (z - a[1]) / (b[1] - a[1])), z];
  const [sw, se, ne, nw] = corners;
  wall(sw, se); wall(ne, nw);
  wall(se, on([se, ne], axis + 8.4)); wall(on([se, ne], axis - 8.4), ne);
  wall(nw, on([nw, sw], axis - 7.2)); wall(on([nw, sw], axis + 7.2), sw);
  put(s, gateHall({ long: 16.6 }), 33.2, axis);
  put(s, gateHall({ long: 14 }), -32.4, axis);
  put(s, ringHall(26), mid, axis);
  put(s, porch(), mid + 13, axis); put(s, porch(), mid - 13, axis, 180);
  put(s, shrine(), mid, axis);
  lampPillar(s, -22.5, axis, 4, "stone #2f2d2b"); lampPillar(s, 38, axis + 2.4, 3.9, "copper #8a7a4c", 11);
  // The big open shed between the gate and the halls, with its ridge from north to south.
  const x0 = 12.6, x1 = 27.4, z0 = -4, z1 = 20, ridge = 6.3, eave = 4.1, xm = (x0 + x1) / 2;
  for (const [m, d] of [[SHEET, 0.1], ["metal #6b6660", 0]]) for (const k of [-1, 1]) {
    const x = xm + (k * (x1 - x0)) / 2, q = [[x, eave + d, z1], [x, eave + d, z0], [xm, ridge + d, z0], [xm, ridge + d, z1]];
    s.quad(m, ...((k > 0) === d > 0 ? q : q.toReversed()));
  }
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) {
    const z = mix(z0 + 0.6, z1 - 0.6, i / 4), x = xm + k * 6;
    s.box(BLACK, x, z, 0.5, 0.5, 0, 1.7); s.box(POST, x, z, 0.5, 0.5, 1.7, 4.4);
    s.bar("metal #5a5550", [x, 4.45, z], [xm, ridge - 0.1, z], 0.1); if (k > 0) s.bar("metal #5a5550", [xm - 7, 4.3, z], [xm + 7, 4.3, z], 0.1);
  }
  // The bell between two pillars, in the north-east of the court.
  for (const z of [-15.6, -13.8]) s.skin("stone #d7a9a0", [ring(0.3, 0, 12, 24, z), ring(0.24, 4.2, 12, 24, z)]);
  s.box("stone #d7a9a0", 24, -14.7, 0.9, 2.9, 4.2, 4.6); s.skin(RIM, [rect(24, -14.7, 1.7, 3.6, 4.6), rect(24, -14.7, 0.1, 1.8, 5.6)], { base: true });
  s.skin("copper #4c4335", [[0.36, 3.2], [0.28, 3.45], [0.2, 3.8], [0.06, 3.95]].map(([r, y]) => ring(r, y, 12, 24, -14.7)), { base: true });
  return s;
}

/** The yard between the gate and the river: an open roof on steel posts and two round stone platforms for trees. The model's middle is the temple's. */
function yard() {
  const s = shape(), steel = "metal #b9bbb9", w = 15.2, d = 10.4, x = 57.1, z = 12.5, at = (u, v, y) => [x + u * w / 2, y, z + v * d / 2];
  for (const [m, up] of [["metal #a9564c", 0.1], ["metal #a9a59c", 0]]) {
    const c = [at(-1, 1, 4 + up), at(1, 1, 4 + up), at(1, -1, 4 + up), at(-1, -1, 4 + up)], r = [at(-0.4, 0, 5.9 + up), at(0.4, 0, 5.9 + up)];
    const sides = [[c[0], c[1], r[1], r[0]], [c[2], c[3], r[0], r[1]], [c[1], c[2], r[1]], [c[3], c[0], r[0]]];
    for (const f of sides) { const g = up ? f : f.toReversed(); if (g.length === 4) s.quad(m, ...g); else s.tri(m, ...g); }
    if (up) c.forEach((p, i) => s.bar(RIM, p, c[(i + 1) % 4], 0.08, 0.3));
  }
  for (const u of [-0.86, 0, 0.86]) for (const v of [-0.8, 0.8]) { const [a, , b] = at(u, v, 0); s.skin(steel, [ring(0.09, 0, 8, a, b), ring(0.09, 4.2, 8, a, b)]); }
  for (const v of [-0.8, 0.8]) s.bar(steel, at(-0.86, v, 4.05), at(0.86, v, 4.05), 0.1);
  for (const [px, pz, r, h] of [[45.5, 33, 4, 1.5], [45, -6, 2.6, 1.1]]) s.skin("ashlar #7b6552", [ring(r, 0, 24, px, pz), ring(r, h - 0.2, 24, px, pz), ring(r + 0.15, h - 0.2, 24, px, pz), ring(r + 0.15, h, 24, px, pz)]);
  return s;
}

// ---- The lighthouse ----
/** A plain round tower on purpose, because the lighthouse is recent. */
function lighthouse() {
  const s = shape(), black = "paint #26282b", white = "paint #e4e2e6", n = 16, r = 2.65;
  [[0, 6.3, white], [6.3, 12.3, black], [12.3, 18.3, white], [18.3, 24.3, black]].forEach(([a, b, m], i) => s.skin(m, [ring(r, a, n), ring(r, b, n)], { cap: i === 3 }));
  s.skin(black, [ring(r, 20.7, n), ring(3.8, 20.75, n), ring(3.8, 21.6, n), ring(r, 21.6, n)], { cap: false });
  for (const y of [24.8, 25.3]) for (let i = 0; i < n; i++) s.bar(white, ring(2.6, y, n)[i], ring(2.6, y, n)[(i + 1) % n], 0.07);
  for (const p of ring(2.6, 0, n)) s.bar(white, [p[0], 24.3, p[2]], [p[0], 25.3, p[2]], 0.07);
  s.skin(white, [ring(1.5, 24.3, 12), ring(1.5, 25.2, 12)]); s.skin("glass #a9bcc4", [ring(1.4, 25.2, 12), ring(1.4, 27.6, 12)]);
  for (const p of ring(1.44, 0, 12)) s.bar(white, [p[0], 25.2, p[2]], [p[0], 27.6, p[2]], 0.09);
  s.skin("paint #b5443c", [ring(1.65, 27.6, 12), ring(1.2, 28.5, 12), ring(0.4, 29.2, 12), ring(0.08, 30, 12)], { base: true });
  s.box("paint #5a4636", 0, r, 1.1, 0.2, 0, 2.2);
  return s;
}

// ---- The river bridge ----
/** The gates and the road over the Nila, as plain blocks on purpose, because the bridge is recent. Heights are meters above the map's zero, `t` runs west along the road, and `m` is to the north of its middle. */
const BRIDGE = { ends: [[10.8194462, 75.9640848], [10.8204774, 75.954902]], bays: 70, water: 1.2, deck: 7, bank: 5.8 };
const road = (t, long) => BRIDGE.bank + (BRIDGE.deck - BRIDGE.bank) * Math.min(1, t / 45, (long - t) / 45);
function bridgeLine() {
  const [A, B] = BRIDGE.ends, KY = 111320, KX = KY * cos((A[0] * PI) / 180), dx = (B[1] - A[1]) * KX, dy = (B[0] - A[0]) * KY, long = hypot(dx, dy);
  const six = (v) => round(v * 1e6) / 1e6, spot = (t) => [six(mix(A[0], B[0], t / long)), six(mix(A[1], B[1], t / long))];
  return { long, e: dx / long, n: dy / long, spot };
}
/** One half, because a model may reach 500 m from its own spot. The first half is the eastern one. */
function bridge(half, light = false) {
  const s = shape(), { long, e, n } = bridgeLine(), { bays, water, deck } = BRIDGE, step = long / bays, first = (half * bays) / 2, last = first + bays / 2, from = first * step, to = last * step;
  const pale = "concrete #a9c3cf", concrete = "concrete #aaa89f", yellow = "paint #dcb545", dark = "metal #34383b", gate = "metal #2b2826";
  const p = (t, m, h) => { const k = t - (from + to) / 2; return [k * e + m * n, h - deck, m * e - k * n]; };
  /** A block between two spots along the road, with its own heights at both ends. */
  const block = (m, t0, t1, r, l, [a0, a1], [b0, b1] = [a0, a1], ends = true) => {
    const A = [p(t0, l, a0), p(t0, r, a0), p(t0, r, a1), p(t0, l, a1)], B = [p(t1, l, b0), p(t1, r, b0), p(t1, r, b1), p(t1, l, b1)];
    for (let k = 0; k < 4; k++) s.quad(m, A[(k + 1) % 4], A[k], B[k], B[(k + 1) % 4]);
    if (ends) { s.quad(m, ...A); s.quad(m, ...B.toReversed()); }
  };
  for (let i = first; i < last; i++) {
    const t0 = i * step, t1 = t0 + step, a = road(t0, long), b = road(t1, long), run = (m, l, r, y0, y1) => block(m, t0, t1, l, r, [a + y0, a + y1], [b + y0, b + y1], false);
    run(concrete, -5.2, 5.2, -0.75, -0.3); for (const m of [-3.9, 3.9]) run(pale, m - 0.35, m + 0.35, -1.7, -0.75);
    for (const [l, r] of [[-5.3, -3.9], [3.9, 5.3]]) run(concrete, l, r, -0.3, 0.16);
    for (const m of [-5.15, 5.15]) {
      if (light) { run(yellow, m - 0.08, m + 0.08, 0.35, 1.15); continue; }
      for (const y of [0.45, 0.93]) run(yellow, m - 0.07, m + 0.07, y, y + 0.22);
      for (let k = 0; k < 5; k++) { const t = t0 + (k + 0.5) * (step / 5), y = road(t, long); block(yellow, t - 0.11, t + 0.11, m - 0.12, m + 0.12, [y + 0.1, y + 1.25]); }
    }
  }
  for (let i = first; i < last + half; i++) {
    const t = Math.min(long - 1, Math.max(1, i * step)), y = road(t, long);
    // The road's own round piers, and the taller pier of the gates beside them.
    if (i && i < bays) {
      block(pale, t - 0.7, t + 0.7, -4.8, 4.9, [y - 2.5, y - 1.7]);
      for (const m of [-3.7, 2.6]) { const c = p(t, m, 0), k = light ? 6 : 10; s.skin(pale, [ring(0.65, water - 2 - deck, k, c[0], c[2]), ring(0.65, y - 2.5 - deck, k, c[0], c[2])], { cap: false }); }
    }
    block("concrete #8fb4c6", t - 1, t + 1, 6, 10.6, [water - 2, deck + 4]);
    block(pale, t - 1.25, t + 1.25, 9.6, 11.6, [water - 2, deck - 1.9]);
    if (i % 3 === 1) { const f = p(t, -5, y); s.bar("metal #a8acac", f, p(t, -5, y + 8), 0.14); s.bar("metal #a8acac", p(t, -5, y + 8), p(t, -3.6, y + 8.3), 0.1); s.bar("lamp #ffe6b8", p(t, -4, y + 8.2), p(t, -3.3, y + 8.35), 0.26, 0.12); }
  }
  for (let i = first; i < last; i++) {
    const t0 = i * step + 1, t1 = (i + 1) * step - 1, mid = (t0 + t1) / 2;
    block(gate, t0, t1, 8.6, 8.9, [water - 2, deck - 1.7]);
    block("metal #7f858a", mid - 1, mid + 1, 7.4, 9.4, [deck + 5, deck + 6]);
    if (!light) for (const m of [6.6, 10]) for (let k = 0; k < 5; k++) { const t = i * step + (k + 0.5) * (step / 5); block(dark, t - 0.05, t + 0.05, m - 0.05, m + 0.05, [deck + 5, deck + 6.05]); }
  }
  // The long steel walkway that carries the winches.
  for (const m of [6.7, 9.9]) block(dark, from, to, m - 0.15, m + 0.15, [deck + 4, deck + 5]);
  block(dark, from, to, 6.85, 9.75, [deck + 4.8, deck + 5]);
  for (const m of [6.6, 10]) for (const y of light ? [6] : [5.5, 6]) block(dark, from, to, m - 0.05, m + 0.05, [deck + y, deck + y + 0.08]);
  return s;
}

const line = bridgeLine();
/** What the map needs to know about one half of the river bridge. */
const bridgeHalf = (half) => {
  const { long, spot } = line, from = (half * long) / 2, to = from + long / 2, bend = half ? to - 45 : from + 45;
  return {
    at: spot((from + to) / 2), draw: () => bridge(half), plain: () => bridge(half, true), name: "Chamravattom Regulator-cum-Bridge", building: "w167057069", partly: half > 0,
    // Microsoft took four pieces of the road and the gates for houses, and a 57 m wide patch of the bare island beside them. They came into OpenStreetMap with its import. Google found no houses there.
    ...(!half && { replaces: ["w1218750829", "w1218750873", "w1218751149", "w1218751252", "w1218751390"] }),
    road: { height: BRIDGE.deck, width: 10.5, ends: [spot(from), spot(to)], along: [from, bend, to].map((t) => [...spot(t), round(road(t, long) * 10) / 10]) },
    notes: "Plain blocks on purpose, because the bridge is recent. The ends are OpenStreetMap's. The number of piers, the road's height over the water and the height of the gates are estimated from openly licensed photos.",
  };
};

// ---- The old mosque ----
const WALL = "stone #e6eef2", SKY = "paint #2f7fc0", OLDTILE = "tile #74503f", NEWTILE = "tile #b4583c", EDGE = "tile #c0693a", DARKWOOD = "paint #33231d", OPEN = "glass #1d1f22", CORNICE = "paint #f0f1ee";

/** A ring of four sloping sides between two rectangles, each [west, east, north, south, up]. */
function slopes(s, m, a, b, cap = false) {
  const box = ([w, e, n, d, y]) => rect((w + e) / 2, (n + d) / 2, e - w, d - n, y);
  s.skin(m, [box(a), box(b)], { cap });
}
const grown = ([w, e, n, d], by, y) => [w - by, e + by, n - by, d + by, y];

/** One floor of the carved front, looking along +x: a cream band with small pointed openings between blue rails, under a narrow tile roof. */
function gallery(s, x, half, y0, y1, count) {
  s.box("stone #e9e0c8", x - 0.3, 0, 0.6, half * 2, y0, y1);
  for (const y of [y0 - 0.05, y1 - 0.12]) s.box(SKY, x - 0.2, 0, 0.75, half * 2 + 0.3, y, y + 0.2);
  for (let i = 0; i < count; i++) {
    const z = mix(-half + 0.55, half - 0.55, count > 1 ? i / (count - 1) : 0.5), a = Math.min(0.32, (half - 0.5) / count), top = y1 - 0.3, low = y0 + 0.35, turn = mix(low, top, 0.65), at = x + 0.02;
    s.quad(OPEN, [at, low, z + a], [at, low, z - a], [at, turn, z - a], [at, turn, z + a]);
    s.tri(OPEN, [at, turn, z + a], [at, turn, z - a], [at, top, z]);
    if (i) s.bar(SKY, [x, y1 - 0.75, z - (half - 0.55) / Math.max(1, count - 1)], [x + 0.45, y1 - 0.05, z - (half - 0.55) / Math.max(1, count - 1)], 0.1, 0.14);
  }
}

/** The Valiya Juma Masjid: a long hall under two tile roofs with its carved front to the east, and a two-story wing to the north. */
function mosque() {
  const s = shape(), L = 15.95, W = 8.95, hall = [-L, L, -W, W], top = 13.2;
  slopes(s, "stone #5f6b70", grown(hall, 0.1, 0), grown(hall, 0.1, 0.55), true);
  slopes(s, WALL, grown(hall, 0, 0.55), grown(hall, 0, 2.6));
  // Seven openings at the back, as in the photo, and as many meters between them along the sides.
  const hole = (x, z, w, y0, y1, turn, m = OPEN, frame = DARKWOOD) => { const p = shape(); p.box(frame, 0, 0.02, w + 0.24, 0.1, y0, y1 + 0.12); p.box(m, 0, 0.06, w, 0.12, y0 + 0.08, y1); put(s, p, x, z, turn); };
  for (let i = 0; i < 7; i++) hole(-L, mix(-7.2, 7.2, i / 6), 0.95, 0.7, 2.15, -90);
  for (let i = 0; i < 12; i++) { const x = mix(-L + 1.8, L - 1.8, i / 11); hole(x, W, 0.95, 0.7, 2.15, 0); if (x < 1) hole(x, -W, 0.95, 0.7, 2.15, 180); }
  // The lower roof, the blue band that flares out over it, the upper wall and the big roof.
  const eave = grown(hall, 1.17, 2.25), foot = grown(hall, -1.99, 4.5), wall = grown(hall, -2.95, 5.35);
  slopes(s, CORNICE, grown(hall, 1.17, 2.08), eave); slopes(s, OLDTILE, eave, foot); slopes(s, SKY, foot, wall); slopes(s, WALL, wall, grown(hall, -2.95, 7.3));
  hole(-L + 2.95, 0, 0.75, 6, 7.05, -90, OPEN, WALL);
  for (let i = 0; i < 4; i++) hole(mix(-9, 6, i / 3), W - 2.95, 1.3, 5.75, 6.75, 0, OPEN, SKY);
  const half = W - 1.81, west = -L + 1.81, front = L - 2.2, y = 7.1, ridge = west + half;
  s.quad(OLDTILE, [west, y, half], [front, y, half], [front, top, 0], [ridge, top, 0]);
  s.quad(OLDTILE, [front, y, -half], [west, y, -half], [ridge, top, 0], [front, top, 0]);
  s.tri(OLDTILE, [west, y, -half], [west, y, half], [ridge, top, 0]);
  s.bar(CORNICE, [west, y - 0.08, -half], [west, y - 0.08, half], 0.1, 0.22); for (const k of [-1, 1]) { s.bar(CORNICE, [west, y - 0.08, k * half], [front, y - 0.08, k * half], 0.1, 0.22); s.bar(EDGE, [west, y + 0.05, k * half], [ridge, top + 0.05, 0], 0.24, 0.16); }
  s.bar(EDGE, [ridge, top + 0.05, 0], [front, top + 0.05, 0], 0.26, 0.18);
  for (const k of [-1, 1]) for (let i = 0; i < 22; i++) { const x = mix(west + 1.6, front - 0.6, i / 21); s.bar(CORNICE, [x, y - 0.75, k * (W - 2.95)], [x, y - 0.14, k * (half - 0.1)], 0.09, 0.14); }
  for (const x of [ridge, ridge + 6.6, ridge + 13.2]) finial(s, x, top, 0, 1.45, x === ridge ? "gold #c9a24a" : "copper #7d8278");

  // The front: two galleries that fill the gable, a small gable with turned columns at the top, and a porch of two floors below.
  const wide = (h) => (half * (top - h)) / (top - y), face = front - 0.35;
  s.tri("stone #d9d2bd", [face - 0.5, y - 0.1, half], [face - 0.5, y - 0.1, -half], [face - 0.5, top - 0.1, 0]);
  gallery(s, face, wide(8.75) - 0.15, 7.25, 8.65, 13); gallery(s, face + 0.35, wide(10.5) - 0.15, 9.2, 10.4, 7);
  for (const [h, x] of [[8.75, face], [10.5, face + 0.35]]) { const w = wide(h) + 0.25; s.quad(NEWTILE, [x + 0.75, h, w], [x + 0.75, h, -w], [x - 0.3, h + 0.5, -w + 0.4], [x - 0.3, h + 0.5, w - 0.4]); s.bar(SKY, [x + 0.76, h, -w], [x + 0.76, h, w], 0.1, 0.24); }
  /** The boards of a gable: white on the edge of the roof and blue below, with a carved point. */
  const boards = (x, w, low, high) => { for (const k of [-1, 1]) { s.bar(SKY, [x, low, k * w], [x, high, 0], 0.12, 0.42); s.bar(CORNICE, [x - 0.02, low + 0.26, k * (w + 0.05)], [x - 0.02, high + 0.28, 0], 0.3, 0.12); } s.bar(CORNICE, [x, high - 0.3, 0], [x, high + 1.05, 0], 0.09, 0.22); };
  boards(front, half, y - 0.05, top);
  /** A small gable that stands forward on four turned columns. */
  const small = (x, back, w, low, high) => {
    s.tri(DARKWOOD, [x - 0.9, low, w * 0.9], [x - 0.9, low, -w * 0.9], [x - 0.9, high - 0.1, 0]);
    s.quad(NEWTILE, [back, low, w], [x, low, w], [x, high, 0], [back, high, 0]); s.quad(NEWTILE, [x, low, -w], [back, low, -w], [back, high, 0], [x, high, 0]);
    for (const z of [-0.45, -0.17, 0.17, 0.45]) { const h = (high - low) * (1 - Math.abs(z) * 1.05) - 0.15; for (let i = 0; i < 4; i++) s.skin(i % 2 ? "paint #a5483a" : "paint #e6dfcf", [ring(0.1, low + (h * i) / 4, 8, x - 0.35, z * w * 1.6), ring(0.07, low + (h * (i + 1)) / 4, 8, x - 0.35, z * w * 1.6)], { cap: false }); }
    s.bar(SKY, [x - 0.2, low, -w], [x - 0.2, low, w], 0.16, 0.2); boards(x, w, low, high);
  };
  small(front + 1.15, front - 1.5, wide(11) + 0.35, 11, 13.35);
  // The porch: a gallery on the lower roof under its own gable, and a lower gable over the door.
  const px = L + 0.6, pw = 2.7;
  s.box(WALL, px - 2.2, 0, 4.4, pw * 2, 0.55, 4.2); s.box(WALL, px - 2.4, 0, 3.6, pw * 2 - 0.4, 4.2, 5.8);
  gallery(s, px - 0.1, pw, 4.45, 5.75, 6);
  slopes(s, NEWTILE, [px - 4, px + 0.8, -pw - 0.7, pw + 0.7, 5.8], [px - 4, px + 0.1, -pw + 0.4, pw - 0.4, 6.35]);
  small(px + 0.45, px - 3.4, 2.3, 6.3, 8.35);
  hole(px, 0, 1.5, 0.6, 2.5, 90);
  for (const z of [-1.9, 1.9]) s.box(WALL, px + 1.9, z, 0.36, 0.36, 0, 2.7);
  s.box("stone #8c3f33", px + 1.1, 0, 2.4, 4.4, 0, 0.35);
  small(px + 2.3, px, 2.3, 2.7, 4.4);

  // The north wing: two floors, each under its own tile roof.
  const wing = [2.15, L, -17.75, -6], stone = "ashlar #6d4338";
  slopes(s, stone, grown(wing, 0.06, 0), grown(wing, 0.06, 1.05), true); slopes(s, WALL, grown(wing, 0, 1.05), grown(wing, 0, 6.1));
  slopes(s, CORNICE, grown(wing, 1.3, 2.92), grown(wing, 1.3, 3.08)); slopes(s, OLDTILE, grown(wing, 1.3, 3.08), grown(wing, 0, 3.95));
  const [w, e, n] = wing, hy = 5.95, hr = 8.6, up = [w - 1.15, e + 1.15, n - 1.15, -7.4], mid = (up[2] + up[3]) / 2, run = (up[3] - up[2]) / 2;
  slopes(s, CORNICE, [...up, hy - 0.16], [...up, hy]);
  slopes(s, OLDTILE, [...up, hy], [up[0] + run, up[1] - run, mid - 0.05, mid + 0.05, hr], true);
  for (const x of [up[0], up[1]]) for (const z of [up[2]]) s.bar(EDGE, [x, hy + 0.04, z], [x + (x === up[0] ? run : -run), hr, mid], 0.24, 0.16);
  s.bar(EDGE, [up[0], hy + 0.02, up[2]], [up[1], hy + 0.02, up[2]], 0.16, 0.12); s.bar(EDGE, [w - 1.3, 3.1, n - 1.3], [e + 1.3, 3.1, n - 1.3], 0.16, 0.12);
  finial(s, up[0] + run, hr, mid, 1.35, "copper #7d8278");
  hole(6, n, 1.3, 0.35, 2.75, 180); for (const x of [3.8, 8.6, 11.2, 13.8]) hole(x, n, 1.5, 1.05, 2.75, 180);
  for (const x of [4.2, 9, 13.6]) hole(x, n, 1.7, 4.75, 5.35, 180, "paint #20507a", SKY); for (const x of [6.6, 11.3]) hole(x, n, 1.5, 4.35, 5.4, 180, "paint #2a6ea6", SKY);
  for (const [x, turn] of [[w, -90], [e, 90]]) { for (const z of [-16, -13.2, -10.6]) hole(x, z, 1, 1.05, 2.75, turn); for (const z of [-15.6, -11.8]) hole(x, z, 1.4, 4.75, 5.35, turn, "paint #20507a", SKY); }
  for (let i = 0; i < 9; i++) { const x = mix(w + 0.5, e - 0.5, i / 8); s.bar(DARKWOOD, [x, 2.35, n], [x, 2.95, n - 1.1], 0.1, 0.16); }
  // The long side of the building isn't square to the map: its western end lies 10.7 degrees to the north.
  return s.turn(-10.7);
}

// ---- The hanging bridge ----
/** The footbridge over the backwater, from one photo. `ends` are the map's, where the stairs meet the streets. Heights are meters above the map's zero, and `t` runs from the western tower to the eastern one. */
const HANGING = { ends: [[10.7764295, 75.9503585], [10.7760534, 75.9511736]], deck: 8.2, rise: 0.9, banks: [1.5, 2.6], feet: [2.2, 4.4], stairs: 11.5 };
const between = ([A, B]) => { const KY = 111320, KX = KY * cos((A[0] * PI) / 180), dx = (B[1] - A[1]) * KX, dy = (B[0] - A[0]) * KY, long = hypot(dx, dy); return { long, e: dx / long, n: dy / long, spot: (t) => [round(mix(A[0], B[0], t / long) * 1e6) / 1e6, round(mix(A[1], B[1], t / long) * 1e6) / 1e6] }; };
const whole = between(HANGING.ends), span = { ...whole, long: whole.long - 2 * HANGING.stairs, spot: (t) => whole.spot(t + HANGING.stairs) };
const step = (t) => { const { deck, rise, feet, stairs } = HANGING, out = Math.max(-t, t - span.long); return out > 0 ? mix(deck, feet[t < 0 ? 0 : 1], Math.min(1, out / stairs)) : deck + rise * 4 * (t / span.long) * (1 - t / span.long); };
function hanging() {
  const s = shape(), { long, e, n } = span, { deck, banks, feet, stairs } = HANGING, base = deck + HANGING.rise, half = 1.2, high = banks[0] + 14.6;
  const yellow = "metal #c98f3c", steel = "metal #c3c9cc", cable = "metal #3d4349", dark = "metal #30343a", foot = "concrete #8d867b";
  const p = (t, m, h) => { const k = t - long / 2; return [k * e + m * n, h - base, m * e - k * n]; };
  // The deck and its railings, in straight pieces, with stairs behind both towers.
  const stops = [-stairs, ...Array.from({ length: 41 }, (_, i) => (i / 40) * long), long + stairs];
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i], stops[i + 1]], rail = i && i + 2 < stops.length ? 1 : 6;
    s.bar(dark, p(a, 0, step(a) - 0.22), p(b, 0, step(b) - 0.22), half * 2, 0.24);
    for (const m of [-half, half]) {
      for (const u of [0.3, 0.6, 0.9, 1.25]) s.bar(steel, p(a, m, step(a) + u), p(b, m, step(b) + u), 0.05);
      for (let k = 0; k < rail; k++) { const t = mix(a, b, k / rail); s.bar(steel, p(t, m, step(t) - 0.1), p(t, m, step(t) + 1.32), 0.09); }
    }
    if (rail === 1) s.bar(dark, p(a, -half - 0.35, step(a) - 0.42), p(a, half + 0.35, step(a) - 0.42), 0.16, 0.18);
  }
  // Two cables that hang from tower to tower, their hangers, and the stays behind the towers.
  const hang = (t) => mix(deck + HANGING.rise + 1.5, high, (2 * t / long - 1) ** 2);
  for (const m of [-half - 0.1, half + 0.1]) {
    for (let i = 0; i < 40; i++) { const a = (i / 40) * long, b = ((i + 1) / 40) * long; s.bar(cable, p(a, m, hang(a)), p(b, m, hang(b)), 0.13); if (i) s.bar(cable, p(a, m, step(a)), p(a, m, hang(a)), 0.045); }
    for (const [t, k, foot] of [[0, -1, feet[0]], [long, 1, feet[1]]]) s.bar(cable, p(t, m, high), p(t + k * (stairs + 1), m * 1.3, foot), 0.13);
  }
  // Two towers: two legs, five panels of crossed bars, and a block for the cables on each leg. People walk between the legs.
  for (const [t, ground] of [[0, banks[0]], [long, banks[1]]]) {
    for (const m of [-1.6, 1.6]) { s.bar(yellow, p(t, m, ground + 1.4), p(t, m, high), 0.5, 0.5); s.bar(dark, p(t, m, high), p(t, m, high + 0.65), 0.7, 0.7); }
    const c = p(t, 0, 0), block = shape(); block.box(foot, 0, 0, 1.8, 4.6, ground - 2 - base, ground + 1.4 - base); put(s, block, c[0], c[2], (Math.atan2(n, e) * 180) / PI);
    const floors = [ground + 1.5, ground + 4, step(t) - 0.5, step(t) + 2.6, step(t) + 5, high - 0.2];
    floors.forEach((y, i) => { s.bar(yellow, p(t, -1.6, y), p(t, 1.6, y), 0.2, 0.24); if (i === 5 || i === 2) return; const q = floors[i + 1]; s.bar(yellow, p(t, -1.4, y), p(t, 1.4, q), 0.14); s.bar(yellow, p(t + 0.12, 1.4, y), p(t + 0.12, -1.4, q), 0.14); });
  }
  return s;
}

const TEMPLE = [10.86383, 75.98168];
const LANDMARKS = {
  "navamukunda-temple": {
    at: TEMPLE, draw: temple, name: "Thirunavaya Navamukunda Temple", building: "w799031232",
    notes: "The author's own model of the outside, compared with 16 openly licensed photos. The compound wall is OpenStreetMap's outline. The map has no outlines inside it, so where the halls stand and how long they are is estimated from the photos. Heights come from doors and people in the photos: the shrine about 12 m to its tip, the halls about 5 m. The north side is an estimate. The doors are closed, no figures of gods are shown, and the painted signs are left out.",
  },
  "temple-yard": {
    at: TEMPLE, draw: yard, name: "Thirunavaya Navamukunda Temple", building: "w799031232", partly: true, open: true,
    notes: "The open roof stands on an outline from Google Open Buildings. Its height, and the size and places of the two round stone platforms, are estimated from openly licensed photos.",
  },
  "ponnani-lighthouse": {
    at: [10.77787, 75.91694], draw: lighthouse, name: "Ponnani Lighthouse", building: "w1560107235",
    notes: "A plain round tower on purpose, because the lighthouse is recent. The height of 30 m is OpenStreetMap's. The bands are measured from two openly licensed photos. The radar mast on the roof is left out.",
  },
  "juma-masjid": {
    at: [10.778639, 75.923476], draw: mosque, name: "Valiya Juma Masjid", building: "w977751445",
    notes: "The author's own model of the outside on OpenStreetMap's outline, compared with three openly licensed photos: the back, a corner of the north wing and the carved gables. Heights are measured from a person in the photo of the back: the ridge about 13 m. The ground floor of the front, the south side and the depth of the porch are estimates, because no photo shows them. Colors are those of 2010. The blue band was purple at the back in 2022.",
  },
  "biyyam-hanging-bridge": {
    at: span.spot(span.long / 2), draw: hanging, name: "Biyyam Hanging Bridge", building: "w386667955",
    road: { height: HANGING.deck + HANGING.rise, width: 2.4, ends: HANGING.ends, along: [-HANGING.stairs, 0, 0.25, 0.5, 0.75, 1, 2].map((v) => (v < 0 ? v : v === 2 ? span.long + HANGING.stairs : v * span.long)).map((t) => [...span.spot(t), round(step(t) * 10) / 10]) },
    notes: "The author's own model. The feet of the stairs are OpenStreetMap's ends of the bridge. One openly licensed photo shows the western tower, the cables, the deck and the railings. The tower's height of about 15 m and the deck's 7 m above the bank are measured from people beside it. The eastern tower and both stairs are estimates.",
  },
  "chamravattom-bridge-east": bridgeHalf(0), "chamravattom-bridge-west": bridgeHalf(1),
};

mkdirSync(out, { recursive: true });
for (const [id, { draw, plain, ...o }] of Object.entries(LANDMARKS)) {
  if (only.length && !only.includes(id)) continue;
  const file = join(out, `${id}.glb`), simple = plain && join(out, `${id}-plain.glb`);
  writeFileSync(file, glb(draw()));
  if (simple) writeFileSync(simple, glb(plain()));
  if (process.env.DRAW_ONLY) continue;
  await addLandmark(folder, file, { id, by: "rajivjc", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/ponnani.mjs", license: "MIT", ...(simple && { plain: simple }), ...o }, console.log);
}
