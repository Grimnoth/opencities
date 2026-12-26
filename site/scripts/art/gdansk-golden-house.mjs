// The Golden House on Długi Targ in Gdańsk, drawn by gdansk.mjs.
// The plan follows OpenStreetMap, with the origin 9 m behind the middle of the front. x runs right along the front as seen from the square, y above the square.
// The roof, the railing and the figure on the roof are measured from GUGiK's open surface model. The rest is drawn by eye from openly licensed photos.
import { parts } from "./gdansk-parts.mjs";
import { walls } from "./gdansk-walls.mjs";
import { masonry } from "./masonry.mjs";

const { PI, cos, sin } = Math;
const WHITE = "stone #cfcbbd", TRIM = "stone #d9d5c8", SHADE = "stone #b5b0a1", GOLD = "gold #c99a35", GREEN = "paint #2c6350", GLASS = "glass #45565c", SKIN = "stone #b08a70", HAIR = "stone #6d5039", TILE = "slate #a34a34", BACK = "paint #cbbfa8", DARK = "paint #3a2a20", BRONZE = "metal #5a4c3c", PLATE = "paint #6b6a5e", BRICK = "brick #95583f";

/** `half` is half the front as [east, north] from its middle, `deep` how far back the house goes. */
export async function goldenHouse(half, deep) {
  const k = masonry(), { s } = k, w = walls(k), { wall, flat, block } = w, p = parts(k, w), long = Math.hypot(...half) * 2, t = half.map((v) => (v * 2) / long), at = [t[1] * 9, -t[0] * 9], q = (x, d) => [at[0] + t[0] * (x - long / 2) - t[1] * d, at[1] + t[1] * (x - long / 2) + t[0] * d], f = wall(q(0, 0), q(long, 0)), L = long, P = (x, y, d) => f.at(x, y, -d);
  const cols = [0.36, 2.83, 5.27, L - 0.36], CW = 0.62, bays = [0, 1, 2].map((i) => [(cols[i] + cols[i + 1]) / 2, cols[i + 1] - cols[i] - CW - 0.12]);
  // [foot, top] of each floor's windows, ground floor first
  const rows = [[3.05, 5.85, [4, 6], [4.65]], [7.95, 11.15, [4, 7], [9.75]], [13.45, 16.6, [4, 7], [15.2]], [18.95, 21.1, [4, 5], [20.15]]], holes = [], door = p.arch(bays[1][0], 1.25, 0.9, 3.35, 0.8);
  for (const [r, [y0, y1]] of rows.entries()) for (const [i, [x, wide]] of bays.entries()) holes.push([p.ring(x, wide, r === 0 && i === 1 ? 4.05 : r === 0 ? 2.1 : y0, y1), rows[r], r]);
  flat(WHITE, f, [[0, 0], [L, 0], [L, 23], [0, 23]], 0, [...holes.map((h) => h[0]), door]);
  for (const [ring, [, , bars, beams]] of holes) { p.reveal(WHITE, f, ring, 0, -0.2); p.sash(GREEN, GLASS, f, ring, -0.2, { bars, wide: 0.12, thin: 0.03, beams }); }
  p.reveal(SHADE, f, door, 0, -0.45); flat("paint #4a2c1c", f, door, -0.45); block(DARK, f, bays[1][0] - 0.03, bays[1][0] + 0.03, 0.9, 2.8, -0.45, -0.4); for (const g of [-1, 1]) for (const [y0, y1] of [[1.1, 1.75], [1.95, 2.65]]) block("paint #63402a", f, bays[1][0] + g * 0.31 - 0.2, bays[1][0] + g * 0.31 + 0.2, y0, y1, -0.45, -0.4); p.trim(TRIM, f, door, 0.2, 0.1); p.ball(GOLD, f.at(bays[1][0], 3.45, 0.14), 0.1, 6);
  /** A colored head on a small shelf, with gilded hair now and then. */
  const head = (x, y, d, i) => { p.ball(TRIM, f.at(x, y - 0.28, d - 0.03), 0.21, 8, 0.12); p.ball(i % 3 === 1 ? GOLD : HAIR, f.at(x, y + 0.05, d - 0.04), 0.165, 8, 0.2); p.ball(SKIN, f.at(x, y, d + 0.05), 0.125, 8, 0.175); if (i % 2) p.ball(HAIR, f.at(x, y - 0.14, d + 0.07), 0.09, 6, 0.11); p.ball(SKIN, f.at(x, y - 0.01, d + 0.17), 0.03, 5, 0.05); for (const g of [-1, 1]) p.ball(HAIR, f.at(x + g * 0.12, y - 0.04, d + 0.02), 0.055, 5, 0.14); };
  let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + ((seed % 9973) / 9973) * (b - a); };
  /** A crowded scene in low relief: soldiers, riders and shields. */
  const relief = async (x, wide, y0, y1) => {
    const h = y1 - y0; block(SHADE, f, x - wide / 2, x + wide / 2, y0, y1, 0, 0.04); for (const y of [y0, y1 - 0.05]) block(TRIM, f, x - wide / 2, x + wide / 2, y, y + 0.05, 0.04, 0.09); const list = [], n = 7;
    for (let i = 0; i < n; i++) { const c = -wide / 2 + (wide * (i + 0.5)) / n + rnd(-0.04, 0.04), foot = rnd(0.06, 0.14), tall = h * rnd(0.55, 0.74), lean = rnd(-0.1, 0.1), top = foot + tall; list.push(p.limb([c - lean, foot, 0], [c, foot + tall * 0.5, 0.02], 0.045, 0.06), p.limb([c, foot + tall * 0.5, 0.02], [c + lean, top - 0.1, 0.03], 0.075, 0.07), p.blob([c + lean, top, 0.04], [0.055, 0.07, 0.06]), p.limb([c + lean, top - 0.14, 0.04], [c + lean + rnd(-0.2, 0.2), top - rnd(-0.08, 0.35), 0.05], 0.035, 0.025)); if (i % 3 === 1) list.push(p.blob([c, foot + tall * 0.38, 0.03], [0.24, 0.1, 0.07]), p.limb([c + 0.2, foot + tall * 0.42, 0.04], [c + 0.3, foot + tall * 0.75, 0.04], 0.06, 0.05), p.limb([c - 0.18, foot + tall * 0.3, 0.03], [c - 0.2, foot, 0.02], 0.035, 0.03), p.limb([c + 0.18, foot + tall * 0.3, 0.03], [c + 0.24, foot, 0.02], 0.035, 0.03)); if (i % 3 === 2) list.push(p.blob([c + 0.08, foot + 0.12, 0.03], [0.2, 0.06, 0.05])); }
    await p.carve(TRIM, list, 0.02, [-wide / 2, 0.02, -0.06, wide / 2, h - 0.04, 0.14], 0.032, (a, b, c) => f.at(x + Math.max(-wide / 2, Math.min(wide / 2, a)), y0 + b, 0.04 + Math.max(0, c)), 0.006);
  };
  /** Two hanging garlands of fruit. */
  const swags = (x, wide, y) => { for (const g of [-1, 1]) for (let i = 0; i <= 8; i++) { const a = i / 8, sag = 4 * a * (1 - a); p.ball(i === 4 ? GOLD : TRIM, f.at(x + g * (0.06 + a * (wide / 2 - 0.14)), y - sag * 0.2, 0.06), 0.05 + sag * 0.035, 5); } for (const o of [-wide / 2 + 0.06, 0, wide / 2 - 0.06]) { p.ball(TRIM, f.at(x + o, y + 0.04, 0.07), 0.075, 6); block(TRIM, f, x + o - 0.03, x + o + 0.03, y - 0.26, y, 0, 0.05); } };
  /** A ledge across the front that steps forward over each pilaster. */
  const ledge = (y, list) => { p.slabs(TRIM, f, 0, L, list.map(([a, b, d]) => [y + a, y + b, d]), 0, 0.05); for (const c of cols) p.slabs(TRIM, f, c - CW / 2, c + CW / 2, list.map(([a, b, d]) => [y + a, y + b, d + 0.2]), 0, 0.2); };
  const names = [["MACCABEVS", "GEDEON", "CAMILLVS"], ["BRVTVS", "SPEIMAN", "HORATIVS"], ["THEMISTOCLES", "SCANDERBEG", "SCAEVOLA"]];
  // Between two floors: a ledge, a frieze with heads and scenes, a name plate, and garlands
  for (const [r, [y0, y1, y2]] of [[7.9, 7.45, 6.55], [13.4, 12.95, 11.95], [18.9, 18.45, 17.45]].entries()) {
    ledge(y1, [[0, 0.14, 0.1], [0.14, 0.28, 0.2], [0.28, y0 - y1, 0.3]]); ledge(y2 - 0.34, [[0, 0.22, 0.05], [0.22, 0.3, 0.12], [0.3, 0.36, 0.17]]);
    for (const [i, [x, wide]] of bays.entries()) { await relief(x, wide + 0.06, y2 + 0.04, y1 - 0.02); const n = names[r][i], z = n.length * 0.058; flat(PLATE, f, [[x - z - 0.1, y2 - 0.29], [x + z + 0.1, y2 - 0.29], [x + z + 0.1, y2 - 0.13], [x - z - 0.1, y2 - 0.13]], 0.055); p.letters(GOLD, f, n, x - z, x + z, y2 - 0.265, y2 - 0.155, 0.063); if (r) swags(x, wide, y2 - 0.46); }
    for (const [i, c] of cols.entries()) { block(TRIM, f, c - CW / 2 + 0.02, c + CW / 2 - 0.02, y2, y1, 0, 0.16); block(SHADE, f, c - 0.2, c + 0.2, y2 + 0.06, y1 - 0.04, 0.16, 0.18); head(c, (y1 + y2) / 2 + 0.08, 0.26, i + r * 5); }
  }
  // Pilasters: tall ones with gilded vines on the middle floors, trophies on the ground floor and busts at the top
  for (const [i, c] of cols.entries()) {
    const col = (y0, y1, wide = 0.23, d = 0.15) => { block(TRIM, f, c - CW / 2, c + CW / 2, y0, y0 + 0.14, 0, d + 0.12); block(TRIM, f, c - CW / 2 + 0.05, c + CW / 2 - 0.05, y0 + 0.14, y0 + 0.3, 0, d + 0.07); block(WHITE, f, c - wide, c + wide, y0 + 0.3, y1, 0, d); };
    for (const [r, y0, y1] of [[0, 7.9, 11.6], [1, 13.4, 17.1]]) {
      col(y0, y1 - 0.4); s.skin(TRIM, [[0.23, 0.17, y1 - 0.42], [0.25, 0.2, y1 - 0.22], [0.33, 0.3, y1 - 0.06], [0.33, 0.3, y1]].map(([x, d, y]) => [f.at(c - x, y, 0), f.at(c - x, y, d), f.at(c + x, y, d), f.at(c + x, y, 0)].reverse())); for (const g of [-1, 1]) { p.ball(GOLD, f.at(c + g * 0.24, y1 - 0.12, 0.27), 0.075, 7); for (const o of [0.06, 0.18]) s.bar(TRIM, f.at(c + g * o, y1 - 0.42, 0.2), f.at(c + g * (o + 0.03), y1 - 0.2, 0.27), 0.07); }
      // Two crossing vines
      const y = y0 + 0.45, h = 1.3; for (const g of [-1, 1]) { const v = (a) => f.at(c + g * 0.17 * sin(a * PI * 1.5 + 0.6), y + a * h, 0.18 + 0.02 * cos(a * PI * 1.5)); for (let j = 0; j < 9; j++) s.bar(TRIM, v(j / 9), v((j + 1) / 9), 0.055, 0.06); for (const [a, r2] of [[0.12, 0.09], [0.45, 0.07], [0.8, 0.08]]) { const e = v(a); p.ball(r ? TRIM : GOLD, [e[0], e[1] - 0.04, e[2]], r2, 6, r2 * 1.4); } p.ball(GOLD, f.at(c + g * 0.1, y + h + 0.02, 0.2), 0.05, 6); } p.ball(r ? "stone #a34b3d" : TRIM, f.at(c, y + h * 0.62, 0.2), 0.07, 6); p.ball(TRIM, f.at(c, y + h + 0.12, 0.18), 0.11, 7, 0.09);
    }
    col(0, 5.95, 0.25); await p.carve(TRIM, [p.blob([0, 1.35, 0], [0.15, 0.2, 0.09]), p.blob([0, 1.62, 0.02], [0.1, 0.1, 0.09]), p.limb([-0.24, 1.16, 0.02], [0.24, 1.5, 0.02], 0.035), p.limb([0.24, 1.16, 0.02], [-0.24, 1.5, 0.02], 0.035), p.blob([-0.05, 0.68, 0.02], [0.2, 0.17, 0.08]), p.limb([-0.25, 0.55, 0.03], [0.25, 0.85, 0.03], 0.05), p.blob([0.12, 0.74, 0.04], [0.09, 0.1, 0.08]), p.limb([-0.2, 0.16, 0], [0.2, 0.16, 0], 0.09, 0.08), p.limb([-0.22, 0.2, 0.03], [-0.24, -0.08, 0.02], 0.05, 0.03), p.limb([0.22, 0.2, 0.03], [0.24, -0.08, 0.02], 0.05, 0.03)], 0.03, [-0.34, -0.15, -0.05, 0.34, 1.8, 0.16], 0.04, (a, b, d) => f.at(c + a, 3.35 + b, 0.15 + Math.max(0, d)));
    // Top floor: tapering pillars with an animal's head
    s.skin(TRIM, [[0.14, 18.95], [0.15, 19.2], [0.24, 20.3], [0.24, 20.42]].map(([x, y]) => [f.at(c - x, y, 0), f.at(c - x, y, 0.16), f.at(c + x, y, 0.16), f.at(c + x, y, 0)].reverse())); block(TRIM, f, c - 0.31, c + 0.31, 20.42, 20.54, 0, 0.26); p.ball(TRIM, f.at(c, 20.8, 0.16), 0.17, 8, 0.2); p.ball(TRIM, f.at(c, 20.72, 0.31), 0.085, 6); for (const g of [-1, 1]) s.bar(TRIM, f.at(c + g * 0.1, 20.93, 0.15), f.at(c + g * 0.2, 21.1, 0.15), 0.07); p.ball(TRIM, f.at(c, 20.05, 0.18), 0.13, 7, 0.16); p.ball(GOLD, f.at(c, 19.85, 0.21), 0.06, 6); s.bar(TRIM, f.at(c, 19.75, 0.18), f.at(c, 19.35, 0.17), 0.09, 0.03);
    // Railing: a post with a bust, and a statue on it
    block(TRIM, f, c - 0.29, c + 0.29, 21.85, 23, -0.32, 0.24); head(c, 22.52, 0.32, i * 2 + 1); p.slabs(TRIM, f, c - 0.36, c + 0.36, [[23, 23.1, 0.34], [23.1, 23.24, 0.44]], -0.4, 0.2);
    if (i < 3) { const a = c + 0.29, b = cols[i + 1] - 0.29; p.railing(TRIM, TRIM, f, a, b, 21.85, 23.2, 0.04, 0.29); flat(WHITE, f, [[a, 21.85], [b, 21.85], [b, 23], [a, 23]], -0.2); }
  }
  ledge(21.15, [[0, 0.22, 0.05], [0.22, 0.42, 0.1], [0.42, 0.56, 0.2], [0.56, 0.72, 0.3]]); for (const [i, n] of ["ANNO", "THVE RECHT", "1609"].entries()) { const x = bays[i][0], z = n.length * 0.075; flat(PLATE, f, [[x - z - 0.1, 21.4], [x + z + 0.1, 21.4], [x + z + 0.1, 21.57], [x - z - 0.1, 21.57]], 0.105); p.letters(GOLD, f, n, x - z, x + z, 21.425, 21.545, 0.113); }
  // Four figures on the railing. Each looks out over the square.
  const turn = (Math.atan2(t[1], t[0]) * 180) / PI, stand = (x, d) => { const c = P(x, 0, d); return [c[0], -c[2]]; }, CW2 = "stone #d6d3c9";
  const poses = [{ left: [[-0.36, 1.35, 0.05], [-0.52, 1.72, 0.1]], right: [[0.32, 1.2, 0.05], [0.33, 1.5, 0.2]], sway: 0.05, held: [[[0.33, 1.5, 0.22], [0.36, 1.68, 0.22], 0.11]] }, { left: [[-0.36, 1.4, 0.05], [-0.42, 1.85, 0.1]], right: [[0.36, 1.35, 0.05], [0.56, 1.38, 0.15]], held: [[[0.4, 1.48, 0.17], [0.75, 1.22, 0.17], 0.035], [[0.4, 1.48, 0.17], [0.4, 0.95, 0.17], 0.015], [[0.75, 1.22, 0.17], [0.75, 0.6, 0.17], 0.015], [[0.3, 0.93, 0.17], [0.5, 0.93, 0.17], 0.07], [[0.65, 0.58, 0.17], [0.85, 0.58, 0.17], 0.07]] }, { bare: true, left: [[-0.32, 1.2, 0.05], [-0.26, 0.95, 0.16]], right: [[0.32, 1.2, 0.05], [0.24, 0.98, 0.14]], more: [p.blob([0, 1.84, 0], [0.11, 0.1, 0.14]), p.limb([0, 1.9, 0], [0, 2.12, -0.04], 0.045, 0.02), p.lump([0, 0.92, 0], [0.2, 0.17, 0.14], 0.05)], held: [[[-0.3, 0.93, 0.18], [0.1, 0.85, 0.2], 0.06]] }, { left: [[-0.28, 1.15, 0.08], [-0.12, 0.98, 0.2]], right: [[0.4, 1.36, 0.05], [0.68, 1.6, 0.12]], sway: -0.05, held: [[[-0.2, 0.55, 0.24], [-0.1, 0.98, 0.24], 0.06]] }];
  for (const [i, c] of cols.entries()) { const z = stand(c, -0.02); k.square(TRIM, ...z, [[0.3, 23.2], [0.3, 23.34]]); await p.figure(CW2, GOLD, z, 23.34, 2.05, poses[i], turn); }
  // Behind the railing: walls, a red roof cut back in front, and Fortune on its tip
  const E = 21.8, R = 26, m = L / 2, D0 = 0.55, H = 3.6, east = wall(q(L, 0), q(L, deep)), west = wall(q(0, deep), q(0, 0)), north = wall(q(L, deep), q(0, deep));
  for (const g of [east, west]) flat(BACK, g, [[0, 0], [g.long, 0], [g.long, E], [0, E]], 0); { const l = [[0, 0], [L, 0], [L, E], [m, R], [0, E]], rings = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 3; i++) if (r < 5 ? 1 : i === 1) rings.push(p.ring(L * (0.22 + i * 0.28), 1.1, 2 + r * 3.5, 3.9 + r * 3.5)); flat(BACK, north, l, 0, rings); for (const r of rings) { p.reveal(BACK, north, r, 0, -0.18); p.sash("paint #d8d4c8", GLASS, north, r, -0.18, { bars: [2, 3], wide: 0.08, thin: 0.04 }); } }
  flat(SHADE, { at: (x, y, d) => f.at(L - x, y, -d) }, [[0, E], [L, E], [L, 23], [0, 23]], 0.35); s.quad(SHADE, P(0, E, 0.3), P(L, E, 0.3), P(L, E, D0 + 0.2), P(0, E, D0 + 0.2)); for (const x of [0, L]) { const a = P(x, 21, 0), b = P(x, 21, 0.35), c = P(x, 23, 0.35), e = P(x, 23, 0); s.quad(TRIM, ...(x ? [a, b, c, e] : [b, a, e, c])); }
  s.tri(TILE, P(-0.1, E, D0), P(L + 0.1, E, D0), P(m, R, H)); s.tri(TILE, P(L + 0.1, E, D0), P(L + 0.1, E, deep + 0.1), P(m, R, H)); s.tri(TILE, P(L + 0.1, E, deep + 0.1), P(m, R, deep + 0.1), P(m, R, H)); s.tri(TILE, P(-0.1, E, deep + 0.1), P(-0.1, E, D0), P(m, R, H)); s.tri(TILE, P(m, R, deep + 0.1), P(-0.1, E, deep + 0.1), P(m, R, H)); for (const x of [-0.1, L + 0.1]) s.bar(TILE, P(x, E, D0), P(m, R, H), 0.16); s.bar(TILE, P(m, R, H), P(m, R, deep), 0.18);
  { const z = stand(m, H); k.square(SHADE, ...z, [[0.32, 25.2], [0.32, 26.35], [0.4, 26.4], [0.4, 26.5]]); p.ball(BRONZE, P(m, 26.72, H), 0.25, 10); await p.figure(BRONZE, BRONZE, z, 26.9, 1.75, { bare: true, left: [[-0.3, 1.25, 0.08], [-0.12, 1.42, 0.2]], right: [[0.28, 1.2, 0.05], [0.1, 1.05, 0.18]], held: [[[-0.14, 0.7, 0.22], [-0.14, 2.3, 0.18], 0.04]] }, turn); }
  { const z = stand(7.35, 11); k.square(BRICK, ...z, [[0.42, 21], [0.42, 24.2], [0.5, 24.25], [0.5, 24.4]]); }
  // A copper pipe on the left edge
  block("metal #6e4a3e", f, -0.06, 0.06, 1, 20.6, 0, 0.12); return s;
}
