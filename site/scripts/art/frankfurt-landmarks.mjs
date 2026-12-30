// Two old landmarks of Frankfurt, which stand in front of or on top of the plain shapes of the map:
//   roemer: the three stepped gables of the town hall on the Römerberg, with the balcony, the clock and the little bell tower. Fronts follow the outlines on OpenStreetMap. Heights of the roofs come from the surface scan of Hesse's survey office (HVBG).
//     Windows, steps and colors follow "Frankfurter Römer 2019" on Wikimedia Commons (CC BY-SA 3.0 de). Flags, statues and coats of arms are left out.
//   dom: the west tower of the cathedral: a square lower half, an eight-sided upper half with gables, a stone dome and a slender lantern. Plan and heights come from the same scan, details from "Tower of Frankfurt Cathedral illuminated at night (2025)" (CC BY-SA 4.0).
//   node site/scripts/art/frankfurt-landmarks.mjs roemer|dom OUT.glb
import { archOf, gon, kit, rect } from "./temple-kit.mjs";
import { outward } from "./south-jordan-parts.mjs";

const [what, out] = process.argv.slice(2), { PI, abs, atan2, cos, hypot, max, min, sin } = Math;
if (!out) throw new Error("Say which one and where to save it: node site/scripts/art/frankfurt-landmarks.mjs roemer OUT.glb");
const k = outward(kit()), RED = "stone #93503f", DEEP = "stone #7c4134", PINK = "paint #edc6b3", CAP = "copper #86a090", GLASS = "glass #44525a", LEAD = "paint #6f3a30", SLATE = "slate #3f4348", OAK = "paint #3b3431", GOLD = "gold #d6a83c";

if (what === "roemer") {
  // Everything is measured from a spot on the square. `P` moves a point from there to the model's own middle.
  const O = [4, -4], P = ([x, y]) => [x - O[0], y - O[1]], LOW = -3.5, EAVE = 14.2;
  /** One house front from its left to its right corner: a wall up to the eaves, and a gable in steps. */
  function house(a, b, { peak, steps }, draw) {
    // A little in front of the real walls, so they never show through a window.
    { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / l) * 0.62, (-(b[0] - a[0]) / l) * 0.62]; a = [a[0] + n[0], a[1] + n[1]]; b = [b[0] + n[0], b[1] + n[1]]; }
    const w = k.wall(PINK, P(a), P(b), LOW, EAVE), L = w.long, half = L / 2, top = 1.5, run = (half - top / 2) / steps, rise = (peak - EAVE - 1.6) / steps;
    draw(w, L);
    w.done(); w.block(RED, 0, L, LOW, -0.9, 0.06);
    for (const u of [0.35, L - 0.35]) for (let z = -0.9, i = 0; z < EAVE - 0.5; z += 0.62, i++) w.block(RED, max(0, u - (i % 2 ? 0.35 : 0.52)), min(L, u + (i % 2 ? 0.35 : 0.52)), z, z + 0.6, 0.04);
    for (let i = 0; i <= steps; i++) for (const s of i === steps ? [0] : [-1, 1]) {
      const u0 = i * run, u1 = i === steps ? L - u0 : u0 + run, [x0, x1] = s <= 0 ? [u0, u1] : [L - u1, L - u0], z = EAVE + (i + 1) * rise + (i === steps ? 1.6 : 0);
      w.block(PINK, x0, x1, EAVE - 0.02, z, 0, { back: -0.75 });
      // Each step ends in a pier of red stone with a small arch, under a copper roof.
      const e = s <= 0 ? [x0, x0 + 0.42] : [x1 - 0.42, x1]; for (const q of i === steps ? [[x0, x0 + 0.36], [x1 - 0.36, x1]] : [e]) w.block(RED, ...q, z - rise * (i === steps ? 1.6 : 1.25), z, 0.1, { back: -0.75 });
      w.block(RED, x0, x1, z - 0.75, z, 0.09, { back: -0.75 }); if (s <= 0 || i < steps) { const m = (x0 + x1) / 2; w.block(DEEP, m - run * 0.2, m + run * 0.2, z - 1.25, z - 0.32, 0.1, { back: 0 }); }
      const c = (v, h, o) => w.p(v, h, o), X0 = x0 - 0.1, X1 = x1 + 0.1; k.quad(CAP, c(X0, z, 0.22), c(X1, z, 0.22), c(X1, z + 0.42, -0.35), c(X0, z + 0.42, -0.35)); k.quad(CAP, c(X1, z, -0.92), c(X0, z, -0.92), c(X0, z + 0.42, -0.35), c(X1, z + 0.42, -0.35));
      for (const [v, f] of [[X0, 1], [X1, 0]]) { const t = [c(v, z, -0.92), c(v, z, 0.22), c(v, z + 0.42, -0.35)]; k.tri(CAP, ...(f ? t : t.reverse())); }
    }
    return { w, L, half };
  }
  /** A window drawn onto the gable: a red frame, glass and a cross of stone. */
  const pane = (w, u, z0, z1, wide, { bars = 2, rows = 1 } = {}) => { w.block(RED, u - wide / 2 - 0.22, u + wide / 2 + 0.22, z0 - 0.28, z1 + 0.24, 0.07); w.block(GLASS, u - wide / 2, u + wide / 2, z0, z1, 0.09); for (let i = 1; i < bars; i++) w.block(LEAD, u - wide / 2 + (wide * i) / bars - 0.06, u - wide / 2 + (wide * i) / bars + 0.06, z0, z1, 0.13); for (let i = 1; i <= rows; i++) { const z = z0 + ((z1 - z0) * i) / (rows + 1); w.block(LEAD, u - wide / 2, u + wide / 2, z - 0.05, z + 0.05, 0.13); } w.block(RED, u - wide / 2 - 0.3, u + wide / 2 + 0.3, z0 - 0.42, z0 - 0.26, 0.2); };
  const hole = { deep: 0.4, glass: GLASS, frame: LEAD, jamb: RED, hoodOf: RED, bar: 0.09 };
  // The left house.
  { const { w, L, half } = house([0.4, -21], [0.75, -9.25], { peak: 25.4, steps: 6 }, (w, L) => {
      for (const u of [2.3, L / 2, L - 2.3]) { w.window(u, -0.7, 2.1, 1.75, { ...hole, arch: "pointed", glass: u < 3 ? OAK : GLASS, bars: 2, rows: 2, hood: 0.09, hoodWide: 0.28 }); w.window(u, 5.5, 8.6, 2.3, { ...hole, bars: 2, rows: 1, hood: 0.08, hoodWide: 0.24, sill: 0.16 }); for (const s of [-1, 1]) w.window(u + s * 0.5, 10.6, 12.5, 0.72, { ...hole, arch: "round", bars: 1, rows: 1, hood: 0.07, hoodWide: 0.16 }); }
    }); w.block(RED, 0, L, 9.75, 10.0, 0.12); w.block(RED, 0, L, 4.6, 4.85, 0.12); for (const u of [half - 1.9, half + 1.9]) pane(w, u, 15.6, 17.5, 1.5); pane(w, half, 19.9, 21.3, 0.55, { bars: 1 }); }
  // The middle house, with the balcony and the clock.
  { const { w, L, half } = house([0.75, -9.25], [5.75, 2.75], { peak: 27, steps: 7 }, (w, L) => {
      for (const [u, wide] of [[2.9, 3.1], [7.6, 3.1], [11.1, 1.6]]) w.window(u, -0.9, 2.5 - wide * 0.12, wide, { ...hole, arch: "pointed", glass: OAK, bars: 2, rows: 2, hood: 0.12, hoodWide: 0.34, parts: 12 });
      for (const [i, u] of [1.6, 4.05, L / 2, L - 4.05, L - 1.6].entries()) w.window(u, 7.7, [12.2, 13.2, 13.7, 13.2, 12.2][i], [1.5, 1.5, 1.65, 1.5, 1.5][i], { ...hole, glass: "glass #6d7f80", bars: 3, rows: 5, hood: 0.1, hoodWide: 0.3, bar: 0.07 });
    });
    w.block(RED, 0.2, L - 0.2, 5.75, 6.05, 1.25); w.block(DEEP, 0.2, L - 0.2, 6.05, 6.95, 1.2, { back: 1.08 }); w.block(RED, 0.1, L - 0.1, 6.95, 7.12, 1.28, { back: 1.0 }); for (let u = 0.5; u < L - 0.3; u += 0.62) w.block(RED, u, u + 0.16, 6.05, 6.95, 1.25, { back: 1.05 }); for (const u of [0.25, L - 0.37]) w.block(RED, u, u + 0.12, 6.05, 7.1, 1.25);
    for (let i = 0; i < 10; i++) { const u = 0.75 + (i * (L - 1.5)) / 9; w.block(RED, u - 0.17, u + 0.17, 5.05, 5.78, 1.1, {}); w.block(DEEP, u - 0.15, u + 0.15, 4.4, 5.1, 0.62, {}); w.block(RED, u - 0.12, u + 0.12, 3.95, 4.45, 0.3, {}); }
    for (const u of [2.85, 5.3, L - 5.3, L - 2.85]) { w.block(RED, u - 0.2, u + 0.2, 8.6, 9.2, 0.35); w.block(RED, u - 0.24, u + 0.24, 11.4, 12.1, 0.42); w.block(GOLD, u - 0.05, u + 0.05, 12.1, 13.9, 0.24, { back: 0.12 }); }
    // The clock.
    w.block(DEEP, half - 1.35, half + 1.35, 15.5, 18.2, 0.12); w.block("paint #45617e", half - 1.15, half + 1.15, 15.7, 18.0, 0.15); const c = (r, a) => w.p(half + r * sin(a), 16.85 + r * cos(a), 0.17), n = 32; for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((v) => (v / n) * 2 * PI); k.quad("paint #e9e2cf", c(0.72, b), c(1.08, b), c(1.08, a), c(0.72, a)); k.tri("paint #31475c", c(0, 0), c(0.72, b), c(0.72, a)); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; k.bar(GOLD, c(0.8, a), c(1.0, a), 0.06, 0.03); } k.bar(GOLD, c(0.1, 5.2), c(0.95, 5.2), 0.07, 0.05); k.bar(GOLD, c(0.1, 0.9), c(0.62, 0.9), 0.09, 0.05);
    for (const u of [half - 3.1, half + 3.1]) pane(w, u, 16.2, 17.5, 1.1); pane(w, half, 19.6, 20.9, 1.2);
    // The bell tower on the ridge behind the gable.
    const [x, y] = w.p(half, 0, -2.2), z = 23.6; k.prism(SLATE, gon(x, y, 1.45, 8), z - 1.5, z + 1.7); k.prism(RED, gon(x, y, 1.6, 8), z + 1.7, z + 1.95); for (const [a, b] of gon(x, y, 1.32, 8, 0)) k.box(RED, a, b, 0.3, 0.3, z + 1.95, z + 4.6); k.prism(RED, gon(x, y, 1.55, 8), z + 4.55, z + 4.95); k.lathe("metal #6b5a3c", x, y, [[0.5, z + 2.9], [0.46, z + 3.3], [0.3, z + 3.9], [0.05, z + 4.1]], 14);
    k.lathe(SLATE, x, y, [[1.95, z + 4.95], [1.85, z + 5.25], [1.35, z + 6.0], [1.2, z + 6.7], [0.75, z + 7.4], [0.2, z + 7.7]], 8, { base: true }); k.lathe(CAP, x, y, [[0.2, z + 7.65], [0.24, z + 7.9], [0.06, z + 8.2], [0.03, z + 10]], 8); }
  // The right house.
  { const { w, L, half } = house([5.75, 2.75], [10.85, 15.15], { peak: 23.4, steps: 6 }, (w, L) => {
      for (const u of [L * 0.27, L * 0.73]) w.window(u, -0.6, 1.3, 3.5, { ...hole, arch: "round", bars: 3, rows: 1, hood: 0.1, hoodWide: 0.32, parts: 14 });
      for (const [z0, z1] of [[5, 7.4], [9, 11.1]]) for (const u of [0.15, 0.38, 0.62, 0.85]) w.window(L * u, z0, z1, 1.9, { ...hole, bars: 2, rows: 1, hood: 0.07, hoodWide: 0.3 });
    }); for (const [z0, z1] of [[3.7, 4.0], [4.05, 4.75], [7.75, 8.8]]) w.block(RED, 0.5, L - 0.5, z0, z1, 0.09); pane(w, half - 1.5, 12.7, 13.9, 2.4, { bars: 4, rows: 0 }); pane(w, half + 1.5, 12.7, 13.9, 2.4, { bars: 4, rows: 0 }); for (const u of [half - 1.1, half + 1.1]) pane(w, u, 15.8, 17.3, 0.6, { bars: 1 }); pane(w, half, 19, 19.7, 0.6, { bars: 1, rows: 0 }); }
} else {
  // The tower's sides are turned by 7.5 degrees, like the outline on the map.
  const T = (7.5 * PI) / 180, C = cos(T), S = sin(T), at = (x, y) => [x * C - y * S, x * S + y * C], LOW = -3, STONE = "ashlar #a4604c", TRIM = "stone #8f5040", ROSE = "ashlar #b87a63", LIT = "glass #4a4038", GAL = 38.6, H = 5.5;
  const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]], tall = { arch: "pointed", deep: 0.8, glass: LIT, frame: TRIM, jamb: TRIM, steps: 3, tracery: true, hood: 0.14, hoodWide: 0.22, hoodOf: TRIM, bar: 0.14 };
  for (let i = 0; i < 4; i++) {
    const a = corner[i], b = corner[(i + 1) % 4], w = k.wall(ROSE, at(a[0] * H, a[1] * H), at(b[0] * H, b[1] * H), LOW, GAL); w.window(w.long / 2, 17.5, 29, 3.4, { ...tall, rows: 5 }); w.window(w.long / 2, 3.6, 9.6, 3.2, { ...tall, rows: 3 }); w.done();
    for (const z of [14.4, 35.6]) w.course(TRIM, 0, w.long, [[0, z], [0.3, z + 0.15], [0.3, z + 0.45], [0, z + 0.7]]); for (let u = 1.6; u < w.long - 1.5; u += 0.8) { w.block(TRIM, u, u + 0.12, 36.4, GAL, 0.1); }
    w.block(TRIM, 0, w.long, GAL - 0.2, GAL + 0.15, 0.35); w.block(TRIM, 0, w.long, GAL + 1.1, GAL + 1.3, 0.3, { back: 0.05 }); for (let u = 0.2; u < w.long; u += 0.55) w.block(TRIM, u, u + 0.14, GAL + 0.1, GAL + 1.15, 0.26, { back: 0.08 });
    // A steep gable over the lower window.
    const g = (u, z, o) => w.p(w.long / 2 + u, z, o); for (const s of [-1, 1]) k.bar(TRIM, g(s * 2.5, 11.6, 0.3), g(0, 16.6, 0.3), 0.35, 0.35);
    // Two buttresses at each corner, which step back as they rise, with a cluster of pinnacles on top.
    const [cx, cy] = a; for (const [dx, dy] of [[1, 0], [0, 1]]) for (const [z0, z1, out, wide] of [[LOW, 14.6, 2.5, 1.9], [14.6, 27, 2.1, 1.75], [27, GAL, 1.7, 1.6]]) { const m = H + out / 2 - 0.2, q = [cx * (dx ? m : H - 0.7), cy * (dy ? m : H - 0.7)]; k.prism(STONE, rect(...at(...q), dx ? out + 0.4 : wide, dy ? out + 0.4 : wide, 7.5), z0, z1); k.prism(TRIM, rect(...at(...q), (dx ? out + 0.4 : wide) + 0.25, (dy ? out + 0.4 : wide) + 0.25, 7.5), z1 - 0.35, z1); }
    for (const [x, y, r, z0, z1] of [[6.7, 4.7, 0.62, 27, 41], [4.7, 6.7, 0.62, 27, 41], [6.6, 4.7, 0.72, GAL, 55], [4.7, 6.6, 0.72, GAL, 55], [5.5, 5.5, 1.15, GAL, 64], [4.9, 6.1, 0.5, 50, 67], [6.1, 4.9, 0.5, 50, 67], [4.9, 4.9, 0.6, 55, 70.5]]) k.pinnacle(STONE, ...at(cx * x, cy * y), r, z0, z1, { shaft: 0.62, finial: TRIM, crockets: r > 0.55, turn: 7.5 + 22.5 });
    for (const z of [49, 57]) k.bar(TRIM, [...at(cx * 5.3, cy * 5.3), z], [...at(cx * 3.7, cy * 3.7), z + 3.4], 0.45, 0.6);
  }
  k.flat(TRIM, corner.map(([x, y]) => at(x * H, y * H)), GAL + 0.02);
  // The eight-sided upper half.
  const R = 5.15, oct = gon(0, 0, R, 8, 7.5 + 22.5), TOP = 66;
  for (let i = 0; i < 8; i++) {
    const a = oct[i], b = oct[(i + 1) % 8], w = k.wall(STONE, a, b, GAL, TOP), m = w.long / 2; w.window(m, GAL + 2.2, 47.4, 1.9, { ...tall, arch: "flat", tracery: false, bars: 3, rows: 4, steps: 2 }); w.window(m, 48.6, 59.6, 2.0, { ...tall, rows: 5, steps: 2 }); w.done();
    const g = (u, z, o = 0.12) => w.p(m + u, z, o); k.tri(STONE, g(-1.95, 61, 0.14), g(1.95, 61, 0.14), g(0, 68.4, 0.14)); for (const s of [-1, 1]) { k.bar(TRIM, g(s * 2, 60.8, 0.28), g(0, 68.8, 0.28), 0.32, 0.4); for (let t = 0.12; t < 1; t += 0.17) k.bar(TRIM, g(s * 2 * (1 - t), 60.8 + 8 * t, 0.25), g(s * (2 * (1 - t) + 0.3), 60.9 + 8 * t + 0.2, 0.25), 0.16, 0.16); }
    k.lathe(TRIM, ...g(0, 0, 0.28).slice(0, 2), [[0.1, 68.6], [0.3, 69.1], [0.1, 69.5], [0.02, 70]], 6); k.pinnacle(STONE, ...oct[i].map((v) => v * 1.06), 0.42, GAL, 70.8, { shaft: 0.82, finial: TRIM, turn: 7.5 });
    w.block(TRIM, 0, w.long, TOP - 0.3, TOP + 0.9, 0.18); if (i % 2 === 1) { const n = 28, c = (r, t) => g(r * sin(t), 56.6 + r * cos(t), 0.34); for (let j = 0; j < n; j++) { const [p, q] = [j, j + 1].map((v) => (v / n) * 2 * PI); k.quad("metal #44525c", c(1.15, q), c(1.75, q), c(1.75, p), c(1.15, p)); k.quad(GOLD, c(1.72, q), c(1.8, q), c(1.8, p), c(1.72, p)); } for (let j = 0; j < 12; j++) k.bar(GOLD, c(1.28, (j / 12) * 2 * PI), c(1.62, (j / 12) * 2 * PI), 0.1, 0.04); k.bar(GOLD, c(0, 0), c(1.5, 4.7), 0.12, 0.05); k.bar(GOLD, c(0, 0), c(1.0, 0.2), 0.14, 0.05); }
  }
  // The dome with its ribs, the lantern and the spire.
  const dome = [[5.0, 66], [4.95, 67.5], [4.55, 70], [3.75, 72.4], [2.75, 74.5], [2.1, 75.8]]; k.skin("ashlar #96604f", dome.map(([r, z]) => [gon(0, 0, r, 8, 30), z])); for (let i = 0; i < 8; i++) for (let j = 0; j + 1 < dome.length; j++) { const p = ([r, z]) => [...gon(0, 0, r + 0.1, 8, 30)[i], z]; k.bar(TRIM, p(dome[j]), p(dome[j + 1]), 0.32, 0.32); }
  for (let i = 0; i < 4; i++) { const a = ((i * 90 + 7.5) * PI) / 180, [x, y] = [3.6 * cos(a), 3.6 * sin(a)]; k.box(STONE, x, y, 1.1, 1.1, 68, 72.6, 7.5); k.pinnacle(STONE, x, y, 0.5, 72.4, 76, { shaft: 0.3, finial: TRIM }); }
  const lan = gon(0, 0, 2.0, 8, 30); k.prism(TRIM, gon(0, 0, 2.3, 8, 30), 75.6, 76.1); for (let i = 0; i < 8; i++) { const w = k.wall(STONE, lan[i], lan[(i + 1) % 8], 76, 83.2); w.window(w.long / 2, 78.2, 81.4, 0.85, { arch: "pointed", deep: 0.35, glass: LIT, frame: TRIM, jamb: TRIM, bars: 1, rows: 1, bar: 0.08 }); w.done(); w.block(TRIM, 0, w.long, 77.3, 77.7, 0.12); const [x, y] = lan[i].map((v) => v * 1.08); k.pinnacle(STONE, x, y, 0.26, 76, 86.6, { shaft: 0.74, finial: TRIM, turn: 0 }); k.tri(TRIM, w.p(0.1, 82.6, 0.15), w.p(w.long - 0.1, 82.6, 0.15), w.p(w.long / 2, 84.9, 0.15)); }
  k.skin(STONE, [[gon(0, 0, 1.55, 8, 30), 83], [gon(0, 0, 0.95, 8, 30), 86.4], [gon(0, 0, 0.28, 8, 30), 92.6]]); for (let i = 0; i < 8; i++) for (let t = 0; t < 7; t++) { const z = 84 + t * 1.2, r = 1.5 - (z - 83) * 0.128, [x, y] = gon(0, 0, r + 0.12, 8, 30)[i]; k.box(TRIM, x, y, 0.2, 0.2, z, z + 0.3); }
  k.lathe(TRIM, 0, 0, [[0.28, 92.5], [0.5, 92.9], [0.2, 93.3], [0.45, 93.7], [0.12, 94.1], [0.02, 94.9]], 8); k.box(TRIM, 0, 0, 1.1, 0.16, 93.5, 93.75);
}
k.save(out);
