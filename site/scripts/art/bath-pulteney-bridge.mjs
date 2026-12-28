// Draws Pulteney Bridge: three arches over the Avon with a row of small shops along each side of its street.
//   node site/scripts/art/bath-pulteney-bridge.mjs places/gb/bath
// Plan and heights: the Environment Agency's laser scan. The arches, the piers and the front to the weir: Robert Adam's own drawings and a photo from the south, in Mowbray Green's The Eighteenth Century Architecture of Bath (1904).
import { M, bath, mix, moved, side, stack } from "./bath-kit.mjs";

const { PI, cos, sin, sqrt, max, round } = Math;
const ROAD = 25.6, LOW = 14, SPRING = 19.85, RISE = 4.1, HALF = 5.08, MID = -2.5, STEP = 12.1, ARCHES = [MID - STEP, MID, MID + STEP], WEST = -23.8, EAST = 18.8;
const SOUTH = { river: -12.15, street: -8.9 }, NORTH = { street: 1.35, river: 6.2 };
const PAINT = ["paint #33463f", "paint #2f3a4a", "paint #5a2f33", "paint #e6e0d0"];
const spot = [51.383072, -2.35791], turn = 31.4;
const place = ([u, v]) => { const a = (turn * PI) / 180; return [spot[0] + (u * sin(a) + v * cos(a)) / 111320, spot[1] + (u * cos(a) - v * sin(a)) / (111320 * cos((spot[0] * PI) / 180))].map((n) => round(n * 1e6) / 1e6); };

await bath((d) => {
  const { k } = d, { s } = k, up = (u, v, z) => [u, z, -v];
  const curve = (c, n = 20, r = HALF, rise = RISE) => Array.from({ length: n + 1 }, (_, i) => { const a = PI * (1 - i / n); return [c + r * cos(a), SPRING + rise * sin(a)]; });

  // ---------- The arches, their undersides and the piers ----------
  for (const [v, g] of [[SOUTH.river, -1], [NORTH.river, 1]]) {
    const f = g < 0 ? side([WEST, v], [EAST, v]) : side([EAST, v], [WEST, v]), at = (u) => (g < 0 ? u - WEST : EAST - u);
    const solid = (a, b, z0, z1) => { const [p, q] = [at(a), at(b)].sort((x, y) => x - y); k.pane(M.block, f, p, q, z0, z1, 0); };
    const edges = [WEST, ...ARCHES.flatMap((c) => [c - HALF, c + HALF]), EAST]; for (let i = 0; i < edges.length; i += 2) solid(edges[i], edges[i + 1], LOW, ROAD);
    for (const c of ARCHES) {
      const line = curve(c), ring = curve(c, 20, HALF + 0.55, RISE + 0.55);
      for (let i = 0; i < 20; i++) {
        const [a, b] = [line[i], line[i + 1]], [e, h] = [ring[i], ring[i + 1]], quad = (m, o, ...p) => { const q = p.map(([u, z]) => f.at(at(u), z, o)); s.quad(m, ...(g < 0 ? q : q.reverse())); };
        quad(M.block, 0, a, b, [b[0], ROAD], [a[0], ROAD]); quad(M.trim, 0.1, a, b, h, e);
        const lip = [f.at(at(e[0]), e[1], 0.1), f.at(at(h[0]), h[1], 0.1), f.at(at(h[0]), h[1], 0), f.at(at(e[0]), e[1], 0)]; s.quad(M.trim, ...(g < 0 ? lip : lip.reverse()));
        const under = [f.at(at(a[0]), a[1], 0), f.at(at(b[0]), b[1], 0), f.at(at(b[0]), b[1], 0.1), f.at(at(a[0]), a[1], 0.1)]; s.quad(M.trim, ...(g < 0 ? under : under.reverse()));
      }
    }
    // The bands at the springing and under the shops, and a round panel over each pier.
    for (let i = 0; i < edges.length; i += 2) { const [p, q] = [at(edges[i]), at(edges[i + 1])].sort((x, y) => x - y); d.band(f, p, q, SPRING - 0.12, SPRING + 0.14, 0.14); }
    d.band(f, 0, f.long, ROAD - 0.65, ROAD - 0.35, 0.18); d.band(f, 0, f.long, ROAD - 0.1, ROAD + 0.15, 0.28);
    for (const u of [MID - STEP / 2, MID + STEP / 2]) {
      const c = at(u); k.hoop(M.trim, f, [c, 23], [[0.86, 0], [0.86, 0.1], [0.68, 0.1], [0.68, 0.02]], 24); 
      // The cutwaters, which part the river.
      const w = 0.98, tip = 1.9, base = [f.plan(c - w, 0), f.plan(c, tip), f.plan(c + w, 0)], [l, t, r] = base, top = f.plan(c, 0);
      for (const [a, b] of [[l, t], [t, r]]) { s.quad(M.block, up(...a, LOW), up(...b, LOW), up(...b, SPRING), up(...a, SPRING)); d.roof(M.trim, [...a, SPRING], [...b, SPRING], [...top, SPRING + 0.95]); }
    }
  }
  for (const c of ARCHES) { // The vaults, and the walls under them.
    const line = curve(c), a = SOUTH.river, b = NORTH.river; for (let i = 0; i < 20; i++) { const [p, q] = [line[i], line[i + 1]]; s.quad(M.stone, up(p[0], a, p[1]), up(p[0], b, p[1]), up(q[0], b, q[1]), up(q[0], a, q[1])); }
    for (const [u, w] of [[c - HALF, 1], [c + HALF, -1]]) d.face(M.block, [w, 0, 0], up(u, a, LOW), up(u, b, LOW), up(u, b, SPRING), up(u, a, SPRING));
  }
  k.pane(M.block, side([WEST, NORTH.river], [WEST, SOUTH.river]), 0, NORTH.river - SOUTH.river, LOW, ROAD - 0.3, 0); k.pane(M.block, side([EAST, SOUTH.river], [EAST, NORTH.river]), 0, NORTH.river - SOUTH.river, LOW, ROAD - 0.3, 0);
  // The street, with pavements along the shops.
  k.lid(M.pave, [[WEST, SOUTH.river], [EAST, SOUTH.river], [EAST, NORTH.river], [WEST, NORTH.river]], ROAD - 0.28);
  // The map's road is 6 m wide and turns a little on its way over. It lies 25.7 m above the sea in the west and 25.5 m in the east.
  const road = (u) => mix(-3.6, -4.1, (u + 22.3) / 40.1), high = (u) => mix(25.83, 25.63, (u + 22.3) / 40.1);
  // It lies in deep shade between the shops, so its stone is paler than it looks, with a curb and two tones of slabs.
  const SLABS = ["stone #ded0ab", "stone #cbbd9a"], CURB = "stone #f0e6ca";
  for (const [w, face] of [[-1, SOUTH.street], [1, NORTH.street]]) {
    const n = 22, at = (i) => mix(-21.6, 17.8, i / n), flat = (m, a, b, p, q) => d.face(m, [0, 1, 0], up(a, p(a), high(a)), up(b, p(b), high(b)), up(b, q(b), high(b)), up(a, q(a), high(a)));
    const edge = (u) => road(u) + 2.9 * w, back = (u) => road(u) + 3.12 * w;
    for (let i = 0; i < n; i++) flat(SLABS[i % 2], at(i), at(i + 1), back, () => face);
    flat(CURB, at(0), at(n), edge, back);
    d.face(CURB, [0, 0, w], up(at(0), edge(at(0)), high(at(0))), up(at(n), edge(at(n)), high(at(n))), up(at(n), edge(at(n)), high(at(n)) - 0.25), up(at(0), edge(at(0)), high(at(0)) - 0.25));
  }

  // ---------- A row of shop fronts along the street ----------
  const shops = (f, list, top, first) => {
    const n = list.length - 1;
    for (let i = 0; i < n; i++) {
      const [a, b] = [list[i], list[i + 1]], w = b - a, c = (a + b) / 2, paint = PAINT[(i + first) % PAINT.length], left = i % 2, door = left ? a + 0.75 : b - 0.75, win = left ? [a + 1.45, b - 0.4] : [a + 0.4, b - 1.45], y0 = ROAD + 0.12;
      const many = max(1, round(w / 2.7)), upper = Array.from({ length: many }, (_, j) => d.hole(f, a + (w * (j + 0.5)) / many, 0.95, 29.15, 30.45, { cols: 2, rows: 2, deep: 0.2 }));
      const glaze = { u0: win[0], u1: win[1], y0: y0 + 0.65, y1: 28, deep: 0.18, fill: (h, e) => { k.pane(M.glass, f, h.u0, h.u1, h.y0, h.y1, e); const m = max(2, round((h.u1 - h.u0) / 0.75)); for (let j = 0; j <= m; j++) { const u = mix(h.u0 + 0.04, h.u1 - 0.04, j / m); k.block(paint, f, u - 0.035, u + 0.035, h.y0, h.y1, e, e + 0.07); } k.block(paint, f, h.u0, h.u1, h.y1 - 0.6, h.y1 - 0.54, e, e + 0.07); } };
      const entry = { u0: door - 0.42, u1: door + 0.42, y0, y1: 28, deep: 0.4, fill: (h, e) => { k.pane(paint, f, h.u0, h.u1, h.y0, h.y1, e); k.pane(M.glass, f, h.u0 + 0.13, h.u1 - 0.13, h.y0 + 0.85, h.y1 - 0.65, e + 0.02); k.pane(M.glass, f, h.u0 + 0.06, h.u1 - 0.06, h.y1 - 0.5, h.y1 - 0.06, e + 0.02); } };
      k.wall(M.block, f, a, b, ROAD - 0.3, top, 0, [glaze, entry, ...upper]); for (const h of upper) d.dress(f, h, 0, { frame: 0.13 });
      // Painted wood around the window and the door, with the name board above.
      k.block(paint, f, win[0] - 0.05, win[1] + 0.05, y0, y0 + 0.65, 0, 0.07); for (const u of [a + 0.2, b - 0.2, left ? a + 1.32 : b - 1.32]) k.block(paint, f, u - 0.11, u + 0.11, y0, 28.05, 0, 0.12);
      k.block(paint, f, a + 0.08, b - 0.08, 28.05, 28.5, 0, 0.16); d.cornice(f, a, b, 28.72, { out: 0.34, h: 0.24 });
    }
    d.cornice(f, 0, f.long, top, { out: 0.3, h: 0.35 });
  };

  // ---------- The south row, whose back is the famous front to the weir ----------
  {
    const a = -21.6, b = 18.55, R = SOUTH.river, S = SOUTH.street, top = 30.75, f = side([a, R], [b, R]), at = (u) => u - a, ends = [[-22.5, -19.2], [15.4, 18.55]], small = [MID - 5.95, MID + 5.95], mid = [MID - 3.05, MID + 3.05];
    // Small sash windows in two rows, some blind, between the pavilions.
    const bays = [-17.9, -15.8, -13.7, -11.6, 5.6, 7.7, 9.8, 11.9, 14]; const holes = bays.flatMap((u) => [d.hole(f, at(u), 0.92, 26.35, 27.95, { cols: 2, rows: 4, deep: 0.22 }), d.hole(f, at(u), 0.92, 29.35, 30.3, { cols: 2, rows: 2, deep: 0.22 })]);
    const cuts = [...ends, ...small.map((c) => [c - 1, c + 1]), mid].sort((p, q) => p[0] - q[0]), free = cuts.slice(1).map(([p], i) => [at(cuts[i][1]), at(p)]); // The wall between the pavilions.
    for (const [p, q] of free) k.wall(M.block, f, p, q, ROAD, top, 0, holes.filter((h) => h.u0 > p && h.u1 < q)); for (const h of holes) d.dress(f, h, 0, { frame: 0 });
    d.band(f, 0, f.long, 28.35, 28.55, 0.12); d.cornice(f, 0, f.long, 28.95, { out: 0.36, h: 0.34 }); d.cornice(f, 0, f.long, top, { out: 0.3, h: 0.3 });
    const pillar = (g, u, y0, y1) => { k.block(M.trim, g, u - 0.2, u + 0.2, y0, y1, 0, 0.1); k.block(M.trim, g, u - 0.26, u + 0.26, y0, y0 + 0.2, 0, 0.15); k.block(M.trim, g, u - 0.26, u + 0.26, y1 - 0.22, y1, 0, 0.16); };
    const tympanum = (g, p, q, y, h) => { const m = (p + q) / 2; k.slab(M.stone, g, [[p, y], [q, y], [m, y + h]], -0.4, 0.02); for (const [x, z] of [[p - 0.25, m], [m, q + 0.25]]) { const y0 = x < m && z === m ? y - 0.02 : y + h, y1 = z === m ? y + h : y - 0.02; k.slab(M.trim, g, [[x, y0], [z, y1], [z, y1 + 0.24], [x, y0 + 0.24]], -0.45, 0.4); } d.cornice(g, p - 0.05, q + 0.05, y, { out: 0.35, h: 0.3 }); };
    for (const [p, q] of ends) { // The pavilions at the two ends, each under a small pediment.
      const g = moved(f, 0.22), x = at(p), y = at(q), m = (x + y) / 2, hs = [d.hole(g, m, 0.95, 26.35, 27.95, { cols: 2, rows: 4 }), d.hole(g, m, 0.85, 29.55, 30.3, { cols: 2, rows: 2 })];
      k.wall(M.block, g, x, y, ROAD, 31, 0, hs); for (const h of hs) d.dress(g, h, 0, { frame: 0.12 }); for (const [e, w] of [[x, -1], [y, 1]]) d.face(M.block, w < 0 ? [-1, 0, 0] : [1, 0, 0], g.at(e, ROAD, 0), g.at(e, 31, 0), g.at(e, 31, -0.5), g.at(e, ROAD, -0.5));
      for (const u of [x + 0.3, y - 0.3]) pillar(g, u, ROAD + 0.15, 28.6); d.cornice(g, x, y, 28.95, { out: 0.36, h: 0.34 }); tympanum(g, x, y, 31, 0.95);
      d.roof(M.lead, [p, R - 0.2, 31], [p, S, 31], [(p + q) / 2, S, 31.95], [(p + q) / 2, R - 0.2, 31.95]); d.roof(M.lead, [q, R - 0.2, 31], [q, S, 31], [(p + q) / 2, S, 31.95], [(p + q) / 2, R - 0.2, 31.95]);
    }
    for (const c of small) { // Two narrow ones beside the middle.
      const g = moved(f, 0.16), x = at(c - 1), y = at(c + 1), hs = [d.hole(g, at(c), 0.8, 26.35, 27.95, { cols: 2, rows: 4 })]; k.wall(M.block, g, x, y, ROAD, 31.1, 0, hs); d.dress(g, hs[0], 0, { frame: 0.1 }); k.pane(M.dark, g, at(c) - 0.4, at(c) + 0.4, 29.6, 30.3, 0.01);
      for (const [e, w] of [[x, -1], [y, 1]]) d.face(M.block, [w, 0, 0], g.at(e, ROAD, 0), g.at(e, 31.1, 0), g.at(e, 31.1, -0.5), g.at(e, ROAD, -0.5)); for (const u of [x + 0.24, y - 0.24]) pillar(g, u, ROAD + 0.15, 28.6);
      d.cornice(g, x, y, 28.95, { out: 0.36, h: 0.34 }); d.cornice(g, x, y, 31.1, { out: 0.25, h: 0.25 }); const o = [[c - 1.1, R - 0.3], [c + 1.1, R - 0.3], [c + 1.1, R + 1.7], [c - 1.1, R + 1.7]]; o.forEach((p, i) => d.roof(M.lead, [...p, 31.12], [...o[(i + 1) % 4], 31.12], [c, R + 0.7, 31.75]));
    }
    // The middle: a window in three parts under a wide arch and a pediment. The street side has the same.
    for (const [g, x, y] of [[moved(f, 0.3), at(mid[0]), at(mid[1])], [side([mid[1], S], [mid[0], S], 0.25), 0, mid[1] - mid[0]]]) {
      const m = (x + y) / 2, street = x === 0, sill = street ? ROAD + 0.4 : 26.1;
      const hs = [d.hole(g, m, 1.35, sill, 29.25, { cols: 3, rows: 5, arch: true }), d.hole(g, m - 1.24, 0.6, sill, 28.3, { cols: 2, rows: 5 }), d.hole(g, m + 1.24, 0.6, sill, 28.3, { cols: 2, rows: 5 }), ...[-2.4, 2.4].map((e) => d.hole(g, m + e, 0.62, 26.4, 27.8, { cols: 2, rows: 4 }))];
      k.wall(M.block, g, x, y, ROAD - 0.3, 31.05, 0, hs); for (const [e, w] of [[x, -1], [y, 1]]) d.face(M.block, g.out[1] < 0 ? [w, 0, 0] : [-w, 0, 0], g.at(e, ROAD, 0), g.at(e, 31.05, 0), g.at(e, 31.05, -0.5), g.at(e, ROAD, -0.5));
      for (const u of [-1.66, -0.82, 0.82, 1.66]) d.column(g, m + u, 0.1, sill - 0.05, 28.38, 0.13, { cap: "ionic", n: 9 });
      for (const [p, q] of [[m - 1.86, m - 0.68], [m + 0.68, m + 1.86]]) d.cornice(g, p, q, 28.72, { out: 0.25, h: 0.34 }); k.hoop(M.trim, g, [m, 28.58], [[0.88, 0], [0.88, 0.12], [0.69, 0.12], [0.69, 0]], 24, 0, 0.5); k.hoop(M.trim, g, [m, 28.6], [[2.02, 0], [2.02, 0.14], [1.82, 0.14], [1.82, 0]], 32, 0, 0.5);
      for (const e of [-1, 1]) { k.hoop(M.trim, g, [m + e * 2.45, 29.7], [[0.36, 0], [0.36, 0.08], [0.26, 0.08], [0.26, 0]], 14); const [p, q] = e < 0 ? [x, m - 2.05] : [m + 2.05, y]; d.cornice(g, p, q, 28.95, { out: 0.3, h: 0.3 }); }
      k.block(M.trim, g, m - 2, m + 2, sill - 0.25, sill, 0, 0.3); tympanum(g, x, y, 31.05, 1.3);
    }
    for (const e of mid) d.roof(M.slate, [e, R - 0.35, 31.05], [e, S + 0.3, 31.05], [MID, S + 0.3, 32.4], [MID, R - 0.35, 32.4]);
    d.ridged(M.slate, a, b, R, S, top, 31.55, { wall: M.stone });
    const street = side([b, S], [a, S]); shops({ ...street, long: b - mid[1] }, [0, 4.5, 8.7, b - mid[1]], top, 0); shops({ ...street, long: mid[0] - a, at: (u, y, o) => street.at(u + b - mid[0], y, o), plan: (u, o) => street.plan(u + b - mid[0], o) }, [0, 3.6, 9.4, mid[0] - a], top, 1);
    // The round west end, with a window toward the city.
    const nose = [[a, S], [-22.3, S - 0.4], [-22.62, S - 1.6], [-22.5, R]]; for (let i = 0; i < 3; i++) { const g = side(nose[i], nose[i + 1]), m = g.long / 2, hs = g.long < 0.9 ? [] : [d.hole(g, m, g.long * 0.62, 26.3, 28, { cols: 3, rows: 3 }), d.hole(g, m, 0.85, 29.3, 30.4, { cols: 2, rows: 2 })]; k.wall(M.block, g, 0, g.long, ROAD - 0.3, 31, 0, hs); d.cornice(g, 0, g.long, 28.72, { out: 0.3, h: 0.24 }); d.cornice(g, 0, g.long, 31, { out: 0.3, h: 0.3 }); }
    k.lid(M.lead, [nose[3], [a, R], [a, S], nose[1], nose[2]], 31); k.pane(M.block, side([b, R], [b, S]), 0, S - R, ROAD, 31, 0);
    for (const u of [-16, -9.9, -5.75, 0.9, 7.6, 11.6]) stack(d, side([u, R + 0.9], [u, S]), 0.3, 1.5, 30.9, 32.9, { thick: 0.55 });
  }

  // ---------- The north row, with the plain rooms that were hung on its back later ----------
  {
    const a = -26.1, b = 18.4, S = NORTH.street, R = NORTH.river, f = side([a, S], [b, S]), list = [0, 4.4, 8.7, 14, 19.6, 25.3, 31.6, 37.9, f.long], g = side([b, R], [a, R]);
    shops(f, list, 31.5, 2);
    const holes = Array.from({ length: 16 }, (_, i) => i).flatMap((i) => { const u = 1.6 + i * 2.75; return u > g.long - 1 ? [] : [d.hole(g, u, i % 3 ? 0.9 : 0.7, 26.5, 27.9, { cols: 2, rows: 4, deep: 0.18 }), ...(i % 4 === 2 ? [] : [d.hole(g, u, 0.85, 28.9, 29.9, { cols: 2, rows: 2, deep: 0.18 })])]; });
    k.wall(M.block, g, 0, g.long, ROAD - 0.3, 30.5, 0, holes); d.band(g, 0, g.long, 28.35, 28.55, 0.12); d.cornice(g, 0, g.long, 30.5, { out: 0.22, h: 0.25 });
    d.roof(M.slate, [a, S, 31.5], [b, S, 31.5], [b, 3.6, 32.5], [a, 3.6, 32.5]); d.roof(M.slate, [a, 3.6, 32.5], [b, 3.6, 32.5], [b, R + 0.1, 30.5], [a, R + 0.1, 30.5]);
    d.face(M.block, [1, 0, 0], up(b, S, ROAD), up(b, R, ROAD), up(b, R, 30.5), up(b, 3.6, 32.5), up(b, S, 31.5)); d.face(M.block, [-1, 0, 0], up(a, S, 28), up(a, R, 28), up(a, R, 30.5), up(a, 3.6, 32.5), up(a, S, 31.5));
    const nose = [[a, R], [-27.1, 4.7], [-26.95, 2.3], [a, S]]; for (let i = 0; i < 3; i++) { const e = side(nose[i], nose[i + 1]), hs = e.long < 1.2 ? [] : [d.hole(e, e.long / 2, e.long * 0.62, 26.3, 28, { cols: 3, rows: 3 })]; k.wall(M.block, e, 0, e.long, ROAD - 0.3, 29.6, 0, hs); d.cornice(e, 0, e.long, 29.6, { out: 0.3, h: 0.3 }); } k.lid(M.lead, nose, 29.6);
    // Rooms on brackets over the water, between the arches.
    for (const [p, q, top] of [[-17.8, -14.6, 29.1], [-11.4, -6.6, 29], [-3.2, 0.2, 28.9], [3.4, 6, 29.5], [8.7, 13.9, 28.8]]) {
      const e = side([q, 8.3], [p, 8.3]), n = max(1, round((q - p) / 2.2)); k.wall(M.stone, e, 0, e.long, ROAD - 0.1, top - 0.5, 0, Array.from({ length: n }, (_, i) => d.hole(e, (e.long * (i + 0.5)) / n, 0.85, 26.6, 27.9, { cols: 2, rows: 3, deep: 0.12 })));
      d.roof(M.slate, [p - 0.1, 8.45, top - 0.5], [q + 0.1, 8.45, top - 0.5], [q + 0.1, R, top], [p - 0.1, R, top]); for (const [u, w] of [[p, -1], [q, 1]]) d.face(M.stone, [w, 0, 0], up(u, R, ROAD - 0.1), up(u, 8.3, ROAD - 0.1), up(u, 8.3, top - 0.5), up(u, R, top));
      d.face(M.dark, [0, -1, 0], up(p, R, ROAD - 0.1), up(q, R, ROAD - 0.1), up(q, 8.3, ROAD - 0.1), up(p, 8.3, ROAD - 0.1)); for (let i = 0; i <= n; i++) { const u = mix(p + 0.15, q - 0.15, i / n); k.slab(M.dark, side([u, R], [u, 8.2]), [[0, ROAD - 1.3], [2, ROAD - 0.1], [0, ROAD - 0.1]], -0.12, 0.12); }
    }
    for (const u of [-21.7, -12.1, -0.8, 5.5, 11.8, 17]) stack(d, side([u, 2.6], [u, 5]), 0.2, 1.7, 31.9, 34, { thick: 0.6 });
  }
}, {
  id: "pulteney-bridge", name: "Pulteney Bridge", at: spot, turn, zero: ROAD - 0.2, building: "w369771678",
  road: { height: round((ROAD - 11.9) * 10) / 10, width: 11, across: 11, ends: [place([WEST - 1, -3.8]), place([EAST + 1, -3.8])], along: [[-36, 25.9], [-24, 25.7], [-8, 25.6], [8, 25.5], [30, 25.5]].map(([u, z]) => [...place([u, -3.8]), round((z - 11.9) * 10) / 10]) },
  replaces: ["w50600953", "w373843938", "w373843934", "w373843920", "w373843887", "w373843889", "w373843912", "w373843904", "w373843918", "w373843913", "w50600955", "w373843930", "w1486711459"],
  notes: "Plan and heights are from the Environment Agency's laser scan. The arches, the piers and the front to the weir follow Robert Adam's drawings and a photo of about 1900. The windows, the shop fronts and the rooms on the north side are estimated.",
});
