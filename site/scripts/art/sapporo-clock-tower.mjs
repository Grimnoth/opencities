// Sapporo Clock Tower: a white wooden hall with a red roof. Walls, roofs, chimneys and the tower are from PLATEAU (CC BY 4.0). Windows, boards and dials are estimated.
import { masonry } from "./osaka-kit.mjs";
import { box, lift, sides } from "./masonry.mjs";
import { face, facing, surveyed } from "./sapporo-kit.mjs";

const { PI, cos, sin, max, min, abs } = Math;
const WHITE = "paint #e8e3d2", TRIM = "paint #dbd6c4", GREEN = "paint #55695c", RED = "metal #a3463c", EDGE = "metal #8a3a32", GLASS = "glass #414c52", FOOT = "ashlar #97938a", BRICK = "brick #9a5846", BLACK = "paint #262626", STAR = "paint #b23a3a", BOARD = "paint #38291f", DOOR = "paint #6d5140";
export const CLOCK_TOWER = [43.0626, 141.3536];
const EAVE = 9.55;

/** u runs from the entrance in the west to the back in the east, and v to the north. Meters from CLOCK_TOWER. */
export async function clockTower() {
  const k = masonry(), { s } = k, all = await surveyed("26a05b", CLOCK_TOWER, 11);
  for (const [kind, r] of all) {
    if (kind === "Ground") continue;
    const ys = r.map((p) => p[1]), low = min(...ys), high = max(...ys), x = r.reduce((t, p) => t + p[0] / r.length, 0), z = r.reduce((t, p) => t + p[2] / r.length, 0), tower = x > -12.2 && x < -6.6 && z > 1.1 && z < 6.6 && low > 12.4;
    if (tower || low < 1 && high < 3 || kind === "Wall" && low < 1) continue;
    const w = max(...r.map((p) => p[0])) - min(...r.map((p) => p[0])), d = max(...r.map((p) => p[2])) - min(...r.map((p) => p[2]));
    face(s, w < 1.3 && d < 1.3 && low > 9 ? BRICK : kind === "Roof" ? RED : abs(facing(r)[1]) < 0.3 ? WHITE : TRIM, r);
  }
  const pane = (f, u, w, y0, y1, d, over = 0.45) => {
    k.pane(GLASS, f, u - w / 2, u + w / 2, y0, y1, d); for (let i = 0; i <= 3; i++) { const a = u - w / 2 + ((w - 0.05) * i) / 3; k.pane(WHITE, f, a, a + 0.05, y0, y1, d + 0.02); } for (let i = 1; i < 4; i++) { const y = y0 + ((y1 - y0) * i) / 4, t = i === 2 ? 0.05 : 0.025; k.pane(WHITE, f, u - w / 2, u + w / 2, y - t, y + t, d + 0.02); }
    for (const e of [-1, 1]) k.block(TRIM, f, u + e * (w / 2 + 0.07) - 0.07, u + e * (w / 2 + 0.07) + 0.07, y0 - 0.05, y1 + 0.05, 0, d + 0.06);
    k.block(TRIM, f, u - w / 2 - 0.24, u + w / 2 + 0.24, y0 - 0.17, y0 - 0.02, 0, d + 0.14); if (over) k.slab(TRIM, f, [[u - w / 2 - 0.24, y1], [u + w / 2 + 0.24, y1], [u + w / 2 + 0.24, y1 + 0.14], [u, y1 + over], [u - w / 2 - 0.24, y1 + 0.14]], 0, d + 0.14);
  };
  const boards = (f, u0, u1, y0, y1, gap = 0.6) => { for (let y = y0; y < y1; y += gap) k.pane("paint #cac5b3", f, u0, u1, y, y + 0.05, 0.02); };
  const plan = [[-13.13, -10.38], [-12.45, -10.38], [-12.45, -14.9], [-0.63, -14.9], [-0.63, -10.45], [15.2, -10.45], [15.2, 2.97], [-0.56, 2.97], [-0.53, 7.5], [-12.35, 7.5], [-12.33, 3.05], [-13.13, 3.05]];
  for (const f of sides(plan)) {
    const L = f.long / 2, north = f.out[1] > 0.9, west = f.out[0] < -0.9 && f.long > 10, gable = f.long > 11.5 && f.long < 14;
    k.pane(WHITE, f, -L, L, 0.8, EAVE + 0.2, 0); k.block(FOOT, f, -L - 0.05, L + 0.05, -1, 0.8, -0.2, 0.08); boards(f, -L, L, 1.2, EAVE);
    for (const e of [-1, 1]) k.block(TRIM, f, e > 0 ? L - 0.24 : -L, e > 0 ? L + 0.05 : -L + 0.24, 0.8, EAVE, 0, 0.05);
    k.block(TRIM, f, -L - 0.06, L + 0.06, 5.1, 5.3, 0, 0.1); if (f.long < 1) continue;
    const n = west ? 3 : Math.round(f.long / 2.9), step = f.long / n;
    for (let i = 0; i < n; i++) { const u = (i + 0.5 - n / 2) * step; if (!(west && i === 1)) pane(f, u, 1.05, 1.9, 4.2, 0.05); pane(f, u, 1.05, 6.1, 8.3, 0.05); }
    // A round window high up in the gables.
    if (gable && !west) { k.hoop(TRIM, f, [0, 10.6], [[0.62, 0.02], [0.62, 0.14], [0.46, 0.14]], 18); k.hoop(GLASS, f, [0, 10.6], [[0.46, 0.05], [0.01, 0.05]], 18); }
    void north;
  }
  // The wing at the back.
  for (const f of sides([[15.2, -11.57], [20.32, -11.51], [20.32, -4.56], [15.2, -4.65]])) { if (f.out[0] < -0.9) continue; const L = f.long / 2; k.pane(WHITE, f, -L, L, 0.8, 7.25, 0); k.block(FOOT, f, -L, L, -1, 0.8, -0.2, 0.08); boards(f, -L, L, 1.2, 7); const n = f.long > 6 ? 2 : 1; for (let i = 0; i < n; i++) pane(f, (i + 0.5 - n / 2) * 2.8, 1, 1.9, 4.1, 0.05); }
  // The porch, under a low red roof with a star on its tip.
  const p = box(-15.05, -13.1, -6.2, -1.2);
  k.ledge(FOOT, p, [[0.25, -1], [0.25, 0.5]]); k.lid(FOOT, [[-15.3, -6.45], [-13.1, -6.45], [-13.1, -0.95], [-15.3, -0.95]], 0.5); for (let i = 0; i < 3; i++) s.box(FOOT, -15.5 - i * 0.32, 3.7, 0.34, 4, -1, 0.36 - i * 0.16);
  for (const n of [-6, -4.5, -2.9, -1.4]) { s.box(WHITE, -14.9, -n, 0.24, 0.24, 0.5, 3.1); if (n === -6 || n === -1.4) s.box(WHITE, -13.3, -n, 0.24, 0.24, 0.5, 3.1); }
  s.box(WHITE, -14.05, 3.7, 2.3, 5.4, 3, 3.3); s.box(TRIM, -14.2, 3.7, 2.7, 6.1, 3.3, 3.42);
  s.skin(RED, [lift(box(-15.7, -13.1, -6.85, -0.55), 3.42), lift(box(-13.85, -13.1, -4.35, -3.05), 4.6)]);
  const front = sides(plan).find((g) => g.out[0] < -0.9 && g.long > 10);
  const star = (u, y, r, d) => { const p = Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, q = i % 2 ? r * 0.4 : r; return [u + q * cos(a), y + q * sin(a)]; }); k.slab(STAR, front, [1, 3, 5, 7, 9].map((i) => p[i]), d, d + 0.05); for (const i of [0, 2, 4, 6, 8]) k.slab(STAR, front, [p[(i + 9) % 10], p[i + 1], p[i]].reverse(), d, d + 0.05); };
  k.slab(TRIM, front, [[-0.42, 4.45], [0.42, 4.45], [0, 5.25]], 0.62, 0.74); star(0, 4.72, 0.17, 0.74);
  // The front gable: its edges, a dark board, which stays blank, and a small triangle with two red stars.
  for (const e of [-1, 1]) s.bar(TRIM, front.at(e * 6.75, 9.5, 0.1), front.at(0, 13.24, 0.1), 0.22, 0.3);
  k.slab(TRIM, front, [[-1.75, 12.3], [1.75, 12.3], [0, 13.28]], 0, 0.28); for (const e of [-1, 1]) star(e * 0.5, 12.58, 0.2, 0.28);
  k.block(BOARD, front, -1.1, 1.1, 11.1, 11.85, 0, 0.16);
  { const f = sides(plan).find((g) => g.out[0] < -0.9 && g.long > 10); k.pane(DOOR, f, -0.95, 0.95, 0.5, 2.8, 0.05); k.pane(GLASS, f, -0.8, 0.8, 1.7, 2.6, 0.08); for (const u of [-0.95, 0, 0.95]) k.block(TRIM, f, u - 0.07, u + 0.07, 0.5, 2.9, 0, 0.13); }

  // The tower: boards, louvers, a dial on each side, and a low red roof with a small gable over every dial.
  const T = [-9.38, -3.8], R = 1.72, base = box(T[0] - R - 0.12, T[0] + R + 0.12, T[1] - R - 0.12, T[1] + R + 0.12), body = box(T[0] - R, T[0] + R, T[1] - R, T[1] + R);
  for (const f of sides(base)) { const L = f.long / 2; k.pane(WHITE, f, -L, L, 11.5, 14.7, 0); boards(f, -L, L, 11.8, 14.6, 0.45); for (const e of [-1, 1]) k.block(TRIM, f, e > 0 ? L - 0.24 : -L, e > 0 ? L + 0.05 : -L + 0.24, 11.5, 14.7, 0, 0.06); }
  k.ledge(TRIM, base, [[0, 14.55], [0.28, 14.7], [0.34, 14.95], [-0.15, 15.05]]);
  const dial = [];
  for (const f of sides(body)) {
    k.pane(WHITE, f, -R, R, 14.9, 18.1, 0); for (const e of [-1, 1]) k.block(TRIM, f, e > 0 ? R - 0.22 : -R, e > 0 ? R + 0.04 : -R + 0.22, 15, 18.1, 0, 0.06);
    const c = 16.62; dial.push(f);
    k.hoop(TRIM, f, [0, c], [[1.02, 0], [1.02, 0.14], [0.84, 0.14]], 32); k.hoop("lamp #f3f1e8", f, [0, c], [[0.84, 0.08], [0.01, 0.08]], 32); k.hoop(BLACK, f, [0, c], [[0.83, 0.1], [0.79, 0.1]], 32); k.hoop(BLACK, f, [0, c], [[0.56, 0.1], [0.545, 0.1]], 32);
    // Strokes for the hours, and hands of 63 and 85 cm at ten past ten.
    for (let i = 0; i < 12; i++) { const a = PI / 2 - (i * PI) / 6, n = [3, 1, 2, 3, 3, 2, 3, 4, 4, 3, 2, 3][i]; for (let j = 0; j < n; j++) { const t = (j - (n - 1) / 2) * 0.052, at = (r) => [r * cos(a) - t * sin(a), c + r * sin(a) + t * cos(a)]; s.bar(BLACK, f.at(...at(0.585), 0.1), f.at(...at(0.765), 0.1), 0.026, 0.02); } }
    for (const [turn, long, w] of [[10 / 12 + 10 / 720, 0.55, 0.07], [10 / 60, 0.78, 0.05]]) { const a = PI / 2 - turn * 2 * PI; s.bar(BLACK, f.at(-0.12 * cos(a), c - 0.12 * sin(a), 0.13), f.at(long * cos(a), c + long * sin(a), 0.13), w, 0.03); }
  }
  k.ledge(TRIM, body, [[0, 17.95], [0.35, 18.05], [0.62, 18.2], [0.7, 18.35]]); 
  const eave = box(T[0] - R - 0.72, T[0] + R + 0.72, T[1] - R - 0.72, T[1] + R + 0.72), top = 19.75;
  s.skin(RED, [eave.map(([x, n]) => [x, 18.35, -n]), box(T[0] - 0.42, T[0] + 0.42, T[1] - 0.42, T[1] + 0.42).map(([x, n]) => [x, top, -n])]);
  for (const f of sides(eave)) { k.slab(TRIM, f, [[-1.1, 18.3], [1.1, 18.3], [0, 18.95]], -0.3, 0.02); for (const e of [-1, 1]) { const a = f.at(e * 1.3, 18.3, 0.12), b = f.at(0, 19.08, 0.12), c = f.at(0, 19.08, -1.35); e > 0 ? s.tri(RED, a, c, b) : s.tri(RED, a, b, c); s.bar(EDGE, a, b, 0.1, 0.12); } }
  k.square(EDGE, ...T, [[0.5, 19.65], [0.5, 19.78], [0.38, 19.85], [0.02, 20.5]]);
  void GREEN;
  s.turn(11);
  return k;
}
