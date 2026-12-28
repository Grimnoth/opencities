// Clifford's Tower on its mound, drawn in code. Run: node site/scripts/art/cliffords-tower.mjs places/gb/york
// The mound and the heights are read from the Environment Agency's laser scan, and the plan with its four round lobes is from OpenStreetMap.
// The gatehouse, windows and steps follow openly licensed photos on Geograph (https://www.geograph.org.uk/photo/3262265 and /7702212).
import { M, around, box, reader, side, york } from "./york-kit.mjs";

const HOME = [53.95583, -1.08001], STREET = 12.4, FLOOR = 11.5, TOP = 21.7;
const OUTER = [[9.5, 4.1], [7.5, 4.8], [6.9, 6.3], [6, 6.9], [5.4, 8.1], [4, 10.3], [2.3, 11.9], [-0.1, 12.3], [-2.1, 12.2], [-3.9, 11.4], [-6.5, 8.9], [-8.3, 8.1], [-9, 6.6], [-11.1, 5.3], [-12, 2.8], [-12.3, 1], [-12.2, -0.9], [-11, -3.1], [-9, -4.7], [-8.1, -6.3], [-6.9, -8.5], [-6.1, -10], [-4.6, -11], [-2.2, -11.8], [0.9, -12.3], [3.6, -10.8], [8.6, -7.3], [10.4, -5.4], [11.8, -3.5], [11.6, -0.3], [10.8, 1.8]];
const INNER = [[-5.9, 5.9], [-7.7, 5.3], [-9.3, 4.2], [-10.2, 2.7], [-10.2, 0.5], [-9.7, -1.4], [-8.3, -2.6], [-6.5, -4.2], [-5.7, -5.5], [-5.5, -7.5], [-4.2, -9.1], [-2.3, -9.9], [0, -10.4], [1.6, -9.1], [4.5, -6.9], [6.6, -5.5], [7.7, -5.3], [8.8, -4.2], [9.7, -2.4], [9.4, 0.2], [8.3, 2.3], [6.3, 3.3], [4.3, 5.3], [3.8, 7.4], [2.8, 9.7], [0.9, 10.4], [-1.3, 10.4], [-2.8, 9.8], [-4.1, 8.8], [-4.8, 7.5]];
const { cos, sin, PI, max, min } = Math, { stone, trim, worn, dark, tile, oak, iron, path, grass } = M, WOOD = "paint #a58a66";
const d = york(), { k } = d, { s } = k, ground = await reader("ground", HOME, 60), up = ([x, y], z) => [x, z, -y];

// The mound, in rings around the tower. Its top is under the floor.
{
  const N = 40, radii = [0, 7, 11, 13, 15.5, 18, 21, 24, 27, 30, 33, 36], spot = (r, i) => { const a = (i / N) * 2 * PI; return [r * cos(a), r * sin(a)]; };
  const rise = (r, i) => (r < 9 ? FLOOR - 0.2 : r >= 36 ? -0.1 : max(0.05, min(FLOOR - 0.1, ground(...spot(r, i)) - STREET)));
  for (let j = 0; j + 1 < radii.length; j++) for (let i = 0; i < N; i++) { const [a, b] = [radii[j], radii[j + 1]], h = [rise(a, i), rise(b, i), rise(b, (i + 1) % N), rise(a, (i + 1) % N)]; const p = [spot(a, i), spot(b, i), spot(b, i + 1), spot(a, i + 1)].map((q, n) => up(q, h[n])); if (j) d.face(grass, [0, 1, 0], ...p); else d.face(grass, [0, 1, 0], p[0], p[1], p[2]); }
}

// The walls: four round lobes, with deep narrow windows and a walk along the top.
around(OUTER).forEach((f, i) => {
  const holes = i % 4 === 1 && f.long > 2.2 ? [{ u0: f.long / 2 - 0.35, u1: f.long / 2 + 0.35, y0: 17.4, y1: 19.6, arch: true, rise: 0.4, deep: 0.8, fill: (h, e) => k.pane(dark, f, h.u0, h.u1, h.y0, h.y1, e) }] : [];
  k.wall(stone, f, 0, f.long, 9.4, TOP, 0, holes); if (i % 3 === 0) k.pane(dark, f, f.long / 2 - 0.1, f.long / 2 + 0.1, 13.4, 14.8, 0.03);
  k.block(worn, f, 0, f.long, 11, 12.1, 0, 0.3);
  // The rail around the top.
  k.block(iron, f, 0, f.long, TOP + 0.95, TOP + 1.02, -0.4, -0.33); k.block(iron, f, 0, 0.06, TOP, TOP + 1, -0.4, -0.34);
});
around(INNER).forEach((f) => { s.quad(worn, f.at(f.long, FLOOR, 0), f.at(0, FLOOR, 0), f.at(0, TOP, 0), f.at(f.long, TOP, 0)); });
{ // The top of the wall, between the two outlines.
  const near = (p, list) => list.reduce((a, q) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(p[0] - a[0], p[1] - a[1]) ? q : a)), at = (list) => list.map((p, i) => [p, list[(i + 1) % list.length]]);
  for (const [a, b] of at(OUTER)) { const [c, e] = [near(a, INNER), near(b, INNER)]; d.face(path, [0, 1, 0], up(a, TOP), up(b, TOP), up(e, TOP), up(c, TOP)); }
  for (const [a, b] of at(INNER)) { const m = near([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], OUTER); d.face(path, [0, 1, 0], up(a, TOP), up(b, TOP), up(m, TOP)); }
}
k.lid(path, INNER, FLOOR);

// Since 2022 a wooden deck stands inside on four columns, a little below the top of the walls, with an opening in the middle.
{ const y = TOP - 0.25, o = 2, c = [-0.4, 0], R = INNER.map(([x, z]) => [x * 0.94, z * 0.94]); // Each edge joins the nearest corner of the opening.
  const hole = box(c[0] - o, c[0] + o, c[1] - o, c[1] + o), near = ([x, z]) => hole.reduce((a, q) => (Math.hypot(x - q[0], z - q[1]) < Math.hypot(x - a[0], z - a[1]) ? q : a));
  R.forEach((a, i) => { const b = R[(i + 1) % R.length], p = near(a), q = near(b); for (const [z, n] of [[y, 1], [y - 0.4, -1]]) { d.face(WOOD, [0, n, 0], up(a, z), up(b, z), up(q, z)); if (p !== q) d.face(WOOD, [0, n, 0], up(a, z), up(q, z), up(p, z)); } });
  around(hole).forEach((f) => { s.quad(WOOD, f.at(f.long, y - 0.4, 0), f.at(0, y - 0.4, 0), f.at(0, y, 0), f.at(f.long, y, 0)); s.quad(WOOD, f.at(0, y - 0.4, 0), f.at(f.long, y - 0.4, 0), f.at(f.long, y, 0), f.at(0, y, 0)); });
  for (const [u, v] of [[-3.6, -3.2], [2.8, -3.2], [2.8, 3.2], [-3.6, 3.2]]) k.square(WOOD, u, v, [[0.3, FLOOR], [0.3, y - 0.4]]);
}

// The gatehouse, which faces southeast, with two coats of arms over the door and a tiled roof.
{
  const turn = (36.7 * PI) / 180, [cx, cy] = [6.4, -8.4], at = (u, v) => [cx + u * cos(turn) - v * sin(turn), cy + u * sin(turn) + v * cos(turn)], plan = [at(-3, -2.9), at(3, -2.9), at(3, 3.2), at(-3, 3.2)], H = 23;
  around(plan).forEach((f, i) => {
    const m = f.long / 2, door = { u0: m - 0.85, u1: m + 0.85, y0: FLOOR, y1: 14.3, arch: true, rise: 0.6, deep: 0.7, fill: (h, e) => k.pane(oak, f, h.u0, h.u1, h.y0, h.y1, e) }, window = (u, y, w, h) => ({ u0: u - w / 2, u1: u + w / 2, y0: y, y1: y + h, deep: 0.4, fill: (q, e) => k.pane(dark, f, q.u0, q.u1, q.y0, q.y1, e) });
    k.wall(worn, f, 0, f.long, i === 2 ? TOP - 1 : 9.6, H, 0, i === 0 ? [door, window(m - 1.4, 17.4, 0.35, 1.2), window(m + 1.6, 20.7, 0.6, 0.9)] : i === 2 ? [] : [window(m, 17.6, 0.4, 1.2)]);
    d.band(trim, f, 0, f.long, H - 0.2, 0.35, 0.18);
    if (i === 0) { k.block(trim, f, m - 0.6, m + 0.6, 16.2, 18.8, 0, 0.14); k.block(stone, f, m - 0.42, m + 0.42, 16.4, 17.4, 0.14, 0.22); k.block(stone, f, m - 0.42, m + 0.42, 17.6, 18.6, 0.14, 0.22); d.hood(f, { u0: m - 0.85, u1: m + 0.85, y1: 14.3, rise: 0.6 }, trim, 0.35, 0.2); for (const c of [0.35, f.long - 0.35]) d.buttress(worn, f, c, 0.7, [[20, 0.35]], 9.6); }
  });
  d.slopes(tile, plan, H, at(0, 0.2), 25.3); // Steps lead straight down the mound, with a landing halfway and iron handrails.
  const a = [0, -2.9], n = 56, long = 18.5;
  for (let i = 0; i < n; i++) { const v0 = a[1] - (i / n) * long, v1 = a[1] - ((i + 1) / n) * long, y = FLOOR * (1 - (i + 1) / n) + 0.1; const f = side(at(-1.5, v1), at(1.5, v1)); d.face(path, [0, 1, 0], up(at(-1.5, v0), y), up(at(1.5, v0), y), up(at(1.5, v1), y), up(at(-1.5, v1), y)); k.pane(path, f, 0, f.long, y - FLOOR / n - 0.02, y, 0); for (const u of [-1.5, 1.5]) d.face(stone, [Math.sign(u) * cos(turn), 0, -Math.sign(u) * sin(turn)], up(at(u, v0), max(-0.1, y - 1.6)), up(at(u, v1), max(-0.1, y - 1.6)), up(at(u, v1), y), up(at(u, v0), y)); if (i % 7 === 0) for (const u of [-1.4, 0, 1.4]) k.square(iron, ...at(u, (v0 + v1) / 2), [[0.035, y], [0.035, y + 1]]); }
  for (const u of [-1.4, 0, 1.4]) s.bar(iron, up(at(u, a[1] - long), 1.1), up(at(u, a[1]), FLOOR + 1.1), 0.07, -0.07);
}
let count = 0; for (const p of s.sets.values()) count += p.length / 9; console.log(Math.round(count), "triangles");
await d.place(process.argv[2], { home: HOME, id: "cliffords-tower", name: "Clifford's Tower", building: "r2755833", notes: "The mound and the heights of the walls and gatehouse are measured from the Environment Agency's laser scan, above the street beside the mound. The scan is older than the wooden deck of 2022, so the deck's size and height are estimated. Windows, steps and rails are estimated from openly licensed photos on Geograph." });
