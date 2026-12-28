// The Popper Synagogue in Kraków: a long yellow hall behind Szeroka street, propped by leaning stone piers along its yard.
// The plan and its piers follow OpenStreetMap, and the eaves and the ridge GUGiK's open LoD2 model. The windows and the door were measured in photos, scaled by those piers.
// In meters, in a frame turned 20 degrees counterclockwise: x away from the yard, y towards the taller neighbor, and heights from the ground.
//   node site/scripts/art/popper-synagogue.mjs popper-synagogue.glb
import { writeFileSync } from "node:fs";
import { at, fabric } from "./krakow-fabric.mjs";
import { COLORS, kazimierz } from "./krakow-kazimierz.mjs";

const [file = "popper-synagogue.glb"] = process.argv.slice(2);
if (file === "--at") { console.log(at("popper-synagogue")); process.exit(); }
const WALL = "plaster #ddc48b", TRIM = "plaster #cdb47c", SAND = "stone #bba884", METAL = "copper #767d7c", SEAM = "copper #646b6a", BRICK = "brick #9c5a42", { GLASS, GRID, IRON, BLACK } = COLORS, LOW = -1;
const b = fabric("popper-synagogue", { low: LOW, eave: TRIM, glass: GLASS, bar: GRID, frame: null, lid: SEAM }), { g, s, xyz } = b, { rubble, pier, slope, half, deep } = kazimierz(b), { PI, cos, sin } = Math;
const X0 = -6.05, X1 = 5, S = -10.7, N = 10.5, C = -0.6, EAVE = 8.4, TOP = 10.95;
/** The slanted grilles in the yard's windows. */
const lattice = (f, u, w, y0, y1, d, rise = 0) => { const n = 5, k = w / n, top = (x) => y1 - rise + rise * Math.sqrt(Math.max(0, 1 - (x / (w / 2)) ** 2)); for (let i = -Math.ceil((y1 - y0) / k); i <= n; i++) for (const e of [1, -1]) { let p = null; for (let t = 0; t <= 24; t++) { const x = -w / 2 + (w * t) / 24, y = y0 + (e > 0 ? x + w / 2 : w / 2 - x) - i * k, ok = y >= y0 && y <= top(x); if (ok && !p) p = [x, y]; if (p && (!ok || t === 24)) { const X = ok ? x : x - w / 24, Y = p[1] + e * (X - p[0]); if (X - p[0] > 0.1) g.ribbon(IRON, f, e > 0 ? [[u + p[0], p[1]], [u + X, Y]] : [[u + p[0], p[1]], [u + X, Y]], 0.025, d, d + 0.02); p = null; } } } };

// ————— The yard. `p` counts from the end with the door.
{ const f = g.side([X0, N], [X0, S]), p = (x) => f.a + x, ARCH = [8.35, 10.95, 14.55, 18.1];
  g.wall(WALL, f, f.a, f.b, LOW, EAVE, 0, [g.door(f, p(3.9), 1.25, 0, 3.1, { m: "wood #33291f", line: BLACK, side: SAND, rise: 0.62 }), b.box(f, p(1.05), 0.75, 1.4, 2.4, { frame: null }), b.box(f, p(1.25), 0.32, 6.4, 7.1, { frame: null, lights: 1 }), ...[2.95, 4.55].map((x) => b.box(f, p(x), 0.95, 5, 6.65, { frame: null })), ...ARCH.flatMap((x) => [b.arch(f, p(x), 1.25, 3.85, 6, { frame: null, deep: 0.3 }), { ...b.box(f, p(x), 1.25, 1.3, 2.6, { frame: null, deep: 0.3 }), arch: true, rise: 0.18 }])]);
  for (const x of [2.95, 4.55]) lattice(f, p(x), 0.95, 5, 6.65, -0.12); for (const x of ARCH) { lattice(f, p(x), 1.25, 3.85, 6, -0.2, 0.62); lattice(f, p(x), 1.25, 1.3, 2.55, -0.2); g.block(TRIM, f, p(x) - 0.7, p(x) + 0.7, 3.72, 3.84, 0, 0.08); g.block(TRIM, f, p(x) - 0.7, p(x) + 0.7, 1.18, 1.3, 0, 0.08); }
  g.ribbon(SAND, f, half(p(3.9), 2.48, 0.82, 18).reverse(), 0.4, 0, 0.12); for (const e of [-1, 1]) g.block(SAND, f, p(3.9) + e * 0.82 - 0.2, p(3.9) + e * 0.82 + 0.2, LOW, 2.48, 0, 0.12); g.block(SAND, f, p(3.9) - 0.62, p(3.9) + 0.62, 2.36, 2.52, -0.3, 0.02);
  pier(f, p(5.35), p(7.7), LOW, 4.3, 1.5, 0.35, { lean: [0.95, 0.05], seed: 3 }); pier(f, p(9.15), p(10.15), LOW, 3.4, 1.05, 0.7, { seed: 5 }); pier(f, p(9.15), p(10.15), 3.4, 6.6, 0.7, 0.05, { m: WALL, stones: false }); pier(f, p(12), p(13.5), LOW, 4.2, 1.05, 0.55, { seed: 7 }); pier(f, p(15.5), p(16.5), LOW, 4.2, 1.05, 0.55, { seed: 8 }); pier(f, p(19.3), f.b, LOW, 6.8, 0.95, 0.05, { m: WALL, stones: false });
}
// ————— The other sides: thick walls with deep windows above a foot of broken stone.
{ const d = { side: TRIM, wide: 0.32, back: 0.55 }, f = g.side([X0, S], [X1, S]), e = g.side([X1, S], [X1, N]), n = g.side([X1, N], [X0, N]), p = (x) => e.a + x;
  g.wall(WALL, f, f.a, f.b, LOW, EAVE, 0, [-2.4, 2.4].map((u) => deep(f, u, 1.05, 3.6, 5.8, d))); rubble(f, f.a + 0.05, f.b, 0, 1, 0.05, 4); pier(f, f.b - 1, f.b, LOW, 7.2, 0.7, 0.03, { m: WALL, stones: false });
  g.wall(WALL, e, e.a, e.b, LOW, EAVE, 0, [deep(e, p(3.6), 1.05, 3.4, 5.8, d), deep(e, p(10.6), 1.05, 3.4, 5.8, d), b.box(e, p(17.6), 0.95, 4.7, 6.3, { frame: null }), b.arch(e, p(18.6), 0.7, 1.2, 2.7, { frame: BRICK, wide: 0.18 })]); rubble(e, p(0.05), p(15.4), 0, 1.15, 0.05, 6); rubble(e, p(15.4), e.b, 0, 1.05, 0.03, 9); rubble(e, p(15.4), p(17.9), 1.05, 3.4, 0.03, 10); rubble(e, p(19.3), e.b, 1.05, 3.4, 0.03, 12); rubble(e, p(17.9), p(19.3), 2.95, 3.4, 0.03, 13); pier(e, p(14.6), p(15.5), LOW, 6.6, 0.6, 0.02, { m: WALL, stones: false }); for (const x of [6, 14, 19.6]) g.pane(BLACK, e, p(x) - 0.16, p(x) + 0.16, 7.2, 7.5, 0.02); g.wall(WALL, n, n.a, n.b, LOW, EAVE, 0, []);
  for (const w of [f, e, g.side([X0, N], [X0, S])]) g.mould(TRIM, w, w.a, w.b, [[0.02, EAVE - 0.45], [0.1, EAVE - 0.38], [0.14, EAVE - 0.2], [0.24, EAVE - 0.08], [0.24, EAVE]]); { const q = f.at(f.b - 0.12, 0, 0.12); s.box("metal #7d8488", q[0], q[2], 0.12, 0.12, 0.3, EAVE - 0.1); }
  g.slab(WALL, n, [[n.a, EAVE - 0.05], [n.b, EAVE - 0.05], [n.u(C), TOP - 0.08]], -0.35, 0);
  // Over the end wall a low slope of metal, and behind it the gable with a half-round window.
  const D = 1.15, Y = S + D, o = 0.5, z = EAVE, h = EAVE + 0.62, kl = (TOP - z) / (C - X0 + o), kr = (TOP - z) / (X1 + o - C), l = X0 - o + (h - z) / kl, r = X1 + o - (h - z) / kr, q = { pitch: 0.6, under: 0.16 }, t = g.side([X0, Y], [X1, Y]), c = t.u(C);
  slope(METAL, SEAM, [[X0 - o, S - o, z], [X1 + o, S - o, z], [r, Y, h], [l, Y, h]], q); slope(METAL, SEAM, [[X1 + o, S - o, z], [X1 + o, Y, z], [r, Y, h]], q); slope(METAL, SEAM, [[X1 + o, Y - 0.1, z], [X1 + o, N + 0.1, z], [C, N + 0.1, TOP], [C, Y - 0.1, TOP]], q); slope(METAL, SEAM, [[X0 - o, Y, z], [X0 - o, S - o, z], [l, Y, h]], q); slope(METAL, SEAM, [[X0 - o, N + 0.1, z], [X0 - o, Y - 0.1, z], [C, Y - 0.1, TOP], [C, N + 0.1, TOP]], q);
  g.slab(WALL, t, [[t.u(l), h - 0.1], [t.u(r), h - 0.1], [c, TOP - 0.05]], -0.3, 0); g.face(GLASS, t, half(c, h + 0.35, 0.62), 0.02); g.ribbon(TRIM, t, half(c, h + 0.35, 0.68).reverse(), 0.12, 0, 0.06); for (const a of [0.25, 0.5, 0.75]) g.ribbon(GRID, t, [[c, h + 0.35], [c + 0.62 * cos(a * PI), h + 0.35 + 0.62 * sin(a * PI)]], 0.04, 0.02, 0.05);
  s.bar(SEAM, xyz([C, Y - 0.1], TOP + 0.06), xyz([C, N + 0.1], TOP + 0.06), 0.2, 0.1); s.box("metal #9aa1a4", 2.6, -4.5, 0.5, 0.5, 9, 11.2); s.box(WALL, 3, -8.2, 0.7, 1.5, 8.8, 10.7); s.box(TRIM, 3, -8.2, 0.85, 1.65, 10.7, 10.82); }
g.finish(file, b.turn, writeFileSync);
