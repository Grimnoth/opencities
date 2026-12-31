// Hoover Tower at Stanford: the tapering concrete shaft, the octagonal belfry with its red tile dome, and the low library building around its foot.
// Plan and heights follow the USGS laser scan of 2020 (public domain). Openings, ribs, pinnacles and colors are estimated from openly licensed photos on Wikimedia Commons.
// Run with: node --experimental-strip-types site/scripts/art/stanford-hoover-tower.mjs
import { box, sides } from "./masonry.mjs";
import { CUT, DARK, GLASS, SASH, TURN, campus, put } from "./stanford-kit.mjs";

const { PI, cos, sin, tan, sqrt } = Math;
const CREAM = "concrete #d2c4a5", TRIM = "stone #c8b68f", FLUTE = "concrete #c0b192", RED = "slate #a8513c", IRON = "metal #35332f", INSIDE = "concrete #b9ab8c";
/** The middle of the shaft, and the ground at the entrance: 26 m above the sea. */
const AT = [37.427614, -122.166976], ZERO = 26, FOOT = -3;
const mix = (list, y) => { for (let i = 1; i < list.length; i++) if (y <= list[i][0]) { const [a, p] = list[i - 1], [b, q] = list[i]; return p + ((q - p) * Math.max(0, y - a)) / (b - a); } return list.at(-1)[1]; };
/** Half the width of the shaft at a height. */
const HALF = [[9, 9.75], [10.3, 9.45], [11.6, 8.9], [56, 8.2], [70, 8.2]];

function draw(fine) {
  const c = campus(fine), { k, s, o } = c;
  // Each side of the shaft leans in with it.
  const shaft = [0, 1, 2, 3].map((q) => ({ long: 16.8, at: (u, y, d = 0) => { const h = mix(HALF, y), a = (q * PI) / 2, x = (u * h) / 8.4, n = -h - d; return [x * cos(a) - n * sin(a), y, -(x * sin(a) + n * cos(a))]; } }));
  const oct = (r, turn = 22.5) => Array.from({ length: 8 }, (_, i) => { const a = ((i * 45 + turn) * PI) / 180, R = r / cos(PI / 8); return [R * cos(a), R * sin(a)]; }), ring = (r, y) => oct(r).map(([x, n]) => [x, y, -n]);
  foot(); rise(); belfry(); dome();
  k.turn(TURN);
  return k;

  function foot() {
    for (const [half, y0, y1, tall, pitch] of [[19, FOOT, 6.4, [[1.3, 1.5], [3.9, 1.1]], 3.6], [13, 6.4, 9.15, [[7.2, 0.9]], 3.2]]) {
      const plan = box(-half, half, -half, half);
      for (const [i, f] of sides(plan).entries()) {
        const list = c.spread(-half + 2, half - 2, pitch).filter((u) => i !== 2 || Math.abs(u) > 8.2);
        c.wall(f, -half, half, y0, y1, c.lights(f, list, tall, { n: 1, w: 1.35, deep: 0.45 }), CREAM);
        if (fine) k.mould(TRIM, f, -half, half, [[0, y1 - 0.75], [0.1, y1 - 0.65], [0.1, y1 - 0.45], [0, y1 - 0.4]]);
      }
      k.ledge(TRIM, plan, [[0, y1 - 0.12], [0.16, y1 - 0.04], [0.16, y1 + 0.14], [-0.35, y1 + 0.14], [-0.35, y1 - 0.25]]);
      k.lid(INSIDE, plan, y1 - 0.25);
    }
    // The entrance hall, with cut corners and a low tiled dome.
    const plan = [[-7, 9], [7, 9], [7, 21], [5, 22.9], [-5, 22.9], [-7, 21]];
    for (const [i, f] of sides(plan).entries()) {
      if (i === 0) continue;
      const w = f.long / 2;
      if (i !== 3) { c.wall(f, -w, w, FOOT, 12, [], CREAM); continue; }
      if (!fine) { k.pane(CREAM, f, -w, w, FOOT, 12, 0); c.arch(DARK, f, 0, 2.5, 5, 0, 0.03, 6); continue; }
      k.wall(CREAM, f, -w, w, FOOT, 12, 0, [{ u0: -2.5, u1: 2.5, y0: 0, y1: 7.5, deep: 1.5, arch: true, side: TRIM, fill(_, d) { c.arch(GLASS, f, 0, 2.5, 5, 0, d, 12); k.pane(IRON, f, -2.5, 2.5, 3.1, 3.35, d + 0.03); for (const u of [-1.7, -0.6, 0.5, 1.6]) k.pane(IRON, f, u, u + 0.1, 0, 6.6, d + 0.03); k.block(IRON, f, -1.1, 1.1, 0, 2.9, d, d + 0.12); } }]);
      k.hoop(TRIM, f, [0, 5], [[3.5, 0], [3.5, 0.1], [2.95, 0.12], [2.85, 0.24], [2.65, 0.24], [2.5, 0]], 24, 0, 0.5);
      for (let i = 1; i < 14; i++) { const a = (i / 14) * PI; s.bar(FLUTE, f.at(2.98 * cos(a), 5 + 2.98 * sin(a), 0.1), f.at(3.48 * cos(a), 5 + 3.48 * sin(a), 0.1), 0.05); }
      for (const u of [-3, 3]) k.block(TRIM, f, u - 0.5, u + 0.5, 0, 5, 0, 0.12);
      for (let i = 0; i < 5; i++) k.block(CUT, f, -4.2 - i * 0.35, 4.2 + i * 0.35, FOOT, -i * 0.17, 0, 1.2 + i * 0.38);
    }
    k.ledge(TRIM, plan, [[0, 11.5], [0.14, 11.65], [0.14, 12.1], [-0.3, 12.1], [-0.3, 11.8]]); k.lid(INSIDE, plan, 11.8);
    k.turned(CREAM, 0, 14.2, [[5.3, 11.8], [5.3, 12.9]], fine ? 24 : 10);
    k.turned(RED, 0, 14.2, [[5.55, 12.9], [4.9, 13.5], [3.6, 14.2], [1.9, 14.7], [0.02, 15]], fine ? 24 : 10);
  }

  function rise() {
    const bays = [-4.75, 0, 4.75], w = 1.12;
    for (const f of shaft) {
      if (!fine) {
        for (const [a, b] of [[9, 11.6], [11.6, 56]]) k.pane(CREAM, f, -8.4, 8.4, a, b, 0);
        for (const u of bays) { k.pane(FLUTE, f, u - w, u + w, 13.6, 46.6, 0.05); c.arch(GLASS, f, u, 0.85, 50, 47, 0.06, 4); }
        continue;
      }
      // The flare at the foot, then a wall with three tall recesses that end in round arches.
      for (const [a, b] of [[8, 9], [9, 10.3], [10.3, 11.6]]) k.pane(CREAM, f, -8.4, 8.4, a, b, 0);
      k.pane(CREAM, f, -8.4, 8.4, 51.6, 56, 0);
      k.wall(CREAM, f, -8.4, 8.4, 11.6, 51.6, 0, bays.map((u) => ({ u0: u - w, u1: u + w, y0: 13.6, y1: 51.4, deep: 0.32, arch: true, side: CREAM })));
      for (const u of bays) {
        const slot = (y, h = 1.2, e = 0.3) => ({ u0: u - e, u1: u + e, y0: y, y1: y + h, deep: 0.35, side: TRIM, fill(q, d) { k.pane(GLASS, f, u - e, u + e, y, y + h, d); } });
        k.wall(CREAM, f, u - w, u + w, 13.6, 46.6, -0.32, u ? [] : [slot(17), slot(24), slot(31), slot(38), slot(43.6, 1.3, 0.36)]);
        // A pair of arched lights with a small column between them.
        const pair = [-0.56, 0.56].map((e) => ({ u0: u + e - 0.4, u1: u + e + 0.4, y0: 46.9, y1: 50.1, deep: 0.4, arch: true, side: TRIM, fill(q, d) { c.arch(GLASS, f, u + e, 0.4, 49.7, 46.9, d, 10); for (const y of [47.8, 48.7]) k.pane(IRON, f, u + e - 0.4, u + e + 0.4, y, y + 0.05, d + 0.03); k.pane(IRON, f, u + e - 0.025, u + e + 0.025, 46.9, 50, d + 0.03); } }));
        k.wall(CREAM, f, u - w, u + w, 46.6, 50.1, -0.32, pair);
        c.arch(CREAM, f, u, w, 50.28, 50.1, -0.32, 10);
        k.block(TRIM, f, u - 0.1, u + 0.1, 47, 49.5, -0.4, -0.2); k.block(TRIM, f, u - 0.18, u + 0.18, 49.4, 49.72, -0.4, -0.14); k.block(TRIM, f, u - w, u + w, 46.6, 46.85, -0.32, -0.1);
      }
      // The band between the arches, and the two small windows over the middle one.
      for (const [a, b] of [[-8.4, -5.9], [-3.6, -1.15], [1.15, 3.6], [5.9, 8.4]]) k.mould(TRIM, f, a, b, [[0, 49.9], [0.1, 49.95], [0.1, 50.2], [0, 50.25]]);
      for (const u of [-0.62, 0.62]) { k.pane(GLASS, f, u - 0.33, u + 0.33, 52.9, 54.6, 0.02); for (const [a, b] of [[-0.45, -0.33], [0.33, 0.45]]) k.block(TRIM, f, u + a, u + b, 52.8, 54.7, 0, 0.09); k.block(TRIM, f, u - 0.45, u + 0.45, 54.6, 54.75, 0, 0.1); }
    }
    k.lid(INSIDE, box(-8.2, 8.2, -8.2, 8.2), 55.9);
    for (const f of shaft) for (const [a, b] of [[-8.4, -3.4], [3.4, 8.4]]) k.block(TRIM, f, a, b, 55.9, 56.25, -0.4, 0.06);
    // Stepped pinnacles on the corners.
    for (const x of [-6.75, 6.75]) for (const y of [-6.75, 6.75]) {
      k.square(CREAM, x, y, [[1.35, 56], [1.3, 59.4]]); k.square(TRIM, x, y, [[1.36, 59.4], [1.36, 59.55]]);
      if (!fine) { k.square(CREAM, x, y, [[1.15, 59.55], [0.12, 63.5]]); continue; }
      for (let i = 0; i < 6; i++) k.square(CREAM, x, y, [[1.14 - i * 0.19, 59.55 + i * 0.62], [1.06 - i * 0.19, 60.17 + i * 0.62]]);
      k.square(CREAM, x, y, [[0.1, 63.2], [0.04, 63.5]]);
      for (const f of sides(box(x - 1.32, x + 1.32, y - 1.32, y + 1.32))) { k.pane(DARK, f, -0.13, 0.13, 56.8, 58.7, 0.03); for (const u of [-0.95, -0.7, -0.45, 0.45, 0.7, 0.95]) k.pane(FLUTE, f, u - 0.05, u + 0.05, 56.5, 59.2, 0.03); }
    }
  }

  function belfry() {
    const A = 7.9, W = A * tan(PI / 8), wall = 7.45;
    s.skin(CREAM, [ring(A, 52), ring(A, 58.4)], { cap: false });
    k.ledge(TRIM, oct(A), [[0, 58.4], [0.1, 58.5], [0.1, 58.8], [-0.6, 58.9]]);
    const faces = sides(oct(wall)), inner = sides(oct(wall - 0.75));
    for (const [i, f] of faces.entries()) {
      const w = f.long / 2, r = 1.12;
      if (!fine) { k.pane(CREAM, f, -w, w, 58.4, 69.4, 0); c.arch(DARK, f, 0, r, 64, 59.4, 0.04, 5); continue; }
      k.wall(CREAM, f, -w, w, 58.4, 69.4, 0, [{ u0: -r, u1: r, y0: 59.6, y1: 65.1, deep: 0.75, arch: true, side: CREAM }]);
      const g = inner[i], b = { long: g.long, at: (u, y, d) => g.at(-u, y, -d) };
      k.wall(INSIDE, b, -g.long / 2, g.long / 2, 58.8, 68.5, 0, [{ u0: -r, u1: r, y0: 59.6, y1: 65.1, deep: 0.01, arch: true, open: true }]);
      // Iron grilles, and a carved head over each opening.
      for (let u = -0.9; u < 1; u += 0.3) s.bar(IRON, f.at(u, 59.6, -0.4), f.at(u, 64 + sqrt(r * r - u * u), -0.4), 0.035);
      for (let y = 60.2; y < 64.6; y += 0.75) s.bar(IRON, f.at(-r, y, -0.4), f.at(r, y, -0.4), 0.03);
      k.block(TRIM, f, -r - 0.1, r + 0.1, 59.35, 59.6, 0, 0.14);
      k.turned(TRIM, ...((p) => [p[0], -p[2]])(f.at(0, 0, 0)), [[0.05, 66.2], [0.3, 66.4], [0.33, 66.75], [0.2, 67.1], [0.02, 67.2]], 8);
    }
    k.lid(INSIDE, oct(wall - 0.7), 58.85); k.lid(INSIDE, oct(wall - 0.7), 68.5, true);
    // Fluted piers on the eight corners.
    for (const [i, p] of oct(A).entries()) {
      const a = ((i * 45 + 22.5) * PI) / 180, t = 1.25, n = [cos(a), sin(a)], e = [-sin(a), cos(a)], at = (u, v) => [p[0] + e[0] * u + n[0] * v, p[1] + e[1] * u + n[1] * v];
      const cut = tan(PI / 8), plan = [at(-t, -t * cut - 0.05), at(-t * 0.98, -1.5), at(t * 0.98, -1.5), at(t, -t * cut - 0.05), at(0, 0)].reverse();
      const low = plan.map(([x, y]) => [x, y]);
      const good = low.reduce((sum, [x, y], j) => { const [u, v] = low[(j + 1) % 5]; return sum + x * v - u * y; }, 0) > 0 ? low : [...low].reverse();
      s.skin(CREAM, [good.map(([x, y]) => [x, 58.6, -y]), good.map(([x, y]) => [x, 67.2, -y])]);
      if (!fine) continue;
      k.ledge(TRIM, good, [[0, 60.7], [0.07, 60.75], [0.07, 60.95], [0, 61]]);
      for (const f of sides(good).filter(({ long, out }) => long < 1.6 && long > 1.2 && out[0] * n[0] + out[1] * n[1] > 0.5)) for (let j = 0; j < 5; j++) { const u = -0.52 + j * 0.26; k.pane(FLUTE, f, u - 0.05, u + 0.05, 61.2, 67, 0.02); }
    }
    s.skin(CREAM, [ring(wall, 69.4), ring(wall - 0.05, 69.5), ring(6.95, 69.5)], { cap: true });
  }

  function dome() {
    const n = fine ? 40 : 16;
    k.turned(RED, 0, 0, [[7, 69.3], [6.92, 69.8], [6.75, 70.5], [6.45, 71.4], [6, 72.5], [5.35, 73.65], [4.4, 74.9], [3.35, 76], [2.3, 77.05], [1.8, 77.4]], n);
    k.turned(TRIM, 0, 0, [[2.35, 77], [2.35, 77.25], [2, 77.5], [1.8, 77.9], [1.62, 78.1]], fine ? 24 : 8);
    if (!fine) { k.turned(CREAM, 0, 0, [[1.5, 78], [1.4, 82], [0.7, 83.2], [0.05, 84]], 8); return; }
    for (const f of sides(oct(1.42))) { const w = f.long / 2; k.wall(CREAM, f, -w, w, 78, 82, 0, [{ u0: -0.27, u1: 0.27, y0: 78.6, y1: 81.4, deep: 0.35, arch: true, side: TRIM, fill(_, d) { c.arch(DARK, f, 0, 0.27, 81.13, 78.6, d, 6); } }]); }
    for (const [x, y] of oct(1.42)) k.square(TRIM, x, y, [[0.16, 78], [0.13, 82.1]]);
    k.turned(TRIM, 0, 0, [[1.62, 82], [1.7, 82.15], [1.6, 82.3], [1.35, 82.6], [0.95, 83.1], [0.45, 83.45], [0.2, 83.6], [0.22, 83.75], [0.02, 84]], 16);
  }
}

await put("hoover-tower", AT, ZERO, draw, { building: "w232805688", name: "Hoover Tower", notes: "Heights, steps and the plan of the library around it follow the USGS laser scan of 2020. Windows, recesses, the belfry and colors are estimated from openly licensed photos on Wikimedia Commons." });
