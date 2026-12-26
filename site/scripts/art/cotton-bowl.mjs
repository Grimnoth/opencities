// The Cotton Bowl in Dallas as it has looked since its west side was rebuilt in 2025, with the field painted for the Texas and Oklahoma game of October 2026.
// The bowl, press box, lights and scoreboard are measured from the 2018 USGS laser scan (3D Elevation Program). The new west front is measured from the builder's photo of the
// finished stadium, whose camera was found from corners that the scan knows, to within about half a meter. Colors come from photos taken since September 2025.
// The east side's outside, the insides and small parts are estimated. Ads, sponsors' boards and the conference's logo are left out.
// Run with: node site/scripts/art/cotton-bowl.mjs places/us/dallas
// Or save it as a file: node site/scripts/art/cotton-bowl.mjs --save out.glb
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, abs, min, max, floor } = Math, rad = (d) => (d * PI) / 180;
/** The middle of the pitch on the map. `u` runs along the field toward the southeast end, `v` toward the northeast stand, and `h` is meters above the sea. */
const AT = [32.779617, -96.759591], TURN = rad(-45.4), GRASS = 133.02;
/** Meters from the middle, every 5 degrees from the end of the field (0) to its side (90): the wall by the field, the front of the upper deck and its back. The four quarters are alike. */
const FIELD = [76, 76, 75.3, 75, 71.8, 69, 68.5], FRONT = [105.2, 105, 104.2, 102.5, 100.5, 97.7, 95, 91, 87, 83, 78.7, 75.4, 73, 70.6, 68.4, 67.4, 66.7, 66, 65.3], BACK = [132, 131.8, 131, 129.5, 128, 125.7, 123, 119.7, 115.7, 110.6, 106.2, 102.4, 99.2, 96.8, 95, 93.9, 93.2, 92.7, 92.5];

const CREAM = "paint #d3c3ab", SHADE = "paint #b9a88f", AISLE = "concrete #9d978e", PLAIN = "concrete #b9b2a6", DECK = "concrete #a7a39b", DARK = "metal #34373a", STEEL = "metal #55585a", GLASS = "glass #4d5a62", RAIL = "metal #8a8d8c", GLOW = "lamp #cbb288", LIGHT = "lamp #f4efe0", BLUE = "paint #3f5fa6", WHITE = "plain #f1efe8", TURF = ["plain #4f7d35", "plain #578639"], CRIMSON = "plain #841c2b", ORANGE = "plain #b85a1e", YELLOW = "paint #e6d534", GREEN = "lamp #3fd454";

/** Letters as strokes in a box one unit high. Each has its width and lines of [across, up] corners. */
const LETTERS = {
  A: [0.86, [[0.08, 0], [0.43, 1], [0.78, 0]], [[0.2, 0.33], [0.66, 0.33]]], B: [0.7, [[0, 0], [0, 1], [0.5, 1], [0.62, 0.88], [0.62, 0.65], [0.5, 0.53], [0, 0.53]], [[0.5, 0.53], [0.68, 0.4], [0.68, 0.13], [0.55, 0], [0, 0]]],
  C: [0.8, [[0.76, 0.8], [0.58, 0.97], [0.36, 1], [0.12, 0.85], [0, 0.6], [0, 0.4], [0.12, 0.15], [0.36, 0], [0.58, 0.03], [0.76, 0.2]]], E: [0.62, [[0.6, 1], [0, 1], [0, 0], [0.6, 0]], [[0, 0.5], [0.5, 0.5]]],
  H: [0.75, [[0, 0], [0, 1]], [[0.75, 0], [0.75, 1]], [[0, 0.5], [0.75, 0.5]]], K: [0.72, [[0, 0], [0, 1]], [[0.68, 1], [0.05, 0.45]], [[0.25, 0.62], [0.72, 0]]], L: [0.58, [[0, 1], [0, 0], [0.56, 0]]], M: [0.9, [[0, 0], [0, 1], [0.45, 0.35], [0.9, 1], [0.9, 0]]], N: [0.75, [[0, 0], [0, 1], [0.75, 0], [0.75, 1]]],
  O: [0.8, [[0.27, 0], [0, 0.27], [0, 0.73], [0.27, 1], [0.53, 1], [0.8, 0.73], [0.8, 0.27], [0.53, 0], [0.27, 0]]], S: [0.66, [[0.66, 0.78], [0.5, 1], [0.16, 1], [0, 0.82], [0, 0.66], [0.16, 0.52], [0.5, 0.48], [0.66, 0.34], [0.66, 0.18], [0.5, 0], [0.16, 0], [0, 0.22]]],
  T: [0.72, [[0, 1], [0.72, 1]], [[0.36, 1], [0.36, 0]]], W: [1.1, [[0, 1], [0.28, 0], [0.55, 0.9], [0.82, 0], [1.1, 1]]], X: [0.74, [[0, 0], [0.74, 1]], [[0, 1], [0.74, 0]]], " ": [0.35],
  0: [0.6, [[0.18, 0], [0, 0.18], [0, 0.82], [0.18, 1], [0.42, 1], [0.6, 0.82], [0.6, 0.18], [0.42, 0], [0.18, 0]]], 1: [0.4, [[0.05, 0.8], [0.2, 1], [0.2, 0]]], 2: [0.6, [[0, 0.8], [0.15, 1], [0.45, 1], [0.6, 0.82], [0.6, 0.6], [0, 0], [0.6, 0]]], 3: [0.6, [[0, 0.85], [0.15, 1], [0.45, 1], [0.6, 0.85], [0.6, 0.65], [0.42, 0.52], [0.6, 0.38], [0.6, 0.15], [0.45, 0], [0.15, 0], [0, 0.15]]], 4: [0.62, [[0.45, 0], [0.45, 1], [0, 0.3], [0.62, 0.3]]], 5: [0.6, [[0.58, 1], [0, 1], [0, 0.56], [0.42, 0.6], [0.6, 0.45], [0.6, 0.15], [0.45, 0], [0.12, 0], [0, 0.13]]],
};
/** The feet that make a letter look like a varsity one. */
const FEET = { K: [[0, 0], [0, 1], [0.68, 1], [0.72, 0]], L: [[0, 1]], H: [[0, 0], [0, 1], [0.75, 0], [0.75, 1]], M: [[0, 0], [0, 1], [0.9, 1], [0.9, 0]], A: [[0.08, 0], [0.78, 0]], T: [[0.36, 0]], X: [[0, 0], [0.74, 1], [0, 1], [0.74, 0]] };

export function cottonBowl(zero) {
  const g = shape(), c = cos(TURN), s = sin(TURN), p = (u, v, h) => [0.5 + u * c - v * s, h - zero, -(-0.5 + u * s + v * c)];
  /** A flat piece turned to face [u, v, up]. */
  const face = (m, pts, n) => {
    const [a, b, d] = pts, x = b.map((q, i) => q - a[i]), y = d.map((q, i) => q - a[i]), k = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2], q = (k < 0 ? [...pts].reverse() : pts).map((o) => p(...o));
    for (let i = 1; i + 1 < q.length; i++) g.tri(m, q[0], q[i], q[i + 1]);
  };
  const UP = [0, 0, 1], DOWN = [0, 0, -1], bar = (m, a, b, w, h = w) => g.bar(m, p(...a), p(...b), w, h);
  const flat = (m, u0, u1, v0, v1, h) => face(m, [[u0, v0, h], [u1, v0, h], [u1, v1, h], [u0, v1, h]], UP);
  /** An upright solid over a plan of [u, v] corners without dents. */
  const solid = (m, plan, h0, h1, lid = m) => {
    const mid = [0, 1].map((k) => plan.reduce((t, q) => t + q[k] / plan.length, 0));
    plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length], o = [(a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1]], n = [b[1] - a[1], a[0] - b[0]], w = n[0] * o[0] + n[1] * o[1] < 0 ? -1 : 1; face(m, [[...a, h0], [...b, h0], [...b, h1], [...a, h1]], [n[0] * w, n[1] * w, 0]); });
    face(lid, plan.map((q) => [...q, h1]), UP); face(m, plan.map((q) => [...q, h0]), DOWN);
  };
  const box = (m, u0, u1, v0, v1, h0, h1, lid) => solid(m, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], h0, h1, lid);
  /** Words on a plane. `at(x, y)` turns meters along and up the line into a point. */
  const write = (m, text, high, pen, at, n, { feet = false, gap = 0.24, wide = 1 } = {}) => {
    let x = 0; const parts = [];
    for (const l of text) { parts.push([l, x]); x += (LETTERS[l][0] * wide + gap) * high; }
    const all = x - gap * high, line = (a, b, more) => { const d = [b[0] - a[0], b[1] - a[1]], len = hypot(...d) || 1, [e, f] = d.map((q) => q / len), k = pen / 2, o = more * k; face(m, [[a[0] - e * o + f * k, a[1] - f * o - e * k], [b[0] + e * o + f * k, b[1] + f * o - e * k], [b[0] + e * o - f * k, b[1] + f * o + e * k], [a[0] - e * o - f * k, a[1] - f * o + e * k]].map((q) => at(...q)), n); };
    for (const [l, from] of parts) {
      const spot = ([a, b]) => [from - all / 2 + a * wide * high, b * (high - pen) + pen / 2 - high / 2];
      for (const lines of LETTERS[l].slice(1)) for (let i = 0; i + 1 < lines.length; i++) line(spot(lines[i]), spot(lines[i + 1]), 0.45);
      if (feet) for (const q of FEET[l] ?? []) { const [a, b] = spot(q); line([a - pen * 0.85, b], [a + pen * 0.85, b], 0); }
    }
  };

  // ---------- The bowl ----------
  const N = 144, STEP = 360 / N, fold = (d) => { const a = ((d % 360) + 360) % 360, b = a > 180 ? 360 - a : a; return b > 90 ? 180 - b : b; };
  const read = (l, d) => { const t = fold(d) / 5, i = min(l.length - 2, floor(t)); return mix(l[i], l[i + 1], t - i); };
  const rField = (d) => (fold(d) > 31 ? 38.4 / sin(rad(fold(d))) : read(FIELD, d) + max(0, fold(d) - 30) * 4), rFront = (d) => read(FRONT, d), rBack = (d) => read(BACK, d), on = (r, d, h) => [r * cos(rad(d)), r * sin(rad(d)), h];
  const out = (d, up = 0) => [cos(rad(d)), sin(rad(d)), up], back = (d, up = 0) => [-cos(rad(d)), -sin(rad(d)), up];
  const ring = (m, r0, h0, r1, h1, way, d) => { const e = d + STEP; face(typeof m === "function" ? m(d + STEP / 2) : m, [on(r0(d), d, h0), on(r0(e), e, h0), on(r1(e), e, h1), on(r1(d), d, h1)], way(d + STEP / 2)); };
  const all = Array.from({ length: N }, (_, i) => i * STEP), plus = (f, k) => (d) => f(d) + k, up = () => UP, down = () => DOWN, side = (d) => fold(d) > 54;
  const atEnd = (d) => abs(((d + 180) % 360) - 180) < 3.6, press = (d) => abs(d - 270) < 18.2;
  const LOW = 134.4, LAP = 142.8, HIGH = 150.7, TOP = 161.9, ROWS = 26;
  const tier = (from, to, h0, h1, tread, riser, skip) => {
    for (let k = 0; k < ROWS; k++) { const r = (t) => (d) => mix(from(d), to(d), t / ROWS), y = mix(h0, h1, k / ROWS), z = mix(h0, h1, (k + 1) / ROWS); for (const d of all) { if (skip(d + STEP / 2, k)) continue; ring(tread, r(k), y, r(k + 0.62), y, up, d); ring(riser, r(k + 0.62), y, r(k + 0.62), z, back, d); ring(riser, r(k + 0.62), z, r(k + 1), z, up, d); } }
  };
  tier(rField, plus(rFront, 2), LOW, LAP + 0.4, "metal #aeb3b5", "concrete #8f8d88", (d, k) => atEnd(d) && k < 21);
  tier(rFront, rBack, HIGH, TOP, (d) => (side(d) ? "metal #ab9f97" : "metal #bcc1c3"), (d) => (side(d) ? "concrete #8c8079" : "concrete #9a9c9b"), (d, k) => press(d) && k > 14);
  // Aisles, a little above the rows, and the doorways that people come out of.
  const slope = (m, r0, r1, a, b, d, wide) => { const q = (r, k) => { const e = d + (k * wide * 90) / (PI * r); return on(r, e, 0).slice(0, 2); }; face(m, [[...q(r0, -1), a], [...q(r0, 1), a], [...q(r1, 1), b], [...q(r1, -1), b]], UP); };
  const door = (r, d, y, lit) => { const q = (o, w, h) => { const [x, z] = on(r + o, d, 0), e = out(d); return [x - e[1] * w, z + e[0] * w, h]; }, w = 0.95; for (const k of [-1, 1]) face(CREAM, [q(0, k * w, y), q(4, k * w, y + 1.6), q(4, k * w, y + 2.7), q(0, k * w, y + 1.1)], [-out(d)[1] * k, out(d)[0] * k, 0]); face(lit ? GLOW : DARK, [q(0.4, -w, y + 0.45), q(0.4, w, y + 0.45), q(3.6, w, y + 1.7), q(3.6, -w, y + 1.7)], UP); };
  for (let i = 0; i < 40; i++) {
    const d = i * 9 + 4.5, f = rField(d), k = rFront(d) + 2, b = rBack(d), z = (r) => mix(HIGH, TOP, (r - k + 2) / (b - k + 2));
    if (!atEnd(d)) slope(AISLE, f, k, LOW + 0.42, LAP + 0.75, d, 1.1);
    const to = press(d) ? mix(k - 2, b, 0.55) : b;
    slope(AISLE, k - 2, to, HIGH + 0.5, z(to) + 0.5, d, 1.1); door(mix(k, b, 0.33), d, z(mix(k, b, 0.33)), side(d));
    if (side(d)) door(mix(f, k, 0.72), d, mix(LOW, LAP, 0.72) + 0.3, true);
  }
  for (const d of all) {
    if (!atEnd(d + STEP / 2)) { ring(side(d + STEP / 2) ? WHITE : BLUE, rField, GRASS, rField, LOW, back, d); ring(BLUE, rField, LOW, rField, LOW + 0.7, back, d); }
    // Between the decks: the walkway, its back wall, and the pale edge of the upper deck.
    ring(PLAIN, plus(rFront, 2), LAP + 0.35, plus(rFront, 9), LAP + 0.35, up, d); ring("concrete #6d675f", plus(rFront, 9), LAP, plus(rFront, 9), HIGH + 3, back, d);
    ring(CREAM, plus(rFront, -0.3), HIGH - 1.3, plus(rFront, -0.3), HIGH + 0.4, back, d); ring(CREAM, plus(rFront, -0.3), HIGH + 0.4, rFront, HIGH + 0.4, up, d); ring("concrete #7f7a72", plus(rFront, -0.3), HIGH - 1.3, plus(rBack, 0), TOP - 1.4, down, d);
    if (!press(d + STEP / 2)) { ring(CREAM, rBack, TOP, rBack, TOP + 1.7, back, d); ring(CREAM, rBack, TOP + 1.7, plus(rBack, 0.5), TOP + 1.7, up, d); ring(CREAM, plus(rBack, 0.5), TOP - 1.8, plus(rBack, 0.5), TOP + 1.7, out, d); }
  }
  for (let i = 0; i < 72; i++) { const d = i * 5, r = rFront(d) + 3; bar("paint #5f86ad", on(r, d, LAP), on(r, d, HIGH - 0.4), 0.55); }
  // The tunnel under the seats at the southeast end, 8 meters wide.
  for (const k of [-1, 1]) face(CREAM, [[75, k * 4.3, GRASS], [98, k * 4.3, GRASS], [98, k * 4.3, 141.6], [75, k * 4.3, LOW + 0.8]], [0, -k, 0]);
  flat(DECK, 75, 98, -4.3, 4.3, GRASS + 0.6); face(DARK, [[97.5, -4.3, GRASS], [97.5, 4.3, GRASS], [97.5, 4.3, 141.6], [97.5, -4.3, 141.6]], [-1, 0, 0]);
  // The screen that hangs between the decks at the northwest end.
  box(DARK, -104.9, -104.3, -8.5, 8.5, LAP + 1.2, HIGH - 0.8);

  // ---------- Outside, away from the new west front ----------
  const WEST = (d) => { const a = ((d % 360) + 360) % 360; return a > 209.5 && a < 330.5; };
  for (const d of all) {
    if (WEST(d + STEP / 2)) continue;
    const m = d + STEP / 2, old = side(m), frame = old ? CREAM : STEEL;
    ring(old ? "concrete #8d8375" : DARK, plus(rBack, -5), 138, plus(rBack, -5), TOP - 2, out, d);
    ring(CREAM, plus(rBack, -0.4), 137.5, plus(rBack, -0.4), old ? 142 : 144.6, out, d); ring(PLAIN, plus(rBack, -5), old ? 142 : 144.6, plus(rBack, -0.4), old ? 142 : 144.6, up, d);
    for (const y of [148.2, 152.6, 156.8]) { ring(frame, rBack, y - 0.6, rBack, y + 0.4, out, d); ring(DECK, plus(rBack, -5), y + 0.35, rBack, y + 0.35, up, d); ring(DECK, plus(rBack, -5), y - 0.6, rBack, y - 0.6, down, d); }
  }
  for (let d = 0; d < 360; d += 5) { if (WEST(d)) continue; const r = rBack(d), old = side(d), m = old ? CREAM : STEEL; bar(m, on(r, d, 138), on(r, d, TOP), old ? 1 : 0.5); if (!old) bar(m, on(r, d, 152.6), on(r + 0.1, d + 5, 160.5), 0.25); }
  // The rooms behind the scoreboard.
  box(CREAM, 124, 149.5, -15, 14.5, 137, 156, DECK); box(CREAM, 124, 144.5, -32, -15, 137, 142.2, DECK); box(CREAM, 124, 144.5, 14.5, 31, 137, 142.2, DECK);

  // ---------- The scoreboard ----------
  for (const v of [-9.5, -4, 1.5, 7, 11.5]) { bar(STEEL, [126.6, v, 160.5], [126.6, v, 178.5], 0.5); bar(STEEL, [128.6, v, 161], [128.6, v, 176], 0.4); bar(STEEL, [128.6, v, 161], [126.6, v, 168], 0.3); }
  box("metal #1d1f21", 125.2, 126.4, -11, 13, 161.6, 175.6);
  { const top = [[-11, 177.6], [-5, 178.6], [1, 179], [7, 178.6], [13, 177.6]], q = [[-11, 175.7], [13, 175.7], ...[...top].reverse()]; for (const [u, n] of [[125, -1], [126.4, 1]]) face("paint #26302b", q.map(([v, h]) => [u, v, h]), [n, 0, 0]); top.slice(1).forEach(([v, h], i) => face(CREAM, [[125, ...top[i]], [126.4, ...top[i]], [126.4, v, h], [125, v, h]], UP)); }
  write("paint #a9d3a4", "COTTON BOWL", 1.5, 0.28, (x, y) => [124.9, 1 - x, 177 + y], [-1, 0, 0], { gap: 0.3 });

  // ---------- Lights ----------
  const lamps = (u0, u1, v, h, n, toward) => { for (let i = 0; i < n; i++) { const u = mix(u0, u1, i / (n - 1)); box(LIGHT, u - 0.38, u + 0.38, v - 0.25, v + 0.25, h, h + 0.75); } bar(STEEL, [u0, v - toward * 0.4, h], [u1, v - toward * 0.4, h], 0.25); };
  const mast = (u, v, foot, top, toward) => { const w = 1.1; for (const a of [-w, w]) for (const b of [-w, w]) bar(STEEL, [u + a, v + b, foot], [u + a * 0.7, v + b * 0.7, top], 0.22); for (let h = foot, i = 0; h < top - 2.4; h += 2.6, i++) for (const b of [-w, w]) { bar(STEEL, [u - w, v + b, h], [u + w, v + b, h], 0.13); bar(STEEL, [u - w * (i % 2 ? 1 : -1), v + b, h], [u + w * (i % 2 ? 1 : -1), v + b, h + 2.6], 0.13); } for (let k = 0; k < 3; k++) lamps(u - 3, u + 3, v + toward * 1.4, top - 0.4 - k * 1.5, 6, toward); };
  const rack = (u0, u1, v, foot, high, toward) => { for (let i = 0; i <= 4; i++) { const u = mix(u0, u1, i / 4); bar("metal #6b3b34", [u, v, foot], [u, v, high], 0.25); if (i) bar("metal #6b3b34", [mix(u0, u1, (i - 1) / 4), v, foot + 0.6], [u, v, high - 0.3], 0.16); } lamps(u0, u1, v + toward * 0.4, high, 12, toward); };
  for (const [u, v] of [[-41.4, 87.5], [0, 91.3], [41.5, 87.5]]) mast(u, v + 1.6, 159, 178.3, -1);
  for (const [a, b, v] of [[-58, -46, 84.8], [-25, -13, 90.6], [13, 25, 90.6], [46, 58, 84.8]]) rack(a, b, v, TOP, 167.6, -1);
  for (const k of [-1, 1]) { mast(k * 41, -85, 155, 178.5, 1); rack(k * 43.5, k * 55.5, -81.5, TOP - 1, 168.5, 1); }

  // ---------- The press box, whose outside is the old front from 1948 ----------
  const L = -27.6, R = 28.5, F0 = -97.1, BACKV = -81.2, FLOOR = 139.3, SIDE = 173.4, CROWN = 177.6;
  box(CREAM, L, R, F0, BACKV - 1.2, 137, 171.8, DECK); box(CREAM, -19.9, 20, F0 - 0.25, -84.5, 137, 175, DECK);
  // Low walls around the roofs.
  for (const [a, b, v0, h0, h1] of [[L, -19.9, F0, 171.8, SIDE], [20, R, F0, 171.8, SIDE], [-19.9, 20, F0 - 0.25, 175, CROWN]]) box(CREAM, a, b, v0, v0 + 0.5, h0, h1);
  for (const [a, b] of [[L, L + 0.5], [R - 0.5, R]]) box(CREAM, a, b, F0, BACKV - 1.2, 171.8, 172.6);
  for (const [a, b] of [[-19.9, -19.4], [19.5, 20]]) box(CREAM, a, b, F0 - 0.25, -90, 175, CROWN);
  box(CREAM, -18, -9, -95, -87, 175, 177.4); box(CREAM, 8, 18, -94, -87, 175, 176.8); box("metal #a9adab", -6, 5, -93.5, -88, 175, 176.3); box("metal #a9adab", -25.5, -22, -92, -88, 171.8, 173.2); box("metal #a9adab", 22.5, 26, -92, -88, 171.8, 173.2);
  for (const [a, b, h] of [[-14, -4, 177.4], [-2.5, 3.5, 178.6], [5, 15, 177.4]]) rack(a, b, -83.8, 171.8, h, 1);
  // Its three rows of windows toward the field, in pale frames.
  box(CREAM, L, R, BACKV - 1.2, BACKV, 156.2, 159.4); box(CREAM, L, R, BACKV - 1.2, BACKV + 0.5, 171, 171.9);
  for (const h of [159.4, 163.3, 167.2]) { box(CREAM, L, R, BACKV - 1.2, BACKV + 0.4, h - 0.1, h + 1.1); face(GLASS, [[L, BACKV - 0.9, h + 1.1], [R, BACKV - 0.9, h + 1.1], [R, BACKV - 0.9, h + 3.8], [L, BACKV - 0.9, h + 3.8]], [0, 1, 0]); for (let i = 0; i <= 16; i++) { const u = mix(L + 0.2, R - 0.2, i / 16); bar(i % 16 ? RAIL : CREAM, [u, BACKV - 0.6, h + 1.1], [u, BACKV - 0.6, h + 3.8], i % 16 ? 0.14 : 0.5); } }
  const FACE = F0 - 0.27, onFront = (o) => (x, y) => [x, FACE - o, y], pane = (m, u0, u1, h0, h1, o) => face(m, [[u0, FACE - o, h0], [u1, FACE - o, h0], [u1, FACE - o, h1], [u0, FACE - o, h1]], [0, -1, 0]);
  // Joints between the panels.
  for (const u of [-15.9, -11.4, -7, 7.6, 12, 16.5]) pane(SHADE, u - 0.05, u + 0.05, 146.5, u > -7.5 && u < 8 ? 170 : CROWN, 0.02);
  for (const h of [149.2, 159.9, 169.4]) for (const [a, b] of [[-19.9, -6.6], [7.2, 20]]) pane(SHADE, a, b, h, h + 0.1, 0.02);
  for (const u of [-23.8, 24.2]) { box(CREAM, u - 0.35, u + 0.35, F0 - 0.4, F0, 160.5, 167.6); box(SHADE, u - 0.06, u + 0.06, F0 - 0.05, F0, 139, 160.5); }
  // The tall recess: two rows of windows, and a plain panel where banners hang during the fair.
  for (const [a, b] of [[-6.4, -5.3], [5.9, 7]]) box(CREAM, a, b, FACE - 0.35, FACE, 146.4, 167.4); box(CREAM, -6.4, 7, FACE - 0.35, FACE, 166.5, 167.5);
  pane(SHADE, -5.3, 5.9, 146.4, 161.1, 0.02);
  for (let i = 0; i < 3; i++) { const a = -5.1 + i * 3.7; pane("lamp #c9b98f", a, a + 3.2, 164, 166.3, 0.05); pane(GLASS, a, a + 3.2, 161.2, 163.6, 0.05); for (const t of [0.25, 0.5, 0.75]) pane(CREAM, a + 3.2 * t - 0.05, a + 3.2 * t + 0.05, 161.2, 166.3, 0.09); }
  // The neon name: green tubes around pale letters.
  const sign = (m, pen, o) => write(m, "COTTON BOWL", 3, pen, (x, y) => [0.2 + x, FACE - o, 172.1 + y], [0, -1, 0], { gap: 0.33, wide: 0.98 });
  sign(GREEN, 0.62, 0.16); sign("lamp #dcffd9", 0.24, 0.26);
  // The two cotton bolls.
  for (const u of [-14.9, 15.1]) {
    const oval = (m, a, b, o, x = 0, y = 0, n = 32) => face(m, Array.from({ length: n }, (_, i) => [u + x + a * cos((i / n) * 2 * PI), FACE - o, 158.6 + y + b * sin((i / n) * 2 * PI)]), [0, -1, 0]);
    oval("lamp #f3f5f2", 2.75, 3.95, 0.12); oval("paint #252c30", 2.5, 3.7, 0.18); oval("lamp #f3f5f2", 0.95, 2, 0.24, -0.72, 0.65); oval("lamp #f3f5f2", 0.95, 2, 0.24, 0.72, 0.65); oval("lamp #ffffff", 0.85, 2.15, 0.28, 0, 0.7);
    for (const k of [-1, 1]) face(GREEN, [[u, FACE - 0.34, 156.5], [u + k * 1.75, FACE - 0.34, 157.7], [u + k * 1.5, FACE - 0.34, 159.2], [u + k * 0.75, FACE - 0.34, 157.6]], [0, -1, 0]);
    face(GREEN, [[u - 0.14, FACE - 0.36, 156.8], [u + 0.14, FACE - 0.36, 156.8], [u + 0.35, FACE - 0.36, 155.4], [u + 0.05, FACE - 0.36, 155.4]], [0, -1, 0]);
  }
  // The main gate: a porch at the top of broad steps.
  { const HALL = 142.8, m = 0.6; box(CREAM, -11.6, 13, -106.8, F0, 137, HALL, PLAIN); box(CREAM, -11.6, 13, -101.6, F0, 145.4, 146.5, DECK); pane(GLOW, -9, 10.4, HALL, 145.3, 0.05); for (const u of [-11.3, -6.2, -1.5, 2.9, 7.6, 12.7]) box(CREAM, u - 0.45, u + 0.45, -101.5, -100.6, HALL, 145.4);
    for (const [a, b] of [[-11.6, -8.2], [9.6, 13]]) box(CREAM, a, b, -106.8, -106.3, HALL, 143.9); for (const a of [-11.6, 12.6]) box(CREAM, a, a + 0.4, -106.8, -101.6, HALL, 143.9);
    for (let i = 0; i < 20; i++) box("concrete #a3a7ab", -7.4 + m, 9.2 + m - 0.6, -115.4 + i * 0.44, -106.7, 138.6 + (i * 3.5) / 20, 139.3 + ((i + 0.7) * 3.5) / 20);
    // Low walls slope down on both sides of the steps.
    for (const u of [-7.9, 9.8]) { const line = [[-106.8, 143.8], [-107.6, 143.8], [-115.4, 140.4], [-116.4, 140.4]]; for (const x of [-0.45, 0.45]) face(CREAM, [...line, [-116.4, 137.5], [-106.8, 137.5]].map(([v, h]) => [u + x, v, h]), [x, 0, 0]); line.slice(1).forEach(([v, h], i) => face(CREAM, [[u - 0.45, ...line[i]], [u + 0.45, ...line[i]], [u + 0.45, v, h], [u - 0.45, v, h]], UP)); face(CREAM, [[u - 0.45, -116.4, 137.5], [u + 0.45, -116.4, 137.5], [u + 0.45, -116.4, 140.4], [u - 0.45, -116.4, 140.4]], [0, -1, 0]); }
    for (const u of [-3.6, 0.9, 5.4]) bar(RAIL, [u, -115.2, 140.3], [u, -106.8, 143.8], 0.1); }

  // ---------- The new west front, the same on both sides ----------
  /** A wall along a line of [u, v] corners, cut by openings of [from, to, low, high] along u. */
  const wall = (k, line, h0, h1, holes, thick = 0.7, m = CREAM) => {
    const at = (u) => { const i = max(1, line.findIndex((q) => q[0] >= u - 1e-6)), [a, b] = [line[i - 1], line[i]], t = (u - a[0]) / (b[0] - a[0]); return [k * u + 0.45, mix(a[1], b[1], t)]; };
    const cuts = [...new Set([...line.map((q) => q[0]), ...holes.flatMap((q) => [q[0], q[1]])])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const u0 = cuts[i], u1 = cuts[i + 1], a = at(u0), b = at(u1), mid = (u0 + u1) / 2, l = hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / l) * k, (-(b[0] - a[0]) / l) * k, 0], open = holes.filter((q) => q[0] < mid && q[1] > mid).sort((x, y) => x[2] - y[2]), i0 = [a[0] - n[0] * thick, a[1] - n[1] * thick], i1 = [b[0] - n[0] * thick, b[1] - n[1] * thick], way = n.map((q) => -q);
      let h = h0; const part = (x, y) => { if (y - x < 0.01) return; face(m, [[...a, x], [...b, x], [...b, y], [...a, y]], n); face(m, [[...i0, x], [...i1, x], [...i1, y], [...i0, y]], way); };
      for (const [f, t, lo, hi] of open) {
        part(h, lo); h = hi; face(m, [[...a, lo], [...b, lo], [...i1, lo], [...i0, lo]], UP); face(m, [[...a, hi], [...b, hi], [...i1, hi], [...i0, hi]], DOWN);
        for (const [u, q, z, w] of [[f, a, i0, 1], [t, b, i1, -1]]) if (abs((q === a ? u0 : u1) - u) < 1e-6) face(m, [[...q, lo], [...z, lo], [...z, hi], [...q, hi]], [k * w, 0, 0]);
      }
      part(h, h1); face(m, [[...a, h1], [...b, h1], [...i1, h1], [...i0, h1]], UP);
    }
    return at;
  };
  for (const k of [-1, 1]) {
    const low = [[28, -97], [33.7, -96.4], [45.8, -95.2], [55, -94.2], [65, -92.8], [70.6, -91.2], [78.5, -89.3], [86.3, -87.4], [90.6, -86.2]], high = [[28, -92.1], [45.1, -88.3], [57, -86.2], [72.6, -83], [83.4, -78.6], [85.6, -77.6]], TERRACE = 155;
    const floors = [[143, 146.3], [147.2, 150.4], [151.3, 154]], bays = [[29.5, 33.7], [35.6, 39.9], [42, 45.8], [50.6, 54.4], [66.5, 70.6]], far = [[75, 78.5], [81, 84.5]], slots = (x, w, gap) => [-1, 0, 1].map((i) => [x + i * gap - w / 2, x + i * gap + w / 2]);
    const holes = [...bays.flatMap(([a, b]) => floors.map(([lo, hi]) => [a, b, lo, hi])), ...far.flatMap(([a, b]) => [[a, b, 143, 150.4], [a, b, 151.3, 154]]), ...slots(60.3, 0.75, 1.35).map(([a, b]) => [a, b, 145.3, 153.6]), [57.9, 62.7, 138.6, 142]];
    const at = wall(k, low, 137, TERRACE, holes), inward = 7;
    const along = (list, f) => list.slice(1).forEach((q, i) => { const a = [k * list[i][0] + 0.45, list[i][1]], b = [k * q[0] + 0.45, q[1]]; f(a, b); });
    // Solid piers rise past the terrace, with railings between them.
    const piers = [[28, 29.5], [33.7, 35.6], [39.9, 42], [45.8, 50.6], [54.4, 66.5], [70.6, 75], [78.5, 81], [84.5, 90.6]];
    for (const [a, b] of piers) wall(k, [[a, at(a)[1]], ...low.filter((q) => q[0] > a && q[0] < b), [b, at(b)[1]]], TERRACE, 156, []);
    const rail = (a, b, h, back = 0.35) => { const [x, y] = [at(a), at(b)].map(([u, v]) => [u, v + back]); face(RAIL, [[...x, h + 0.1], [...y, h + 0.1], [...y, h + 0.75], [...x, h + 0.75]], [0, -1, 0]); bar(RAIL, [...x, h + 1.05], [...y, h + 1.05], 0.12); };
    for (const [a, b] of [...bays, ...far]) { rail(a, b, TERRACE); rail(a, b, 151.3); rail(a, b, 143); } for (const [a, b] of bays) rail(a, b, 147.2);
    // Floors behind the openings, a warm wall, and stairs that climb past the first bays.
    along(low, (a, b) => { for (const h of [143, 147.2, 151.3, TERRACE]) { face(h === TERRACE ? "concrete #bdb8ae" : PLAIN, [[...a, h - 0.01], [...b, h - 0.01], [b[0], b[1] + inward + 3, h - 0.01], [a[0], a[1] + inward + 3, h - 0.01]], UP); face(SHADE, [[...a, h - 0.6], [...b, h - 0.6], [b[0], b[1] + inward, h - 0.6], [a[0], a[1] + inward, h - 0.6]], DOWN); } face(GLOW, [[a[0], a[1] + inward, 138], [b[0], b[1] + inward, 138], [b[0], b[1] + inward, TERRACE - 0.6], [a[0], a[1] + inward, TERRACE - 0.6]], [0, -1, 0]); });
    for (const [h, i] of [[143, 0], [147.2, 1], [151.3, 0]]) { const [a, b] = i ? [44, 32] : [32, 44]; for (const v of [-93, -91.3]) bar(DARK, [k * a + 0.45, v, h + 0.6], [k * b + 0.45, v, h + 4.4], 1.1, 0.9); }
    // The gate in the middle of each side: tall fins and a flat canopy.
    for (const u of [55.6, 65]) { const [x, y] = at(u); box(CREAM, x - 0.3, x + 0.3, y - 0.5, y, 139, 154.4); box(CREAM, x - 0.55, x + 0.05, y - 0.35, y, 151, 156.4); }
    { const [x, y] = at(60.3); box(CREAM, x - 3.6, x + 3.6, y - 2, y + 0.2, 142.9, 143.5, DECK); face(GLASS, [[x - 2.4, y + 0.6, 138.6], [x + 2.4, y + 0.6, 138.6], [x + 2.4, y + 0.6, 142], [x - 2.4, y + 0.6, 142]], [0, -1, 0]); }
    // The upper wall, behind the terrace.
    const upper = [[28.9, 32.6], [34.4, 38.7], [40.5, 44.5], [49.2, 53.5], [64.6, 68.8], [73, 77.2], [78.9, 83]];
    wall(k, high, TERRACE, 164.8, [...upper.map(([a, b]) => [a, b, TERRACE + 0.02, 161.8]), ...slots(59, 0.85, 1.5).map(([a, b]) => [a, b, TERRACE + 0.02, 161.9])], 0.9);
    along(high, (a, b) => { const w = 5; face(GLOW, [[a[0], a[1] + w, TERRACE], [b[0], b[1] + w, TERRACE], [b[0], b[1] + w, 158.6], [a[0], a[1] + w, 158.6]], [0, -1, 0]); face(PLAIN, [[...a, TERRACE], [...b, TERRACE], [b[0], b[1] + w, TERRACE], [a[0], a[1] + w, TERRACE]], UP); });
    // The shade over the escalators.
    { const u0 = k * 32.3 + 0.45, u1 = k * 43.6 + 0.45; box("metal #c9cdcc", min(u0, u1), max(u0, u1), -95.4, -90.2, 157.9, 158.15); for (const u of [u0, (u0 + u1) / 2, u1]) bar(WHITE, [u, -95, TERRACE], [u, -95, 158], 0.2); }
    // The corner tower of each side, with its own gate.
    const a = [90.6, -86.2], b = [102, -78.7], e = [113, -69.7], z = [105.4, -61.8], y = [85.6, -77.6], ROOF = 163.6;
    const seat = (q) => [k * q[0] + 0.45, q[1]];
    wall(k, [a, b, e], 137, 165, [[91.9, 94.4, 143.9, 150.4], [91.9, 94.4, 151.3, 154.2], [91.9, 94.4, 155, 161.9], ...slots(99.8, 0.8, 1.55).map(([f, t]) => [f, t, 145.2, 161.5]), [106.4, 109.4, 142.6, 146.6], [106.4, 109.4, 147.4, 150.4], [106.4, 109.4, 151.3, 161.4], [93.5, 98, 138.6, 142.6], [99.5, 104, 138.6, 142.6], [105.5, 110, 138.6, 142.2]]);
    // The side that faces the terrace, with one opening, and the far side.
    const cut = (f, t, h0, h1, lo, hi, w0, w1, n, m = CREAM) => { const q = (w) => [mix(f[0], t[0], w), mix(f[1], t[1], w)], s4 = (w, x, l, h) => face(m, [[...q(w), l], [...q(x), l], [...q(x), h], [...q(w), h]], n); s4(0, w0, h0, h1); s4(w1, 1, h0, h1); s4(w0, w1, h0, lo); s4(w0, w1, hi, h1); };
    cut(seat(y), seat(a), 137, 165, TERRACE, 161.9, 0.2, 0.68, [-k, -0.5, 0]); face(CREAM, [[...seat(e), 137], [...seat(z), 137], [...seat(z), 165], [...seat(e), 165]], [k, 0.5, 0]);
    face(DECK, [a, b, e, z, y].map((q) => [...seat(q), ROOF]), UP); face(SHADE, [a, b, e, z, y].map((q) => [...seat(q), ROOF - 0.5]), DOWN);
    const mids = [a, b, e, z, y].map(([u, v]) => seat([mix(u, 99, 0.12), mix(v, -74, 0.12)])); for (const h of [143, 147, 151, 155]) face(PLAIN, mids.map((q) => [...q, h]), UP);
    face(GLOW, [[...seat([89.5, -77.5]), 138], [...seat([108, -64]), 138], [...seat([108, -64]), ROOF - 0.5], [...seat([89.5, -77.5]), ROOF - 0.5]], [-0.6 * k, -0.8, 0]);
    box("metal #b4b8b7", min(k * 98, k * 104) + 0.45, max(k * 98, k * 104) + 0.45, -74, -70, ROOF, 166);
    // Its canopy.
    { const o = [1.25 * k, -1.7], f = [a, b, e].map(([u, v], i) => seat([u + (i ? 0 : 1), v + (i ? 0 : 0.6)])); for (let i = 0; i < 2; i++) solid(CREAM, [f[i], f[i + 1], [f[i + 1][0] + o[0], f[i + 1][1] + o[1]], [f[i][0] + o[0], f[i][1] + o[1]]], 142.7, 143.5, DECK); }
    along([a, b, e].map(([u, v]) => [u - 0.9, v + 1.3]), (q, w) => face(GLASS, [[...q, 138], [...w, 138], [...w, 142.6], [...q, 142.6]], [k * 0.6, -0.8, 0]));
  }

  // The roof between the back of the upper deck and the new walls.
  { const line = [[-105.4, -61.8], [-85.6, -77.6], [-83.4, -78.6], [-72.6, -83], [-57, -86.2], [-45.1, -88.3], [-28, -92.1]], both = [...line, ...line.map(([u, v]) => [-u, v]).reverse()].map(([u, v]) => [u + 0.45, v]);
    const edge = (d) => { const x = cos(rad(d)), y = sin(rad(d)); for (let i = 0; i + 1 < both.length; i++) { const [a, b] = both[i], [e, f] = both[i + 1], k = x * (f - b) - y * (e - a), r = (a * (f - b) - b * (e - a)) / k, t = abs(e - a) > 0.01 ? (r * x - a) / (e - a) : 0; if (t >= -1e-6 && t <= 1.000001) return max(r, rBack(d) + 0.4); } return rBack(d) + 0.4; };
    for (const d of all) if (d >= 210 && d < 330 && !press(d + STEP / 2)) ring(DECK, plus(rBack, 0.3), 163.5, edge, 163.5, up, d); }

  // ---------- The field ----------
  const YARD = 0.9144, GOAL = 50 * YARD, END = 60 * YARD, HALF = (160 / 6) * YARD, Y = GRASS + 0.05, INK = GRASS + 0.09;
  // Paving under everything, then grass.
  for (const d of all) { const e = d + STEP; face("concrete #bfa994", [[0, 0, GRASS - 0.03], on(rField(d), d, GRASS - 0.03), on(rField(e), e, GRASS - 0.03)], UP); }
  for (let i = -6; i < 6; i++) flat(TURF[abs(i) % 2], i * 10 * YARD, (i + 1) * 10 * YARD, -37.6, 37.6, GRASS); for (const k of [-1, 1]) flat(TURF[0], min(k * END, k * 60.5), max(k * END, k * 60.5), -37, 37, GRASS);
  flat(CRIMSON, GOAL, END, -HALF, HALF, Y); flat(ORANGE, -END, -GOAL, -HALF, HALF, Y);
  const line = (u0, u1, v0, v1) => flat(WHITE, u0, u1, v0, v1, INK), W = 0.12;
  for (let i = -10; i <= 10; i++) line(i * 5 * YARD - W, i * 5 * YARD + W, -HALF, HALF);
  for (const k of [-1, 1]) { line(-END, END, k * HALF - 0.18, k * HALF + 0.18); line(k * END - 0.18, k * END + 0.18, -HALF, HALF); }
  for (let i = -49; i < 50; i++) if (i % 5) for (const v of [-HALF + 0.75, -6.1, 6.1, HALF - 0.75]) line(i * YARD - 0.06, i * YARD + 0.06, v - 0.3, v + 0.3);
  for (let i = -4; i <= 4; i++) for (const k of [-1, 1]) write(WHITE, `${50 - abs(i) * 10}`, 1.85, 0.34, (x, y) => [i * 10 * YARD - k * x, k * (HALF - 8.2) - k * y, INK], UP, { gap: 0.42 });
  // As painted for October 10, 2026: white letters that read from midfield.
  write(WHITE, "OKLAHOMA", 6, 1.15, (x, y) => [55 * YARD + y, -x, INK], UP, { feet: true, gap: 0.33, wide: 0.86 });
  write(WHITE, "TEXAS", 6, 1.15, (x, y) => [-55 * YARD - y, x, INK], UP, { feet: true, gap: 0.62, wide: 1.05 });
  for (const k of [-1, 1]) { const u = k * (END + 0.1), foot = k * (END + 2.2), bars = 3.05 + GRASS; bar(YELLOW, [foot, 0, GRASS], [foot, 0, bars - 1.4], 0.3); bar(YELLOW, [foot, 0, bars - 1.5], [k * (END + 1.3), 0, bars - 0.35], 0.28); bar(YELLOW, [k * (END + 1.4), 0, bars - 0.4], [u, 0, bars], 0.26); bar(YELLOW, [u, -2.82, bars], [u, 2.82, bars], 0.2); for (const v of [-2.82, 2.82]) bar(YELLOW, [u, v, bars], [u, v, bars + 9.1], 0.16); }
  return g;
}

const toMap = (u, v) => { const e = 0.5 + u * cos(TURN) - v * sin(TURN), n = -0.5 + u * sin(TURN) + v * cos(TURN); return [AT[0] + n / 111320, AT[1] + e / (111320 * cos(rad(AT[0])))].map((q) => Math.round(q * 1e7) / 1e7); };
/** The field lies 6 meters below the street, and the map's ground is too coarse for its corners. This cuts it open inside the bowl. */
export const pit = () => { const edge = Array.from({ length: 36 }, (_, i) => { const d = i * 10, a = d % 180, t = (a > 90 ? 180 - a : a) / 5, r = FRONT[min(18, floor(t))] - 1; return toMap(r * cos(rad(d)), r * sin(rad(d))); }); return { name: "Cotton Bowl", edge, floor: [edge.map((q) => [...q, GRASS - 0.1])] }; };

const [folder, file] = process.argv.slice(2);
if (folder) {
  const home = folder === "--save" ? "places/us/dallas" : folder, open = (f) => JSON.parse(readFileSync(join(home, f), "utf8")), place = open("place.json"), zero = groundFrom(open("scene.json").hills)(project(place.center).to({ lat: AT[0], lon: AT[1] })), model = glb(cottonBowl(zero));
  if (folder === "--save") writeFileSync(file, model);
  else {
    const out = mkdtempSync(join(tmpdir(), "cotton-bowl-"));
    try {
      // Only the pit's own lines change, so the rest of the file keeps its layout.
      const file = join(folder, "place.json"), text = readFileSync(file, "utf8"), pits = `  "pits": ${JSON.stringify([...(place.pits ?? []).filter((q) => q.name !== "Cotton Bowl"), pit()])},\n`;
      writeFileSync(file, place.pits ? text.replace(/^ {2}"pits": .*\n/m, pits) : text.replace(/^ {2}"landmarks"/m, `${pits}  "landmarks"`));
      writeFileSync(join(out, "bowl.glb"), model);
      await addLandmark(folder, join(out, "bowl.glb"), { id: "cotton-bowl", name: "Cotton Bowl Stadium", building: "w27112448", at: AT, by: "ttaegel", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3D Elevation Program", notes: "Drawn in code by site/scripts/art/cotton-bowl.mjs. The bowl, press box, lights and scoreboard are measured from the 2018 USGS laser scan. The west front, rebuilt in 2025, is measured from the builder's photos on https://jedunn.com/projects/cotton-bowl-stadium/. The field follows photos of October 2026 from https://www.nbcdfw.com. The outside of the east side, the insides, small parts and colors are estimated. Sponsors and the conference's logo are left out." }, console.log);
    } finally { rmSync(out, { recursive: true }); }
  }
}
