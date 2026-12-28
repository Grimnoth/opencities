// The Stągiewna Gate on Granary Island in Gdańsk: the large and the small Milk Can towers, and the house over the street between them.
// Plans, ledges, roofs and the slope of the small tower's top are measured in GUGiK's open 0.5 m surface model. Windows, timber, bands and colors are read off open photos on Wikimedia Commons.
// Run with: node site/scripts/art/gdansk-stagiewna.mjs
import { twoSided } from "./gdansk-site.mjs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { draw, rect, studio, vane } from "./gdansk-mariacka-gate.mjs";

const { PI, cos, sin, max, min, round } = Math, LOW = -5;
const BRICK = "brick #a8705a", NEW = "brick #b5765a", BURNT = "brick #6e5145", OLD = "brick #8e5f4a", DEEP = "brick #7a4a3a", TILE = "slate #7a5145", RED = "slate #9c4b36", TAR = "concrete #57504a", STONE = "stone #b9ad98", CONCRETE = "concrete #aaa498", WHITE = "paint #e8e4d8", OAK = "paint #4a382c", GLASS = "glass #3d4d58", IRON = "metal #2b2c2d", SHADE = "paint #221e1c", RUST = "metal #7b4335";

function stagiewna() {
  const O = [895, 402], at = [477000 + O[0], 720000 + O[1]], q = studio(at, at, [1, 0]), { k, w, p, s, side } = q, { flat, block } = w, R = (e, n) => [e - O[0], n - O[1]], up = ([e, n], y) => [e, y, -n], both = twoSided(s);
  /** An arched, barred window set into brick. Gives its outline, to be cut out of the wall. */
  const window = (f, x, wide, y0, y1, m, bars = true) => { const r = p.arch(x, wide, y0, y1, 0.45, 6); p.reveal(m, f, r, 0, -0.32); p.sash(OAK, GLASS, f, r, -0.32, { bars: [2, 3], wide: 0.06, thin: 0.03 }); p.trim(DEEP, f, r, 0.16, 0.03); block(DEEP, f, x - wide / 2 - 0.1, x + wide / 2 + 0.1, y0 - 0.1, y0, -0.3, 0.07); if (bars) { const n = max(2, round(wide / 0.3)); for (let i = 1; i < n; i++) s.bar(IRON, f.at(x - wide / 2 + (wide * i) / n, y0, -0.06), f.at(x - wide / 2 + (wide * i) / n, y1 - 0.1, -0.06), 0.025); s.bar(IRON, f.at(x - wide / 2, (y0 + y1) / 2, -0.05), f.at(x + wide / 2, (y0 + y1) / 2, -0.05), 0.025); } return r; };

  // The large tower: 22 narrow sides. Angles count counterclockwise from east. The large windows stand one above the other on the side toward the island.
  const C = R(897.96, 407.67), N = 22, step = 360 / N, RAD = 6.5, spot = (a, r) => [C[0] + r * cos((a * PI) / 180), C[1] + r * sin((a * PI) / 180)], big = [[4, 5.6, 1.6], [7.4, 8.8, 1.15], [10.8, 12.2, 1.15], [13.8, 15.2, 1.15], [16.6, 17.5, 0.9]];
  const small = [[333, 16.7], [11, 16.7], [294, 16.7], [319, 14], [353, 14], [26, 14], [285, 14], [298, 10.2], [335, 10.2], [11, 10.2], [47, 10.2], [285, 6.3], [0, 6.3], [307, 2.9], [22, 2.9], [70, 13.2], [95, 9.4], [120, 15.4], [250, 12.6], [262, 8.2]];
  for (let i = 0; i < N; i++) {
    const a = 195 - step / 2 + i * step, f = side(spot(a, RAD), spot(a + step, RAD)), l = f.long, mid = (a + step / 2) % 360, west = mid > 105 && mid < 245, col = i === 0, holes = [];
    if (col) { for (const [y0, y1, wide] of big) holes.push(window(f, l / 2, wide, y0, y1, DEEP)); const d = p.arch(l / 2, 1.7, LOW, 2, 0.5); p.reveal(DEEP, f, d, 0, -0.5); flat(SHADE, f, d, -0.5); p.trim(DEEP, f, d, 0.2, 0.05); holes.push(d); }
    for (const [b, y] of small) { const o = ((b - a + 720) % 360) / step; if (o < 1) holes.push(window(f, min(l - 0.4, max(0.4, o * l)), 0.5, y - 0.45, y + 0.45, DEEP)); }
    if (west && !col && i % 3 === 2) { const r = rect(l / 2, 0.32, 4.6, 7.2); p.reveal(DEEP, f, r, 0, -0.35); flat(SHADE, f, r, -0.35); holes.push(r); }
    const slot = rect(l / 2, 0.55, 18.75, 19.35); p.reveal(DEEP, f, slot, 0, -0.4); flat(SHADE, f, slot, -0.4); holes.push(slot);
    // Soot-dark old brick below and paler repairs above, in uneven bands
    const burnt = west && Math.abs(mid - 195) > step * 1.2, edge = 13.9 + 0.9 * sin(i * 2.3), bands = burnt ? [[LOW, 1.2, OLD], [1.2, edge, BURNT], [edge, 20, BRICK]] : [[LOW, 3.1, OLD], [3.1, 18.1, BRICK], [18.1, 20, OLD]];
    for (const [y0, y1, m] of bands) {
      const cut = holes.map((h) => { const c = h.filter(([, y]) => y > y0 - 1e-6 && y < y1 + 1e-6); return c.length ? h.map(([x, y]) => [x, min(y1, max(y0, y))]) : null; }).filter(Boolean).filter((h) => max(...h.map((v) => v[1])) - min(...h.map((v) => v[1])) > 0.02);
      // An opening that reaches the edge of a band is part of the band's outline.
      const inner = cut.filter((h) => h.every(([, y]) => y > y0 + 1e-6 && y < y1 - 1e-6)), low = cut.find((h) => h.some(([, y]) => y <= y0 + 1e-6)), high = cut.find((h) => h !== low && h.some(([, y]) => y >= y1 - 1e-6)), ring = [];
      if (low) { const t = low.slice(2); ring.push([0, y0], [min(...low.map((v) => v[0])), y0], ...[...t].reverse().filter(([, y]) => y > y0 + 1e-6), [max(...low.map((v) => v[0])), y0], [l, y0]); } else ring.push([0, y0], [l, y0]);
      if (high) { const x0 = min(...high.map((v) => v[0])), x1 = max(...high.map((v) => v[0])), b = min(...high.map((v) => v[1])); ring.push([l, y1], [x1, y1], [x1, b], [x0, b], [x0, y1], [0, y1]); } else ring.push([l, y1], [0, y1]);
      flat(m, f, ring, 0, inner);
    }
    block(DEEP, f, 0, l, 18, 18.16, 0, 0.09); block(TAR, f, 0, l, 19.55, 19.85, 0, 0.3);
    // The walk around the roof, and its thin railing
    const [e0, e1] = [spot(a, 7.3), spot(a + step, 7.3)]; for (const [r, y] of [[7.25, 21], [7.25, 21.45]]) s.bar(IRON, up(spot(a, r), y), up(spot(a + step, r), y), 0.035); s.bar(IRON, up(spot(a, 7.25), 20.35), up(spot(a, 7.25), 21.45), 0.035); void e0; void e1;
  }
  k.turned(TAR, ...C, [[6.5, 19.8], [7.35, 20.1], [7.35, 20.4], [5.8, 20.75]], 44);
  k.turned(TILE, ...C, [[5.95, 20.7], [3, 24.9], [0.32, 29.1]], 12); k.turned(TAR, ...C, [[0.36, 29], [0.36, 29.25], [0.1, 29.5]], 12); vane(s, k, C, 29.4, 3.6);
  for (const a of [148, 12]) { const x = spot(a, RAD + 0.08); s.bar(RUST, up(x, LOW), up(x, 19.7), 0.13); }
  // Three carved coats of arms toward the bridge
  { const i = round((350 - 195 + 360) / step), a = 195 - step / 2 + i * step, f = side(spot(a, RAD), spot(a + step, RAD)); for (const o of [-0.52, 0, 0.52]) { block(STONE, f, f.long / 2 + o - 0.2, f.long / 2 + o + 0.2, 4.4, 5, 0, 0.1); flat(TAR, f, [[f.long / 2 + o, 4.46], [f.long / 2 + o + 0.13, 4.66], [f.long / 2 + o + 0.13, 4.93], [f.long / 2 + o - 0.13, 4.93], [f.long / 2 + o - 0.13, 4.66]], 0.11); } }

  // The small tower is flat toward the island and round toward the water. Its top climbs from one side to the other.
  const ring = [[888.3, 400.6], [885.9, 391.3], [888.3, 391], [890.8, 391.1], [893, 391.8], [894.6, 393.2], [895.2, 395.2], [895.1, 397.1], [894.4, 398.7], [893.2, 400], [891.4, 400.9]].map((c) => R(...c)), top = ([e]) => 12.6 + (e + O[0] - 885.7) * 0.326;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], f = side(a, b), l = f.long, holes = [], EDGE = 8.9;
    if (i === 0) {
      for (const x of [2.2, 4.1, 6.2, 8.1]) holes.push(window(f, x, 0.62, 6.1, 7.3, DEEP)); for (const x of [3.2, 6.2]) holes.push(window(f, x, 0.6, 9.3, 10.4, DEEP)); for (const x of [4.6, 7.5]) holes.push(window(f, x, 0.75, 3.7, 5, DEEP));
      for (const [x, wide, y] of [[5.2, 1.9, 2.35], [8.2, 0.8, 1.9]]) { const d = p.arch(x, wide, LOW, y, 0.8); p.reveal(DEEP, f, d, 0, -0.4); p.sash(OAK, GLASS, f, d, -0.4, { bars: [3, 4], wide: 0.09, thin: 0.04 }); p.trim(DEEP, f, d, 0.25, 0.04); holes.push(d); }
      flat(OLD, f, [[0, LOW], [l, LOW], [l, EDGE], [0, EDGE]], 0, holes.filter((h) => h.every(([, y]) => y > LOW && y < EDGE)).concat()); block(STONE, f, 0, l, 8.7, 8.95, 0, 0.12);
      for (const h of holes.filter((h2) => h2.some(([, y]) => y <= LOW))) flat(SHADE, f, h, 0.012);
    } else {
      if (i === 4) holes.push(window(f, l / 2, 0.7, 7.9, 9, DEEP)); if (i === 6) holes.push(window(f, l / 2, 0.7, 7.9, 9, DEEP), window(f, l / 2, 0.7, 2.4, 3.5, DEEP)); if (i === 5) holes.push(window(f, l / 2, 0.7, 5.2, 6.3, DEEP)); if (i === 8) holes.push(window(f, l / 2, 0.4, 11.2, 12.1, DEEP));
      const edge = i === 4 || i === 6 ? 9.3 : EDGE; flat(OLD, f, [[0, LOW], [l, LOW], [l, edge], [0, edge]], 0, holes.filter((h) => h.every(([, y]) => y < edge)));
      if (i > 2 && i < 8) { block(BRICK, f, 0, l, LOW, 1.9, 0, 0.16); block(DEEP, f, 0, l, 1.9, 2.02, 0, 0.2); }
      flat(NEW, f, [[0, edge], [l, edge], [l, top(b)], [0, top(a)]], 0, holes.filter((h) => h.every(([, y]) => y > edge)));
    }
    if (i === 0) flat(NEW, f, [[0, EDGE], [l, EDGE], [l, top(b)], [0, top(a)]], 0, holes.filter((h) => h.every(([, y]) => y > EDGE)));
    k.slab(TAR, f, [[0, top(a) - 0.02], [l, top(b) - 0.02], [l, top(b) + 0.16], [0, top(a) + 0.16]], -0.3, 0.14);
    const m = R(890.6, 396); s.tri(RED, up(a, top(a) + 0.05), up(b, top(b) + 0.05), up(m, top(m) + 0.05));
  });

  // The house over the street: brick with three windows toward the island, half-timbered toward the water
  const [NW, SW, SE, NE] = [[890.7, 404.3], [888.3, 400.6], [894.2, 398.9], [896.2, 401.9]].map((c) => R(...c)), wf = side(NW, SW), ef = side(SE, NE), W = wf.long, E = ef.long, FLOOR = 4.3, EAVE = 8.6, ridge = [R(893.6, 403.6), R(890.9, 399.5)].map((c) => up(c, 11.3));
  const wins = [0.95, 2.2, 3.45].map((x) => window(wf, x, 0.62, 6, 7.2, DEEP)); flat(OLD, wf, [[0, FLOOR], [W, FLOOR], [W, EAVE], [0, EAVE]], 0, wins); block(CONCRETE, wf, 0, W, FLOOR - 0.08, FLOOR + 0.24, -0.3, 0.1); block(DEEP, wf, 0, W, 8.25, 8.4, 0, 0.14);
  block(OLD, wf, -0.1, 0.55, LOW, FLOOR, -0.8, 0);
  k.lid(OAK, [NW, SW, SE, NE], FLOOR, true); for (const t of [0.2, 0.4, 0.6, 0.8]) { const m = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; s.bar(OAK, up(m(NW, SW), FLOOR - 0.1), up(m(NE, SE), FLOOR - 0.1), 0.2); }
  const way = p.arch(E / 2 - 0.1, 2.5, LOW, 3.4), back = side(NE, SE); flat(OLD, ef, [[-0.6, LOW], [E + 0.6, LOW], [E + 0.6, FLOOR], [-0.6, FLOOR]], -0.05, [way]); flat(OLD, back, [[-0.6, LOW], [E + 0.6, LOW], [E + 0.6, FLOOR], [-0.6, FLOOR]], -0.4, [way.map(([x, y]) => [E - x, y]).reverse()]); p.reveal(DEEP, ef, way, -0.05, -0.45); p.trim(DEEP, ef, way, 0.22, 0);
  flat(WHITE, ef, [[0, FLOOR], [E, FLOOR], [E, EAVE - 0.1], [0, EAVE - 0.1]], 0.06); for (let i = 0; i <= 5; i++) { const x = 0.09 + ((E - 0.18) * i) / 5; block(OAK, ef, x - 0.09, x + 0.09, 3.75, EAVE, 0, 0.2); if (i < 5) for (const [y0, y1] of [[6.15, 7.05], [7.15, 8.1]]) { const c = x + (E - 0.18) / 10, r = rect(c, (E - 0.18) / 5 - 0.2, y0, y1); p.sash(OAK, GLASS, ef, r, 0.08, { bars: [2, 1], wide: 0.05, thin: 0.03 }); } } for (const y of [4.35, 5.2, 6.02, 7.1, 8.2]) block(OAK, ef, 0, E, y - 0.07, y + 0.07, 0, 0.16);
  const over = (f, x, y, d) => f.at(x, y, d); both(RED, over(wf, W + 0.1, EAVE - 0.25, 0.42), over(wf, -0.4, EAVE - 0.25, 0.42), ridge[0], ridge[1]); both(RED, over(ef, E + 0.4, EAVE - 0.3, 0.5), over(ef, -0.3, EAVE - 0.3, 0.5), ridge[1], ridge[0]);
  s.bar(RED, ridge[0], ridge[1], 0.22); for (const [f, l] of [[wf, W], [ef, E]]) s.bar(RUST, f.at(-0.1, EAVE - 0.3, 0.45), f.at(l, EAVE - 0.3, 0.45), 0.11);
  const gate = [[888, 402.95], [896.7, 399.9]].map(([e, n]) => fromGrid(477000 + e, 720000 + n).reverse().map((v) => v.toFixed(7))).join(", ");
  return { s, at, zero: 4.6, building: "w166258967", name: "Stągiewna Gate", extra: ["--replaces", "w166258966,w1108366871", "--gate", `2, 3.2, ${gate}`], notes: "Drawn by site/scripts/art/gdansk-stagiewna.mjs. Both towers' plans, the large tower's walk at 20.4 m and the tip of its roof at 29.5 m, the small tower's sloping top from 12.6 to 15.7 m and the roof between them are measured in GUGiK's open surface model (0.5 m, flown in 2024). Windows, timber, coats of arms and colors are read off open photos on Wikimedia Commons. The weathervane's height, the small windows' exact places and the inside of the passage are estimated. The map's ground falls about 1 m through the passage, and the real street is level." };
}
await draw({ stagiewna });
