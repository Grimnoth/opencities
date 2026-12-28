// Lincoln Castle, drawn for the map of Lincoln: its walls, gates and towers, the old prison and the courts. Usage, from the main folder: node site/scripts/art/lincoln-castle.mjs places/gb/lincoln [walls|court|prison]
// Plans, wall tops and roofs are measured from the Environment Agency's 0.5 m laser scan of November 2018, and the outlines follow OpenStreetMap. Fronts, windows and battlements are read from openly licensed photos
// on Wikimedia Commons and Geograph. The backs of the prison and the courts, which few photos show, are plainer guesses.
import { BLACK, BRICK, DARK, DOOR, GLASS, LEAD, RUBBLE, SLATE, STONE, TRIM, WHITE, box, put, sides, stonework } from "./lincoln-kit.mjs";
import { ngon } from "./gothic.mjs";

const [where = "lincoln-castle.glb", only] = process.argv.slice(2), { cos, sin, hypot, round, max, PI } = Math;
// Meters east and north of this spot on the lawn, and heights above the sea until the end.
const SPOT = [53.235, -0.541], spot = ([x, y]) => [SPOT[0] + y / 111320, SPOT[1] + x / (111320 * cos((SPOT[0] * PI) / 180))].map((v) => round(v * 1e6) / 1e6);
const save = (k, name) => put(k.save(), where.endsWith(".glb") ? where.replace(/(\.glb)$/, `-${name}$1`) : where, OPTIONS[name]);
const OPTIONS = {};

/** Battlements around a plan, at one height. `skip` leaves out sides by number. */
const crown = (k, m, plan, y, o = {}, skip = []) => sides(plan).forEach((f, i) => { if (skip.includes(i)) return; const n = max(1, round(f.long / 2.1)); k.battlement(m, f, -f.long / 2, f.long / 2, y, { low: 0.45, high: 0.6, wide: (f.long / n) * 0.62, pitch: f.long / n, thick: 0.4, cap: m, ...o }); });
/** Plain walls around a plan, with openings for each side by number, and a flat lead roof. */
const tower = (k, m, plan, foot, top, own = {}, roof = 0.05) => { sides(plan).forEach((f, i) => k.wall(m, f, -f.long / 2, f.long / 2, foot, top, 0, own[i]?.(f) ?? [])); k.lid(LEAD, plan, top + roof); };

if (!only || only === "walls") {
  const k = stonework(), { s } = k, BASE = 67.7;
  // The walls, counterclockwise with the outside on the right. Each stretch starts at [east, north], with the height of its walk and the lowest ground beside it.
  const WALLS = {
    west: [[-85, 60, 78.3, 70.9], [-85.6, 48, 78.2, 71.7], [-86, 33, 78.1, 71.4], [-86, 13, 77.9, 71.4], [-87.2, -1, 77.8, 71.4], [-88, -13, 77.9, 71.5], [-88.8, -27, 77.8, 71.3], [-89.2, -43, 77.7, 70.2], [-90.3, -53.8, 74.2, 66.8], [-86.4, -57.8, 72.7, 64.8], [-82.6, -61.7, 72.4, 63.9], [-77.5, -64.5, 72.5, 64], [-72.4, -67.3, 74, 65.1], [-68, -69.9, 75.8, 67.7], [-63.5, -72.5, 78, 71.4], [-59.2, -75.4, 79.2, 74.1], [-55, -78.3]],
    south: [[-28.8, -90, 80.4, 73.4], [-25.6, -91.2, 78, 72], [-22, -92.4, 76, 70], [-17.6, -94, 74.4, 65.6], [-12, -96, 73.4, 61], [-5.7, -97, 72.9, 60.9], [10, -98.6, 72.8, 65.2], [20, -99.6, 73.4, 65.4], [26, -100, 73.9, 65.7], [33.8, -97.8, 75.5, 67.3], [38, -96.6, 76.8, 69], [41.5, -95.6, 78.2, 71.8], [46.2, -92.8, 79.5, 75], [51, -90]],
    southeast: [[65.2, -81.8, 81.3, 75.8], [69, -82.4, 79.9, 72.1], [72.2, -75.5, 78.4, 68.7], [75.4, -68.5, 77.7, 67.3], [82, -55]],
    east: [[83.4, -45, 78.9, 67.7], [84.8, -36, 78.9, 69.7], [85.8, -27, 79.1, 69.3], [86.5, -3, 79.9, 70.5], [86.6, 10.5, 80.7, 71.9], [84.5, 28]],
    north: [[79.5, 33.8, 81.4, 74], [67.6, 39.4, 81.3, 74.4], [54.8, 45.2, 81.3, 73.8], [41.5, 51, 81.2, 73.7], [25, 58.2, 80.9, 73.4], [11.5, 64.4, 81.1, 73.9], [0.5, 68.6, 80.8, 73.7], [-13, 73, 81, 73.2], [-36, 80.9, 81, 73.8], [-50, 85.5, 81.2, 74.4], [-64.5, 89.6, 81.7, 75.2], [-73.8, 90.7, 81.6, 75.2], [-76, 86, 81.4, 75], [-78.8, 79.6, 81.3, 71], [-81.6, 69.6]],
  };
  const HALF = 1.3, WALK = "stone #9b8c70";
  for (const line of Object.values(WALLS)) {
    // Where two stretches meet, their sides are cut on the line between them.
    const dir = line.slice(1).map((q, i) => { const p = line[i], d = hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; });
    const side = line.map((p, i) => { const a = dir[max(0, i - 1)], b = dir[Math.min(i, dir.length - 1)], n = [a[1] + b[1], -(a[0] + b[0])], l = hypot(...n), c = (n[0] * a[1] - n[1] * a[0]) / l, r = HALF / c; return [n[0] / l * r, n[1] / l * r]; });
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b, p, q] = [line[i], line[i + 1], side[i], side[i + 1]], walk = a[2] - 0.7, foot = a[3] - 3, plan = [[a[0] + p[0], a[1] + p[1]], [b[0] + q[0], b[1] + q[1]], [b[0] - q[0], b[1] - q[1]], [a[0] - p[0], a[1] - p[1]]], f = sides(plan), long = f[0].long / 2;
      for (const j of [0, 1, 2, 3]) if (j % 2 === 0 || (j === 1 ? line[i + 1][2] ?? 0 : line[i - 1]?.[2] ?? 0) < a[2] - 0.05) k.wall(RUBBLE, f[j], -f[j].long / 2, f[j].long / 2, foot, walk);
      k.lid(WALK, plan, walk); k.string(f[0], -long, long, walk - 0.1, 0.1, 0.18);
      const n = max(1, round((long * 2) / 3.1)); k.battlement(RUBBLE, f[0], -long, long, walk, { low: 0.75, high: 0.65, wide: ((long * 2) / n) * 0.72, pitch: (long * 2) / n, thick: 0.5, cap: DARK });
      k.solid(RUBBLE, f[2], -f[2].long / 2, f[2].long / 2, walk, walk + 0.35, -0.35, 0.03);
    }
  }

  // The East Gate, drawn along its passage: `o` runs outward, and `v` to the left of somebody who leaves.
  {
    const [O, V] = [[0.8948, -0.4465], [0.4465, 0.8948]], at = (o, v) => [o * O[0] + v * V[0], o * O[1] + v * V[1]], rect = (o0, o1, v0, v1) => [at(o0, v0), at(o1, v0), at(o1, v1), at(o0, v1)], MID = -7, W = 2.1, SPRING = 70.2;
    // The Norman block with its later pointed arch. Its two halves stand on both sides of the passage, and the floor above joins them.
    const [o0, o1, v0, v1] = [95.4, 103, -12.9, -2.4], HEAD = 73.4;
    for (const [a, b, inner] of [[v0, MID - W, 2], [MID + W, v1, 0]]) sides(rect(o0, o1, a, b)).forEach((f, i) => { if (i !== inner || true) k.wall(STONE, f, -f.long / 2, f.long / 2, 63, i === inner ? HEAD : 78.6); });
    for (const [side, d] of [[1, 0], [3, 0]]) {
      const f = sides(rect(o0, o1, MID - W, MID + W))[side]; k.wall(STONE, f, -W, W, 64, 78.6, d, [{ u0: -W + 0.01, u1: W - 0.01, y0: 64, y1: HEAD, deep: (o1 - o0) / 2, arch: true, rise: HEAD - SPRING, open: true }]);
      for (const [r, out] of [[W + 0.02, 0.14], [W + 0.4, 0.24], [W + 0.75, 0.14]]) k.arch(TRIM, f, 0, r, SPRING, 0.36, out, 0, (HEAD - SPRING) * (r / W));
      for (const e of [-1, 1]) k.block(TRIM, f, e * (W + 0.55) - 0.3, e * (W + 0.55) + 0.3, 64, SPRING, 0, 0.2);
    }
    k.lid(LEAD, rect(o0, o1, v0, v1), 78.62);
    for (const v of [MID - 3.55, MID + 3.3]) {
      const c = at(102.4, v); k.lathe(STONE, c, 14, [[0.5, 73.1], [1.35, 73.9], [1.7, 74.8], [1.7, 80.2]], 0, false); k.lathe(DARK, c, 14, [[1.78, 80.1], [1.78, 80.4]]);
      const f = sides(rect(o0, 102.4 + 1.68, v - 0.4, v + 0.4))[1]; k.block(BLACK, f, -0.24, 0.24, 77, 78.1, -0.2, 0.05); k.block(TRIM, f, -0.4, 0.4, 78.1, 78.3, -0.2, 0.12);
      k.turned(WHITE, ...c, [[0.05, 80.3], [0.03, 85]], 5);
    }
    k.block(STONE, sides(rect(o0, o1, v0, v1))[1], -1.6, 1.6, 73.9, 79.7, -1, 0.35);
    // Two lodges behind it, each ending in a round tower toward the lawn
    const lodge = (plan, c, r, top, skip) => {
      tower(k, STONE, plan, 64, top, Object.fromEntries([0, 1, 2, 3].map((i) => [i, (f) => (skip.includes(i) ? [] : [-0.28, 0.12].flatMap((u) => [[68.6, 70.3], [71.7, 73.3]].map(([a, b]) => k.window(f, u * f.long, 1.1, a, b, { bar: WHITE }))))]))); crown(k, STONE, plan, top - 0.1, {}, skip);
      const n = 16, p = ngon(c, r, n); sides(p).forEach((f, i) => { const L = f.long / 2; k.wall(STONE, f, -L, L, 64, top + 0.1, 0, i % 3 === 1 ? [[68.6, 70.4], [71.8, 73.4]].map(([a, b]) => k.pointed(f, 0, 0.85, a, b, { lights: 2, rise: 0.35, deep: 0.25, thick: 0.1, mould: 0, glass: GLASS })) : []); for (const y of [68, 71.1]) k.string(f, -L, L, y, 0.1, 0.2); k.string(f, -L, L, top - 0.05, 0.26, 0.35); k.solid(STONE, f, -L, L, top + 0.1, top + 0.65, -0.35, 0.18); if (i % 2) k.solid(STONE, f, -L * 0.95, L * 0.95, top + 0.65, top + 1.25, -0.35, 0.18); });
      k.lid(LEAD, p, top + 0.2);
    };
    lodge([at(83, -3.9), at(94.8, -3.9), at(90.8, 4.8), at(80.8, 4.8)], [71.4, -37.9], 3, 74.4, [1, 3]);
    lodge([at(81, -17.6), at(94.6, -17.6), at(95.4, -9.9), at(81, -9.9)], [66.1, -47.5], 3, 74.4, [1, 3]);
    for (const c of [at(87, 1), at(86, -15)]) { k.square(STONE, ...c, [[0.62, 74], [0.62, 78], [0.75, 78.1], [0.75, 78.4]]); k.turned(BRICK, ...c, [[0.24, 78.4], [0.2, 79]], 6); }
    { const f = sides(rect(82.6, 83.6, -10.2, -3.7)), R = 1.9, SP = 69.6, HD = 72; for (const i of [1, 3]) { k.wall(STONE, f[i], -3.25, 3.25, 64, 73.4, 0, [{ u0: -R, u1: R, y0: 64, y1: HD, deep: 0.5, arch: true, rise: HD - SP, open: true }]); k.arch(TRIM, f[i], 0, R + 0.02, SP, 0.35, 0.16, 0, HD - SP); k.string(f[i], -3.25, 3.25, 73.2, 0.16, 0.25); } k.lid(STONE, rect(82.6, 83.6, -10.2, -3.7), 73.4); k.battlement(STONE, f[3], -3.25, 3.25, 73.4, { low: 0.35, high: 0.55, wide: 1, pitch: 1.65, thick: 0.9, cap: STONE }); }
  }

  // The West Gate, a tall plain block with a round arch, and the stumps of its barbican
  {
    const [x0, x1, y0, y1, a, b] = [-88.6, -84, 60, 70.4, 62.9, 66.5], SP = 70.4, HD = 72.2, mid = (a + b) / 2, w = (b - a) / 2;
    for (const [p, q] of [[y0, a], [b, y1]]) sides(box(x0, x1, p, q)).forEach((f) => k.wall(RUBBLE, f, -f.long / 2, f.long / 2, 63, 81.2));
    for (const i of [1, 3]) { const f = sides(box(x0, x1, a, b))[i]; k.wall(RUBBLE, f, -w, w, 64, 81.2, 0, [{ u0: -w + 0.01, u1: w - 0.01, y0: 64, y1: HD, deep: (x1 - x0) / 2, arch: true, rise: HD - SP, open: true }]); k.arch(TRIM, f, 0, w + 0.02, SP, 0.5, 0.12, 0, HD - SP); if (i === 3) for (const u of [-1.6, 1.6]) k.block(BLACK, f, u - 0.08, u + 0.08, 78, 79.4, -0.1, 0.03); }
    k.lid(LEAD, box(x0, x1, y0, y1), 81.15); for (const f of sides(box(x0, x1, y0, y1))) k.solid(RUBBLE, f, -f.long / 2, f.long / 2, 81.1, 81.6, -0.5, 0.04);
    for (const [p, top] of [[box(-91, -88.6, 60.1, 62.4), 74.2], [box(-91.2, -88.6, 67, 69.4), 73], [box(-84, -78.6, 66.7, 68.8), 75.4], [box(-84, -80.3, 60.1, 61.4), 76]]) { tower(k, RUBBLE, p, 63, top); k.solid(RUBBLE, sides(p)[1], -0.6, 0.5, top, top + 0.8, -1.2, 0); }
  }

  // Cobb Hall, a horseshoe tower on the corner, with its battlements and a small door toward the lawn
  {
    const p = [[85.2, 29], [87.4, 29.8], [89, 31.1], [89.7, 33.1], [89.3, 35.6], [87.8, 37.3], [85.9, 38], [83.8, 37.4], [82, 36], [80.6, 34.8], [77.9, 31.4], [81.3, 27.1]];
    tower(k, STONE, p, 68, 82.6, { 10: (f) => [k.pointed(f, 0, 1.3, 75, 78, { lights: 1, glass: DOOR, rise: 0.9, mould: 0.2 }), ...[-1.9, 1.9].map((u) => k.window(f, u, 0.35, 76.2, 77.8, { lights: 1, glass: BLACK, frame: 0.12 }))], ...Object.fromEntries([1, 3, 5, 7].map((i) => [i, (f) => [k.window(f, 0, 0.25, 75.5, 77.3, { lights: 1, glass: BLACK, frame: 0.1 }), k.window(f, 0, 0.25, 79.6, 81.2, { lights: 1, glass: BLACK, frame: 0.1 })]])) });
    for (const f of sides(p)) k.string(f, -f.long / 2, f.long / 2, 82.5, 0.12, 0.25); crown(k, STONE, p, 82.6, { low: 0.35, high: 0.75 });
  }

  // The Lucy Tower, a ring of stone on the higher mound, open to the sky, with a round-arched door over its stairs
  {
    const out = [[-28.3, -90.4], [-28, -82], [-28.4, -75.6], [-33, -74.3], [-42, -73.1], [-50, -74.2], [-55.2, -77.4], [-56.9, -82.5], [-57.2, -89], [-53.6, -95.6], [-46, -99], [-37.5, -99.6], [-31.6, -96.2]], mid = [-42.6, -86.6], back = out.map(([x, y]) => { const d = hypot(x - mid[0], y - mid[1]), r = (d - 1.9) / d; return [mid[0] + (x - mid[0]) * r, mid[1] + (y - mid[1]) * r]; }), tops = [81.6, 81.6, 81.6, 81.2, 81.3, 81.5, 81, 80.2, 80.7, 81.4, 81.2, 81.5, 81.3];
    out.forEach((p, i) => {
      const j = (i + 1) % out.length, top = tops[i], [f] = sides([p, out[j], mid]), [g] = sides([back[j], back[i], out[i]]), door = i === 1;
      if (!door) { k.wall(RUBBLE, f, -f.long / 2, f.long / 2, 71, top); k.wall(RUBBLE, g, -g.long / 2, g.long / 2, 75, top); k.lid(DARK, [p, out[j], back[j], back[i]], top); }
      for (const [x, y] of [[p, back[i]]]) if (Math.abs(tops[(i || 13) - 1] - top) > 0.02) { const [q] = sides([y, x, mid]); for (const e of [q, sides([x, y, mid])[0]]) k.wall(DARK, e, -e.long / 2, e.long / 2, 80, max(top, tops[(i || 13) - 1])); }
      // Flat pilasters at the corners
      const c = [p[0] + (p[0] - mid[0]) * 0.006, p[1] + (p[1] - mid[1]) * 0.006]; k.lathe(STONE, c, 8, [[0.75, 71], [0.75, top - 1]]);
    });
    const block = box(-30.6, -27.4, -82, -75.6), f = sides(block), HD = 81; for (const i of [1, 3]) { k.wall(STONE, f[i], -3.2, 3.2, 72, 82.8, 0, [{ u0: -1.3, u1: 1.3, y0: 72, y1: HD, deep: 1.6, arch: true, rise: 1.3, open: true }]); k.ring(f[i], 0, HD - 1.3, 1.32, 1.9, 0.12); } for (const i of [0, 2]) k.wall(STONE, f[i], -1.6, 1.6, 72, 82.8); k.lid(DARK, block, 82.8);
  }

  // The Observatory Tower on its own mound: a square tower, a taller half, and the round turret that a governor of the prison built to watch the stars
  {
    const [E, N] = [[0.9815, -0.1915], [0.1843, 0.9829]], o = [51.6, -90], at = (x, y) => [o[0] + x * E[0] + y * N[0], o[1] + x * E[1] + y * N[1]], rect = (x0, x1, y0, y1) => [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], slit = (k, f, u, y) => k.window(f, u, 0.35, y, y + 1.3, { lights: 1, glass: BLACK, frame: 0.14 });
    const main = rect(0, 12.2, 0, 11.2); tower(k, STONE, main, 70, 83.4, { 0: (f) => [slit(k, f, 1, 79), slit(k, f, 4, 79)], 1: (f) => [slit(k, f, -2.6, 79), slit(k, f, 2.6, 79)], 2: (f) => [slit(k, f, -3, 80), slit(k, f, 2.4, 80), k.norman(f, 3.8, 1.2, 76.6, 78.8, { fill: DOOR, mould: 0.2 })], 3: (f) => [slit(k, f, 0, 79)] });
    for (const f of sides(main)) k.string(f, -f.long / 2, f.long / 2, 83.2, 0.14, 0.25); crown(k, STONE, main, 83.4, { low: 0.3, high: 0.6 });
    const high = rect(0.3, 7.2, 0.4, 5.2); tower(k, STONE, high, 82, 87.2, { 2: (f) => [k.window(f, 1.5, 0.8, 84.4, 86, { lights: 1 })], 0: (f) => [slit(k, f, 1.5, 84.6)] }); crown(k, STONE, high, 87.1, { low: 0.3, high: 0.6 });
    const c = at(2.5, 2.7), n = 14; sides(ngon(c, 1.95, n)).forEach((f, i) => { const L = f.long / 2; k.wall(STONE, f, -L, L, 86.5, 91.6, 0, i % 3 === 1 ? [k.window(f, 0, 0.42, 88.9, 90.6, { lights: 1, glass: BLACK, frame: 0.12 })] : []); k.string(f, -L, L, 88, 0.12, 0.2); k.string(f, -L, L, 91.4, 0.25, 0.3); k.solid(STONE, f, -L, L, 91.6, 92.1, -0.3, 0.22); if (i % 2) k.solid(STONE, f, -L, L, 92.1, 92.7, -0.3, 0.22); });
    k.lid(LEAD, ngon(c, 1.95, n), 91.7); k.turned(WHITE, ...c, [[0.05, 91.6], [0.03, 96.5]], 5);
  }

  k.move(0, -BASE, 0); console.log("walls", k.count());
  OPTIONS.walls = {
    building: "w343197023", id: "lincoln-castle", name: "Lincoln Castle", at: SPOT, hollow: true, replaces: ["w70405099", "w706155632", "w70404499", "r1812434", "w134872571", "w134874212", "w134874216", "w706192111", "w134874219", "w706086549", "w706192110", "w706219307"],
    gates: [{ width: 3.4, height: 4.8, ends: [spot([69.4, -42.4]), spot([90, -52.7])] }, { width: 3.2, height: 4, ends: [spot([-90, 64.8]), spot([-82.6, 64.7])] }],
    notes: "Drawn in site/scripts/art/lincoln-castle.mjs. The line and the tops of the walls, the gates, the Lucy Tower, Cobb Hall and the Observatory Tower are measured from the Environment Agency's 0.5 m laser scan of November 2018. Battlements, arches, windows and turrets are read from open photos on Wikimedia Commons and Geograph and are good to about half a meter. The south wall and the outer side of the Lucy Tower are plainer than in reality.",
  };
  await save(k, "walls");
}

/** A roof with sloping ends over a rectangle. */
const hip = (k, m, [x0, x1, y0, y1], eave, ridge, run = (y1 - y0) / 2) => { const c = (y0 + y1) / 2, p = (x, h, y) => [x, h, -y], { s } = k, [a, b] = [x0 + run, x1 - run]; s.quad(m, p(x0, eave, y0), p(x1, eave, y0), p(b, ridge, c), p(a, ridge, c)); s.quad(m, p(x1, eave, y1), p(x0, eave, y1), p(a, ridge, c), p(b, ridge, c)); s.tri(m, p(x1, eave, y0), p(x1, eave, y1), p(b, ridge, c)); s.tri(m, p(x0, eave, y1), p(x0, eave, y0), p(a, ridge, c)); };

if (!only || only === "court") {
  // The Crown Court of 1826, with its front toward the lawn on the south side of this drawing
  const k = stonework(), PALE = "ashlar #bfb296", BASE = 67.9, C = [-47, 20], F = 64, UP = 81;
  const pillar = (x, y, r, top, foot = F) => { k.lathe(PALE, [x, y], 8, [[r, foot], [r, top - 1.3], [r * 1.18, top - 1.1], [r * 1.18, top - 0.75]], 0.5); for (const f of sides(ngon([x, y], r * 1.12, 8, 0.5))) k.solid(PALE, f, -f.long * 0.3, f.long * 0.3, top - 0.75, top, -0.25, 0.04); k.lathe(LEAD, [x, y], 8, [[r, top - 0.7]], 0.5); };
  const hall = (p, top, own, skip) => { tower(k, PALE, p, F, top - 0.9, own, 0); for (const [i, f] of sides(p).entries()) if (!skip?.includes(i)) k.string(f, -f.long / 2, f.long / 2, top - 1, 0.14, 0.22); crown(k, PALE, p, top - 0.9, { low: 0.35, high: 0.55 }, skip); };
  const tall = (f, us, w = 1.15) => us.map((u) => k.pointed(f, u, w, 75.6, 78.9, { lights: 2, rise: w * 0.8, deep: 0.35, thick: 0.1, mould: 0.2 }));
  hall(box(-19.6, -2, 0.4, 15), UP, { 0: (f) => tall(f, [-6.2, -2.2, 1.8, 5.8]), 2: (f) => [-6, -2, 2, 6].map((u) => k.window(f, u, 1.3, 71, 74, { lights: 2, rows: 2 })), 3: (f) => tall(f, [-3, 3]) });
  hall(box(9.6, 27, -0.2, 14.8), UP, { 0: (f) => tall(f, [-5.8, -1.8, 2.2, 6.2]), 2: (f) => [-6, -2, 2, 6].map((u) => k.window(f, u, 1.3, 71, 74, { lights: 2, rows: 2 })), 1: (f) => tall(f, [-3, 3]) });
  hall(box(-2, 9.6, -2, 9.2), 78.6, {}); hall(box(-2, 9.6, 9.2, 14.4), 74.4, { 2: (f) => [-3.4, 0, 3.4].map((u) => k.window(f, u, 1.3, 70, 72.4, { lights: 2, rows: 2 })) });
  hall(box(-3.8, 11, -9.4, 0.2), UP + 0.3, { 0: (f) => [...[-1.75, 0, 1.75].map((u) => k.pointed(f, u, 1.35, 74.6, 78.6, { lights: 2, rise: 1.05, deep: 0.35, thick: 0.1, mould: 0.2 })), k.pointed(f, 0, 2.5, 67, 72.2, { lights: 1, glass: "paint #7a5630", rise: 1.6, deep: 0.8, mould: 0.45 })] });
  k.gable(PALE, sides(box(-3.8, 11, -9.4, 0.2))[0], [[-1.5, UP - 0.6], [1.5, UP - 0.6], [1.2, UP + 0.9], [-1.2, UP + 0.9]], -0.4, 0.12);
  // The open walks on both sides of the front: posts with flat arches, and a wall with doors behind
  for (const [x0, x1] of [[-24.2, -3.8], [11, 30.8]]) {
    const y = -8, p = box(x0, x1, y, 0.4), top = 74.1; k.lid(LEAD, p, top - 0.5); const f = sides(p); k.wall(PALE, f[1], -f[1].long / 2, f[1].long / 2, F, top - 0.5, 0, x0 > 0 ? [k.window(f[1], 0, 1.4, 69.6, 72, { lights: 2 })] : []); k.wall(PALE, f[3], -f[3].long / 2, f[3].long / 2, F, top - 0.5, 0, x0 < 0 ? [k.window(f[3], 0, 1.4, 69.6, 72, { lights: 2 })] : []);
    const g = f[0], L = g.long / 2, end = x0 < 0 ? [-L, -L + 4.2] : [L - 4.2, L]; k.wall(PALE, g, ...end, F, top - 0.5, 0, [k.window(g, (end[0] + end[1]) / 2, 0.9, 69.4, 71.6, { lights: 1 })]);
    const [a, b] = x0 < 0 ? [-L + 4.2, L] : [-L, L - 4.2], n = 5, step = (b - a) / n; for (let i = 0; i < n; i++) { const u = a + step * (i + 0.5); k.wall(PALE, g, u - step / 2, u + step / 2, F, top - 0.5, 0, [{ u0: u - step / 2 + 0.32, u1: u + step / 2 - 0.32, y0: F, y1: 72.4, deep: 0.55, arch: true, rise: 0.7, open: true }]); }
    k.pane("stone #6f5f45", g, a, b, F, 73, -3); for (let i = 0; i < n; i++) k.block(DOOR, g, a + step * (i + 0.5) - 0.7, a + step * (i + 0.5) + 0.7, 67.9, 71.3, -3, -2.9); k.string(g, -L, L, top - 0.6, 0.14, 0.22); crown(k, PALE, p, top - 0.5, { low: 0.3, high: 0.5 }, [2]);
    pillar(x0 < 0 ? x0 + 0.3 : x1 - 0.3, y + 0.3, 0.55, 75.7); pillar(x0 < 0 ? x0 + 4.2 : x1 - 4.2, y - 0.1, 0.55, 75.7);
  }
  for (const [p, i] of [[box(-24.2, -19.6, 0.4, 10.4), 3], [box(27, 30.8, -0.2, 9.8), 1]]) hall(p, 74.1, { [i]: (f) => [-2.6, 2.6].map((u) => k.window(f, u, 1.2, 69.6, 72, { lights: 2 })) });
  hall(box(-30, -24.2, -5, 7), 70.6, {});
  for (const [x, y] of [[-3.9, -9.4], [11, -9.4], [-19.6, 0.4], [27, -0.2], [-19.6, 15], [27, 14.8]]) pillar(x, y, 0.85, 84.4);
  for (const [x, y] of [[0, 5], [7.4, 5]]) for (const e of [-0.5, 0.5]) k.turned("stone #b9a98a", x + e, y, [[0.32, 78], [0.32, 81.6], [0.42, 81.7], [0.42, 82]], 8);
  k.move(0, -BASE, 0); k.turn(62); console.log("court", k.count());
  OPTIONS.court = { building: "w251019031", id: "lincoln-crown-court", name: "Lincoln Crown Court", at: spot(C), replaces: ["w706086938", "w706086939"], notes: "Drawn in site/scripts/art/lincoln-castle.mjs. The plan and the heights of the roofs are measured from the Environment Agency's 0.5 m laser scan of November 2018. The front follows open photos on Wikimedia Commons, without its creeper, and the back is estimated." };
  await save(k, "court");
}

if (!only || only === "prison") {
  // The old prison: the governor's house of red brick toward the lawn, on the north side of this drawing, and the longer block of cells behind it
  const k = stonework(), BASE = 66.4, C = [18, -52], F = 63, RED = "brick #a4533c", STRIP = "stone #6d6151", TILES = "slate #747a7d", UP = 79.8;
  const sash = (f, u, w, a, b, rows = 4) => k.window(f, u, w, a, b, { lights: 3, rows, bar: WHITE, frame: 0, deep: 0.16, thick: 0.05 }), low = (f, u) => ({ ...sash(f, u, 1.35, 68.9, 71.2) });
  const rows = (f, us, arched) => [...us.flatMap((u) => [sash(f, u, 1.35, 73.4, 75.9), sash(f, u, 1.35, 77.2, 78.5, 2), low(f, u)]).map((h) => h), ...(arched ? [] : [])];
  const front = (f, us, L = f.long / 2) => { k.wall(RED, f, -L, L, F, UP, 0, rows(f, us)); for (const y of [72.6, 73.05]) k.string(f, -L, L, y, 0.1, 0.16, STRIP); k.string(f, -L, L, UP - 0.1, 0.35, 0.4, STRIP); k.solid(RED, f, -L, L, UP, UP + 0.45, -0.3, 0.02); for (const u of us) { k.ring(f, u, 70.9, 1.05, 1.3, 0.05); for (const y of [76, 78.6]) k.block(STRIP, f, u - 0.85, u + 0.85, y, y + 0.25, 0, 0.05); } };
  const corner = (f, u) => { for (let y = 67.8; y < UP - 0.6; y += 0.62) k.block(STRIP, f, u - (round(y / 0.62) % 2 ? 0.45 : 0.3), u + (round(y / 0.62) % 2 ? 0.45 : 0.3), y, y + 0.5, 0, 0.06); };
  // Two wings stand forward of the middle, whose door has a tall window with an arch above it
  const P = [[-18.2, 6], [20.4, 6], [20.4, 21], [13, 21], [13, 18.4], [-9.2, 18.4], [-9.2, 22.6], [-18.2, 22.6]], f = sides(P);
  front(f[0], [-16.5, -13, -9.5, 9.5, 13, 16.5]); front(f[1], [-5, -1, 3.4]); front(f[3], []); front(f[5], []); front(f[7], [-5.6, -1.6, 2.6, 6.2]);
  front(f[2], [-1.8, 1.8]); front(f[6], [-2.3, 2.3]); for (const [g, L] of [[f[2], 3.7], [f[6], 4.5]]) for (const e of [-1, 1]) corner(g, e * (L - 0.45));
  { const g = f[4], L = g.long / 2, us = [-9.2, -6.2, -3.2, 3.2, 6.2, 9.2]; k.wall(RED, g, -L, L, F, UP, 0, [...rows(g, us), k.norman(g, 0, 1.9, 73.5, 77, { deep: 0.25, mould: 0.3 }), sash(g, 0, 1.35, 77.6, 78.7, 2), { u0: -0.85, u1: 0.85, y0: F, y1: 70.9, deep: 0.3, arch: true, rise: 0.85, fill: (_, e) => k.pane(DOOR, g, -0.85, 0.85, F, 71, e) }]);
    for (const y of [72.6, 73.05]) k.string(g, -L, L, y, 0.1, 0.16, STRIP); k.string(g, -L, L, UP - 0.1, 0.35, 0.4, STRIP); k.solid(RED, g, -L, L, UP, UP + 0.45, -0.3, 0.02); for (const u of us) { k.ring(g, u, 70.9, 1.05, 1.3, 0.05); for (const y of [76, 78.6]) k.block(STRIP, g, u - 0.85, u + 0.85, y, y + 0.25, 0, 0.05); } for (const e of [-1, 1]) { k.block(STRIP, g, e * 1.3 - 0.25, e * 1.3 + 0.25, 67, 72, 0, 0.25); k.block(STRIP, g, e * 1.35 - 0.2, e * 1.35 + 0.2, 73.1, 77, 0, 0.12); } k.block(STRIP, g, -1.7, 1.7, 71.8, 72.3, 0, 0.4); }
  hip(k, TILES, [-17.9, 20.1, 6.3, 18.2], UP + 0.05, 81.8); { const p = (x, h, y) => [x, h, -y], { s } = k; for (const [x0, x1, y1] of [[-17.9, -9.5, 22.3], [13.3, 20.1, 20.7]]) { const c = (x0 + x1) / 2, h = 81.6, q = y1 - 4; s.quad(TILES, p(x1, UP + 0.05, 14), p(x1, UP + 0.05, y1), p(c, h, q), p(c, h, 12)); s.quad(TILES, p(x0, UP + 0.05, y1), p(x0, UP + 0.05, 14), p(c, h, 12), p(c, h, q)); s.tri(TILES, p(x1, UP + 0.05, y1), p(x0, UP + 0.05, y1), p(c, h, q)); } }
  const wing = (p, top, m, list = {}) => tower(k, m, p, F, top, list); wing(box(-4.6, 5.4, -0.4, 6), 79.6, RED, { 0: (g) => [[-2.4], [2.4]].flatMap(([u]) => [sash(g, u, 1.2, 70, 72), sash(g, u, 1.2, 74, 76)]) }); hip(k, TILES, [-4.6, 5.4, -0.4, 7], 79.65, 80.8, 3);
  const stack = (x, y, long, top, along = true) => { const p = box(x - (along ? long : 0.4), x + (along ? long : 0.4), y - (along ? 0.4 : long), y + (along ? 0.4 : long)); for (const g of sides(p)) { k.wall(RED, g, -g.long / 2, g.long / 2, 79, top); k.string(g, -g.long / 2, g.long / 2, top - 0.2, 0.1, 0.25); } k.lid(BLACK, p, top); for (let i = -1; i <= 1; i++) k.turned("brick #b77a55", x + (along ? i * long * 0.6 : 0), y + (along ? 0 : i * long * 0.6), [[0.16, top], [0.13, top + 0.55]], 6); };
  for (const [x, y, l, t, a] of [[-17.6, 14, 0.8, 83.2, false], [-10.8, 13.2, 0.8, 83, false], [-3.8, 10.4, 0.9, 82.8], [0.6, 15, 0.8, 83.2], [3.9, 13, 0.8, 82.9], [12.6, 13, 0.8, 83.3, false], [19.8, 15, 0.8, 83.2, false], [19.8, 9, 0.8, 82.8, false]]) stack(x, y, l, t, a);
  // The cells: three rows of small windows under a long slate roof, with two tall shafts that drew out the stale air
  { const p = box(-18.8, 21, -21.6, -7.6), g = sides(p), cells = (h) => Array.from({ length: 12 }, (_, i) => -h + 1.7 + ((h * 2 - 3.4) / 11) * i).flatMap((u) => [69.6, 72.2, 74.7].map((y) => k.window(h > 10 ? q : q, u, 0.95, y, y + 0.85, { lights: 3, rows: 2, bar: BLACK, frame: 0.12, deep: 0.2, thick: 0.04 }))); let q;
    for (const i of [0, 2]) { q = g[i]; k.wall(RED, q, -q.long / 2, q.long / 2, F, 77, 0, cells(q.long / 2)); k.string(q, -q.long / 2, q.long / 2, 71.6, 0.08, 0.18, STRIP); k.string(q, -q.long / 2, q.long / 2, 76.9, 0.2, 0.3, STRIP); }
    k.roof(TILES, RED, "x", -18.8, 21, -14.6, 7, 77, 80.3, { over: 0.25 }); for (const i of [1, 3]) { q = g[i]; k.wall(RED, q, -7, 7, F, 77, 0, [k.norman(q, 0, 2.2, 69.5, 76, { deep: 0.3 }), ...[-4.4, 4.4].flatMap((u) => [69.6, 72.6].map((y) => sash(q, u, 1.1, y, y + 1.7)))]); }
    for (const [x, t] of [[-4, 87], [7.2, 87]]) { const c = box(x - 1.3, x + 1.3, -15.9, -13.3); for (const h of sides(c)) { k.wall(RED, h, -1.3, 1.3, 78, t, 0, [k.norman(h, 0, 0.9, t - 3, t - 1, { fill: BLACK, mould: 0.12 })]); for (const y of [t - 3.4, t - 0.2]) k.string(h, -1.3, 1.3, y, 0.16, 0.3, STRIP); } k.lid(LEAD, c, t); }
    wing([[-1.6, -21.6], [-0.4, -25.2], [1.4, -26.2], [3.2, -25.2], [4.4, -21.6]], 76, RED); }
  wing(box(-18.4, -15.4, -7.6, 6), 75, RED, { 3: (g) => [-4, 0, 4].map((u) => sash(g, u, 1.1, 70, 72)) }); wing(box(0.2, 3.4, -7.6, -0.4), 72.3, RED); wing(box(21, 26, -21.8, 4.6), 72.9, STONE); wing(box(18.4, 21, -7.6, 1), 72.4, STONE);
  k.move(0, -BASE, 0); k.turn(-27.5); console.log("prison", k.count());
  OPTIONS.prison = { building: "r3369216", id: "lincoln-castle-prison", name: "Victorian Prison", at: spot(C), replaces: [], notes: "Drawn in site/scripts/art/lincoln-castle.mjs. The plan, the roofs and the chimneys are measured from the Environment Agency's 0.5 m laser scan of November 2018. The front toward the lawn follows open photos on Wikimedia Commons, and the block of cells behind it is estimated." };
  await save(k, "prison");
}
