// The Dôme des Invalides in Paris, drawn in code: Jules Hardouin-Mansart's church with its two-story drum, gilded dome, lantern and spire.
// The plan follows OpenStreetMap. The roofs, the drum, the buttresses, the curve of the dome and the lantern are measured from IGN's LiDAR HD (0.5 m grid).
// The scan misses the thin spire, so its top follows the published height of 107 m. Columns, windows and ornament are drawn from openly licensed photos on Wikimedia Commons, and simplified.
// Run with: node site/scripts/art/invalides.mjs places/fr/paris
// Or save it as a file: node site/scripts/art/invalides.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, lift, masonry, sides } from "./masonry.mjs";
import { along, shape } from "./tools.mjs";

const { PI, cos, sin, max, min, round, sqrt, hypot } = Math, RAD = PI / 180;
/** The middle of the dome. x runs along the south front toward the east, y toward the north. TURN is counterclockwise from true east. Heights are meters above the street, 38.6 m above the sea. */
const AT = [48.855025, 2.312542], TURN = -4.35;

const WALL = "ashlar #d6c7a5", STONE = "stone #dccfb0", SHADE = "stone #c3b593", DRUM = "flood #d6c7a5", TRIM = "flood #dccfb0", DARK = "stone #8f8877", LEAD = "lead #878e92", OLD = "lead #6b6f74", GOLD = "gold #d9a838", RICH = "gold #c8922a", GREEN = "copper #4f7a6b", GLASS = "metal #37444a", BARS = "metal #20272b", DOOR = "paint #4a3a26", HOLE = "metal #22201c";

/** The curve of the dome, as [height, radius], from the scan. */
const CURVE = [[55, 14.15], [57.2, 13.95], [59.7, 13.05], [62.3, 12.05], [64.7, 10.85], [66.1, 9.9], [67.4, 8.9], [68.3, 8], [69.3, 6.9], [70.1, 5.9], [70.7, 4.9]];
/** A front seen from outside, `r` meters from the middle toward `a` degrees (0 is east, 90 north). */
const facing = (a, r, [x, y] = [0, 0]) => { const c = cos(a * RAD), e = sin(a * RAD), mid = [x + r * c, y + r * e]; return { out: [c, e], mid, at: (u, h, d = 0) => [mid[0] - e * u + c * d, h, -(mid[1] + c * u + e * d)] }; };
const south = (x, y) => facing(-90, 0, [x, y]), east = (x, y) => facing(0, 0, [x, y]), west = (x, y) => facing(180, 0, [x, y]);

export function invalides() {
  const k = masonry(), s = k.s, { quad } = s;
  /** A straight bar whose sides face outward. */
  const beam = (m, ...o) => { const t = shape(); t.bar(m, ...o); const p = t.sets.get(m); for (let i = 0; i < p.length; i += 9) s.tri(m, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6)); };
  /** A block that is also seen from behind. */
  const solid = (m, f, u0, u1, y0, y1, d0, d1) => { k.block(m, f, u0, u1, y0, y1, d0, d1); quad(m, f.at(u1, y0, d0), f.at(u0, y0, d0), f.at(u0, y1, d0), f.at(u1, y1, d0)); };
  const spin = (a, r, h) => [r * cos(a * RAD), h, -r * sin(a * RAD)];
  /** A round surface from [radius, height] steps, from the bottom up. */
  const lathe = (m, steps, n = 72, mid = [0, 0], wide = [1, 1], from = 0, to = 360) => { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((q) => (from + ((to - from) * q) / n) * RAD), at = (t, [r, h]) => [mid[0] + r * wide[0] * cos(t), h, -(mid[1] + r * wide[1] * sin(t))]; for (let j = 0; j + 1 < steps.length; j++) quad(m, at(a, steps[j]), at(b, steps[j]), at(b, steps[j + 1]), at(a, steps[j + 1])); } };
  /** A rounded piece of carving on a front. */
  const lump = (m, f, u, y, d, r, h = r, out = r * 0.8) => { const n = 7, ring = (q, o) => Array.from({ length: n }, (_, i) => f.at(u + q * r * cos((i / n) * 2 * PI), y + q * h * sin((i / n) * 2 * PI), d + o)), a = ring(1, 0), b = ring(0.7, out * 0.7), c = f.at(u, y, d + out); for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(m, a[i], a[j], b[j], b[i]); s.tri(m, b[i], b[j], c); } };
  /** A leaded window with thin bars, behind an opening. */
  const glazed = (bars, rows) => (h, e) => {
    const f = h.f, r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, rise = h.rise ?? r, top = h.arch ? h.y1 - rise : h.y1, high = (u) => (h.arch ? top + rise * sqrt(max(0, 1 - ((u - c) / r) ** 2)) : top);
    k.pane(GLASS, f, h.u0, h.u1, h.y0, top, e);
    if (h.arch) k.slab(GLASS, f, Array.from({ length: 13 }, (_, i) => [c + r * cos((i / 12) * PI), top + rise * sin((i / 12) * PI)]), e - 0.05, e);
    for (let i = 1; i <= bars; i++) { const u = h.u0 + (2 * r * i) / (bars + 1); k.pane(BARS, f, u - 0.04, u + 0.04, h.y0, high(u) - 0.03, e + 0.05); }
    for (let i = 1; i <= rows; i++) { const y = h.y0 + ((top - h.y0) * i) / rows; k.pane(BARS, f, h.u0, h.u1, y - 0.04, y + 0.04, e + 0.05); }
  };
  const hole = (f, u, w, y0, y1, o = {}) => ({ f, u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.5, side: SHADE, fill: glazed(o.bars ?? 3, o.rows ?? 6), ...o });
  /** A raised frame around an opening. */
  const frame = (m, f, u, w, y0, y1, d, t = 0.35) => { for (const e of [-1, 1]) k.block(m, f, u + e * (w / 2 + t / 2) - t / 2, u + e * (w / 2 + t / 2) + t / 2, y0, y1, d, d + 0.16); k.block(m, f, u - w / 2 - t, u + w / 2 + t, y1, y1 + t, d, d + 0.2); };
  /** A column with its base and leafy capital. */
  const column = (m, x, y, r, y0, y1, n = 14) => {
    k.square(m, x, y, [[r * 1.4, y0], [r * 1.4, y0 + r * 0.45]]);
    k.turned(m, x, y, [[r * 1.35, y0 + r * 0.45], [r * 1.35, y0 + r * 0.7], [r * 1.1, y0 + r * 0.95], [r, y0 + r * 1.1], [r, y0 + (y1 - y0) * 0.35], [r * 0.86, y1 - r * 2.4], [r * 0.98, y1 - r * 2.3], [r * 0.9, y1 - r * 2.15], [r * 1.12, y1 - r * 1.5], [r * 1.02, y1 - r * 1.4], [r * 1.4, y1 - r * 0.45]], n);
    k.square(m, x, y, [[r, y1 - r * 0.45], [r * 1.42, y1 - r * 0.45], [r * 1.42, y1]]);
  };
  const flat = (m, f, u, w, y0, y1, d, out = 0.22) => { k.block(m, f, u - w / 2, u + w / 2, y0, y1, d, d + out); k.block(m, f, u - w * 0.58, u + w * 0.58, y0, y0 + 0.5, d, d + out + 0.12); k.block(m, f, u - w * 0.55, u + w * 0.55, y1 - 1.2, y1 - 0.45, d, d + out + 0.1); k.block(m, f, u - w * 0.62, u + w * 0.62, y1 - 0.45, y1, d, d + out + 0.2); };
  /** The steps of an entablature between two heights, `o` meters out from the wall. */
  const order = (y0, y1, o = 1) => { const h = y1 - y0; return [[0, y0], [0.1, y0], [0.1, y0 + h * 0.3], [0.2, y0 + h * 0.33], [0.05, y0 + h * 0.36], [0.05, y0 + h * 0.64], [0.35 * o, y0 + h * 0.7], [0.4 * o, y0 + h * 0.8], [o, y0 + h * 0.83], [1.1 * o, y1], [0, y1 + 0.08]]; };
  /** Stone railing along a front, on a plain foot. */
  const railing = (m, f, u0, u1, y, d) => { solid(m, f, u0, u1, y, y + 0.22, d - 0.4, d); solid(m, f, u0, u1, y + 0.95, y + 1.18, d - 0.42, d + 0.04); const n = max(1, round((u1 - u0) / 4.5)); for (let i = 0; i <= n; i++) { const u = u0 + 0.3 + ((u1 - u0 - 0.6) * i) / n; solid(m, f, u - 0.3, u + 0.3, y + 0.2, y + 0.97, d - 0.42, d + 0.02); } const c = max(1, round((u1 - u0) / 0.42)); for (let i = 0; i < c; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / c; solid(m, f, u - 0.1, u + 0.1, y + 0.22, y + 0.95, d - 0.3, d - 0.1); } };

  // ---- The square body: two stories, each with its own order and entablature.
  const LOW = 13.1, MID = 15, HIGH = 25.2, EDGE = 28, BODY = box(-25.2, 25, -25, 25.4);
  const cornices = (plan, skip = []) => { for (const [a, b, o] of [[LOW, MID, 0.7], [HIGH, EDGE - 0.4, 0.9]]) k.ledge(STONE, plan, order(a, b, o)); k.ledge(STONE, plan, [[0, 0], [0.35, 0], [0.35, 1.9], [0.2, 2.3], [0, 2.4]]); sides(plan).forEach((f, i) => { if (!skip.includes(i)) k.row(SHADE, f, -f.long / 2, f.long / 2, 0.75, 0.34, HIGH + 1.75, HIGH + 2, 0.3, 0.75); }); };
  const story = (f, u0, u1, low, high) => { k.wall(WALL, f, u0, u1, 0, MID, 0, low); k.wall(WALL, f, u0, u1, MID, EDGE, 0, high); for (const h of [...low, ...high]) if (!h.plain) frame(STONE, f, (h.u0 + h.u1) / 2, h.u1 - h.u0, h.y0, h.y1, 0); };
  const [S, E, , W] = sides(BODY);
  for (const f of [E, W]) {
    const at = [-17.6, 17.6]; story(f, -f.long / 2, f.long / 2, at.map((u) => hole(f, u, 3, 4.2, 10.6, { arch: true, rise: 0.5 })), at.map((u) => hole(f, u, 3, 17.6, 23, { arch: true, rise: 0.5 })));
    for (const u of [-24.2, -11.2, 11.2, 24.2]) { flat(STONE, f, u, 1.3, 2.4, LOW, 0); flat(STONE, f, u, 1.2, MID + 0.6, HIGH, 0); }
    for (const e of [-1, 1]) railing(STONE, f, e > 0 ? 10 : -f.long / 2, e > 0 ? f.long / 2 : -10, EDGE - 0.3, 0.2);
  }
  { const at = [-23.2, 23.2]; story(S, -25.1, 25.1, [], [-17.5, 17.5].map((u) => hole(S, u, 3.2, 17.4, 22.6, { arch: true, rise: 0.5 }))); for (const u of at) { flat(STONE, S, u, 1.3, 2.4, LOW, 0); flat(STONE, S, u, 1.2, MID + 0.6, HIGH, 0); } for (const e of [-1, 1]) railing(STONE, S, e > 0 ? 13.4 : -25.1, e > 0 ? 25.1 : -13.4, EDGE - 0.3, 0.2); }
  { const f = facing(90, 0, [-0.1, 25.4]); story(f, -25.1, 25.1, [], []); for (const e of [-1, 1]) railing(STONE, f, e > 0 ? 12 : -25.1, e > 0 ? 25.1 : -12, EDGE - 0.3, 0.2); }
  cornices(BODY);
  // The arms of the cross stand forward on both sides, under a low gable.
  for (const [plan, f] of [[box(24, 27, -9.4, 9.4), east(27, 0)], [box(-27.3, -24, -9.4, 9.4), west(-27.3, 0)]]) {
    story(f, -9.4, 9.4, [hole(f, 0, 4.2, 3.6, 11, { arch: true, rise: 0.9 })], [hole(f, 0, 4.6, 17, 23.4, { arch: true, rise: 0.9 })]);
    for (const [i, g] of sides(plan).entries()) if (hypot(g.out[0] - f.out[0], g.out[1] - f.out[1]) > 0.1 && i !== 1 && i !== 3) k.pane(WALL, g, -g.long / 2, g.long / 2, 0, EDGE, 0);
    cornices(plan); for (const u of [-8.5, -4.6, 4.6, 8.5]) { flat(STONE, f, u, 1.3, 2.4, LOW, 0); flat(STONE, f, u, 1.2, MID + 0.6, HIGH, 0); }
    k.slab(STONE, f, [[-5.8, EDGE - 0.3], [5.8, EDGE - 0.3], [0, EDGE + 2.7]], -3, 0.25); for (const e of [-1, 1]) beam(STONE, f.at(e * 6.2, EDGE - 0.2, 0.3), f.at(0, EDGE + 2.95, 0.3), 1.5, 0.4); lump(STONE, f, 0, EDGE + 0.9, 0.25, 0.9);
    k.lid(LEAD, plan, EDGE);
  }
  k.lid(LEAD, BODY, EDGE - 0.35);
  // Low mounds of lead that lead up to the drum, with standing seams.
  lathe(LEAD, [[23.2, EDGE - 0.3], [19.6, EDGE + 0.15], [17.4, EDGE + 0.4]], 48);
  for (let i = 0; i < 48; i++) beam(OLD, spin(i * 7.5, 23, EDGE - 0.24), spin(i * 7.5, 17.6, EDGE + 0.42), 0.14, 0.1);
  // Six small cupolas over the chapels.
  for (const [x, y] of [[-23.3, 7.6], [-23.3, -7.6], [23, 7.6], [23, -7.6], [-9.6, -24.6], [9.4, -24.6]]) { k.turned(STONE, x, y, [[2.1, EDGE - 0.4], [2.1, EDGE + 0.7], [2.35, EDGE + 0.8], [2.35, EDGE + 1]], 20); k.turned(LEAD, x, y, [[2.2, EDGE + 1], [2, EDGE + 1.6], [1.5, EDGE + 2.15], [0.8, EDGE + 2.5], [0.3, EDGE + 2.6], [0.35, EDGE + 2.9], [0, EDGE + 3.1]], 20); }

  // ---- The south front. Its wings are one story high, and the middle two, stepping forward three times.
  for (const e of [-1, 1]) {
    const plan = e > 0 ? box(13, 21.3, -27, -24.8) : box(-21.5, -13, -27, -24.8), x = (plan[0][0] + plan[1][0]) / 2, f = south(x, -26.2), h = hole(f, 0, 3.2, 3.6, 10.8, { arch: true, rise: 0.5 });
    k.wall(WALL, f, -4.2, 4.2, 0, LOW, 0, [h]); frame(STONE, f, 0, 3.2, 3.6, 10.8, 0); k.block(WALL, south(x, -26), -4.2, 4.2, 0, 2.3, 0, 1.2);
    for (const g of sides(box(plan[0][0], plan[1][0], -26.2, -24.8))) if (g.out[1] > -0.5 && g.out[1] < 0.5) k.pane(WALL, g, -g.long / 2, g.long / 2, 0, LOW, 0);
    for (const u of [-3, 3]) column(STONE, x + u, -26.75, 0.66, 2.3, LOW);
    const top = box(plan[0][0], plan[1][0], -27.3, -24.8); k.ledge(STONE, top, order(LOW, MID, 0.7)); k.lid(STONE, top, LOW, true); k.lid(LEAD, top, MID + 0.05);
    // Statues over the wings.
    for (const u of [-3, 3]) figure(STONE, x + u, -26.2, MID + 0.1, 3);
  }
  const MAIN = box(-13.4, 13.4, -27, -24.8), m = south(0, -27);
  const door = { u0: -2, u1: 2, y0: 2.3, y1: 9.6, deep: 0.9, side: SHADE, fill: (h, d) => { k.pane(DOOR, m, h.u0, h.u1, h.y0, h.y1, d); for (const u of [-1.05, 1.05]) for (let y = 2.8; y < 9; y += 2.1) { k.block(GOLD, m, u - 0.75, u + 0.75, y, y + 1.7, d, d + 0.05); k.block(DOOR, m, u - 0.6, u + 0.6, y + 0.15, y + 1.55, d + 0.04, d + 0.08); } } };
  const niche = (u) => ({ u0: u - 1, u1: u + 1, y0: 4.4, y1: 9.4, arch: true, deep: 0.9, side: SHADE, plain: true, fill: (h, d) => k.pane(SHADE, m, h.u0, h.u1, h.y0, h.y1, d) });
  story(m, -13.4, 13.4, [niche(-10.5), door, niche(10.5)], [hole(m, 0, 4.4, 17, 23.4, { arch: true })]); for (const u of [-10.5, 10.5]) { figure(STONE, u, -26.6, 4.4, 4); frame(STONE, m, u, 1.5, 18, 22, 0, 0.2); lump(STONE, m, u, 20, 0, 0.6, 1.3, 0.25); }
  for (const g of sides(MAIN)) if (Math.abs(g.out[1]) < 0.5) k.pane(WALL, g, -g.long / 2, g.long / 2, 0, EDGE, 0);
  // The steps and the floor.
  for (let i = 0; i < 12; i++) k.block(STONE, south(0, -31.9), -8.2 - (11 - i) * 0.02, 8.2 + (11 - i) * 0.02, i * 0.19, (i + 1) * 0.19, -5, (11 - i) * 0.36);
  k.block(WALL, south(0, -27), -13.6, 13.6, 0, 2.3, -0.2, 3.3);
  const spots = [[12.4, -29.55], [8.7, -29.55], [6.5, -31.2], [3.5, -31.2]];
  for (const [x, y] of spots) for (const e of [-1, 1]) { column(STONE, e * x, y, 0.72, 2.3, LOW, 16); column(STONE, e * x, y, 0.62, MID + 0.75, HIGH, 16); flat(STONE, m, e * x, 1.3, 2.4, LOW, 0); flat(STONE, m, e * x, 1.15, MID + 0.6, HIGH, 0); }
  const step = [[-13.4, -30.3], [-7.5, -30.3], [-7.5, -31.95], [7.5, -31.95], [7.5, -30.3], [13.4, -30.3], [13.4, -26.8], [-13.4, -26.8]];
  for (const [a, b, o] of [[LOW, MID, 0.7], [HIGH, EDGE, 0.9]]) { k.ledge(STONE, step, order(a, b, o)); k.lid(STONE, step, a, true); k.lid(STONE, step, b + 0.05); }
  k.ledge(STONE, step, [[-0.1, MID], [-0.1, MID + 0.7], [-0.4, MID + 0.75]]);
  for (const g of sides(step).slice(0, 6)) { k.row(SHADE, g, -g.long / 2, g.long / 2, 0.72, 0.34, EDGE - 0.85, EDGE - 0.55, 0.3, 0.8); if (g.long > 3) { k.row(SHADE, g, -g.long / 2, g.long / 2, 3, 0.4, HIGH + 1.1, HIGH + 1.7, 0, 0.12); if (g.long < 10) railing(STONE, g, -g.long / 2 + 0.3, g.long / 2 - 0.3, MID + 0.02, -0.1); } }
  k.ledge(STONE, box(-13.2, 13.2, -30.1, -24.9), [[0, EDGE], [0, EDGE + 1.7], [0.15, EDGE + 1.75], [0.15, EDGE + 2], [-0.4, EDGE + 2.1]]); k.lid(LEAD, box(-12.9, 12.9, -29.8, -25.2), EDGE + 2.05);
  { const f = south(0, -31.95); k.slab(STONE, f, [[-7.9, EDGE], [7.9, EDGE], [0, EDGE + 4.3]], -7, 0.05); for (const e of [-1, 1]) { beam(STONE, f.at(e * 8.6, EDGE + 0.25, 0.1), f.at(0, EDGE + 4.85, 0.1), 1.9, 0.55); for (let i = 1; i < 11; i++) { const u = e * i * 0.75; k.block(SHADE, f, u - 0.17, u + 0.17, EDGE + 4.35 - Math.abs(u) * 0.535 - 0.25, EDGE + 4.35 - Math.abs(u) * 0.535 + 0.05, 0.05, 0.7); } quad(LEAD, f.at(e * 8.2, EDGE + 0.35, 0), f.at(0, EDGE + 4.75, 0), f.at(0, EDGE + 4.75, -7), f.at(e * 8.2, EDGE + 0.35, -7)); quad(LEAD, f.at(0, EDGE + 4.75, 0), f.at(e * 8.2, EDGE + 0.35, 0), f.at(e * 8.2, EDGE + 0.35, -7), f.at(0, EDGE + 4.75, -7)); } lump(STONE, f, 0, EDGE + 1.7, 0.05, 0.95, 1.2, 0.35); for (const e of [-1, 1]) { lump(SHADE, f, e * 1.8, EDGE + 1.3, 0.05, 1, 0.7, 0.3); lump(SHADE, f, e * 3.2, EDGE + 0.9, 0.05, 0.7, 0.4, 0.2); } }

  /** A standing figure in robes. */
  function figure(mat, x, y, h, tall) { const q = tall / 3; k.turned(mat, x, y, [[0.55, 0], [0.55, 0.25], [0.42, 0.3], [0.5, 0.6], [0.4, 1.3], [0.48, 2], [0.42, 2.3], [0.15, 2.45], [0.2, 2.6], [0.2, 2.85], [0, 3]].map(([r, z]) => [r * q, h + z * q]), 9); }

  // ---- The oval sanctuary toward the soldiers' church.
  { const mid = [0, 27.6], wide = [1, 0.8], R = 11.7; lathe(WALL, [[R, 0], [R, HIGH]], 40, mid, wide, 0, 180); lathe(STONE, order(LOW, MID, 0.6).map(([d, y]) => [R + d, y]), 40, mid, wide, 0, 180); lathe(STONE, order(HIGH, EDGE, 0.8).map(([d, y]) => [R + d, y]), 48, mid, wide); lathe(LEAD, [[R - 0.2, EDGE], [R - 0.9, EDGE + 1.3], [9, EDGE + 2.8], [6.4, EDGE + 4], [3.2, EDGE + 4.7], [0.5, EDGE + 4.9], [0.5, EDGE + 5.3], [0.01, EDGE + 5.6]], 48, mid, wide); for (let i = 0; i < 24; i++) { const a = i * 15 * RAD, at = (r, y) => [mid[0] + r * cos(a), y, -(mid[1] + r * wide[1] * sin(a))]; for (const [p, q] of [[[10.7, 1.33], [9, 2.85]], [[9, 2.85], [6.4, 4.05]], [[6.4, 4.05], [3.2, 4.75]]]) beam(OLD, at(p[0], EDGE + p[1]), at(q[0], EDGE + q[1]), 0.14, 0.1); } }

  // ---- The drum. Windows stand every 30 degrees, starting 15 degrees from the south. Buttresses with paired columns stand between them, except on the four axes, where the pair is nearly flat.
  const FOOT = 32.8, CAP = 43.6, TOP = 46.4, R1 = 15.3, R2 = 14.3, ATTIC = 53.2, half = (r) => r * Math.tan(7.5 * RAD);
  lathe(DRUM, [[17.2, EDGE], [17.2, FOOT - 0.4], [16.7, FOOT]], 72); lathe(TRIM, [[16.7, FOOT], [R1 - 0.3, FOOT + 0.02]], 72);
  for (let i = 0; i < 24; i++) {
    const a = i * 15, open = i % 2 === 1, f = facing(a, R1), w = half(R1), g = facing(a, R2), v = half(R2);
    k.wall(DRUM, f, -w, w, FOOT, TOP, 0, open ? [hole(f, 0, 2.7, FOOT + 0.9, 41.2, { arch: true, rise: 0.45, rows: 12, bars: 4 })] : []);
    k.wall(DRUM, g, -v, v, TOP, ATTIC, 0, open ? [hole(g, 0, 2.1, 47.9, 51.9, { arch: true, rows: 7 })] : []);
    if (open) {
      frame(TRIM, f, 0, 2.7, FOOT + 0.7, 41.2, 0); k.block(TRIM, f, -1.9, 1.9, 41.75, 42.05, 0, 0.35); for (const e of [-1, 1]) { lump(TRIM, f, e * 0.95, 42.55, 0.02, 0.65, 0.4, 0.3); k.block(TRIM, g, e * 1.35 - 0.28, e * 1.35 + 0.28, 47.7, 50.8, 0, 0.12); k.block(TRIM, g, e * 1.4 - 0.4, e * 1.4 + 0.4, 50.7, 50.95, 0, 0.22); } lump(TRIM, f, 0, 42.55, 0.02, 0.32, 0.45, 0.35);
      k.hoop(TRIM, g, [0, 50.85], [[1.6, 0], [1.6, 0.16], [1.08, 0.16], [1.08, 0]], 14, 0, 0.5); lump(TRIM, g, 0, 52.35, 0.1, 0.22, 0.35);
    }
  }
  const ring = (m, r, steps, n = 72) => lathe(m, steps.map(([d, y]) => [r + d, y]), n);
  ring(TRIM, R1 + 0.55, order(CAP, TOP, 0.8)); lathe(TRIM, [[R1 + 0.6, TOP + 0.05], [R2 - 0.1, TOP + 0.06]], 72);
  ring(TRIM, R2, [[0, ATTIC - 0.3], [0.2, ATTIC - 0.2], [0.25, ATTIC + 0.1], [0.75, ATTIC + 0.3], [0.8, ATTIC + 0.65], [0, ATTIC + 0.75]]); ring(DARK, R2, [[0.1, ATTIC + 0.7], [0.1, ATTIC + 1.3], [-0.1, ATTIC + 1.35]]); ring(OLD, R2, [[-0.05, ATTIC + 1.3], [-0.05, 55.4], [-0.3, 55.6]]);
  for (let i = 0; i < 12; i++) {
    const a = i * 30, axis = i % 3 === 0, f = facing(a, R1), out = axis ? 0.75 : 2.55, wide = 2.35;
    // The pair of columns, on a pier, under its own piece of the entablature.
    if (!axis) { k.block(DRUM, f, -wide - 0.1, wide + 0.1, EDGE, FOOT, 0, out + 1.05); k.block(TRIM, f, -wide - 0.25, wide + 0.25, FOOT - 0.4, FOOT, 0, out + 1.2); k.block(DRUM, f, -1.75, 1.75, FOOT, CAP, 0, out - 0.75); }
    for (const e of [-1, 1]) { const [x, , z] = f.at(e * 1.4, 0, out); column(TRIM, x, -z, 0.6, FOOT, CAP, 14); if (!axis) flat(TRIM, f, e * 2.35, 0.75, FOOT, CAP, 0, 0.25); }
    if (!axis) {
      const plan = [[-wide, 0], [-wide, out + 0.6], [wide, out + 0.6], [wide, 0]].map(([u, d]) => { const p = f.at(u, 0, d); return [p[0], -p[2]]; });
      k.ledge(TRIM, plan, order(CAP, TOP, 0.75)); k.lid(TRIM, plan, CAP, true); k.lid(TRIM, plan, TOP + 0.08);
      railing(TRIM, f, -wide, wide, TOP, out + 0.55); for (const e of [-1, 1]) { const g = { at: (u, y, d) => f.at(e * wide + e * d, y, e > 0 ? -u : u) }; railing(TRIM, g, e > 0 ? -out - 0.5 : 0.7, e > 0 ? -0.7 : out + 0.5, TOP, 0); }
      // The scroll that leans on the upper drum.
      const line = [[1, 53], [0.95, 51.5], [1.15, 50.3], [1.7, 49.2], [2.4, 48.6], [2.75, 47.9], [2.6, 47.1], [2, 46.6]], back = [[-1.1, 46.5], [-1.1, 53]], g = { at: (u, y, d) => f.at(-d, y, u) }; k.slab(TRIM, g, [...line, ...back].reverse(), -0.62, 0.62); for (const d of [-0.62, 0.62]) lump(DARK, { at: (u, y, q) => f.at(d + Math.sign(d) * q, y, d > 0 ? -u : u) }, d > 0 ? -1.85 : 1.85, 47.75, 0, 0.7, 0.7, 0.16);
    } else { const g = facing(a, R2); k.block(TRIM, g, -0.85, 0.85, TOP, ATTIC, 0, 0.4); for (let y = 48.8; y < 52.2; y += 0.55) lump(TRIM, g, 0, y, 0.4, 0.22, 0.3, 0.16); }
    // A stone urn with flames at the foot of each rib.
    const g = facing(a, R2 + 0.15), [x, , z] = g.at(0, 0, 0); k.block(TRIM, g, -0.85, 0.85, ATTIC + 0.1, ATTIC + 1.5, -0.6, 0.7);
    k.turned(DARK, x, -z, [[0.42, 54.7], [0.42, 54.9], [0.2, 55.05], [0.55, 55.5], [0.6, 55.8], [0.4, 56.05], [0.28, 56.3], [0.36, 57.2], [0.25, 57.4], [0.36, 57.7], [0.3, 58.2], [0, 58.5]], 10);
  }
  for (let i = 0; i < 24; i++) { const a = i * 15; if (i % 2 || i % 6 === 0) railing(TRIM, facing(a, R1 + 1.05), -half(R1 + 1.05), half(R1 + 1.05), TOP, 0); }
  for (let i = 0; i < 144; i++) k.block(SHADE, facing(i * 2.5, R1 + 0.9), -0.16, 0.16, CAP + 1.95, CAP + 2.25, 0, 0.45);

  // ---- The dome: lead between gilded ribs, and gilded trophies of war.
  const r = (y) => along(CURVE, y), rows = (y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n), span = (m, a0, a1, ys, o, n = 3) => { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((q) => a0 + ((a1 - a0) * q) / n); for (let j = 0; j + 1 < ys.length; j++) quad(m, spin(a, r(ys[j]) + o, ys[j]), spin(b, r(ys[j]) + o, ys[j]), spin(b, r(ys[j + 1]) + o, ys[j + 1]), spin(a, r(ys[j + 1]) + o, ys[j + 1])); } }, edge = (a, ys, o, way) => { for (let j = 0; j + 1 < ys.length; j++) { const p = [spin(a, r(ys[j]), ys[j]), spin(a, r(ys[j]) + o, ys[j]), spin(a, r(ys[j + 1]) + o, ys[j + 1]), spin(a, r(ys[j + 1]), ys[j + 1])]; quad(GOLD, ...(way > 0 ? p : p.reverse())); } };
  /** A front lying on the dome, so that carving follows its curve. */
  const skin = (a, y, o = 0) => { const q = 0.2, slope = Math.atan2(r(y - q) - r(y + q), 2 * q), f = facing(a, r(y) + o); return { at: (u, h, d) => f.at(u, y + h * cos(slope) + d * sin(slope), -h * sin(slope) + d * cos(slope)) }; };
  const ALL = rows(55.4, 70.5, 22), PANEL = rows(57.4, 69.7, 18);
  lathe(OLD, ALL.map((y) => [r(y), y]), 96);
  lathe(GOLD, [[r(56) + 0.02, 56], [r(56) + 0.16, 56.05], [r(57.4) + 0.16, 57.4], [r(57.4), 57.45]], 96); lathe(RICH, [[r(69.6), 69.6], [r(69.6) + 0.18, 69.65], [r(70) + 0.2, 70], [r(70.4) + 0.12, 70.4], [4.9, 70.75]], 60);
  for (let i = 0; i < 12; i++) {
    const a = i * 30;
    for (const e of [-1, 1]) { const [p, q] = e > 0 ? [a + 1.6, a + 6.4] : [a - 6.4, a - 1.6]; span(GOLD, p, q, PANEL, 0.18); edge(p, PANEL, 0.18, 1); edge(q, PANEL, 0.18, -1); }
    span(RICH, a - 1.6, a + 1.6, PANEL, 0.05, 1); for (const y of rows(58, 69.2, 17)) { const w = r(y) / 14; lump(GOLD, skin(a, y, 0.05), 0, 0, 0, 0.27 * w, 0.32, 0.2); }
    // Each panel has a window like a helmet, with arms, shields and ribbons above and below it.
    const c = a + 15, put = (u, y, w, h, out, m = GOLD) => lump(m, skin(c, y), u, 0, 0, w, h, out);
    span(LEAD, c - 8.4, c + 8.4, PANEL, 0.03, 4);
    for (const [u, y, w, h, o] of [[0, 58.6, 0.22, 0.6, 0.2], [0, 59.6, 0.4, 0.6, 0.25], [0, 60.7, 0.75, 0.75, 0.45], [-0.95, 61.1, 0.55, 0.32, 0.25], [0.95, 61.1, 0.55, 0.32, 0.25], [-0.75, 60.2, 0.45, 0.25, 0.2], [0.75, 60.2, 0.45, 0.25, 0.2], [0, 62, 0.35, 0.6, 0.3], [0, 63.3, 0.8, 0.85, 0.5], [-0.95, 63.1, 0.4, 0.75, 0.3], [0.95, 63.1, 0.4, 0.75, 0.3], [-0.85, 64.5, 0.35, 0.8, 0.3], [0.85, 64.5, 0.35, 0.8, 0.3], [0, 66.4, 0.65, 0.6, 0.4], [-0.5, 67, 0.4, 0.4, 0.3], [0.5, 67, 0.4, 0.4, 0.3], [0, 67.8, 0.35, 0.6, 0.25], [0, 68.7, 0.5, 0.35, 0.25]]) put(u, y, w, h, o);
    { const f = facing(c, r(65) - 0.35); k.hoop(GOLD, f, [0, 65], [[0.75, 0], [0.75, 0.95], [0.48, 1], [0.48, 0.8]], 12); k.slab(HOLE, f, Array.from({ length: 12 }, (_, j) => [0.5 * cos((j / 12) * 2 * PI), 65 + 0.5 * sin((j / 12) * 2 * PI)]), 0, 0.82); lump(GOLD, f, 0, 65.75, 0.4, 0.6, 0.4, 0.6); }
  }

  // ---- The lantern, open on four sides, with four pairs of columns on the axes.
  lathe(RICH, [[4.9, 70.6], [5, 70.9], [4.6, 71.4], [4.35, 71.8]], 48); lathe(GREEN, [[4.35, 71.8], [4.35, 73.5]], 48); lathe(GOLD, [[4.4, 73.4], [5.1, 73.7], [5.2, 74], [5.35, 74.1], [5.35, 74.5], [3, 74.55]], 48);
  for (let i = 0; i < 24; i++) { const f = facing(i * 15 + (i % 2 ? -3 : 3), 4.35); k.block(GOLD, f, -0.2, 0.2, 71.9, 73.6, 0, 0.3); k.block(GOLD, f, -0.25, 0.25, 73.05, 73.6, 0, 0.6); }
  for (let i = 0; i < 48; i++) { const f = facing(i * 7.5, 5.2); beam(BARS, f.at(0, 74.5), f.at(0, 75.55), 0.05); const w = 5.2 * Math.tan(3.75 * RAD); k.block(RICH, f, -w, w, 75.5, 75.6, -0.05, 0.05); k.block(RICH, f, -w, w, 74.7, 74.76, -0.03, 0.03); }
  lathe(GOLD, [[3.1, 74.5], [3.1, 76.8], [0.02, 76.85]], 32);
  const L = 77, LT = 82.9;
  for (let i = 0; i < 8; i++) { const a = i * 45, f = facing(a, 2.55), w = 2.55 * Math.tan(22.5 * RAD); if (i % 2) { k.wall(GOLD, f, -w, w, 76.8, 84.4, 0, [{ u0: -0.78, u1: 0.78, y0: L, y1: 81.8, arch: true, deep: 0.45, side: RICH, open: true }]); k.wall(RICH, { at: (u, y, d) => f.at(-u, y, -0.45 - d) }, -w * 0.82, w * 0.82, 76.8, 84.4, 0, [{ u0: -0.78, u1: 0.78, y0: L, y1: 81.8, arch: true, deep: 0.01, open: true }]); k.hoop(RICH, f, [0, 81.02], [[1, 0], [1, 0.12], [0.78, 0.12], [0.78, 0]], 12, 0, 0.5); }
    else {
      solid(GOLD, f, -w, w, 76.8, 84.4, -0.45, 0); k.block(GOLD, f, -0.95, 0.95, 74.5, L, 0, 1.4);
      for (const [u, d] of [[-0.55, 1], [0.55, 1], [-0.75, 0.2], [0.75, 0.2]]) { const [x, , z] = f.at(u, 0, d); column(GOLD, x, -z, 0.24, L, LT, 10); }
      k.block(GOLD, f, -0.95, 0.95, LT, 84.1, 0, 1.35); k.block(RICH, f, -1.1, 1.1, 84.1, 84.5, 0, 1.6); const [x, , z] = f.at(0, 0, 0.85); figure(GOLD, x, -z, 84.5, 2.7);
    } }
  lathe(GOLD, [[2.7, LT], [2.75, 83.9], [3.1, 84.1], [3.15, 84.5], [2.7, 84.6], [2.4, 85.2], [1.75, 86], [1.45, 86.6], [1.8, 86.9], [1.85, 87.3], [1.35, 87.5], [1.25, 88.1], [1.35, 88.3], [1.1, 88.5]], 32); lathe(RICH, [[0.02, 82.8], [2.5, 82.8]], 24);
  // The spire: green panels between eight gilded ribs, then the ball and the cross.
  k.turned(GREEN, 0, 0, [[1, 88.4], [0.33, 99.8]], 16); for (let i = 0; i < 8; i++) { const a = i * 45; beam(GOLD, spin(a, 1, 88.4), spin(a, 0.34, 99.8), 0.34, 0.2); lump(GOLD, facing(a, 1.05), 0, 88.6, 0, 0.35, 0.5, 0.25); for (let y = 89.4; y < 99; y += 0.8) lump(GOLD, facing(a + 22.5, along([[88.4, 0.98], [99.8, 0.32]], y)), 0, y, 0, 0.1, 0.18, 0.08); }
  k.turned(GOLD, 0, 0, [[0.36, 99.7], [0.5, 99.9], [0.3, 100.1], [0.55, 100.35], [0.75, 100.9], [0.55, 101.45], [0.25, 101.65], [0.25, 101.9], [0.1, 102]], 16);
  beam(GOLD, [0, 101.9, 0], [0, 106.3, 0], 0.2); beam(GOLD, [-1.1, 105.1, 0], [1.1, 105.1, 0], 0.2); beam(GOLD, [0, 106.2, 0], [0, 107, 0], 0.07);

  k.turn(TURN);
  return k.save();
}

if (process.argv[2] === "--save") writeFileSync(process.argv[3], invalides());
else if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), "invalides-")), file = join(dir, "model.glb");
  writeFileSync(file, invalides());
  await addLandmark(process.argv[2], file, {
    id: "dome-des-invalides", name: "Dôme des Invalides", building: "w112452790", by: "antoninguyot", at: AT, source: "https://github.com/william-wei-zhu/opencities", license: "MIT",
    notes: "An original model drawn in site/scripts/art/invalides.mjs. Plan from OpenStreetMap. The roofs, the drum, the buttresses, the curve of the dome and the lantern are measured from IGN's LiDAR HD. The scan misses the thin spire, so its top follows the published height of 107 m. Columns and windows are drawn from open photos, the north side is estimated, and sculpture is simplified.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
