// Kobe Port Tower: 32 straight steel pipes around a white shaft, drawn from Hyogo Prefecture's laser scan (CC BY 4.0) and openly licensed photos.
import { solid } from "./osaka-kit.mjs";
import { cross, round, sub, unit } from "./tools.mjs";

const { PI, cos, sin, hypot } = Math, TURN = 2 * PI;
const RED = "lamp #c4332c", WHITE = "paint #e9e5da", CREAM = "concrete #e2dccd", STEEL = "metal #d8d5cb", GLASS = "glass #3f4e5a", CLEAR = "glass #9fc0c6", FLOOR = "concrete #b9b5aa", DARK = "metal #7f8583";

// The pipes run straight, so together they make a waist. The scan gives the radius at the foot, at six rings and at the top. The photos give the waist.
const WAIST = 3.7, MIDDLE = 59, LEAN = Math.sqrt(13.1 ** 2 - WAIST ** 2) / MIDDLE, TOP = 94.3;
const radius = (y) => hypot(WAIST, LEAN * (y - MIDDLE));
const RINGS = [6.5, 12.4, 19, 25.5, 32, 38.9, 45.5, 51.2, 56, 60, 63.7, 67.5, 71.5, 75.4, 79.2, 82.9, 86.7, 90.5, TOP];

/** A round pipe between two points. */
function pipe(s, m, a, b, r, n = 6) {
  const d = unit(sub(b, a)), side = unit(cross(d, [0, 0, 1])), up = cross(side, d), ring = (p) => Array.from({ length: n }, (_, i) => { const t = (i / n) * TURN; return p.map((v, k) => v + (side[k] * cos(t) + up[k] * sin(t)) * r); });
  s.skin(m, [ring(a), ring(b)].map((q) => q.toReversed()), { cap: false });
}
/** A round wall between heights, from [radius, height] steps. */
const drum = (s, m, steps, n = 32, more = {}) => s.skin(m, steps.map(([r, y]) => round(r, y, n)), more);
/** A pane on a round wall. Angles in turns. */
function pane(s, m, at, wide, [r0, y0], [r1, y1]) {
  const p = (t, r, y) => [r * cos(t * TURN), y, -r * sin(t * TURN)], w = wide / 2;
  s.quad(m, p(at - w, r0, y0), p(at + w, r0, y0), p(at + w, r1, y1), p(at - w, r1, y1));
}

export function portTower() {
  const s = solid();
  // The pipes: 16 lean one way and 16 the other.
  const spot = (k, way, y) => { const a = (k / 16) * TURN, l = LEAN * (y - MIDDLE) * way; return [WAIST * cos(a) - l * sin(a), y, WAIST * sin(a) + l * cos(a)]; };
  for (const way of [1, -1]) for (let k = 0; k < 16; k++) { pipe(s, RED, spot(k, way, -0.5), spot(k, way, 45.5), 0.27); pipe(s, RED, spot(k, way, 45.5), spot(k, way, TOP), 0.21); }
  for (const y of RINGS) { const r = radius(y), w = y === TOP ? 0.4 : 0.2, n = 32, q = [[r + w, y - w], [r + w, y + w], [r - w, y + w], [r - w, y - w], [r + w, y - w]]; for (let i = 0; i < 4; i++) s.skin(RED, [round(q[i][0], q[i][1], n), round(q[i + 1][0], q[i + 1][1], n)], { cap: false }); }

  // The round building at the foot: two floors, two more under a terrace, and a smaller one above.
  drum(s, CREAM, [[11.3, -0.5], [11.3, 5.6], [10.7, 6.1], [10.1, 11.6], [10.1, 12.9]], 40); drum(s, FLOOR, [[9.7, 12.8], [9.7, 12.95]], 40);
  drum(s, CREAM, [[8.35, 12.4], [8.05, 16.4]], 40); drum(s, CREAM, [[8.4, 16.4], [8.4, 17.1]], 40, { base: true });
  for (let i = 0; i < 8; i++) {
    const at = (i + 0.5) / 8;
    for (const e of [-0.021, 0, 0.021]) { pane(s, GLASS, at + e, 0.018, [10.66, 7.3], [10.36, 10.4]); pane(s, GLASS, at + e, 0.018, [11.34, 3.2], [11.34, 5]); }
    pane(s, GLASS, at, 0.05, [11.34, 0], [11.34, 2.5]);
    for (let j = 0; j < 4; j++) pane(s, GLASS, (i + (j + 0.5) / 4) / 8, 0.026, [8.33, 13.7], [8.17, 15.7]);
  }

  // The shaft with its frame, and thin struts out to the rings.
  const SHAFT = 2.35;
  drum(s, "metal #c9c6bb", [[SHAFT - 0.35, 16.5], [SHAFT - 0.35, 75]], 8);
  const post = (i, y) => [SHAFT * cos((i / 8) * TURN), y, SHAFT * sin((i / 8) * TURN)], levels = RINGS.filter((y) => y > 17 && y < 76);
  for (let i = 0; i < 8; i++) {
    s.bar(STEEL, post(i, 16.5), post(i, 75), 0.26);
    levels.forEach((y, j) => {
      s.bar(STEEL, post(i, y), post(i + 1, y), 0.2);
      const next = levels[j + 1]; if (next) { const half = (y + next) / 2; s.bar(STEEL, post(i, half), post(i + 1, half), 0.13); s.bar(STEEL, post(i, y), post(i + 1, half), 0.13); s.bar(STEEL, post(i + 1, half), post(i, next), 0.13); }
      const a = post(i, y), k = (radius(y) - 0.15) / SHAFT, out = [a[0] * k, y, a[2] * k]; if (k > 1.2) { s.bar(STEEL, a, out, 0.11); if (y < 50) s.bar(STEEL, post(i, y - 1.7), out, 0.09); }
    });
  }

  // Five round floors behind the pipes, from 75 m up.
  const wall = (y) => radius(y) - 0.42, floors = RINGS.filter((y) => y > 75);
  drum(s, WHITE, [[SHAFT + 0.1, 72.4], [wall(75) - 0.6, 74.7], [wall(75.1), 75.1]], 32, { cap: false });
  for (let f = 0; f + 1 < floors.length; f++) {
    const a = floors[f], b = floors[f + 1], out = (y) => wall(y) + 0.05;
    drum(s, WHITE, [[wall(a - 0.3), a - 0.3], [wall(b - 0.3), b - 0.3]], 64, { cap: false });
    for (let i = 0; i < 32; i++) {
      pane(s, GLASS, (i + 0.5) / 32, 0.0235, [out(a + 1.25), a + 1.25], [out(a + 2.55), a + 2.55]);
      pane(s, GLASS, (i + 0.5) / 32, 0.0235, [out(a + 2.72), a + 2.72], [out(a + 3.15), a + 3.15]);
      for (const e of [-0.25, 0.25]) pane(s, GLASS, (i + 0.5 + e) / 32, 0.008, [out(a + 0.55), a + 0.55], [out(a + 0.95), a + 0.95]);
    }
  }
  drum(s, WHITE, [[wall(94), 94], [wall(94), 94.7]], 64);
  // The deck on the roof, as rebuilt by 2024: a light frame and a wall of glass. The letters on it are left out.
  const rim = 8.25;
  for (const y of [95.1, 96.6]) for (const w of [0.12]) s.skin(STEEL, [round(rim + w, y - w, 48), round(rim + w, y + w, 48), round(rim - w, y + w, 48), round(rim - w, y - w, 48), round(rim + w, y - w, 48)], { cap: false });
  for (let i = 0; i < 48; i++) { const p = (t, r, y) => [r * cos((t / 48) * TURN), y, r * sin((t / 48) * TURN)]; s.bar(STEEL, p(i, rim, 94.5), p(i, rim, 96.6), 0.1); s.bar(STEEL, p(i, rim, 95.1), p(i + 1, rim, 96.6), 0.07); if (i % 2) s.bar(WHITE, p(i, rim - 0.45, 95.8), p(i, rim - 0.45, 98), 0.2, 0.3); }
  s.skin(CLEAR, [[rim - 0.55, 95.9], [rim - 0.55, 98.2], [rim - 0.8, 98.2], [rim - 0.8, 95.9]].map(([r, y]) => round(r, y, 48)), { cap: false });
  drum(s, FLOOR, [[rim - 0.6, 94.6], [rim - 0.6, 95.95]], 48);
  drum(s, WHITE, [[3.4, 95.8], [3.4, 99], [3, 99.2]], 16); for (let i = 0; i < 16; i += 2) pane(s, GLASS, (i + 0.5) / 16, 0.05, [3.45, 96.2], [3.45, 98.3]);
  // The rod that ends 108 m up.
  pipe(s, DARK, [0, 99.2, 0], [0, 103, 0], 0.16); pipe(s, DARK, [0, 103, 0], [0, 108, 0], 0.09); s.box(DARK, 0, 0, 0.18, 0.18, 107.8, 108);
  return s;
}
