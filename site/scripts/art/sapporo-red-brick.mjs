// The Former Hokkaido Government Office in Sapporo, the "Red Brick": roofs, chimneys, corner bays and the eight-sided tower are from PLATEAU (CC BY 4.0). Windows, bands and doors are estimated: typical ones of its time, evenly spaced.
import { masonry } from "./osaka-kit.mjs";
import { grow, sides } from "./masonry.mjs";
import { round } from "./tools.mjs";
import { face, facing, surveyed } from "./sapporo-kit.mjs";

const { PI, cos, sin, max, min, abs, round: near } = Math;
const BRICK = "brick #a4523d", STONE = "stone #cfc8b8", BASE = "ashlar #a9a393", SLATE = "slate #595f66", COPPER = "copper #8c5b45", DARK = "copper #6d4534", GLASS = "glass #3f4a50", SASH = "paint #e9e6dc", WOOD = "paint #5b4032";
export const RED_BRICK = [43.0639, 141.348];

/** u runs along the front's depth to the east, where the entrance is, and v to the north. Meters from RED_BRICK. */
export async function redBrick() {
  const k = masonry(), { s } = k, all = await surveyed("41bc5c", RED_BRICK, 10.5), EAVE = 15.2, cx = 0.48, cn = 4.55;
  // Everything above the eaves, piece by piece.
  for (const [kind, r] of all) {
    if (kind === "Ground") continue;
    const ys = r.map((p) => p[1]), low = min(...ys), high = max(...ys), mid = r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] - p[2] / r.length], [0, 0]), dome = Math.hypot(mid[0] - cx, mid[1] - cn) < 5.2 && low > 18;
    if (dome || high < EAVE - 0.1) continue;
    const n = facing(r), chimney = kind === "Wall" && high > 20, flat = abs(n[1]) > 0.99;
    if (kind === "Wall" && low < 1 && high < EAVE + 0.3) continue;
    face(s, kind === "Roof" ? (flat && high > 22.3 ? STONE : SLATE) : chimney ? BRICK : kind === "Wall" ? SASH : BRICK, r);
  }
  const plan = [[18.8, -23.35], [18.8, -8.88], [11.6, -8.88], [11.6, -0.9], [17.85, -0.9], [17.85, 10.38], [11.6, 10.38], [11.6, 18.19], [18.68, 18.19], [18.68, 32.94], [13.37, 32.94], [13.37, 34.3], [11.33, 36.44], [8, 36.44], [5.97, 34.32], [5.9, 32.9], [-6.79, 32.85], [-6.79, 34.16], [-8.55, 36.4], [-11.95, 36.38], [-14.23, 34.2], [-14.23, 32.8], [-19.62, 32.8], [-19.62, 18.12], [-10.43, 18.12], [-10.42, -8.95], [-19.5, -8.95], [-19.5, -23.41], [-13.82, -23.41], [-13.52, -25.46], [-11.83, -27.45], [-8.13, -27.17], [-6.6, -25.3], [-6.6, -23.38], [6.03, -23.36], [6.03, -25.24], [7.47, -27.17], [11.18, -27.38], [13.05, -25.58], [13.29, -23.34]];
  const window = (f, u, w, y0, y1, d) => {
    k.pane(GLASS, f, u - w / 2, u + w / 2, y0, y1, d); const bar = (a, b, c, e, o = 0.05) => k.block(SASH, f, a, b, c, e, d, d + o);
    bar(u - w / 2, u - w / 2 + 0.09, y0, y1); bar(u + w / 2 - 0.09, u + w / 2, y0, y1); bar(u - w / 2, u + w / 2, y1 - 0.1, y1); bar(u - w / 2, u + w / 2, y0, y0 + 0.1); bar(u - w / 2, u + w / 2, (y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05); bar(u - 0.035, u + 0.035, y0, y1);
  };
  for (const f of sides(plan)) {
    const L = f.long / 2, bay = f.long < 4, deep = f.long < 1.6, front = f.out[0] > 0.9 && f.long > 11 && f.mid[1] > 0 && f.mid[1] < 10, n = deep ? 0 : bay ? 1 : max(1, near(f.long / 3.1)), step = f.long / max(1, n), holes = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n / 2) * step, w = bay ? 1.05 : 1.25;
      for (const [y0, y1, rise] of [[3.1, 6.3, 0.28], [8.9, 12.3, 0.28]]) { if (front && y0 < 4 && abs(u) < 5) continue; holes.push({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.32, arch: true, rise, side: BRICK, fill: (h, d) => window(f, u, w, y0, y1, d) }); k.block(STONE, f, u - w / 2 - 0.2, u + w / 2 + 0.2, y0 - 0.25, y0, 0, 0.16); k.slab(STONE, f, [[u - 0.2, y1 - 0.02], [u + 0.2, y1 - 0.02], [u + 0.28, y1 + 0.5], [u - 0.28, y1 + 0.5]], 0, 0.12); for (const e of [-1, 1]) k.block(STONE, f, u + e * (w / 2 + 0.2) - 0.2, u + e * (w / 2 + 0.2) + 0.2, y1 - 0.3, y1 + 0.05, 0, 0.09); }
      if (!front) { k.block(BASE, f, u - 0.6, u + 0.6, 0.35, 1.35, 0.1, 0.17); k.pane(GLASS, f, u - 0.45, u + 0.45, 0.5, 1.2, 0.19); }
    }
    if (front) for (const u of [-3.4, 0, 3.4]) holes.push({ u0: u - 1.25, u1: u + 1.25, y0: 1.9, y1: 6.2, arch: true, deep: 1.1, side: STONE, fill: (h, d) => { k.pane(WOOD, f, h.u0, h.u1, h.y0, h.y1, d); k.pane(GLASS, f, h.u0 + 0.3, h.u1 - 0.3, 4.6, 5.5, d + 0.03); k.block(SASH, f, h.u0, h.u1, 4.3, 4.5, d, d + 0.08); } });
    k.wall(BRICK, f, -L, L, 1.9, 14.3, 0, holes);
    // A stone foot, and pale bands that run all around.
    k.block(BASE, f, -L - 0.1, L + 0.1, -1.2, 1.7, -0.2, 0.12); k.block(STONE, f, -L - 0.12, L + 0.12, 1.7, 1.95, -0.2, 0.18);
    k.block(STONE, f, -L - 0.12, L + 0.12, 7.35, 7.65, -0.1, 0.16); k.block(STONE, f, -L - 0.06, L + 0.06, 8.0, 8.12, -0.1, 0.08);
    k.block(STONE, f, -L - 0.1, L + 0.1, 13.35, 13.6, -0.1, 0.14);
    if (f.long > 1.6) k.row(BRICK, f, -L, L, 0.75, 0.36, 13.85, 14.35, 0, 0.3);
    // Pale stones at the corners.
    if (f.long > 5) for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const y = 2.1 + i * 1.02, w = i % 2 ? 0.85 : 0.5; if (y > 6.7 && y < 8) continue; k.block(STONE, f, e > 0 ? L - w : -L, e > 0 ? L + 0.05 : -L + w, y, y + 0.42, 0, 0.05); }
  }
  k.ledge(STONE, plan, [[0.02, 14.3], [0.3, 14.45], [0.34, 14.75], [0.62, 14.9], [0.66, 15.2], [-0.4, 15.32]]);
  // Caps on the chimneys.
  for (const [kind, r] of all) if (kind === "Roof") { const y = max(...r.map((p) => p[1])), xs = r.map((p) => p[0]), zs = r.map((p) => p[2]), w = max(...xs) - min(...xs), d = max(...zs) - min(...zs); if (y > 22.2 && y < 28 && w * d < 9 && min(...r.map((p) => p[1])) > y - 0.1) { const x = (max(...xs) + min(...xs)) / 2, z = (max(...zs) + min(...zs)) / 2; s.box(STONE, x, z, w + 0.36, d + 0.36, y - 0.5, y - 0.2); s.box(BRICK, x, z, w + 0.1, d + 0.1, y - 0.2, y + 0.12); } }
  // Flat porches over the doors on the short sides.
  for (const [x, n, w, d, out] of [[0.01, 34.4, 5.2, 3.05, 1], [-0.05, -24.6, 5.2, 2.45, -1]]) { s.box(STONE, x, -n, w + 0.5, d + 0.5, 5.6, 6.3); s.box(SLATE, x, -n, w, d, 6.3, 6.5); for (const e of [-1, 1]) s.box(STONE, x + e * (w / 2 - 0.3), -(n + out * (d / 2 - 0.3)), 0.55, 0.55, -1, 5.6); s.box(BASE, x, -n, w, d, -1, 0.5); }
  // The tower with eight sides under a copper dome.
  const eight = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * PI) / 4; return [cx + 4.35 * cos(a), cn + 4.35 * sin(a)]; });
  for (const f of sides(eight)) {
    const L = f.long / 2;
    k.wall(BRICK, f, -L, L, 17, 26, 0, [{ u0: -0.75, u1: 0.75, y0: 22, y1: 25, deep: 0.3, arch: true, side: BRICK, fill: (h, d) => window(f, 0, 1.5, 22, 25, d) }]);
    for (const e of [-1, 1]) k.block(STONE, f, e * (L - 0.16) - 0.16, e * (L - 0.16) + 0.16, 18.5, 26, 0, 0.1);
    k.hoop(STONE, f, [0, 24.25], [[1.02, 0], [1.02, 0.12], [0.75, 0.12]], 14, 0, 0.5); k.block(STONE, f, -1.1, 1.1, 21.7, 21.98, 0, 0.18); k.row(STONE, f, -L, L, 0.55, 0.26, 25.45, 25.9, 0, 0.25);
  }
  k.ledge(STONE, eight, [[0.02, 20.9], [0.22, 21], [0.22, 21.3], [0.02, 21.4]]); k.ledge(STONE, eight, [[0.02, 25.8], [0.45, 26.05], [0.55, 26.45], [-0.5, 26.6]]);
  const o = (r, y) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI, q = ((i % 3) - 0) / 3, flat = cos(PI / 8) / cos((((a % (PI / 4)) + PI / 4) % (PI / 4)) - PI / 8); return [cx + r * flat * cos(a + PI / 8), y, -cn - r * flat * sin(a + PI / 8)]; });
  s.skin(COPPER, [[4.45, 26.55], [4.42, 27.4], [4.25, 28.6], [3.95, 29.7], [3.5, 30.75], [2.95, 31.6], [2.3, 32.3], [1.75, 32.75]].map(([r, y]) => o(r, y)));
  k.turned(DARK, cx, cn, [[1.75, 32.7], [1.85, 32.8], [1.85, 33.05], [0.2, 33.1]], 16);
  // The prefecture gives the tower's roof 6.5 m, and 15 m with its flagpole.
  k.turned("paint #d9d6cb", cx, cn, [[0.12, 33], [0.07, 41.4], [0.16, 41.5], [0.16, 41.62], [0.02, 41.7]], 8);
  for (let i = 0; i < 8; i++) { const list = [[4.6, 26.6], [4.4, 28.6], [3.65, 30.75], [2.42, 32.3], [1.8, 32.8]].map(([r, y]) => { const a = ((i + 0.5) * PI) / 4; return [cx + r * cos(a), y, -cn - r * sin(a)]; }); for (let j = 0; j < 4; j++) s.bar(DARK, list[j], list[j + 1], 0.16); }
  s.turn(10.5);
  return k;
}
