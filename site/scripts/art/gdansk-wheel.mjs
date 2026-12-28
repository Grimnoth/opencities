// The AmberSky wheel on Ołowianka in Gdańsk, the one that opened in 2026: 53 m tall, with 30 closed gondolas.
// Its size is published by the maker. It is newer than Poland's open surface model, so its facing, legs, spokes and lights are read off two open photos from 2026 on Wikimedia Commons.
// Run with: node site/scripts/art/gdansk-wheel.mjs
import { draw, studio } from "./gdansk-mariacka-gate.mjs";

const { PI, cos, sin } = Math, WHITE = "paint #eeeeea", STEEL = "metal #c9ccca", DARK = "paint #2c3338", GLASS = "glass #4c5f69", LIGHT = "neon #ffd6d2", TAR = "concrete #8f8b83", WOOD = "paint #8a6a4c";
function wheel() {
  // x runs along the wheel's plane, nearly south to north, and z along its axle, toward the river when positive.
  const at = [478015, 721013], { k, s } = studio(at, at, [1, 0]), A = (-4 * PI) / 180, up = (x, y, z) => [-sin(A) * x - cos(A) * z, y, -(cos(A) * x - sin(A) * z)], P = (x, z) => { const [e, , n] = up(x, 0, z); return [e, -n]; };
  const HUB = 28.1, R = 24.8, N = 30, ring = (r, i, n = 60) => [r * cos((i * 2 * PI) / n + PI / 2), HUB + r * sin((i * 2 * PI) / n + PI / 2)];
  for (const z of [0.85, -0.85]) for (let i = 0; i < 60; i++) { const [a, b] = [ring(R, i), ring(R, i + 1)], [c, d] = [ring(R - 1.1, i), ring(R - 1.1, i + 1)]; s.bar(WHITE, up(...a, z), up(...b, z), 0.2); s.bar(WHITE, up(...c, z), up(...d, z), 0.13); s.bar(WHITE, up(...(i % 2 ? a : c), z), up(...(i % 2 ? d : b), z), 0.07); s.bar(LIGHT, up(...ring(R + 0.02, i + 0.15), z * 1.16), up(...ring(R + 0.02, i + 0.85), z * 1.16), 0.2); }
  for (let i = 0; i < 60; i += 2) s.bar(WHITE, up(...ring(R, i), -0.85), up(...ring(R, i), 0.85), 0.12);
  // Fifteen spokes, each a narrow truss that widens toward the hub
  for (let i = 0; i < 15; i++) { const q = (r, z) => up(...ring(r, i, 15), z), w = (r) => 0.45 + (1 - r / R) * 0.9; for (const j of [-1, 1]) s.bar(WHITE, q(1.6, j * w(1.6)), q(R - 1.1, j * w(R)), 0.13); for (let r = 2.5, n = 0; r < R - 3; r += 2.2, n++) { const j = n % 2 ? 1 : -1; s.bar(WHITE, q(r, j * w(r)), q(r + 2.2, -j * w(r + 2.2)), 0.06); } s.bar(LIGHT, q(4, w(4) + 0.1), q(R - 2, w(R) + 0.1), 0.09); s.bar(LIGHT, q(4, -w(4) - 0.1), q(R - 2, -w(R) - 0.1), 0.09); }
  s.bar(STEEL, up(0, HUB, -3.1), up(0, HUB, 3.1), 1.3); for (const z of [-1.5, 1.5]) for (let i = 0; i < 20; i++) s.bar(WHITE, up(...ring(1.75, i, 20), z), up(...ring(1.75, i + 1, 20), z), 0.3);
  // Closed gondolas that hang level, each lit inside
  for (let i = 0; i < N; i++) {
    const [x, y] = ring(R + 0.1, i, N), Y = y - 1.05, box = (m, w, d, y0, y1, w1 = w, d1 = d) => { const a = [[-w, -d], [w, -d], [w, d], [-w, d]], b = [[-w1, -d1], [w1, -d1], [w1, d1], [-w1, d1]]; s.skin(m, [a.map(([u, z]) => up(x + u, Y + y0, z)).reverse(), b.map(([u, z]) => up(x + u, Y + y1, z)).reverse()], { cap: true }); };
    box(WHITE, 0.55, 0.7, -0.95, -0.5, 0.85, 0.98); box(GLASS, 0.85, 0.98, -0.5, 0.75, 0.8, 0.92); box(WHITE, 0.85, 0.98, 0.75, 1.05, 0.45, 0.6); box(LIGHT, 0.88, 1.01, -0.56, -0.48); s.bar(STEEL, up(x, y, -0.95), up(x, y, 0.95), 0.12); for (const u of [-0.83, 0.83]) for (const z of [-0.96, 0.96]) s.bar(WHITE, up(x + u, Y - 0.5, z), up(x + u * 0.97, Y + 0.75, z * 0.95), 0.08);
  }
  // Four splayed legs on each side, tied together near the ground
  for (const z of [-1, 1]) { for (const [x, o, w] of [[-11.5, 5.6, 0.6], [-6.5, 7.4, 0.5], [6.5, 7.4, 0.5], [11.5, 5.6, 0.6]]) { s.bar(WHITE, up(x * 0.06, HUB, z * 2.7), up(x, 0.4, z * o), w); s.bar(TAR, up(x, -0.6, z * o), up(x, 0.75, z * o), 1.3); } s.bar(WHITE, up(-10.4, 2.9, z * 5.3), up(10.4, 2.9, z * 5.3), 0.24); for (const j of [-1, 1]) s.bar(WHITE, up(j * 7.3, 10.3, z * 4.6), up(j * 4.15, 10.3, z * 5.7), 0.2); }
  // The boarding deck under the wheel, with steps, railings and a ticket booth
  const lid = (m, x0, x1, z0, z1, y0, y1) => { const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map((v) => P(...v)).reverse(); c.forEach((a, i) => { const b = c[(i + 1) % 4], e = ([p, q], y) => [p, y, -q]; s.quad(m, e(a, y0), e(b, y0), e(b, y1), e(a, y1)); }); k.lid(m, c, y1); };
  lid(TAR, -9, 9, -3.6, 3.6, -0.6, 0.55); lid(WOOD, -8.8, 8.8, -3.4, 3.4, 0.55, 0.62); for (const z of [-3.4, 3.4]) { for (const y of [1.1, 1.62]) for (const [a, b] of [[-8.8, -2], [2, 8.8]]) s.bar(STEEL, up(a, y, z), up(b, y, z), 0.05); for (let x = -8.8; x <= 8.8; x += 1.7) if (Math.abs(x) >= 2) s.bar(STEEL, up(x, 0.6, z), up(x, 1.62, z), 0.05); for (let i = 0; i < 3; i++) lid(TAR, -2, 2, z > 0 ? 3.6 + i * 0.35 : -3.95 - i * 0.35, z > 0 ? 3.95 + i * 0.35 : -3.6 - i * 0.35, -0.6, 0.42 - i * 0.15); }
  lid(WHITE, 13.4, 17.4, -1.6, 1.6, -0.6, 2.7); lid(DARK, 13.1, 17.7, -2, 2, 2.7, 2.95); lid(GLASS, 13.7, 17.1, 1.6, 1.66, 1.05, 2.3); lid(LIGHT, 13.5, 17.3, 2, 2.05, 2.72, 2.9);
  return { s, at, zero: 2.2, building: "w176327993", name: "AmberSky", extra: ["--open"], notes: "Drawn by site/scripts/art/gdansk-wheel.mjs. The wheel opened in 2026, after GUGiK's open surface model was flown, so its 53 m height and 30 gondolas are the maker's published numbers. Its facing is worked out from two open photos of 2026 on Wikimedia Commons, taken from the south and from the west, and may be off by about 10 degrees. Its legs, 15 spokes and lights are read off the same photos. The gondolas' shape, the boarding deck and the ticket booth are estimated." };
}
await draw({ wheel });
