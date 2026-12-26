// The Oval cricket ground in London, drawn in code as it looked in the summer of 2026.
// The roof, the stands, the pavilion and the terraces are measured from the Environment Agency's laser scan of 12 December 2020 (National LIDAR Programme, first return, 1 m).
// The pitch and the wall around the ground come from OpenStreetMap. An openly licensed aerial photo of July 2026, whose camera was found from corners that the scan knows,
// gave the floodlights and what changed since. Fronts, seats, rows and colors are read from openly licensed photos, so parts smaller than about a meter are estimated.
// Names, ads and sponsors' boards are left out.
// Run with: node site/scripts/art/oval.mjs places/gb/london
// Or save it as a file: node site/scripts/art/oval.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, abs, min, max, floor, ceil, round } = Math, rad = (d) => (d * PI) / 180;
/** `MID` is the middle of the pitch. The model hangs on `SPOT`, in the north stand, because the map finds the plain bowl it replaces by that spot, and the bowl's outline leaves the pitch out.
 *  The map's ground is `LOW` meters lower there than under the pitch. Spots are [east, north] in meters on Britain's National Grid, counted from 530000, 177000 and turned into latitude with OSTN15, and heights are meters above the sea. */
const AT = [51.484319, -0.115596], SPOT = [940, 835], LOW = 0.4, MID = [991.5, 771], STREET = 3.9, GRID = rad(1.475);

// The far-away version keeps 18 colors, so the whole ground uses no more than that.
const SEAT = "paint #62aeb0", UPPER = "paint #2f7566", PALE = "paint #cfd1cf", STEP = "concrete #a5a29a", ROOF = "metal #cdc5a8", UNDER = "metal #8d908f", WHITE = "paint #e6e6e2", GLASS = "glass #4b5860", DARK = "metal #2c3137", BRICK = "brick #994a35", STONE = "stone #d8ceb4", TILE = "slate #6a4a3c", SLATE = "slate #77736a", IVY = "plain #44593a", GRASS = ["plain #55803a", "plain #5f8c41"], NAVY = "paint #27396a", LIGHT = "lamp #f4f1e4";

/** Read from the scan, as [direction, value]. Directions are degrees from east, turning toward north, around the middle of the pitch. */
const ROOF_IN = [[96.6, 91.8], [104, 91], [108, 90], [116, 88.3], [124, 87], [132, 86], [140, 85.7], [156, 85.9], [164, 86.7], [172, 87.6], [180, 89], [188, 90.6], [192, 91.5], [200.6, 94.8]], ROOF_IN_Z = [[96.6, 16.4], [100, 18.5], [104, 20.3], [108, 22.1], [112, 23.5], [116, 24.9], [120, 26], [124, 27], [128, 27.9], [132, 28.7], [136, 29.3], [140, 29.7], [146, 30], [152, 30], [156, 29.8], [160, 29.4], [164, 28.9], [168, 28.2], [172, 27.4], [176, 26.5], [180, 25.3], [184, 24], [188, 22.6], [192, 20.8], [196, 19.1], [200.6, 17]];
const ROOF_OUT = [[96.6, 102.6], [104, 106], [112, 107.8], [120, 110.7], [128, 112.7], [136, 113.7], [148, 114.6], [156, 114.2], [164, 113.6], [172, 112.4], [180, 110.4], [188, 108.3], [192, 107], [200.6, 104.5]], ROOF_OUT_Z = [[96.6, 15.9], [100, 16.9], [104, 18.2], [108, 20], [112, 21.3], [116, 22.4], [120, 23.5], [128, 25.2], [136, 26.3], [144, 26.9], [152, 27.1], [160, 26.4], [168, 25.3], [176, 23.6], [184, 21.4], [192, 18.9], [196, 17.3], [200.6, 15.6]];
const PITCH = [[-21, 78.2], [-13, 75], [-2, 74.3], [3, 73.2], [12, 72.2], [18, 71.4], [28, 71.2], [42, 70.7], [48, 69.4], [55, 69.2], [67, 69.1], [80, 70], [97, 70.7], [118, 72], [139, 74.1], [160, 74.6], [172, 76.2], [181, 77.3], [200, 77.6], [211, 76.5], [225, 75.8], [244, 76.8], [254, 74.5], [262, 71.2], [270, 67.6], [284, 66.6], [289, 68], [297, 69.2], [304, 68], [312, 66.3], [320, 68.2], [328, 72.5], [334, 76.5], [339, 78.2]];
/** The back of the open seating and its height there. */
const BACK = [[-17, 105], [16, 105], [18, 103], [22, 101], [28, 98.6], [34, 96], [40, 94.6], [46, 93], [52, 90.6], [60, 90.8], [66, 91.8], [72, 93], [78, 95], [84, 98], [90, 101.4], [96, 104.6], [104, 105.4], [110, 107], [190, 107], [196, 104.6], [200, 104], [202, 105.4], [206, 103], [210, 101.2], [214, 99], [218, 97.4], [222, 95.4], [226, 94.2], [230, 93], [234, 91.4], [240, 86]], BACK_Z = [[-17, 11.8], [16, 12.3], [22, 12], [28, 11], [34, 10.8], [46, 10], [58, 8.6], [66, 9], [76, 9.8], [84, 10.4], [96, 11.8], [200, 12], [206, 11.6], [212, 10.8], [220, 10.2], [228, 9.4], [234, 8.9], [240, 7.2]];
const FRONT_Z = 4.75, FRONT_GAP = 3.2;

export function oval() {
  const g = shape(), c = cos(GRID), s = sin(GRID);
  /** From the National Grid, which is turned 1.5 degrees here, to meters east, up and south of the middle. */
  const p = ([e, n, h]) => { const x = e - SPOT[0], y = n - SPOT[1]; return [x * c + y * s, h - STREET + LOW, -(-x * s + y * c)]; };
  const face = (m, pts, n) => {
    const [a, b, d] = pts, x = b.map((q, i) => q - a[i]), y = d.map((q, i) => q - a[i]), k = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2], q = (k < 0 ? [...pts].reverse() : pts).map(p);
    for (let i = 1; i + 1 < q.length; i++) g.tri(m, q[0], q[i], q[i + 1]);
  };
  const UP = [0, 0, 1], DOWN = [0, 0, -1], bar = (m, a, b, w, h = w) => g.bar(m, p(a), p(b), w, h), at2 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const flat = (m, plan, h, n = UP) => { const v = plan.map(([x, y]) => new Vector2(x, y)); for (const t of ShapeUtils.triangulateShape(v, [])) face(m, t.map((i) => [...plan[i], h]), n); };
  const turning = (plan) => plan.reduce((t, a, i) => { const b = plan[(i + 1) % plan.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0);
  /** Walls around a plan. `m` may choose a material for each side. */
  const walls = (m, plan, h0, h1) => { const w = turning(plan) > 0 ? 1 : -1; plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length], k = typeof m === "function" ? m(i) : m; if (k) face(k, [[...a, h0], [...b, h0], [...b, h1], [...a, h1]], [(b[1] - a[1]) * w, (a[0] - b[0]) * w, 0]); }); };
  const solid = (m, plan, h0, h1, lid = m) => { walls(m, plan, h0, h1); flat(lid, plan, h1); flat(typeof m === "function" ? m(0) : m, plan, h0, DOWN); };
  const tube = (m, a, b, r0, r1 = r0, n = 8) => {
    const A = p(a), B = p(b), d = B.map((v, i) => v - A[i]), l = hypot(...d), t = d.map((v) => v / l), o = abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], x3 = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    let u = x3(t, o); const lu = hypot(...u); u = u.map((v) => v / lu); const w = x3(t, u), ring = (q, r) => Array.from({ length: n }, (_, i) => { const f = (i / n) * 2 * PI; return q.map((v, j) => v + r * (cos(f) * u[j] + sin(f) * w[j])); }), P = ring(A, r0), Q = ring(B, r1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quad(m, P[i], P[j], Q[j], Q[i]); }
  };
  /** Around the middle of the pitch. */
  const on = (r, d, h) => [MID[0] + r * cos(rad(d)), MID[1] + r * sin(rad(d)), h], out = (d, up = 0) => [cos(rad(d)), sin(rad(d)), up], back = (d, up = 0) => [-cos(rad(d)), -sin(rad(d)), up], around = (d) => ((((d + 21) % 360) + 360) % 360) - 21;
  const pitch = (d) => along(PITCH, around(d)), rear = (d) => along(BACK, around(d)), rearZ = (d) => along(BACK_Z, around(d));
  const ring = (m, d, e, r0, h0, r1, h1, n) => face(m, [on(r0(d), d, h0(d)), on(r0(e), e, h0(e)), on(r1(e), e, h1(e)), on(r1(d), d, h1(d))], n((d + e) / 2));
  const fix = (v) => () => v, more = (f, k) => (d) => f(d) + k, up = () => UP, down = () => DOWN;
  const steps = (from, to, size) => { const n = max(1, round(abs(to - from) / size)); return Array.from({ length: n }, (_, i) => [mix(from, to, i / n), mix(from, to, (i + 1) / n)]); };

  // ---------- The pitch ----------
  // Its grass lies a little above the map's own ground, which rises and falls by 40 cm here.
  const TURF = STREET + 0.45, STRIPE = 6.4, SIDE = rad(127), edge = steps(-21, 339, 5).map(([d]) => on(pitch(d) + 0.6, d, 0).slice(0, 2));
  {
    // Mown in stripes across the ground: the outline cut into strips along one direction.
    const a = [cos(SIDE), sin(SIDE)], b = [-a[1], a[0]], t = edge.map(([x, y]) => [(x - MID[0]) * a[0] + (y - MID[1]) * a[1], (x - MID[0]) * b[0] + (y - MID[1]) * b[1]]), lo = min(...t.map((q) => q[0])), hi = max(...t.map((q) => q[0]));
    const cut = (poly, v, keep) => poly.flatMap((q, i) => { const r = poly[(i + 1) % poly.length], iq = (q[0] - v) * keep >= 0, ir = (r[0] - v) * keep >= 0, x = [v, mix(q[1], r[1], (v - q[0]) / (r[0] - q[0]))]; return [...(iq ? [q] : []), ...(iq !== ir ? [x] : [])]; });
    for (let i = floor(lo / STRIPE); i < hi / STRIPE; i++) { const part = cut(cut(t, i * STRIPE, 1), (i + 1) * STRIPE, -1); if (part.length > 2) flat(GRASS[((i % 2) + 2) % 2], part.map(([x, y]) => [MID[0] + x * a[0] + y * b[0], MID[1] + x * a[1] + y * b[1]]), TURF); }
    // The strip in the middle.
    const box = (m, w, l, h, o = 0) => flat(m, [[-w, -l], [w, -l], [w, l], [-w, l]].map(([x, y]) => [MID[0] + (x + o) * a[1] + y * a[0], MID[1] - (x + o) * a[0] + y * a[1]]), h);
    box(STONE, 1.5, 10.8, TURF + 0.12, 1.6);
    // Boards around the edge, without the ads.
    edge.forEach((q, i) => { const r = edge[(i + 1) % edge.length]; face(WHITE, [[...q, TURF - 0.1], [...r, TURF - 0.1], [...r, TURF + 0.9], [...q, TURF + 0.9]], [MID[0] - q[0], MID[1] - q[1], 0]); });
  }

  // ---------- Open seating, from the new stand round the north and west to the south-west ----------
  const A0 = -20, A1 = 238, PALE_TO = 50, seats = (d) => (d < PALE_TO ? PALE : SEAT), ROWS = 26, front = more(pitch, FRONT_GAP), WAY = [46.5, 50.5], wedge = [...steps(A0, WAY[0], 4), ...steps(WAY[1], A1, 4)];
  // A way through to the street parts the pale seats from the others, and the big screen stands over it.
  ring(STEP, ...WAY, more(pitch, 0.6), fix(TURF - 0.02), more(rear, 1.6), fix(TURF - 0.02), up); ring(DARK, ...WAY, more(rear, 1.5), fix(STREET - 1), more(rear, 1.5), fix(7.4), out); ring(DARK, ...WAY, more(rear, 1.5), fix(STREET - 1), more(rear, 1.5), fix(7.4), back);
  // The sight screen stands in a gap in the lower seats, opposite the pavilion.
  const SCREEN = [139, 151], gap = (d) => d > SCREEN[0] && d < SCREEN[1];
  const inScreen = (d, k) => gap(d) && k < 15;
  for (let k = 0; k < ROWS; k++) {
    const r = (t) => (d) => mix(front(d), rear(d), t / ROWS), y = (t) => (d) => mix(FRONT_Z, rearZ(d), t / ROWS);
    for (const [d, e] of wedge) {
      if (inScreen((d + e) / 2, k)) continue;
      ring(STEP, d, e, r(k), y(k), r(k + 0.45), y(k), up);
      ring(seats((d + e) / 2), d, e, r(k + 0.45), y(k), r(k + 0.55), more(y(k + 1), 0.32), back); ring(seats((d + e) / 2), d, e, r(k + 0.55), more(y(k + 1), 0.32), r(k + 1), y(k + 1), (q) => out(q, 1));
    }
  }
  for (const [d, e] of wedge) {
    ring(STEP, d, e, more(pitch, 0.6), fix(TURF - 0.02), front, fix(TURF - 0.02), up); ring(WHITE, d, e, front, fix(TURF - 0.1), front, fix(FRONT_Z + 0.85), back);
    // The back of the seating, seen from the street: brick below and pale panels above, with a railing.
    const roofed = d > 102 && d < 200, z = (q) => rearZ(q);
    if (!roofed) { ring(BRICK, d, e, more(rear, 1.6), fix(STREET - 1.2), more(rear, 1.6), fix(7.4), out); ring(WHITE, d, e, more(rear, 1.6), fix(7.4), more(rear, 1.6), more(z, 1.3), out); ring(STEP, d, e, rear, z, more(rear, 1.6), z, up); ring(WHITE, d, e, more(rear, 1.3), z, more(rear, 1.3), more(z, 1.3), back); ring(WHITE, d, e, more(rear, 1.3), more(z, 1.3), more(rear, 1.6), more(z, 1.3), up); }
  }
  // The two ends of the seating.
  for (const [d, k] of [[A0, -1], [WAY[0], 1], [WAY[1], -1], [A1, 1]]) face(WHITE, [on(front(d), d, STREET - 0.5), on(rear(d) + 1.6, d, STREET - 0.5), on(rear(d) + 1.6, d, rearZ(d) + 1.2), on(front(d), d, FRONT_Z + 0.9)], [-sin(rad(d)) * k, cos(rad(d)) * k, 0]);
  // Aisles over the rows, and the doorways that people come out of.
  for (let d = A0 + 5; d < A1; d += 8.2) {
    if (gap(d) || (d > WAY[0] - 1 && d < WAY[1] + 1)) continue;
    const z = (t) => mix(FRONT_Z, rearZ(d), t) + 0.52, r = (t) => mix(front(d), rear(d), t), q = (t, w, h = 0) => { const [x, y] = on(r(t), d, 0); return [x - sin(rad(d)) * w, y + cos(rad(d)) * w, z(t) + h]; };
    face(STEP, [q(0, -0.6), q(0, 0.6), q(1, 0.6), q(1, -0.6)], UP);
    for (const k of [-1, 1]) face(WHITE, [q(0.42, k * 1.2, -0.3), q(0.62, k * 1.2, -0.3), q(0.62, k * 1.2, 0.8), q(0.42, k * 1.2, 0.8)], [-sin(rad(d)) * k, cos(rad(d)) * k, 0]);
    face(DARK, [q(0.44, -1.15, 0.06), q(0.44, 1.15, 0.06), q(0.6, 1.15, 0.1), q(0.6, -1.15, 0.1)], UP);
  }
  {
    // The sight screen, dark for a white ball.
    const [a, b] = SCREEN, r = (d) => mix(front(d), rear(d), 15 / ROWS);
    for (const [d, e] of steps(a, b, 4)) { ring(DARK, d, e, more(r, -3), fix(TURF), more(r, -3), fix(11.2), back); ring(WHITE, d, e, more(r, -3), fix(11.2), r, fix(11.2), up); ring(STEP, d, e, front, fix(TURF + 0.05), more(r, -3), fix(TURF + 0.05), up); }
    for (const [d, k] of [[a, 1], [b, -1]]) face(STEP, [on(front(d), d, TURF - 0.3), on(r(d), d, TURF - 0.3), on(r(d), d, 9), on(front(d), d, FRONT_Z + 0.8)], [-sin(rad(d)) * k, cos(rad(d)) * k, 0]);
  }

  // ---------- The big screens ----------
  const screen = (d, r, wide, low, high) => { const q = (w, o) => { const [x, y] = on(r + o, d, 0); return [x - sin(rad(d)) * w, y + cos(rad(d)) * w]; }, plan = [q(-wide, 0), q(wide, 0), q(wide, 1.1), q(-wide, 1.1)]; solid(WHITE, plan, low, high); const f = [q(-wide + 0.3, -0.06), q(wide - 0.3, -0.06)]; face(DARK, [[...f[0], low + 0.4], [...f[1], low + 0.4], [...f[1], high - 0.4], [...f[0], high - 0.4]], back(d)); for (const w of [-wide + 0.6, wide - 0.6]) bar(UNDER, [...q(w, 0.6), STREET - 0.6], [...q(w, 0.6), low], 0.6); };
  screen(222.5, 95.2, 4.6, 9.8, 16.4); screen(49.5, 92.8, 4.8, 10.2, 16.6); screen(59, 92.4, 3, 9.4, 14.6);

  // ---------- The stand at the Vauxhall End, under its curved steel roof ----------
  const R0 = 96.6, R1 = 200.6, bays = steps(R0, R1, 2), ri = (d) => along(ROOF_IN, d), zi = (d) => along(ROOF_IN_Z, d), ro = (d) => along(ROOF_OUT, d), zo = (d) => along(ROOF_OUT_Z, d);
  // Both ends are cut square to the stand, so the first and last bays are read along the cut.
  const roofAt = (d, t) => { const r = mix(ri(d), ro(d), t); return on(r, d, mix(zi(d), zo(d), t) + 0.35 * 4 * t * (1 - t)); };
  const END = 0.55, low = (q, k) => [q[0], q[1], q[2] - k];
  for (const [d, e] of bays) {
    const n = 4;
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, q = [roofAt(d, a), roofAt(e, a), roofAt(e, b), roofAt(d, b)]; face(ROOF, q, UP); face(UNDER, q.map((v) => low(v, END)), DOWN); }
    for (const [t, w] of [[0, back], [1, out]]) face(WHITE, [low(roofAt(d, t), END), low(roofAt(e, t), END), roofAt(e, t), roofAt(d, t)], w((d + e) / 2));
    // The rounded edge toward the pitch.
    tube(WHITE, low(roofAt(d, 0), 0.3), low(roofAt(e, 0), 0.3), 0.36, 0.36, 6);
  }
  for (const [d, k] of [[R0, -1], [R1, 1]]) face(WHITE, [low(roofAt(d, 0), END), low(roofAt(d, 1), END), roofAt(d, 1), roofAt(d, 0.5), roofAt(d, 0)], [-sin(rad(d)) * k, cos(rad(d)) * k, 0]);
  // A joint along the roof, where its two slopes meet.
  for (const [d, e] of bays) bar(UNDER, roofAt(d, 0.62), roofAt(e, 0.62), 0.3, 0.12);
  // Beams across the roof, and columns that branch into four arms.
  const TREES = Array.from({ length: 10 }, (_, i) => 101 + i * 10.55);
  for (let i = 0; i < 21; i++) { const d = R0 + 2 + (i * (R1 - R0 - 4)) / 20; bar(WHITE, low(roofAt(d, 0.02), 0.85), low(roofAt(d, 0.5), 0.95), 0.3, 0.6); bar(WHITE, low(roofAt(d, 0.5), 0.95), low(roofAt(d, 0.98), 0.85), 0.3, 0.6); }
  for (const d of TREES) {
    const t = 0.34, top = roofAt(d, t), node = on(mix(ri(d), ro(d), t), d, max(12.6, top[2] - 4.6)), foot = on(mix(ri(d), ro(d), t), d, 7.6);
    tube(WHITE, foot, node, 0.42, 0.42, 10);
    for (const w of [-4.1, 4.1]) for (const k of [0.07, 0.62]) tube(WHITE, node, low(roofAt(d + w, k), 0.9), 0.2, 0.2, 6);
  }
  // Three decks. The upper ones are shorter, as in the photos.
  const deck = (a, b, r, floor0, high, rows, m) => {
    for (const [d, e] of steps(a, b, 4)) {
      ring(WHITE, d, e, fix(r), fix(floor0 - 1.1), fix(r), fix(floor0 + 0.35), back); ring(DARK, d, e, fix(r - 0.05), fix(floor0 - 0.95), fix(r - 0.05), fix(floor0 + 0.2), back); ring(UNDER, d, e, fix(r), fix(floor0 - 1.1), fix(112), fix(floor0 - 1.1), down); ring(WHITE, d, e, fix(r), fix(floor0 + 0.35), fix(r + 0.25), fix(floor0 + 0.35), up);
      for (let k = 0; k < rows; k++) { const y = mix(floor0, high, k / rows), z = mix(floor0, high, (k + 1) / rows), x = r + 0.3 + k * 0.85; ring(STEP, d, e, fix(x), fix(y), fix(x + 0.4), fix(y), up); ring(m, d, e, fix(x + 0.4), fix(y), fix(x + 0.45), fix(z + 0.4), back); ring(m, d, e, fix(x + 0.45), fix(z + 0.4), fix(x + 0.85), fix(z), (q) => out(q, 1)); }
      if (!rows) ring(STEP, d, e, fix(r), fix(floor0), fix(104), fix(floor0), up);
    }
    for (const [d, k] of [[a, -1], [b, 1]]) face(WHITE, [on(r, d, floor0 - 1.1), on(112, d, floor0 - 1.1), on(112, d, high + 0.4), on(r + rows * 0.85, d, high + 0.4), on(r, d, floor0 + 0.4)], [-sin(rad(d)) * k, cos(rad(d)) * k, 0]);
  };
  const panes = (a, b, r, h0, h1, wide = 2) => { for (const [d, e] of steps(a, b, wide)) { ring(GLASS, d, e, fix(r), fix(h0), fix(r), fix(h1), back); bar(WHITE, on(r - 0.08, d, h0), on(r - 0.08, d, h1), 0.16); } };
  // Behind the seats, rooms with glass set back under a thin edge, and a railing and planting on the terrace above.
  const cap = (a, b, r0, r1, h0, h1, lid = STEP) => {
    for (const [d, e] of steps(a, b, 4)) {
      ring(lid, d, e, fix(r0), fix(h1), fix(r1), fix(h1), up); ring(WHITE, d, e, fix(r1), fix(h1 - 0.45), fix(r1), fix(h1), out); ring(UNDER, d, e, fix(r1 - 2.2), fix(h1 - 0.45), fix(r1), fix(h1 - 0.45), down); ring(GLASS, d, e, fix(r1 - 2.2), fix(h0), fix(r1 - 2.2), fix(h1 - 0.45), out);
      bar(WHITE, on(r1 - 0.25, d, h0), on(r1 - 0.25, d, h1 - 0.45), 0.22); ring(UNDER, d, e, fix(r1 - 0.1), fix(h1 + 0.8), fix(r1 - 0.1), fix(h1 + 0.95), out); ring(UNDER, d, e, fix(r1 - 0.1), fix(h1 + 0.8), fix(r1 - 0.1), fix(h1 + 0.95), back);
      for (const t of [0, 1 / 3, 2 / 3]) bar(UNDER, on(r1 - 0.1, mix(d, e, t), h1), on(r1 - 0.1, mix(d, e, t), h1 + 0.9), 0.07);
    } for (const [d, k] of [[a, -1], [b, 1]]) face(WHITE, [on(r0, d, h0), on(r1 - 2.2, d, h0), on(r1 - 2.2, d, h1), on(r0, d, h1)], [-sin(rad(d)) * k, cos(rad(d)) * k, 0]);
  };
  deck(118, 186, 95, 13, 15.8, 6, UPPER); panes(118, 186, 100.6, 15.9, 17.9); cap(118, 186, 100.6, 112, 12, 18);
  deck(122, 180, 99.6, 18.6, 18.6, 0, UPPER); panes(122, 180, 102.2, 18.7, 21.3); cap(122, 180, 102.2, 111, 17.6, 21.4);
  deck(127, 176, 100.4, 22.1, 23.6, 4, UPPER); cap(127, 176, 103.8, 110, 21.3, 22.4);
  panes(134, 162, 104.6, 22.4, 25, 2); for (const [d, e] of steps(134, 162, 4)) { ring(TILE, d, e, fix(103.4), fix(25.2), fix(108.5), fix(25.2), up); ring(TILE, d, e, fix(103.4), fix(24.8), fix(103.4), fix(25.2), back); ring(WHITE, d, e, fix(108.5), fix(22.4), fix(108.5), fix(25.2), out); }
  // The wall under the lowest deck, behind the last row.
  for (const [d, e] of steps(98, 200, 4)) ring(DARK, d, e, more(rear, -4), more(rearZ, -1), more(rear, -4), fix(d > 117 && d < 186 ? 12 : 12.9), back);

  // Its outside: tall ribs with pale panels, mostly grown over with climbing plants.
  const OUT = [[97, 106.4], [104, 107.8], [112, 111.4], [120, 115.5], [128, 119.5], [136, 122.4], [148, 124], [156, 122.6], [164, 120], [172, 117.6], [180, 115], [188, 111.6], [196, 107], [200.6, 105.6]], OUT_Z = [[97, 13.6], [104, 16.6], [112, 18.6], [120, 20], [132, 21], [160, 21], [172, 20.4], [184, 17.6], [192, 14.4], [200.6, 12.9]], base = (d) => along(OUT, d), top = (d) => along(OUT_Z, d) - 0.3;
  const hidden = (d) => d < 166 || (d > 184 && d < 195);
  let seed = 7; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // The wall leans in as it rises.
  const slim = (d) => min(1, max(0.15, (d - 102) / 10), max(0.15, (200.6 - d) / 10)), lean = (d, t) => on(base(d) - 2.4 * slim(d) * t * t, d, mix(STREET - 1.2, top(d), t));
  for (const [d, e] of steps(103, 200.6, 1.3)) {
    const m = (d + e) / 2, green = hidden(m) ? chance() < 0.95 : chance() < 0.24;
    for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4; face(i === 0 ? DARK : (i === 1 || i === 3) && !green ? WHITE : green ? IVY : UNDER, [lean(d, a), lean(e, a), lean(e, b), lean(d, b)], out(m, 0.1)); }
    if (green) { // Climbing plants bulge out over the ribs.
      const k = (0.9 + chance() * 0.6) * slim(m), h = 0.95 + chance() * 0.11, push = (a, t) => { const q = lean(a, t), o = out(a); return [q[0] + o[0] * k, q[1] + o[1] * k, q[2]]; }, f = d, l = e;
      for (let i = 0; i < 3; i++) { const a = 0.12 + ((h - 0.12) * i) / 3, b = 0.12 + ((h - 0.12) * (i + 1)) / 3; face(IVY, [push(f, a), push(l, a), push(l, b), push(f, b)], out(m)); for (const [q, w] of [[f, -1], [l, 1]]) face(IVY, [lean(q, a), push(q, a), push(q, b), lean(q, b)], [-sin(rad(m)) * w, cos(rad(m)) * w, 0]); }
      face(IVY, [push(f, h), push(l, h), lean(l, h), lean(f, h)], UP);
    } else for (let i = 0; i < 4; i++) { const o = out(d), a = lean(d, i / 4), b = lean(d, (i + 1) / 4); bar(UNDER, [a[0] + o[0] * 0.3, a[1] + o[1] * 0.3, a[2]], [b[0] + o[0] * 0.3, b[1] + o[1] * 0.3, b[2] + (i === 3 ? 0.4 : 0)], 0.28, 0.7); }
    // The walkway behind it.
    face(STEP, [lean(d, 1), lean(e, 1), on(min(108, base(e) - 4.5), e, min(top(e), 17.6)), on(min(108, base(d) - 4.5), d, min(top(d), 17.6))], UP);
  }

  // ---------- The new stand on the east side, from 2021 ----------
  {
    const f0 = [1078.4, 788.6], f1 = [1080.6, 742.6], r0 = [1096.4, 790.2], line = [[1095.4, 789.6], [1099.6, 779.6], [1103.4, 769.6], [1105, 764.4], [1100.2, 757], [1099, 749]], tierBack = [[1087.4, 788.8], [1089, 744.4]];
    // The middle tier: rows from the front to the glass behind them.
    const q = (u, t) => at2(at2(f0, f1, u), at2(tierBack[0], tierBack[1], u), t), W = [-1, 0, 0], ROWS2 = 11, y = (t) => mix(13.7, 18, t);
    for (let k = 0; k < ROWS2; k++) { const a = k / ROWS2, b = (k + 0.5) / ROWS2, z = (k + 1) / ROWS2; face(STEP, [[...q(0, a), y(a)], [...q(1, a), y(a)], [...q(1, b), y(a)], [...q(0, b), y(a)]], UP); face(PALE, [[...q(0, b), y(a)], [...q(1, b), y(a)], [...q(1, b), y(z) + 0.4], [...q(0, b), y(z) + 0.4]], W); face(PALE, [[...q(0, b), y(z) + 0.4], [...q(1, b), y(z) + 0.4], [...q(1, z), y(z)], [...q(0, z), y(z)]], [1, 0, 1]); }
    for (const u of [0.02, 0.27, 0.5, 0.73, 0.98]) { const w = 0.012; face(DARK, [[...q(u - w, 0.02), y(0) + 0.55], [...q(u + w, 0.02), y(0) + 0.55], [...q(u + w, 1), y(1) + 0.55], [...q(u - w, 1), y(1) + 0.55]], UP); }
    const fr = (u, o) => { const [x, z] = q(u, 0); return [x - o, z]; };
    solid(DARK, [fr(0, 0.35), fr(1, 0.35), fr(1, 0), fr(0, 0)], 12.5, 14.7, WHITE);
    flat(UNDER, [f0, f1, [1099, 749], [1105, 764.4], [1095.4, 789.6]], 12.5, DOWN);
    // The north end, with its blue edges.
    face(NAVY, [[...f0, 12.5], [...r0, 12.5], [...r0, 14.6], [...f0, 14.6]], [0, 1, 0]); face(STEP, [[...f0, 14.6], [...tierBack[0], 18.4], [...tierBack[0], 14.6]], [0, 1, 0]);
    // Rooms behind the tier, to the curved street side.
    const rooms = [tierBack[0], tierBack[1], ...[...line].reverse()]; walls((i) => (i === 0 ? DARK : i === rooms.length - 1 ? null : WHITE), rooms, 14.6, 20.2); walls((i) => (i ? BRICK : null), rooms, STREET - 1, 12.6); walls((i) => (i ? GLASS : null), rooms, 12.6, 14.6); flat(STEP, rooms, 14.6);
    for (const h of [17.4]) walls((i) => (i > 1 ? DARK : null), rooms.map(([a, b]) => [mix(1088, a, 1.012), mix(765, b, 1.012)]), h, h + 1.3);
    // The roof: two planes with a fold between them, rising to the back, on slim posts.
    const eave = [[1084.4, 789.8], [1085.6, 766], [1086.6, 743.6]], ridge = [[1093.4, 790.6], [1094.8, 766], [1096.2, 744]], tail = [[1096.6, 789.8], [1104.6, 768], [1099.6, 746]], zr = [[19.4, 23.8, 23.4], [20.4, 24.4, 24.4], [20.6, 24.2, 24.2]], thick = 0.7;
    for (let i = 0; i < 2; i++) for (const [a, b, u, v] of [[eave, ridge, 0, 1], [ridge, tail, 1, 2]]) { const f = [[...a[i], zr[i][u]], [...a[i + 1], zr[i + 1][u]], [...b[i + 1], zr[i + 1][v]], [...b[i], zr[i][v]]]; for (const t of [[0, 1, 2], [0, 2, 3]]) { face(PALE, t.map((k) => f[k]), UP); face(WHITE, t.map((k) => low(f[k], thick)), DOWN); } }
    for (let i = 0; i < 2; i++) for (const [a, u, w] of [[eave, 0, [-1, 0, 0]], [tail, 2, [1, 0, 0]]]) face(u ? WHITE : NAVY, [[...a[i], zr[i][u]], [...a[i + 1], zr[i + 1][u]], [...a[i + 1], zr[i + 1][u] - thick], [...a[i], zr[i][u] - thick]], w);
    for (const [i, w] of [[0, 1], [2, -1]]) for (const [a, b, u, v] of [[eave, ridge, 0, 1], [ridge, tail, 1, 2]]) face(NAVY, [[...a[i], zr[i][u]], [...b[i], zr[i][v]], [...b[i], zr[i][v] - thick], [...a[i], zr[i][u] - thick]], [0, w, 0]);
    for (const u of [0.04, 0.2, 0.36, 0.52, 0.68, 0.84, 0.97]) { const x = at2([1086.2, 789], [1087.8, 744.4], u); bar(WHITE, [...x, 16.8], [...x, mix(20.4, 21.2, u)], 0.28); const v = at2([1081.4, 788], [1083.2, 744], u); bar(WHITE, [...v, 7.4], [...v, 12.6], 0.5); }
    // Seams over the roof, a low blue screen, and planting at the back.
    const lie = (i, u, t) => { const a = t < 0.5 ? eave : ridge, b = t < 0.5 ? ridge : tail, k = t < 0.5 ? 0 : 1, v = t < 0.5 ? t * 2 : t * 2 - 1, x = at2(a[i], a[i + 1], u), y = at2(b[i], b[i + 1], u); return [...at2(x, y, v), mix(mix(zr[i][k], zr[i + 1][k], u), mix(zr[i][k + 1], zr[i + 1][k + 1], u), v) + 0.05]; };
    for (let i = 0; i < 2; i++) for (const u of [0.2, 0.4, 0.6, 0.8]) for (const [t0, t1] of [[0.01, 0.49], [0.5, 0.98]]) bar(UNDER, lie(i, u, t0), lie(i, u, t1), 0.12, 0.08);
    bar(NAVY, [1094.2, 767, 25.1], [1095.2, 751, 25.1], 0.25, 1.2); face(GRASS[1], [lie(0, 0.3, 0.7), lie(0, 0.96, 0.7), lie(0, 0.96, 0.94)], UP);
    // Solar panels on the roof.
    for (let i = 0; i < 6; i++) { const y0 = 762 - i * 2.7; face(DARK, [[1096.6, y0, 24.62], [1101.2, y0, 24.62], [1101.2, y0 - 2.2, 24.62], [1096.6, y0 - 2.2, 24.62]], UP); }
  }

  // ---------- The rooms and terraces between the new stand and the pavilion ----------
  {
    const F = [[1068.4, 731.1], [1077.6, 738.8], [1086.6, 743.8]], levels = [
      [[...F, [1099.4, 749], [1100.4, 756], [1106.4, 756.4], [1114.4, 754.8], [1114.6, 740], [1112.6, 724], [1107.4, 710.6], [1098.6, 700.4], [1090.4, 711.4], [1082, 722.6], [1077.4, 723.6], [1072.4, 720.6]], STREET - 1, 18.3],
      [[...F, [1099.4, 749], [1100.4, 755.6], [1106.4, 755.8], [1111.4, 754], [1111.6, 740], [1109.8, 725], [1105, 713], [1098.6, 704.8], [1092.4, 713], [1084.4, 723.8], [1077.8, 726], [1072.4, 722.8]], 18.3, 21.4],
      [[...F, [1099.4, 748.8], [1108.6, 748.4], [1108.6, 740], [1105.6, 727], [1101.8, 717], [1098.2, 711.6], [1094.2, 717.4], [1088.6, 726.4], [1081.6, 728.4], [1073.4, 724.4]], 21.4, 24.2]];
    for (const [i, [plan, h0, h1]] of levels.entries()) {
      const mid = plan.reduce((t, q) => [t[0] + q[0] / plan.length, t[1] + q[1] / plan.length], [0, 0]), wider = (k) => plan.map(([a, b]) => { const l = hypot(a - mid[0], b - mid[1]); return [a + ((a - mid[0]) / l) * k, b + ((b - mid[1]) / l) * k]; });
      flat(i === 2 ? GRASS[0] : STEP, plan, h1);
      const floors = i ? [h0] : [STREET - 1, 7.5, 11.1, 14.7];
      floors.forEach((h, k) => { const to = floors[k + 1] ?? h1; walls((n) => (n < 2 ? null : i ? GLASS : k ? GLASS : BRICK), plan, h, to - 0.7); walls((n) => (n < 2 ? null : WHITE), wider(0.25), to - 0.8, to + (to === h1 ? 0.55 : 0)); });
      // Slim fins between the windows, and a low edge around each terrace.
      plan.forEach((a, n) => { if (n < 3) return; const b = plan[(n + 1) % plan.length], l = hypot(b[0] - a[0], b[1] - a[1]), many = max(1, round(l / 3)); for (let k = 0; k <= many; k++) { const v = at2(a, b, k / many), w = hypot(v[0] - mid[0], v[1] - mid[1]), o = [v[0] + ((v[0] - mid[0]) / w) * 0.12, v[1] + ((v[1] - mid[1]) / w) * 0.12]; bar(i ? WHITE : BRICK, [...o, i ? h0 : 7.4], [...o, h1 - 0.5], i ? 0.2 : 0.7); } });
    }
    // The front toward the pitch: a white frame around three open floors.
    const n = [-0.62, 0.78, 0], f = (u, o) => { const [a, b] = u < 0.55 ? [at2(F[0], F[1], u / 0.55), 0] : [at2(F[1], F[2], (u - 0.55) / 0.45), 0]; return [a[0] - n[0] * -o, a[1] + n[1] * o]; };
    const band = (m, h0, h1, o, a = 0, b = 1) => { for (const [u, v] of [[a, min(b, 0.55)], [max(a, 0.55), b]]) if (v > u) { face(m, [[...f(u, o), h0], [...f(v, o), h0], [...f(v, o), h1], [...f(u, o), h1]], n); if (o) { face(m, [[...f(u, 0), h1], [...f(v, 0), h1], [...f(v, o), h1], [...f(u, o), h1]], UP); face(m, [[...f(u, 0), h0], [...f(v, 0), h0], [...f(v, o), h0], [...f(u, o), h0]], DOWN); } } };
    band(DARK, STREET - 1, 9.4, 0); band(GLASS, 9.4, 23.4, 0); for (const h of [9.4, 16]) band(WHITE, h, h + 1.3, 0.8); band(WHITE, 22.7, 24.9, 0.8); band(WHITE, 9.4, 24.9, 0.85, 0, 0.09);
    for (let i = 1; i < 9; i++) bar(UNDER, [...f(i / 9, 0.06), 10.7], [...f(i / 9, 0.06), 22.7], 0.14);
    // The upper floor on the roof, with a white edge.
    const block = [[1087, 731.6], [1090, 740.4], [1095.8, 746.2], [1100.3, 746.2], [1103.4, 739], [1103, 731], [1098, 720], [1095, 719.6]]; walls(GLASS, block, 24.2, 26.6); solid(WHITE, block.map(([a, b]) => [mix(1096, a, 1.1), mix(731, b, 1.1)]), 26.6, 27.3, PALE); solid(BRICK, [[1100.4, 746.8], [1108.6, 746.6], [1108.8, 755.2], [1100.8, 755.6]], 21.4, 27.7, WHITE);
    for (let i = 0; i < 4; i++) face(DARK, [[1091.4 + i * 2.6, 733 , 27.42], [1093.4 + i * 2.6, 733, 27.42], [1093.4 + i * 2.6, 738.4, 27.42], [1091.4 + i * 2.6, 738.4, 27.42]], UP);
  }

  // ---------- The pavilion, from 1898 ----------
  {
    // `u` runs along it to the north-east, and `v` toward the pitch.
    const O = [1054.6, 713.4], U = [0.78, 0.6258], V = [-0.6258, 0.78], q = (u, v) => [O[0] + u * U[0] + v * V[0], O[1] + u * U[1] + v * V[1]], FRONT = [...V, 0], BACKWARD = V.map((k) => -k).concat(0);
    const box = (m, u0, u1, v0, v1, h0, h1, lid) => solid(m, [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)], h0, h1, lid), pane = (m, u0, u1, h0, h1, v, n) => face(m, [[...q(u0, v), h0], [...q(u1, v), h0], [...q(u1, v), h1], [...q(u0, v), h1]], n);
    const hip = (m, u0, u1, v0, v1, h0, h1, r0, r1, v) => { const a = [...q(u0, v0), h0], b = [...q(u1, v0), h0], d = [...q(u1, v1), h0], e = [...q(u0, v1), h0], x = [...q(r0, v), h1], y = [...q(r1, v), h1]; face(m, [a, b, y, x], [...BACKWARD.slice(0, 2), 1]); face(m, [d, e, x, y], [...V, 1]); face(m, [b, d, y], [...U, 1]); face(m, [e, a, x], [-U[0], -U[1], 1]); };
    /** A window with a pale surround. */
    const window = (u, h, w, high, v, n) => { const k = n === FRONT ? 1 : -1; pane(STONE, u - w / 2 - 0.25, u + w / 2 + 0.25, h - 0.25, h + high + 0.3, v + 0.05 * k, n); pane(GLASS, u - w / 2, u + w / 2, h, h + high, v + 0.11 * k, n); if (w > 1.2) pane(STONE, u - 0.07, u + 0.07, h, h + high, v + 0.16 * k, n); };
    const course = (u0, u1, h, v, n, t = 0.28) => pane(STONE, u0, u1, h, h + t, v + (n === FRONT ? 0.04 : -0.04), n);
    // The main block, its two towers and the lower ends beside them.
    box(BRICK, -11.4, 11.4, -9.6, 0.6, STREET - 1, 24.9); hip(TILE, -11.6, 11.6, -4.6, 4.2, 24.2, 28.4, -10.4, 10.4, 1.6); box(BRICK, -11.4, 11.4, -9.7, -4.6, 24.5, 25.6, SLATE);
    for (const k of [-1, 1]) {
      const [a, b] = [k * 11.4, k * 18.8].sort((x, y) => x - y), [e, f] = [k * 18.8, k * 25].sort((x, y) => x - y), mid = (a + b) / 2;
      box(BRICK, a, b, -7.2, 5.2, STREET - 1, 25); // Each tower ends in a gable with a pale edge toward the pitch.
      { const v0 = -2.6, v1 = 5.3, e0 = (v) => [...q(a - 0.4, v), 24.9], e1 = (v) => [...q(b + 0.4, v), 24.9], top = (v) => [...q(mid, v), 28.7]; face(TILE, [e0(v0), e0(v1), top(v1), top(v0)], [-U[0], -U[1], 1]); face(TILE, [e1(v0), e1(v1), top(v1), top(v0)], [...U, 1]); face(BRICK, [e0(v1 - 0.1), e1(v1 - 0.1), top(v1 - 0.1)], FRONT); face(BRICK, [e0(v0), e1(v0), top(v0)], BACKWARD); for (const x of [e0, e1]) bar(STONE, x(v1), top(v1), 0.3, 0.45); } hip(TILE, a - 0.2, b + 0.2, -7.4, -2.4, 25, 26.6, mid - 2, mid + 2, -4.6);
      box(BRICK, e, f, -6.4, 4.2, STREET - 1, k < 0 ? 23.4 : 21.6, STEP);
      // The lantern on each tower: a square shaft, a white open top and a small dome.
      const L = k * 12, D = 4; box(BRICK, L - 0.8, L + 0.8, D - 0.8, D + 0.8, 24, 28.8); box(STONE, L - 0.95, L + 0.95, D - 0.95, D + 0.95, 28.8, 29.1); for (const x of [-0.6, 0.6]) for (const y of [-0.6, 0.6]) bar(WHITE, [...q(L + x, D + y), 29.1], [...q(L + x, D + y), 30.6], 0.24); box(WHITE, L - 0.85, L + 0.85, D - 0.85, D + 0.85, 30.6, 30.85);
      const dome = (t) => Array.from({ length: 8 }, (_, i) => { const w = rad(i * 45); return [...q(L + 0.75 * cos(t) * cos(w), D + 0.75 * cos(t) * sin(w)), 30.85 + 0.85 * sin(t)]; }); for (let i = 0; i < 3; i++) { const x = dome(rad(i * 28)), y = dome(rad((i + 1) * 28)); for (let j = 0; j < 8; j++) { const z = (j + 1) % 8, w = rad(j * 45 + 22.5); face(WHITE, [x[j], x[z], y[z], y[j]], [cos(w) * U[0] + sin(w) * V[0], cos(w) * U[1] + sin(w) * V[1], 0.4]); } } bar(WHITE, [...q(L, D), 31.6], [...q(L, D), 32.8], 0.12);
      // A brick chimney on each outer corner.
      for (const D of [4.6, -6.6]) { box(BRICK, k * 18.2 - 0.5, k * 18.2 + 0.5, D - 0.5, D + 0.5, 24, 26.6); box(STONE, k * 18.2 - 0.62, k * 18.2 + 0.62, D - 0.62, D + 0.62, 26.6, 26.9); }
      // White bays with balconies toward the pitch.
      for (const [x, w, h1, v] of [[mid, 5.6, 22.9, 5.2], [k * 21.8, 5, k < 0 ? 22.9 : 20.4, 4.2]]) {
        box(WHITE, x - w / 2, x + w / 2, v, v + 1.5, 14.6, h1); for (let h = 15.2; h + 1.6 < h1; h += 2.55) { pane(GLASS, x - w / 2 + 0.3, x + w / 2 - 0.3, h, h + 1.5, v + 1.56, FRONT); for (const t of [0.25, 0.5, 0.75]) pane(WHITE, x - w / 2 + w * t - 0.07, x - w / 2 + w * t + 0.07, h, h + 1.5, v + 1.62, FRONT); }
        box(STEP, x - w / 2 - 0.4, x + w / 2 + 0.4, v, v + 2.3, 14.1, 14.5); pane(WHITE, x - w / 2 - 0.4, x + w / 2 + 0.4, 14.5, 15.3, v + 2.3, FRONT);
        for (const t of [-0.32, 0, 0.32]) { pane(STONE, x + t * w - 0.85, x + t * w + 0.85, 11, 13.6, v + 0.05, FRONT); pane(GLASS, x + t * w - 0.65, x + t * w + 0.65, 11.2, 13.3, v + 0.1, FRONT); }
      }
      window(mid - 1.4, 23.3, 1.3, 1.2, 5.2, FRONT); window(mid + 1.4, 23.3, 1.3, 1.2, 5.2, FRONT);
    }
    // The high balcony under the main roof, with its rows of seats and arched windows below.
    const rows = (u0, u1, v0, v1, h0, h1, n, m) => { for (let k = 0; k < n; k++) { const a = mix(v0, v1, k / n), b = mix(v0, v1, (k + 0.5) / n), z = mix(v0, v1, (k + 1) / n), y = mix(h0, h1, k / n), w = mix(h0, h1, (k + 1) / n), f = (v, h) => [[...q(u0, v), h], [...q(u1, v), h]], j = (x, y2, n2, mm) => face(mm, [x[0], x[1], y2[1], y2[0]], n2); j(f(a, y), f(b, y), UP, STEP); j(f(b, y), f(b - 0.05, w + 0.4), FRONT, m); j(f(b - 0.05, w + 0.4), f(z, w), [...BACKWARD.slice(0, 2), 1], m); } for (const [u, k] of [[u0, -1], [u1, 1]]) face(BRICK, [[...q(u, v0), h0 - 1], [...q(u, v1), h0 - 1], [...q(u, v1), h1 + 0.3], [...q(u, v0), h0 + 0.3]], [U[0] * k, U[1] * k, 0]); };
    rows(-11, 11, 9, 2, 17.2, 21.8, 10, PALE); pane(DARK, -11, 11, 21.6, 24.2, 1.6, FRONT); for (const u of [-7, -2.4, 2.4, 7]) bar(WHITE, [...q(u, 4), 20.4], [...q(u, 4), 24.3], 0.24);
    box(WHITE, -11.3, 11.3, 8.9, 9.3, 16.2, 18.1); box(STEP, -11.2, 11.2, 0.6, 9, 15.9, 16.3);
    pane(STONE, -11.3, 11.3, 11, 15.9, 5, FRONT); for (let i = 0; i < 7; i++) { const u = -9 + i * 3; pane(GLASS, u - 1.05, u + 1.05, 11.3, 14.3, 5.06, FRONT); face(GLASS, Array.from({ length: 7 }, (_, k) => { const w = rad(k * 30); return [...q(u + 1.05 * cos(w), 5.06), 14.3 + 0.9 * sin(w)]; }), FRONT); } for (const u of [-10.5, -3.6, 3.6, 10.5]) bar(WHITE, [...q(u, 8.4), 11], [...q(u, 8.4), 16], 0.3);
    // The clock in the roof, under a small white gable.
    face(WHITE, [[...q(-1.7, 4.3), 25.6], [...q(1.7, 4.3), 25.6], [...q(0, 4.3), 28]], FRONT); for (const k of [-1, 1]) face(TILE, [[...q(k * 1.7, 4.3), 25.6], [...q(0, 4.3), 28], [...q(0, 2), 28]], [U[0] * k, U[1] * k, 1]);
    { const v = 4.35, h = 25; box(WHITE, -1.5, 1.5, 2.4, v, 24.2, 25.4); const f = Array.from({ length: 16 }, (_, k) => { const w = rad(k * 22.5); return [...q(1.1 * cos(w), v + 0.05), h + 1.1 * sin(w)]; }); face(WHITE, f.map(([a, b, z]) => [a, b, z]), FRONT); const dial = (r, m, o) => face(m, Array.from({ length: 16 }, (_, k) => { const w = rad(k * 22.5); return [...q(r * cos(w), v + o), h + r * sin(w)]; }), FRONT); dial(0.85, DARK, 0.1); dial(0.72, WHITE, 0.15); bar(DARK, [...q(0, v + 0.2), h], [...q(0, v + 0.2), h + 0.6], 0.1); bar(DARK, [...q(0, v + 0.2), h], [...q(0.42, v + 0.2), h + 0.12], 0.1); }
    for (const [u, h] of [[-3.4, 33.4], [0, 35], [3.4, 33.4]]) tube(WHITE, [...q(u, 0.6), 27], [...q(u, 0.6), h], 0.09, 0.06, 6);
    // The long balcony in front, and the lower seats down to the boundary.
    rows(-25, 25, 14.4, 6.6, 8.9, 11, 8, PALE); box(WHITE, -25, 25, 14.3, 14.7, 8.1, 9.7); box(STEP, -25, 25, 3, 14.4, 8, 8.4); for (let u = -23; u <= 23; u += 5.75) bar(WHITE, [...q(u, 13.8), STREET - 0.6], [...q(u, 13.8), 8.2], 0.28);
    rows(-25, 25, 17.6, 9.6, FRONT_Z, 6.7, 9, PALE); box(WHITE, -25, 25, 17.6, 17.8, STREET, FRONT_Z + 0.8); pane(DARK, -25, 25, STREET, 8.2, 9.5, FRONT); for (let u = -20; u <= 20; u += 5) { const a = 0.55; face(UNDER, [[...q(u - a, 17.5), 5.3], [...q(u + a, 17.5), 5.3], [...q(u + a, 9.8), 7.2], [...q(u - a, 9.8), 7.2]], UP); }
    for (const u of [-18.6, -11.4, 0, 11.4, 18.6]) face(UNDER, [[...q(u - 0.55, 14.2), 9.5], [...q(u + 0.55, 14.2), 9.5], [...q(u + 0.55, 6.8), 11.5], [...q(u - 0.55, 6.8), 11.5]], UP);
    // The sight screen here has two parts, off the middle: one on the edge of the balcony and one above its seats.
    box(DARK, -15.1, -2.5, 14.8, 15, 7.9, 11); box(DARK, -10.4, -3.9, 9.6, 9.8, 11.8, 15.4);

    // The street side: brick with pale bands, square towers and a porch on columns.
    const B = -9.6, S = BACKWARD;
    for (const k of [-1, 1]) {
      const [a, b] = [k * 5.7, k * 8.9].sort((x, y) => x - y), [e, f] = [k * 8.9, k * 13.4].sort((x, y) => x - y), [w0, w1] = [k * 13.4, k * 18.8].sort((x, y) => x - y);
      box(BRICK, a, b, B - 1.5, B, STREET - 1, 26.4, STONE); box(BRICK, e, f, B - 1, B, STREET - 1, 25.4, STONE); box(BRICK, w0, w1, B - 1, -7, STREET - 1, 17.4);
      for (const h of [12.4, 16, 21.8, 25.6]) course(a, b, h, B - 1.5, S); for (const h of [9.4, 12.4, 16, 21.8]) course(e, f, h, B - 1, S); for (const h of [9.4, 14.6]) course(w0, w1, h, B - 1, S);
      face(TILE, [[...q(w0 - 0.2, B - 1.4), 17], [...q(w1 + 0.2, B - 1.4), 17], [...q(w1 + 0.2, -7.2), 19.2], [...q(w0 - 0.2, -7.2), 19.2]], [...S.slice(0, 2), 1]);
      const m = (e + f) / 2, w = (w0 + w1) / 2; for (const h of [6, 10, 12.9, 17.2, 23.2]) window(m, h, h === 6 ? 2 : 2.4, h === 6 ? 2.1 : 1.1, B - 1, S); for (const x of [-1.3, 1.3]) for (const h of [6.2, 11.6]) window(w + x, h, 0.9, 1.6, B - 1, S); for (const h of [20.4, 23]) window(w, h, 1.1, 1.3, -7.2, S);
      pane(STONE, (a + b) / 2 - 1.05, (a + b) / 2 + 1.05, 7, 12, B - 1.55, S); pane(BRICK, (a + b) / 2 - 0.85, (a + b) / 2 + 0.85, 7, 11.8, B - 1.6, S);
      // The end walls.
      const E = k * 18.84; for (const h of [21.8]) face(STONE, [[...q(E, -7.2), h], [...q(E, 5.2), h], [...q(E, 5.2), h + 0.3], [...q(E, -7.2), h + 0.3]], [U[0] * k, U[1] * k, 0]);
    }
    for (const u of [-3.9, -1.3, 1.3, 3.9]) window(u, 22.4, 1.2, 1.4, B, S); course(-5.7, 5.7, 24.5, B, S); face(TILE, [[...q(-6, B - 1.4), 19.9], [...q(6, B - 1.4), 19.9], [...q(6, B), 21.7], [...q(-6, B), 21.7]], [...S.slice(0, 2), 1]); pane(STONE, -5.2, 5.2, 18.3, 19.9, B - 0.9, S); for (let i = 0; i < 9; i++) { const u = -4.5 + i * 1.125; pane(GLASS, u - 0.42, u + 0.42, 18.5, 19.6, B - 1, S); } box(BRICK, -5.7, 5.7, B - 0.85, B, 14, 18.3);
    box(BRICK, -5.6, 5.6, B - 1, B, STREET - 1, 14); for (const u of [-3.6, 0, 3.6]) { window(u, 9.6, 1.4, 1.6, B - 1, S); window(u, 12.1, 1.4, 1.4, B - 1, S); }
    box(STEP, -5.9, 5.9, B - 4.2, B - 1, STREET - 0.6, 9.2); box(STONE, -5.9, 5.9, B - 4.3, B - 0.9, 14.3, 16.9, STEP); box(STONE, -6.1, 6.1, B - 4.5, B - 0.8, 15.3, 15.6); for (const u of [-5.3, -1.8, 1.8, 5.3]) { tube(STONE, [...q(u, B - 3.8), 9.2], [...q(u, B - 3.8), 14.3], 0.36, 0.3, 10); box(STONE, u - 0.5, u + 0.5, B - 4.3, B - 3.3, 14, 14.35); if (abs(u) < 3) { tube(STONE, [...q(u, B - 3.9), 16.9], [...q(u, B - 3.9), 17.7], 0.3, 0.42, 8); tube(STONE, [...q(u, B - 3.9), 17.7], [...q(u, B - 3.9), 18.6], 0.42, 0.08, 8); } }
    pane(STONE, -1.7, 1.7, 5, 8, B - 4.25, S); pane(DARK, -1.2, 1.2, 5, 7.6, B - 4.32, S);
    // Two flights of steps up to the porch.
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const u = k * (12.6 - i * 0.78), [a, b] = [u, u - k * 0.8].sort((x, y) => x - y); box(BRICK, a, b, B - 4, B - 1.5, STREET - 0.6, 4.9 + i * 0.48, STONE); }
  }

  // ---------- The curved building on the south side ----------
  {
    const f = [[954.6, 700.2], [985.6, 689.8], [1020, 692.2], [1030.6, 699.8], [1034.8, 703.7]], b = [[951.8, 690.4], [972.6, 681.6], [984, 678.4], [998.6, 675.6], [1021, 675.4], [1035, 676.4], [1047, 688], [1049.4, 698.4]], N = f.length;
    const S = [0, -1, 0], side = (a, z) => { const l = hypot(z[0] - a[0], z[1] - a[1]); return [-(z[1] - a[1]) / l, (z[0] - a[0]) / l, 0]; }, EAVE = 21.6, RIDGE = 24, OUTER = 17.4;
    const plan = [...f, ...[...b].reverse()], shift = (a, z, o, t) => { const n = side(a, z), q = at2(a, z, t); return [q[0] + n[0] * o, q[1] + n[1] * o]; };
    // Brick outside with a pale ground floor, and gables where stairs stand.
    walls((i) => (i < N - 1 ? null : i === plan.length - 1 ? WHITE : BRICK), plan, STREET - 1, OUTER); face(WHITE, [[...f[0], OUTER], [...b[0], OUTER], [...b[0], OUTER + 0.6], [...at2(f[0], b[0], 0.55), RIDGE], [...f[0], EAVE]], [-1, 0, 0]);
    const back2 = [...b], wallOn = (i, t, o) => { const a = back2[i], z = back2[i + 1], n = side(a, z), q = at2(a, z, t); return [q[0] - n[0] * o, q[1] - n[1] * o]; };
    for (let i = 0; i + 1 < b.length; i++) { const l = hypot(b[i + 1][0] - b[i][0], b[i + 1][1] - b[i][1]), n = side(b[i], b[i + 1]).map((k) => -k), many = max(1, floor(l / 4.6)); const strip = (m, h0, h1, o, t0 = 0, t1 = 1) => face(m, [[...wallOn(i, t0, o), h0], [...wallOn(i, t1, o), h0], [...wallOn(i, t1, o), h1], [...wallOn(i, t0, o), h1]], n); strip(STONE, 7, 7.3, 0.06); strip(STONE, 16.9, 17.5, 0.1); strip(STONE, 11.8, 12, 0.05); for (let k = 0; k < many; k++) { const c0 = (k + 0.5) / many, w = 0.75 / l; strip(DARK, 4.4, 6.5, 0.12, c0 - 1.5 * w, c0 + 1.5 * w); for (const h of [9, 13.2]) { strip(WHITE, h - 0.15, h + 2.55, 0.06, c0 - 1.2 * w, c0 + 1.2 * w); strip(GLASS, h, h + 2.4, 0.12, c0 - w, c0 + w); strip(WHITE, h, h + 2.4, 0.16, c0 - 0.06 * w, c0 + 0.06 * w); } } }
    // The roof: slates up to a ridge, seen from the pitch as one long slope.
    const crest = [at2(f[0], b[0], 0.55), [982.6, 683.8], [999.6, 683], [1024, 683.6], [1038.6, 692], [1043.6, 700.4]], nearest = (q, l) => l.reduce((m, z) => (hypot(z[0] - q[0], z[1] - q[1]) < hypot(m[0] - q[0], m[1] - q[1]) ? z : m));
    const drape = (one, h0, two, h1, m, n) => { let i = 0, j = 0; while (i + 1 < one.length || j + 1 < two.length) { const go = j + 1 >= two.length || (i + 1 < one.length && hypot(one[i + 1][0] - two[j][0], one[i + 1][1] - two[j][1]) <= hypot(two[j + 1][0] - one[i][0], two[j + 1][1] - one[i][1])); if (go) { face(m, [[...one[i], h0], [...one[i + 1], h0], [...two[j], h1]], n); i++; } else { face(m, [[...one[i], h0], [...two[j + 1], h1], [...two[j], h1]], n); j++; } } };
    drape(f, EAVE, crest, RIDGE, SLATE, UP); // Its lower edge hangs over the brick, on pale brackets.
    const eaves = b.map((q, i) => { const n = side(b[max(0, i - 1)], b[min(b.length - 1, i + 1)]); return [q[0] - n[0] * 1.1, q[1] - n[1] * 1.1]; }); drape(crest, RIDGE, eaves, OUTER + 0.2, SLATE, UP); drape(b, OUTER + 0.1, eaves, OUTER + 0.1, STONE, DOWN); eaves.slice(1).forEach((q, i) => face(STONE, [[...eaves[i], OUTER - 0.05], [...q, OUTER - 0.05], [...q, OUTER + 0.25], [...eaves[i], OUTER + 0.25]], side(eaves[i], q).map((k) => -k)));
    for (let i = 0; i + 1 < b.length; i++) for (const t of [0.12, 0.5, 0.88]) bar(STONE, [...wallOn(i, t, 0.05), OUTER - 1.9], [...wallOn(i, t, 1), OUTER - 0.1], 0.25);
    // Two square stair towers and a wider one stand in the wall, with a pale edge under a sloping top.
    for (const [i, t, w, h] of [[1, 0.55, 1.7, 22], [3, 0.12, 1.7, 22], [4, 0.6, 2, 21.6]]) {
      const l = hypot(b[i + 1][0] - b[i][0], b[i + 1][1] - b[i][1]), spot = (k, o) => wallOn(i, t + (k * w) / l, o), o = [spot(-1, 0.5), spot(1, 0.5), spot(1, -3.6), spot(-1, -3.6)], n = side(b[i], b[i + 1]).map((k) => -k), z = [h, h, h - 1.3, h - 1.3];
      walls(BRICK, o, STREET - 1, h - 1.3); face(STONE, [[...o[0], h - 0.6], [...o[1], h - 0.6], [...o[1], h], [...o[0], h]], n); face(BRICK, [[...o[0], h - 1.3], [...o[1], h - 1.3], [...o[1], h - 0.6], [...o[0], h - 0.6]], n);
      for (const [x, y, k] of [[0, 3, -1], [1, 2, 1]]) face(BRICK, [[...o[x], h - 1.3], [...o[y], h - 1.3], [...o[x], h]], [-n[1] * k, n[0] * k, 0]); face(SLATE, o.map((q, k) => [...q, z[k]]), UP);
    }
    // Toward the pitch: two floors of boxes with balconies over a long glass front.
    for (let i = 0; i + 1 < N; i++) {
      const a = f[i], z = f[i + 1], n = side(a, z), l = hypot(z[0] - a[0], z[1] - a[1]), strip = (m, h0, h1, o, t0 = 0, t1 = 1) => face(m, [[...shift(a, z, o, t0), h0], [...shift(a, z, o, t1), h0], [...shift(a, z, o, t1), h1], [...shift(a, z, o, t0), h1]], n), shelf = (m, h, o, n2) => face(m, [[...a, h], [...z, h], [...shift(a, z, o, 1), h], [...shift(a, z, o, 0), h]], n2);
      strip(WHITE, STREET, 12.2, 0); strip(GLASS, 12.2, 21.2, 0); strip(WHITE, 21, EAVE + 0.1, 0.5); shelf(WHITE, 21, 0.5, DOWN);
      // The lowest floor is a glass room that stands forward, with a white edge.
      if (i) { strip(GLASS, 11, 14.2, 2.4); strip(WHITE, 14.2, 14.7, 2.4); shelf(STEP, 14.7, 2.4, UP); for (let k = 0; k <= round(l / 2.4); k++) { const t = min(1, k / round(l / 2.4)); bar(WHITE, [...shift(a, z, 2.44, t), 11], [...shift(a, z, 2.44, t), 14.2], 0.12); } }
      for (const h of [15, 18]) { strip(WHITE, h, h + 0.35, 1.6); shelf(STEP, h + 0.35, 1.6, UP); shelf(WHITE, h, 1.6, DOWN); strip(UNDER, h + 0.95, h + 1.35, 1.6); }
      const many = max(2, round(l / 3.6)); for (let k = 0; k <= many; k++) { const w = 0.16 / l, t = min(1 - w, max(w, k / many)); strip(WHITE, 12.2, 21, 0.1, t - w, t + w); if (k < many) for (const h of [15.35, 18.35]) { const q = shift(a, z, 0, t), r = shift(a, z, 1.5, t); face(WHITE, [[...q, h], [...r, h], [...r, h + 1.3], [...q, h + 2.2]], [-n[1], n[0], 0]); } }
    }
    // A plain flank between its two halves.
    { const n = side(f[0], f[1]), q = shift(f[0], f[1], 0, 0.93), r = shift(f[1], f[2], 0, 0.05); solid(STONE, [q, r, [r[0] + n[0] * 2.2, r[1] + n[1] * 2.2], [q[0] + n[0] * 2.2, q[1] + n[1] * 2.2]], 10.6, 21.4); }
    // The scoreboard at the west end.
    { const q = (t, o) => shift(f[0], f[1], o, t); solid(DARK, [q(-0.01, 0.1), q(0.2, 0.1), q(0.2, 1.9), q(-0.01, 1.9)], 11.6, 21.8); const o = 1.98; for (let i = 0; i < 6; i++) { const h = 13 + i * 1.3, w = i % 2 ? 0.05 : 0.07; for (const t of [0.03, 0.12]) face(LIGHT, [[...q(t, o), h], [...q(t + w * 0.8, o), h], [...q(t + w * 0.8, o), h + 0.28], [...q(t, o), h + 0.28]], side(f[0], f[1])); } }
    // Seats in front, on a deck about 3 m over the grass.
    const lower = [[960.6, 701.4, 6.2], [967.4, 700.4, 6.3], [977, 699.4, 6.4], [988, 700.4, 6.6], [999.6, 701.4, 6.7], [1010.6, 703.2, 6.6], [1018.6, 706.6, 5.4], [1026.4, 709, 5]], tops = [[955.8, 700.4], [966, 696.4], [976, 693.2], [986, 690.4], [1000, 691.4], [1012, 692.2], [1020.6, 693.2], [1030, 700.2]], ROWS3 = 14, Y = 12;
    for (let i = 0; i + 1 < lower.length; i++) {
      const [a, z] = [lower[i], lower[i + 1]], [d, e] = [tops[i], tops[i + 1]], n = side(a, z), r = (u, t) => { const q = at2(u ? z : a, u ? e : d, t); return [...q, mix(u ? z[2] : a[2], Y, t)]; }, lift = (q, k) => [q[0], q[1], q[2] + k];
      for (let k = 0; k < ROWS3; k++) { const t0 = k / ROWS3, t1 = (k + 0.5) / ROWS3, t2 = (k + 1) / ROWS3, L = (t, h) => [[...r(0, t).slice(0, 2), r(0, h)[2]], [...r(1, t).slice(0, 2), r(1, h)[2]]]; const A = L(t0, t0), B = L(t1, t0), C = L(t1, t2).map((q) => lift(q, 0.38)), D = L(t2, t2), put = (m, x, y, w) => { face(m, [x[0], x[1], y[1]], w); face(m, [x[0], y[1], y[0]], w); }; put(STEP, A, B, UP); put(PALE, B, C, n); put(PALE, C, D, [-n[0], -n[1], 1]); }
      if (i % 2) { const w = 0.09, q = (u, t) => { const x = at2(a, z, u), y = at2(d, e, u); return [...at2(x, y, t), mix(a[2], Y, t) + 0.5]; }; face(STEP, [q(0, 0), q(w, 0), q(w, 1), q(0, 1)], UP); }
      face(i < 3 ? DARK : WHITE, [[...a.slice(0, 2), STREET - 0.6], [...z.slice(0, 2), STREET - 0.6], [z[0], z[1], z[2] + 0.8], [a[0], a[1], a[2] + 0.8]], n);
    }
    for (const [i, w] of [[0, [-1, 0.2, 0]], [lower.length - 1, [1, 0, 0]]]) { const a = lower[i], d = tops[i]; face(WHITE, [[a[0], a[1], STREET - 0.5], [...d, STREET - 0.5], [...d, Y + 0.8], [a[0], a[1], a[2] + 0.8]], w); }
    // The team dugouts by the boundary.
    for (const [x, y, w] of [[985, 703.4, 5], [1004, 704.2, 5]]) { const plan = [[x - w, y - 1], [x + w, y - 0.6], [x + w, y + 1.6], [x - w, y + 1.2]]; solid(DARK, plan, TURF, TURF + 2.1); solid(WHITE, plan.map(([a, b]) => [x + (a - x) * 1.05, y + (b - y) * 1.3]), TURF + 2.1, TURF + 2.35); }
  }

  // ---------- The brick wall around the ground ----------
  {
    const W = [[952.5, 688.6], [943.1, 692.6], [918.6, 708.7], [901.4, 722.2], [884.5, 740.1], [864.6, 767.9], [854.1, 802.7], [851.2, 820.7], [852.3, 825.2], [859.5, 840.6], [875.1, 863.1], [884.7, 867.7], [913.1, 877.4], [941.6, 879.9], [960.3, 877.6], [967.9, 876.7], on(rear(97) + 1.5, 97, 0).slice(0, 2)];
    const E = [on(rear(19) + 1.5, 19, 0).slice(0, 2), [1095.7, 794.7], [1105.1, 780], [1109.4, 771.6], [1115.8, 753.1], [1116.9, 741.4], [1114.7, 722.2], [1110.5, 714.2], [1100.9, 700.4]], run = (list, skip = () => false) => list.slice(1).forEach((b, i) => { const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * 0.22, ((b[0] - a[0]) / l) * 0.22]; if (skip(i)) return; const plan = [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]; solid(BRICK, plan, STREET - 1.2, 7.1); solid(STONE, plan.map(([x, y]) => [mix((a[0] + b[0]) / 2, x, 1), mix((a[1] + b[1]) / 2, y, 1)]), 7.1, 7.3); });
    run(W); run(E);
    // The main gates in front of the pavilion: brick piers with stone urns, and railings.
    const G = [[1100.9, 700.4], [1097.1, 694.9], [1089.9, 689.1], [1085.1, 685.3], [1080.4, 681.3], [1073.5, 679.2], [1044.7, 673.3]];
    const rails = (list) => list.slice(1).forEach((b, i) => { const a = list[i], l = hypot(b[0] - a[0], b[1] - a[1]), many = round(l / 0.55); for (let k = 0; k < many; k++) { const q = at2(a, b, k / many); bar(DARK, [...q, STREET - 0.6], [...q, 6.9], 0.07); } for (const h of [4.5, 6.6]) bar(DARK, [...a, h], [...b, h], 0.09); for (let k = 0; k <= round(l / 2.7); k++) { const q = at2(a, b, k / round(l / 2.7)); bar(DARK, [...q, STREET - 0.5], [...q, 7.2], 0.15); } });
    // West of the gates the railings stop for 14 m of brick wall, then go on behind the south stand.
    const X = [1030.7, 672.2]; rails(G); run([X, [1044.7, 673.3]]); rails([[952.5, 688.6], [971.9, 681], [983.8, 676.6], [1002.7, 672.5], [1018.9, 671.2], X]);
    for (const q of [[1089.9, 689.1], [1085.1, 685.3], [1100.9, 700.4], [1073.5, 679.2]]) { const plan = [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]].map(([x, y]) => [q[0] + x, q[1] + y]); solid(BRICK, plan, STREET - 1, 7.7, STONE); tube(STONE, [...q, 7.7], [...q, 8.5], 0.3, 0.45, 8); tube(STONE, [...q, 8.5], [...q, 9.4], 0.45, 0.08, 8); }
    bar(DARK, [1089.9, 689.1, 7.6], [1087.5, 687.2, 8.6], 0.12); bar(DARK, [1087.5, 687.2, 8.6], [1085.1, 685.3, 7.6], 0.12);
  }

  // ---------- Four floodlights: rows of lamps in the shape of three feathers ----------
  // The photo of July 2026 gives where they stand and tips 42 to 46 m over the street.
  for (const [e, n] of [[963.5, 875.4], [1104.4, 758.6], [951.4, 692.6], [881.8, 757.2]]) {
    const to = [MID[0] - e, MID[1] - n], l = hypot(...to), f = to.map((v) => v / l), a = [-f[1], f[0]], TOP = STREET + 43.6, HEAD = TOP - 12.4, foot = [e, n, STREET - 1], neck = [e, n, HEAD], tip = (t) => [e + f[0] * 2.3 * t, n + f[1] * 2.3 * t, mix(HEAD, TOP, t)];
    tube(UNDER, foot, [e, n, 18], 0.75, 0.6, 12); tube(UNDER, [e, n, 18], neck, 0.6, 0.45, 12); tube(UNDER, neck, tip(1), 0.42, 0.22, 8); tube(UNDER, tip(1), [...tip(1).slice(0, 2), STREET + 45.7], 0.06, 0.03, 5);
    // Each row has [how far up, from, to] across the middle, in meters.
    const rows = [[0.04, 1.1, 2.9], [0.1, 0.9, 2.3], [0.17, 0.5, 2.5], [0.24, 0.5, 2.7], [0.31, 0.5, 2.6], [0.38, 0.5, 2.6], [0.45, 0.5, 2.9], [0.52, 0.5, 3.5], [0.59, 0.5, 4.1], [0.66, 0.5, 4.5], [0.72, 1.7, 4.2], [0.78, 0.4, 1.7], [0.85, 0.4, 1.9], [0.92, 0.4, 1.7], [0.98, 0.3, 1.2]];
    for (const [t, x0, x1] of rows) { const m = tip(t); bar(UNDER, [m[0] - a[0] * x1, m[1] - a[1] * x1, m[2] - 0.2], [m[0] + a[0] * x1, m[1] + a[1] * x1, m[2] - 0.2], 0.1); for (const k of [-1, 1]) { const n2 = max(1, round((x1 - x0) / 0.62)); for (let i = 0; i < n2; i++) { const x = k * (x0 + ((i + 0.5) * (x1 - x0)) / n2), q = (w, o, h) => [m[0] + a[0] * (x + w) + f[0] * o, m[1] + a[1] * (x + w) + f[1] * o, m[2] + h]; face(LIGHT, [q(-0.24, 0.62, -0.22), q(0.24, 0.62, -0.22), q(0.24, 0.5, 0.12), q(-0.24, 0.5, 0.12)], [...f, -0.4]); face(UNDER, [q(-0.24, 0, 0.12), q(0.24, 0, 0.12), q(0.24, 0.62, 0.12), q(-0.24, 0.62, 0.12)], UP); face(UNDER, [q(-0.24, 0, 0.12), q(0.24, 0, 0.12), q(0.24, 0.62, -0.22), q(-0.24, 0.62, -0.22)], DOWN); } } }
  }
  return g;
}

if (process.argv[2] === "--save") writeFileSync(process.argv[3], glb(oval()));
else if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), "oval-")), file = join(dir, "oval.glb");
  writeFileSync(file, glb(oval()));
  await addLandmark(process.argv[2], file, {
    building: "w23940674", id: "the-oval", name: "The Oval", by: "jasoncartwright", at: AT, replaces: ["w119723635", "w119723636", "w185752884"],
    source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme",
    notes: "Drawn in site/scripts/art/oval.mjs. Roof, stands, pavilion and terraces measured from the Environment Agency's 1 m laser scan of 12 December 2020. Pitch and boundary wall from OpenStreetMap. Floodlights placed from the scan and an open aerial photo of July 2026. Fronts, rows and colors read from open photos, and parts under about 1 m are estimated. Names and ads are left out.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
