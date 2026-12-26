// The Upland Gate in Gdańsk, drawn by gdansk.mjs.
// u is meters toward the town, v along the gate toward the north, both from its middle, and y above the street.
// The plan follows OpenStreetMap. The ledges, the roof and the feet of the lions are measured from GUGiK's open surface model. The rest is drawn by eye from openly licensed photos.
import { parts } from "./gdansk-parts.mjs";
import { walls } from "./gdansk-walls.mjs";
import { masonry } from "./masonry.mjs";

const { PI, abs, cos, sin, sqrt } = Math;
const ROUGH = "stone #7f7a70", BACK = "stone #625e56", STONE = "stone #8f8b82", LEDGE = "stone #75726c", CARVED = "stone #7d7a73", GOLD = "gold #c99a35", RED = "paint #9c2f28", WHITE = "paint #d8d5cc", ROOF = "stone #6f6d67", GLASS = "glass #39444c", FRAME = "metal #8b8f8e", IRON = "metal #2c2927", SHADE = "paint #1d1b1a", BRONZE = "metal #5a5146";
const HALF = 9.92, DEEP = 5.42, PIERS = [-7.55, -3.4, 3.4, 7.55], TOP = 8.45, EAVES = 12.25;

export async function upland() {
  const k = masonry(), { s } = k, w = walls(k), { wall, flat, block } = w, p = parts(k, w), { reveal, limb, blob, lump } = p;
  const west = wall([-DEEP, HALF], [-DEEP, -HALF]), east = wall([DEEP, -HALF], [DEEP, HALF]), X = (x) => x + HALF;
  const pier = (x) => ({ wide: [X(x) - 1.18, X(x) + 1.18, 0.3], front: [X(x) - 0.7, X(x) + 0.7, 0.72] });
  const gate = p.arch(X(0), 3.95, 0, 4.95), R = 3.95 / 2, SPRING = 4.95 - R;
  for (const [f, sill] of [[west, 0], [east, 0.62]]) {
    const small = [-5.5, 5.5].map((x) => p.arch(X(x), 1.36, sill, 2.6)), stars = f === east ? [-5.5, 5.5].map((x) => w.oval(X(x), 9.25, 0.36, 0.4, 14)) : [];
    flat(BACK, f, [[0, 0], [2 * HALF, 0], [2 * HALF, 6.95], [0, 6.95]], 0, [gate, ...small]); flat(STONE, f, [[0.02, 6.95], [2 * HALF - 0.02, 6.95], [2 * HALF - 0.02, 11.5], [0.02, 11.5]], 0, stars);
    /** The wall free of blocks at a height: the openings and their wedge stones. */
    const gaps = (a, b) => (y) => [[X(0), R, SPRING, 1.05], [X(-5.5), 0.68, 1.92, 0.62], [X(5.5), 0.68, 1.92, 0.62]].filter(([c, r]) => c + r + 1 > a && c - r - 1 < b).flatMap(([c, r, up, extra]) => { const q = r + extra; if (y < up) return [[c - r, c + r]]; return y - up < q ? [[c - sqrt(q * q - (y - up) ** 2), c + sqrt(q * q - (y - up) ** 2)]] : []; });
    const free = [[0, X(-7.55) - 1.18], [X(-7.55) + 1.18, X(-3.4) - 1.18], [X(-3.4) + 1.18, X(3.4) - 1.18], [X(3.4) + 1.18, X(7.55) - 1.18], [X(7.55) + 1.18, 2 * HALF]];
    for (const [a, b] of free) { p.rough(ROUGH, f, a, b, 0.6, 6.95, 0, { gaps: gaps(a, b) }); if (abs((a + b) / 2 - X(0)) > 0.1 && (a + b) / 2 > X(-7) && (a + b) / 2 < X(7)) { if (sill) block(STONE, f, a, b, 0, 0.6, 0, 0.12); } else if (abs((a + b) / 2 - X(0)) > 0.1) block(STONE, f, a, b, 0, 0.6, 0, 0.12); }
    p.wedges(ROUGH, f, X(0), R, SPRING, 1.05, 13, 0, 0.12); for (const x of [-5.5, 5.5]) p.wedges(ROUGH, f, X(x), 0.68, 1.92, 0.62, 7, 0, 0.1);
    for (const x of PIERS) {
      const { wide, front } = pier(x);
      for (const [[a, b, d], back] of [[wide, 0], [front, 0.3]]) { block(BACK, f, a, b, 0.6, 6.95, back, d); block(STONE, f, a - 0.1, b + 0.1, 0, 0.42, back, d + 0.14); block(STONE, f, a - 0.05, b + 0.05, 0.42, 0.6, back, d + 0.09); }
      p.rough(ROUGH, f, wide[0], front[0], 0.6, 6.95, 0.3, { long: 0.6 }); p.rough(ROUGH, f, front[1], wide[1], 0.6, 6.95, 0.3, { long: 0.6 }); p.rough(ROUGH, f, front[0], front[1], 0.6, 6.95, 0.72, { long: 0.95 });
    }
    // The ledge half way up, on carved brackets, with gilded words.
    const beam = (x0, x1, d) => { p.slabs(STONE, f, x0, x1, [[6.95, 7.12, d + 0.05], [7.12, 7.5, d + 0.02], [7.5, 7.58, d + 0.09]], 0, d); block(STONE, f, x0, x1, 7.58, 8.05, 0, d); p.slabs(LEDGE, f, x0, x1, [[8.05, 8.15, d + 0.1], [8.15, 8.27, d + 0.2], [8.27, 8.38, d + 0.32], [8.38, TOP, d + 0.4]], 0, d); };
    beam(0, 2 * HALF, 0.06); for (const x of PIERS) { beam(X(x) - 0.66, X(x) + 0.66, 0.74); for (let i = 0; i < 7; i++) p.ball(GOLD, f.at(X(x) - 0.54 + i * 0.18, 7.03, 0.8), 0.045, 6); }
    for (const x of [-6.05, -4.95, -1.6, -0.55, 0.55, 1.6, 4.95, 6.05]) { const c = X(x); block(CARVED, f, c - 0.24, c + 0.24, 6.72, 6.95, 0, 0.5); block(CARVED, f, c - 0.22, c + 0.22, 6.42, 6.72, 0, 0.36); block(CARVED, f, c - 0.2, c + 0.2, 6.18, 6.42, 0, 0.2); for (const o of [-0.13, 0, 0.13]) s.bar(f === east ? GOLD : CARVED, f.at(c + o, 6.92, 0.5), f.at(c + o, 6.45, 0.37), 0.06); }
    // The crowning ledge.
    const crown = (x0, x1, d) => { p.slabs(STONE, f, x0, x1, [[11.35, 11.45, d + 0.06]], 0, d); block(CARVED, f, x0, x1, 11.45, 11.8, 0, d + 0.12); p.slabs(LEDGE, f, x0, x1, [[11.8, 11.95, d + 0.3], [11.95, 12.1, d + 0.42], [12.1, EAVES, d + 0.52]], 0, d); };
    crown(0, 2 * HALF, 0.05); for (let x = 0.3; x < 2 * HALF; x += 0.62) block(GOLD, f, x, x + 0.26, 11.37, 11.43, 0, 0.14); for (let x = 0.1; x < 2 * HALF - 0.1; x += 0.2) block(STONE, f, x, x + 0.1, 11.5, 11.78, 0, 0.25);
    for (const x of PIERS) {
      crown(X(x) - 0.44, X(x) + 0.44, 0.42); block(STONE, f, X(x) - 0.44, X(x) + 0.44, TOP, 11.35, 0, 0.16); for (let i = 0; i < 5; i++) block(CARVED, f, X(x) - 0.38 + i * 0.17, X(x) - 0.3 + i * 0.17, 8.95, 11.3, 0.16, 0.2);
      p.ball(BRONZE, f.at(X(x), 8.68, 0.3), 0.17, 10); k.hoop(f === east ? GOLD : LEDGE, f, [X(x), 12.32], [[0.2, 0.6], [0.2, 0.7], [0.14, 0.7], [0.14, 0.6]], 14); block(LEDGE, f, X(x) - 0.4, X(x) + 0.4, EAVES - 0.3, 12.72, -0.5, 0.6); block(LEDGE, f, X(x) - 0.5, X(x) + 0.5, 12.72, 12.88, -0.6, 0.7);
    }
    // Glass in the big arch, below an old gate of iron points.
    reveal(ROUGH, f, gate, 0, -1.6); p.sash(FRAME, GLASS, f, gate, -1.6, { bars: [4, 1], wide: 0.09, thin: 0.06, beams: [2.35] }); for (let i = 0; i < 13; i++) { const x = X(0) + (i - 6) * 0.28, up = SPRING + sqrt(R * R - (x - X(0)) ** 2); if (up > 3.6) { s.bar(IRON, f.at(x, up, -0.9), f.at(x, 3.35, -0.9), 0.12); s.bar(IRON, f.at(x, 3.35, -0.9), f.at(x, 3.05, -0.9), 0.05); } } for (const y of [3.55, 4.1]) s.bar(IRON, f.at(X(0) - 1.6, y, -0.95), f.at(X(0) + 1.6, y, -0.95), 0.09);
    for (const r of small) { reveal(ROUGH, f, r, 0, -1.1); flat(SHADE, f, r, -1.1); }
  }
  // The ends.
  for (const f of [wall([-DEEP, -HALF], [DEEP, -HALF]), wall([DEEP, HALF], [-DEEP, HALF])]) {
    flat(BACK, f, [[0, 0], [2 * DEEP, 0], [2 * DEEP, 6.95], [0, 6.95]], 0); flat(STONE, f, [[0, 6.95], [2 * DEEP, 6.95], [2 * DEEP, EAVES], [0, EAVES]], 0); p.rough(ROUGH, f, 0, 2 * DEEP, 0.6, 6.95, 0); block(STONE, f, -0.1, 2 * DEEP + 0.1, 0, 0.6, 0, 0.12);
    p.slabs(STONE, f, 0, 2 * DEEP, [[6.95, 7.58, 0.06]]); p.slabs(LEDGE, f, 0, 2 * DEEP, [[8.05, 8.15, 0.16], [8.15, 8.27, 0.26], [8.27, 8.38, 0.38], [8.38, TOP, 0.46]]); p.slabs(LEDGE, f, 0, 2 * DEEP, [[11.45, 11.8, 0.17], [11.8, 11.95, 0.35], [11.95, 12.1, 0.47], [12.1, EAVES, 0.57]]);
  }
  // A low stone roof with a flat middle.
  const ring = (e, y) => [[-DEEP - e, y, HALF + e], [DEEP + e, y, HALF + e], [DEEP + e, y, -HALF - e], [-DEEP - e, y, -HALF - e]];
  s.skin(ROOF, [ring(0.57, EAVES), ring(-2.55, 13.95)], { cap: false }); s.skin(ROOF, [ring(-2.55, 13.95), ring(-2.9, 13.8)]);

  // Words and numbers.
  const line = (f, text, x0, x1, y0, y1, d) => p.letters(GOLD, f, text, X(x0), X(x1), y0, y1, d);
  line(west, "SAPIENTISSIME FIVNT OMNIA", -6.75, -4.2, 7.84, 7.99, 0.09); line(west, "QVAE PRO REPVBLICA FIVNT", -6.75, -4.2, 7.62, 7.77, 0.09); line(west, "IVSTITIA ET PIETAS DVO SVNT REGNO", -2.6, 2.6, 7.84, 8, 0.09); line(west, "RVM OMNIVM FVNDAMENTA", -2.6, 2.6, 7.62, 7.78, 0.09); line(west, "CIVITATIB HAEC OPTANDA BONA MA", 4.2, 6.75, 7.84, 7.99, 0.09); line(west, "XIMA PAX LIBERTAS CONCORDIA", 4.2, 6.75, 7.62, 7.77, 0.09); line(west, "ANNO", -9.75, -8.45, 7.66, 7.98, 0.09); line(west, "FACIEBAT", 8.4, 9.8, 7.68, 7.94, 0.09);
  for (const [f, t] of [[west, "1588"], [east, "1884"]]) [...t].forEach((c, i) => line(f, c, PIERS[i] - 0.12, PIERS[i] + 0.16, 7.64, 8, 0.76));
  for (const [a, b] of [[-6.7, -4.3], [-2.5, 2.5], [4.3, 6.7], [-9.6, -8.5], [8.5, 9.6]]) for (let x = a; x < b; x += 0.32) k.hoop(CARVED, east, [X(x), 7.82], [[0.14, 0.09], [0.14, 0.12], [0.09, 0.12]], 8, 0, 0.75);

  /** A place on a front for carved figures: x along it, y up and z out. */
  const on = (f, x, y, flip = 1, size = 1) => (a, b, c) => f.at(X(x) + a * flip * size, y + b * size, 0.06 + c * size);
  /** The same, for shapes that are mirrored, so their triangles are turned back. */
  const carve = async (m, list, soft, bounds, cell, f, x, y, flip = 1, size = 1) => p.carve(m, flip < 0 ? list.map((g) => (a, b, c) => g(-a, b, c)) : list, soft, flip < 0 ? [-bounds[3], ...bounds.slice(1, 3), -bounds[0], ...bounds.slice(4)] : bounds, cell, on(f, x, y, 1, size));
  const shield = (f, x, field, sign) => {
    const c = X(x), e = (r, y0 = 9.85) => w.oval(c, y0, r * 0.8, r, 20); flat(GOLD, f, e(0.74), 0.27); w.reveal(GOLD, f, e(0.74), 0.27, 0); flat(field, f, e(0.63), 0.3); w.reveal(GOLD, f, e(0.63), 0.3, 0.27);
    block(GOLD, f, c - 0.4, c + 0.4, 10.66, 10.8, 0.05, 0.36); for (const g of [-0.36, -0.18, 0, 0.18, 0.36]) p.ball(GOLD, f.at(c + g, 10.9, 0.24), 0.09, 7, 0.14); p.ball(GOLD, f.at(c, 11.1, 0.22), 0.08, 7);
    for (const g of [-1, 1]) { k.hoop(CARVED, f, [c + g * 0.78, 9.05], [[0.26, 0.05], [0.26, 0.24], [0.12, 0.24]], 14); k.hoop(CARVED, f, [c + g * 0.5, 8.8], [[0.2, 0.05], [0.2, 0.2], [0.09, 0.2]], 12); s.bar(CARVED, f.at(c + g * 0.8, 9.2, 0.12), f.at(c + g * 0.74, 10.5, 0.12), 0.16); s.bar(GOLD, f.at(c + g * 0.66, 9.95, 0.2), f.at(c + g * 0.98, 9.95, 0.2), 0.16); }
    block(CARVED, f, c - 0.24, c + 0.24, 8.62, 9, 0.05, 0.3);
    if (sign === "crosses") { for (const y of [9.5, 9.9]) { block(WHITE, f, c - 0.045, c + 0.045, y - 0.15, y + 0.15, 0.3, 0.34); block(WHITE, f, c - 0.14, c + 0.14, y - 0.04, y + 0.05, 0.3, 0.34); } block(GOLD, f, c - 0.17, c + 0.17, 10.14, 10.26, 0.3, 0.35); return []; }
    return [blob([0, 0.86, 0.26], [0.1, 0.3, 0.06]), blob([0, 1.24, 0.27], [0.07, 0.08, 0.06]), ...[-1, 1].flatMap((g) => [limb([g * 0.06, 1.02, 0.25], [g * 0.3, 1.24, 0.25], 0.07, 0.03), limb([g * 0.06, 0.95, 0.25], [g * 0.36, 1.04, 0.25], 0.07, 0.03), limb([g * 0.06, 0.88, 0.25], [g * 0.32, 0.86, 0.25], 0.06, 0.025), limb([g * 0.04, 0.65, 0.25], [g * 0.18, 0.5, 0.25], 0.04, 0.025)])];
  };
  const eagle = async (f, x, field, bird) => carve(bird, shield(f, x, field, "eagle"), 0.02, [-0.5, 0.35, 0.15, 0.5, 1.4, 0.4], 0.03, f, x, TOP + 0.45);
  const beast = (lion) => [
    limb([-0.5, 0.02, 0.1], [-0.42, 0.5, 0.1], 0.07, 0.08), limb([-0.42, 0.5, 0.1], [-0.4, 0.95, 0.15], 0.1, 0.19), limb([-0.05, 0.12, 0.2], [-0.12, 0.5, 0.22], 0.07, 0.08), limb([-0.12, 0.5, 0.22], [-0.3, 0.9, 0.2], 0.09, 0.17), limb([-0.35, 0.95, 0.16], [0.1, 1.5, 0.16], 0.23, 0.25),
    limb([0.1, 1.55, 0.18], [0.24, 2, 0.18], lion ? 0.27 : 0.17, lion ? 0.24 : 0.11), limb([0.25, 2.05, 0.2], [0.5, lion ? 2.02 : 1.9, 0.2], lion ? 0.17 : 0.11, lion ? 0.11 : 0.07), limb([0.15, 1.45, 0.26], [0.52, 1.4, 0.26], 0.09, 0.07), limb([0.52, 1.4, 0.26], [0.82, 1.6, 0.26], 0.06, 0.07), limb([0.12, 1.35, 0.12], [0.5, 1.1, 0.12], 0.09, 0.07), limb([0.5, 1.1, 0.12], [0.84, 1.18, 0.14], 0.06, 0.07),
    ...(lion ? [limb([-0.5, 0.95, 0.1], [-0.85, 0.85, 0.1], 0.05), limb([-0.85, 0.85, 0.1], [-0.95, 1.4, 0.1], 0.05), limb([-0.95, 1.4, 0.1], [-0.75, 1.7, 0.1], 0.05, 0.09)] : [limb([-0.5, 1, 0.1], [-0.82, 0.95, 0.1], 0.07, 0.09), limb([-0.82, 0.95, 0.1], [-0.88, 0.45, 0.1], 0.1, 0.05), limb([0.02, 1.7, 0.14], [0.14, 2.1, 0.14], 0.1, 0.08)]),
  ];
  // Toward the suburbs: Prussia's arms with unicorns, Poland's with angels, and Gdańsk's with lions.
  await eagle(west, -5.5, WHITE, IRON); await eagle(west, 0, RED, WHITE); shield(west, 5.5, RED, "crosses");
  for (const [x, lion] of [[-5.5, false], [5.5, true]]) for (const g of [-1, 1]) { const at = x + g * 1.62; await carve(CARVED, beast(lion), 0.07, [-1.15, -0.1, -0.05, 1, 2.4, 0.6], 0.055, west, at, TOP + 0.42, -g); if (!lion) s.bar(CARVED, west.at(X(at) - g * 0.32, TOP + 2.55, 0.26), west.at(X(at) - g * 0.75, TOP + 3.25, 0.26), 0.05); }
  const angel = (g) => ({ left: g > 0 ? [[-0.36, 1.32, 0.1], [-0.62, 1.42, 0.14]] : [[-0.3, 1.15, 0.12], [-0.2, 0.95, 0.24]], right: g > 0 ? [[0.3, 1.15, 0.12], [0.2, 0.95, 0.24]] : [[0.36, 1.32, 0.1], [0.62, 1.42, 0.14]], more: [0, 1, 2].map((i) => limb([g * 0.1, 1.38 - i * 0.05, -0.08], [g * (0.74 - i * 0.06), 1.55 - i * 0.22, -0.1], 0.1, 0.05)) });
  for (const g of [-1, 1]) { const q = west.at(X(g * 1.45), 0, 0.2); await p.figure(CARVED, GOLD, [q[0], -q[2]], TOP + 0.05, 2.5, angel(g), 270); }
  // Toward the town: an eagle's shield between two wild men, and gilded garlands over star windows.
  await eagle(east, 0, GOLD, BRONZE);
  for (const g of [-1, 1]) { const q = east.at(X(g * 1.35), 0, 0.22); await p.figure(CARVED, CARVED, [q[0], -q[2]], TOP + 0.1, 2.35, { bare: true, left: g < 0 ? [[-0.34, 1.2, 0.05], [-0.3, 1.0, 0.18]] : [[-0.34, 1.25, 0.1], [-0.55, 1.12, 0.16]], right: g < 0 ? [[0.34, 1.25, 0.1], [0.55, 1.12, 0.16]] : [[0.34, 1.2, 0.05], [0.3, 1.0, 0.18]], more: [blob([0, 1.62, 0.1], [0.09, 0.14, 0.06])], held: [[[g * 0.32, 0, 0.2], [g * 0.32, 1.5, 0.2], 0.07]] }, 90); for (let i = 0; i < 9; i++) p.ball(GOLD, east.at(X(g * 1.35) + (i - 4) * 0.075, 9.78 + 0.03 * (i % 2), 0.36), 0.085, 6); }
  for (const x of [-5.5, 5.5]) {
    const c = X(x), o = w.oval(c, 9.25, 0.36, 0.4, 14); reveal(LEDGE, east, o, 0.06, -0.4); flat(GLASS, east, o, -0.35); k.hoop(CARVED, east, [c, 9.25], [[0.52, 0.05], [0.52, 0.2], [0.37, 0.2]], 20);
    for (const t of [0, 1]) for (let i = 0; i < 3; i++) { const a = (t / 6 + i / 3 + 0.25) * 2 * PI, b = a + (2 * PI) / 3; s.bar(IRON, east.at(c + 0.36 * cos(a), 9.25 + 0.38 * sin(a), -0.25), east.at(c + 0.36 * cos(b), 9.25 + 0.38 * sin(b), -0.25), 0.03); }
    block(CARVED, east, c - 0.48, c + 0.48, 9.75, 10.95, 0.03, 0.12); block(CARVED, east, c - 0.32, c + 0.32, 10.95, 11.2, 0.03, 0.22); for (let i = 0; i < 11; i++) { const t = (i - 5) / 5; p.ball(GOLD, east.at(c + t * 0.52, 10.25 + 0.28 * t * t, 0.18), 0.1, 6); }
    for (const g of [-1, 1]) { s.bar(CARVED, east.at(c + g * 0.55, 10.2, 0.1), east.at(c + g * 0.95, 10.75, 0.1), 0.14); s.bar(CARVED, east.at(c + g * 0.6, 9.5, 0.1), east.at(c + g * 0.95, 8.95, 0.1), 0.14); s.bar(CARVED, east.at(c + g * 0.95, 8.95, 0.1), east.at(c + g * 1.4, 8.7, 0.1), 0.14); k.hoop(CARVED, east, [c + g * 0.62, 9.6], [[0.17, 0.05], [0.17, 0.2], [0.07, 0.2]], 10); }
  }
  // Garlands on the pilasters toward the town.
  for (const x of PIERS) for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; p.ball(GOLD, east.at(X(x) + t * 0.4, 10.75 + 0.35 * t * t, 0.26), 0.09, 6); }

  // Lions with shields on the west side. Obelisks, balls and weathervanes on the east side.
  for (const [i, x] of PIERS.entries()) {
    const q = west.at(X(x), 0, 0.05), put = (a, b, c) => { const z = west.at(X(x) + a, 12.88 + b, 0.05 + c); return z; };
    await p.carve(BRONZE, [blob([0, 0.5, -0.12], [0.32, 0.5, 0.38]), limb([0, 0.75, 0.05], [0, 1.25, 0.1], 0.3, 0.26), blob([0, 1.45, 0.2], [0.22, 0.24, 0.24]), blob([0, 1.38, 0.42], [0.11, 0.1, 0.12]), limb([-0.2, 0.8, 0.2], [-0.22, 0.05, 0.34], 0.1, 0.08), limb([0.2, 0.8, 0.2], [0.22, 0.05, 0.34], 0.1, 0.08), blob([-0.26, 0.2, -0.05], [0.16, 0.2, 0.3]), blob([0.26, 0.2, -0.05], [0.16, 0.2, 0.3]), lump([0, 0.45, 0.42], [0.24, 0.3, 0.05])], 0.06, [-0.6, -0.1, -0.7, 0.6, 1.85, 0.7], 0.055, put);
    if (i === 0 || i === 3) { s.bar(IRON, put(0, 1.6, -0.1), put(0, 3.3, -0.1), 0.05); s.quad(IRON, put(0, 2.9, -0.1), put(0.55, 2.95, -0.1), put(0.55, 3.15, -0.1), put(0, 3.25, -0.1)); s.quad(IRON, put(0, 3.25, -0.1), put(0.55, 3.15, -0.1), put(0.55, 2.95, -0.1), put(0, 2.9, -0.1)); }
    const e = east.at(X(x), 0, 0.05), [a, n] = [e[0], -e[2]];
    if (i === 1 || i === 2) { k.square(STONE, a, n, [[0.3, 12.88], [0.2, 13.1], [0.24, 13.2], [0.3, 13.35], [0.22, 13.55], [0.19, 13.6], [0.1, 14.55], [0.01, 14.65]]); } else { k.square(STONE, a, n, [[0.3, 12.88], [0.16, 13.1]]); p.ball(STONE, [a, 13.38, -n], 0.32, 12); s.bar(IRON, [a, 13.6, -n], [a, 16.2, -n], 0.05); for (const g of [-1, 1]) s.bar(IRON, [a, 14.1, -n], [a + 0.1, 14.4, -n - g * 0.35], 0.035); s.quad(IRON, [a, 15.7, -n], [a, 15.7, -n - 0.6], [a, 16, -n - 0.5], [a, 16, -n]); s.quad(IRON, [a, 16, -n], [a, 16, -n - 0.5], [a, 15.7, -n - 0.6], [a, 15.7, -n]); }
  }
  s.turn(-10.5);
  return s;
}
