// Ikuta Shrine in Kobe: the worship hall with its wings, the main hall behind it, and the two-storied gate. Outlines and roof heights are from OpenStreetMap and Hyogo Prefecture's laser scan (CC BY 4.0), and the looks from openly licensed photos.
import { balcony, frame, hall, put } from "./japan-halls.mjs";
import { solid } from "./osaka-kit.mjs";
import { mix, round } from "./tools.mjs";

const RED = "paint #cf4229", WHITE = "paint #ece6da", COPPER = "copper #80938f", RIDGE = "copper #4a4a46", STONE = "stone #b0a898", GREEN = "paint #2f5a4a", INSIDE = "paint #4b2a22", GOLD = "gold #d8a63c";
const roof = { top: COPPER, ridge: RIDGE, under: RED, face: WHITE };

/** A hall on a stone floor, with its ridge along x. `size` is the roof's and `walls` the posts'. */
function building({ size: [w, d], walls: [a, b], floor = 1.2, eave, top, bays, open, base = -1, ...more }) {
  const s = solid(), under = eave - 0.5;
  s.box(STONE, 0, 0, a + 1.6, b + 1.6, base, floor);
  if (open) { s.box(INSIDE, 0, -0.6, a - 1.2, b - 2.4, floor, under); s.box(WHITE, 0, 0, a - 0.3, b - 0.3, mix(floor, under, 0.8), under); } else s.box(INSIDE, 0, 0, a - 0.8, b - 0.8, floor, under);
  frame(s, a, b, floor, under, ...bays, { post: RED, wall: WHITE, open: true, thick: 0.34 });
  if (!open) {
    // White panels above, and green lattice doors below, between the posts.
    const fill = (long, n, at) => { for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * long, half = long / n / 2 - 0.2, tall = mix(floor, under, 0.72); for (const e of [-1, 1]) { at(i % 2 ? WHITE : GREEN, u, half * 2, e, floor, tall); at(WHITE, u, half * 2, e, tall, under); } } };
    fill(a, bays[0], (m, u, wide, e, y0, y1) => s.box(m, u, e * (b / 2 - 0.12), wide, 0.12, y0, y1)); fill(b, bays[1], (m, u, wide, e, y0, y1) => s.box(m, e * (a / 2 - 0.12), u, 0.12, wide, y0, y1));
  }
  hall(s, w, d, eave, top, { ...roof, body: [a, b], deep: 0.5, lift: 0.5, thick: 0.28, ridgeWide: 0.42, ...more });
  return s;
}
/** Steps down toward the south from a floor. */
const steps = (s, x, z, wide, floor, n = 6) => { for (let i = 0; i < n; i++) s.box(STONE, x, z + (i + 0.5) * 0.38, wide, 0.38 + 0.001 * i, -1, (floor * (n - i)) / (n + 1)); };

/** East and south in meters from the middle of the worship hall's outline, before it is turned. */
export function ikuta() {
  const s = solid();
  // The worship hall, open to the front, between two lower wings.
  put(s, building({ size: [9.6, 9.4], walls: [7.2, 6.4], eave: 3.7, top: 5.7, bays: [4, 3], gable: 0.7, deepGable: 0.6, share: 0.4 }), { x: -9.3, z: 0.5 });
  put(s, building({ size: [9, 9.4], walls: [6.8, 6.4], eave: 3.7, top: 5.7, bays: [4, 3], gable: 0.7, deepGable: 0.6, share: 0.4 }), { x: 10.2, z: 0.5 });
  put(s, building({ size: [15.6, 12.4], walls: [11, 8.4], eave: 4.7, top: 8, bays: [5, 3], open: true, gable: 0.6, deepGable: 0.62, share: 0.36, lift: 0.7, ridgeWide: 0.55 }), { x: 0.7, z: 1.6 });
  // The porch roof swells up in the middle of the front.
  {
    const n = 20, half = 5.2, curve = (t) => 4.72 + 1.25 * Math.exp(-((t * 2.3) ** 2)) + 0.12 * t ** 4, line = (z, up) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return [0.7 + t * half, curve(t) + up, z]; });
    const a = line(8.7, 0), b = line(3.6, 0.35), low = line(8.7, -0.3), back = line(5, -0.3);
    for (let i = 0; i < n; i++) { s.quad(COPPER, a[i], a[i + 1], b[i + 1], b[i]); s.quad(RIDGE, low[i], low[i + 1], a[i + 1], a[i]); s.quad(RED, back[i], back[i + 1], low[i + 1], low[i]); s.bar(RED, [low[i][0], low[i][1] - 0.1, 8.55], [low[i + 1][0], low[i + 1][1] - 0.1, 8.55], 0.16, 0.24); }
    for (const e of [-1, 1]) { const c = e < 0 ? [low[0], a[0], b[0], back[0]] : [back[n], b[n], a[n], low[n]]; s.quad(RIDGE, ...c); }
    s.box(RIDGE, 0.7, 8.4, 1.9, 0.5, 5.9, 6.4); s.box(RIDGE, 0.7, 8.4, 1, 0.5, 6.4, 6.75); s.box(GOLD, 0.7, 8.62, 0.3, 0.12, 6.2, 6.55);
    for (const x of [-2.1, 3.5]) s.skin(RED, [round(0.26, 1.1, 10, x, 7.6), round(0.24, 4.7, 10, x, 7.6)]); s.bar(RED, [-2.8, 4.1, 7.6], [4.2, 4.1, 7.6], 0.3, 0.42); s.bar(RED, [-1.6, 4.75, 7.6], [3, 4.75, 7.6], 0.2, 0.3);
    s.box(STONE, 0.7, 6.8, 12.6, 3.4, -1, 1.2); steps(s, 0.7, 8.5, 12, 1.2);
  }
  for (const [x, w] of [[-9.6, 5.4], [10.6, 5]]) { steps(s, x, 4.5, w - 1.2, 1.2); for (const e of [-1, 1]) s.box(RED, x + (e * w) / 2, 4.3, 0.16, 0.16, 1.2, 2.2); }
  for (const e of [[-13.6, -12.5], [-6.7, -5.9], [7.4, 8.2], [13.3, 14]]) for (const y of [1.6, 2]) s.bar(RED, [e[0], y, 4.3], [e[1], y, 4.3], 0.1);
  // Behind it: a low gallery, a hall toward the back, and a wing on each side.
  s.box(COPPER, 0.4, -6.9, 27, 4.4, 3.5, 3.85); s.box(RED, 0.4, -6.9, 26.4, 3.9, 3.2, 3.5); s.box(STONE, 0.4, -6.9, 25.4, 3.2, -1, 0.9); for (let i = 0; i <= 10; i++) for (const e of [-1, 1]) s.box(RED, 0.4 + (i / 10 - 0.5) * 25, -6.9 + e * 1.5, 0.26, 0.26, 0.9, 3.3); s.box(WHITE, 0.4, -6.9, 24.8, 2.6, 0.9, 3.3);
  put(s, building({ size: [11, 9.6], walls: [10, 6.8], eave: 3.8, top: 5.5, bays: [4, 3], gable: 0.92, deepGable: 0.92, share: 0.08, lift: 0.2 }), { x: 0.6, z: -9.7, turn: 90 });
  put(s, building({ size: [9.4, 7.4], walls: [7.6, 5.2], eave: 3.7, top: 5.2, bays: [4, 2], gable: 0.86, deepGable: 0.86, share: 0.14, lift: 0.25, floor: 0.8 }), { x: -11.2, z: -11.5 });
  put(s, building({ size: [8.6, 7.4], walls: [6.8, 5.2], eave: 3.7, top: 5.2, bays: [4, 2], gable: 0.86, deepGable: 0.86, share: 0.14, lift: 0.25, floor: 0.8 }), { x: 12.2, z: -11.5 });
  // The main hall. Its ridge runs away from the worship hall, with crossed beams at both ends.
  {
    const h = building({ size: [11, 11.8], walls: [8, 7.8], eave: 5.3, top: 8.9, bays: [3, 3], gable: 0.8, deepGable: 0.72, share: 0.2, lift: 0.5, floor: 2, ridgeWide: 0.5 });
    balcony(h, RED, 9.8, 9.6, 2, { tall: 0.8, gap: 1.6 });
    for (const e of [-1, 1]) for (const f of [-1, 1]) { h.bar(RIDGE, [e * 4, 8.3, -f * 1], [e * 4, 10.5, f * 0.9], 0.2, 0.3); h.bar(GOLD, [e * 4, 10.5, f * 0.9], [e * 4, 10.6, f * 0.99], 0.22, 0.32); }
    for (const x of [-2.2, -0.75, 0.75, 2.2]) { h.bar(RIDGE, [x, 9.55, -0.75], [x, 9.55, 0.75], 0.32); for (const f of [-1, 1]) h.bar(GOLD, [x, 9.55, f * 0.75], [x, 9.55, f * 0.8], 0.34); }
    put(s, h, { x: 0.3, z: -20.1, turn: 90 });
  }
  return s.turn(13.5);
}

/** The gate: open below, a room with a railing above, under one roof. */
export function romon() {
  const s = solid(), w = 8.4, d = 5.4;
  s.box(STONE, 0, 0, w + 1.6, d + 1.8, -0.8, 0.35);
  frame(s, w, d, 0.35, 4.6, 3, 2, { open: true, post: RED, thick: 0.46 });
  for (const e of [-1, 1]) { s.box(WHITE, e * 2.8, -0.6, 2.2, 2.9, 0.4, 3.9); for (const f of [-1, 1]) for (const y of [1.3, 2.4]) s.bar(RED, [e * 2.8 - 1.3, y, (f * d) / 2], [e * 2.8 + 1.3, y, (f * d) / 2], 0.16, 0.24); }
  s.box(RED, 0, 0, w, d, 4, 4.7);
  balcony(s, RED, w + 2, d + 2, 5.2, { tall: 0.8, gap: 1.4 });
  frame(s, w - 0.5, d - 0.5, 5.2, 7.4, 3, 2, { post: RED, wall: WHITE, thick: 0.36, rail: 0.25 });
  for (const e of [-1, 0, 1]) for (const f of [-1, 1]) s.box(GREEN, e * 2.63, f * (d / 2 - 0.3), 1.7, 0.12, 5.6, 6.9);
  hall(s, 11.8, 9.9, 7.8, 10.4, { ...roof, body: [w - 0.5, d - 0.5], gable: 0.7, deepGable: 0.62, share: 0.34, deep: 0.7, lift: 0.7, thick: 0.32, ridgeWide: 0.48 });

  return s.turn(13.5);
}
