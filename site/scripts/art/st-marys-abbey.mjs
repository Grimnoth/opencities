// The ruins of St Mary's Abbey in the Museum Gardens, drawn in code. Run: node site/scripts/art/st-marys-abbey.mjs places/gb/york
// Where the wall stands and how high it is are read from the Environment Agency's laser scan. Its windows and arcade follow openly
// licensed photos on Geograph (https://www.geograph.org.uk/photo/1791154, /8311486, /7671315 and /3302484).
import { M, bays, side, york } from "./york-kit.mjs";

const { cos, PI, round, sin } = Math, d = york(), { k } = d, { stone, trim, worn } = M, THICK = 1.3, BAY = 5.15, SILL = 4.5, SPRING = 6.7;
/** A pointed arch around `c`, as [right, up] spots. */
const arch = (c, y, r, rise, n = 7) => { const half = Array.from({ length: n + 1 }, (_, i) => { const a = ((i / n) * PI) / 3; return [r - 2 * r * cos(a), (2 * r * sin(a) * rise) / (r * 1.732)]; }); return [...half, ...half.slice(0, -1).reverse().map(([x, h]) => [-x, h])].map(([x, h]) => [c + x, y + h]); };
const front = side([0, -THICK / 2], [50.5, -THICK / 2]), at = bays(0.9, 0.9 + 8 * BAY, 8), door = 4.9;

const solid = (u0, u1, y0, y1, v0 = -THICK, v1 = 0, m = stone) => { k.block(m, front, u0, u1, y0, y1, v0, v1); d.back(m, front, u0, u1, y0, y1, v0); };

// The north wall of the nave: solid below, with piers between the openings above.
solid(0, 42.1, 0, SILL); [0, ...at.map((c) => c + 1.15)].forEach((u, i) => solid(u, i < 8 ? at[i] - 1.15 : 42.1, SILL, SPRING));
solid(0, 42.1, 0, 0.7, -THICK - 0.25, 0.25, worn); k.block(trim, front, 0, 42.1, SILL - 0.35, SILL - 0.12, 0, 0.16);
at.forEach((c, i) => {
  // What is left over each window: an arch, and rough pieces of wall beside it.
  d.rib(stone, front, arch(c, SPRING, 1.5, 2.6), 0.75, -THICK, THICK); d.rib(trim, front, arch(c, SPRING, 1.2, 2.15), 0.18, 0, 0.14);
  const tops = [1.15, 1.9, 1.35, 2.2, 1.6, 0.9, 1.7, 2][i], side1 = c + BAY / 2, w = BAY / 2 - 1.2;
  for (const [a, b, h] of [[side1 - w, side1, tops], [side1, side1 + w, tops * 0.72 + 0.3]]) { k.block(worn, front, a, b, SPRING, SPRING + h, -THICK, 0); d.back(worn, front, a, b, SPRING, SPRING + h, -THICK); }
  if (!i) { k.block(worn, front, 0, 2, SPRING, SPRING + 2.4, -THICK, 0); d.back(worn, front, 0, 2, SPRING, SPRING + 2.4, -THICK); }
  // Shafts between the bays, and stumps of the bars that held the glass.
  k.square(trim, ...front.plan(side1, 0.12), [[0.26, 0], [0.26, 0.9], [0.16, 1], [0.16, 6.9], [0.3, 7.2], [0.3, 7.45], [0.05, 7.6]], 45);
  if (i % 3 === 0) for (const o of [-0.38, 0.38]) k.square(worn, ...front.plan(c + o, -THICK / 2), [[0.1, SILL], [0.1, SILL + (o < 0 ? 1.5 : 0.9)], [0.02, SILL + (o < 0 ? 1.6 : 1)]]);
  // The arcade along the foot of the wall. One bay has a doorway in it.
  for (let j = 0; j < 4; j++) { const u = c - BAY / 2 + ((j + 0.5) * BAY) / 4; if (Math.abs(u - door) < 1.6) continue; d.rib(trim, front, arch(u, 2.6, 0.56, 0.95, 4), 0.16, 0, 0.12); k.block(trim, front, u - 0.64, u - 0.52, 0.7, 2.6, 0, 0.1); }
});
{ const f = front, pts = arch(door, 2.1, 0.95, 1.5); k.pane("slate #39424a", f, door - 0.95, door + 0.95, 0.1, 2.1, 0.03); for (let i = 0; i + 1 < pts.length; i++) k.s.tri("slate #39424a", f.at(door, 2.1, 0.03), f.at(...pts[i + 1], 0.03), f.at(...pts[i], 0.03)); d.rib(trim, f, arch(door, 2.1, 1.1, 1.7), 0.3, 0, 0.25); for (const o of [-1.1, 1.1]) k.block(trim, f, door + o - 0.15, door + o + 0.15, 0, 2.1, 0, 0.25); }

// The arch at the east end, and the broken pier of the crossing beside it.
d.rib(stone, front, arch(44.25, 5.3, 1.95, 3.3), 0.9, -THICK, THICK); d.rib(trim, front, arch(44.25, 5.3, 1.6, 2.8), 0.2, 0, 0.16);
solid(42.1, 42.7, SPRING - 0.1, 9.2); solid(42.7, 44.4, 8.7, 9.7, -THICK, 0, worn); solid(44.4, 46.3, 8, 10.6, -THICK, 0, worn); solid(41.8, 42.3, 0, 7.4);
solid(46.1, 50.3, 0, 11.2, -THICK - 0.9, 0.9); solid(46.9, 50.3, 11.2, 12.4, -THICK - 0.7, 0.7, worn); solid(48, 49.9, 12.4, 13.5, -THICK - 0.4, 0.5, worn); solid(46.1, 50.3, 0, 0.8, -THICK - 1.15, 1.15, worn);
for (const u of [46.5, 47.7, 48.9, 50]) for (const v of [0.95, -THICK - 0.95]) k.square(trim, ...front.plan(u, v), [[0.24, 0.8], [0.17, 1], [0.17, 5.2], [0.32, 5.5], [0.32, 5.8], [0.17, 5.9], [0.17, 10.2], [0.05, 10.8]], 45);
// The corner of the west front, and low footings where the choir stood.
{ const f = side([0, 0], [0, -4.2]), g = side([1.4, -4.2], [1.4, 0]); for (const [q, m] of [[f, stone], [g, worn]]) k.pane(m, q, 0, 4.2, 0, 7.6, 0); k.lid(worn, [[0, -4.2], [1.4, -4.2], [1.4, 0], [0, 0]], 7.6); const e = side([0, -4.2], [1.4, -4.2]); k.pane(stone, e, 0, 1.4, 0, 7.6, 0); k.square(trim, 0.7, -4.4, [[0.8, 0], [0.8, 6.8], [0.5, 8.6], [0.05, 9.1]], 45); }
for (const [u, v, r, h] of [[56, -1, 0.9, 0.6], [60.5, -1, 0.9, 0.8], [65, -1, 0.9, 0.5], [56, -13, 1.1, 0.9], [60.5, -13, 0.9, 0.6], [65, -13, 0.9, 0.7]]) k.turned(worn, u, v, [[r, 0], [r, h * 0.6], [r * 0.7, h * 0.7], [r * 0.7, h]], 8);

let count = 0; for (const p of k.s.sets.values()) count += p.length / 9; console.log(round(count), "triangles");
await d.place(process.argv[2], { home: [53.961989, -1.088764], turn: 34.5, id: "st-marys-abbey", name: "St Mary's Abbey", building: "w57854218", open: true, notes: "Where the wall stands and how high it is are read from the Environment Agency's laser scan. The windows, the arcade, the footings and the broken edges are estimated from openly licensed photos on Geograph." });
