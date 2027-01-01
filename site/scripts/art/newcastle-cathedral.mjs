// St Nicholas's Cathedral in Newcastle, drawn for the map. Usage, from the main folder: node site/scripts/art/newcastle-cathedral.mjs places/gb/newcastle-and-gateshead
// The plan, the roofs and the tower with its crown are measured from the Environment Agency's 1 m laser scan and OpenStreetMap's outline.
// Windows, buttresses, the clock and the ribs of the crown are read from open photos on Wikimedia Commons. The sides that few photos show are plainer guesses.
import { BACK, BLACK, LEAD, STONE, TRIM, put, sides, stonework } from "./durham-kit.mjs";
import { ngon, square } from "./gothic.mjs";

// Plans are meters along the church, east and north of its porch's corner, and heights are above the sea until the end.
const FROM = [54.9703077, -1.6111245], TURN = 16.4, MIDDLE = [-12, -22], GROUND = 31, FOOT = 28;
const { PI, cos, sin, floor, max } = Math, k = stonework(), { s } = k, xyz = ([x, y], h) => [x, h, -y];

/** Evenly spaced windows on a side, with buttresses between them. */
const rows = (f, gap, w, a, b, o = {}) => { const n = max(1, floor((f.long - 1) / gap)), step = f.long / n; return Array.from({ length: n }, (_, i) => k.pointed(f, -f.long / 2 + step * (i + 0.5), w, a, b, { rise: w * 0.55, lights: 3, deep: 0.45, ...o })); };
const between = (f, gap, stages, wide = 0.8) => { const n = max(1, floor((f.long - 1) / gap)), step = f.long / n; for (let i = 0; i <= n; i++) k.buttress(STONE, TRIM, f, -f.long / 2 + step * i + (i === 0 ? wide / 2 : i === n ? -wide / 2 : 0), wide, FOOT, stages); };
/** A part of the church: its plan, the height of its walls and what is on each of its sides. */
function part(plan, top, { windows = {}, skip = [], posts = {}, up = 0.9, roof } = {}) {
  for (const [i, f] of sides(plan).entries()) {
    if (skip.includes(i)) continue; const L = f.long / 2;
    k.wall(STONE, f, -L, L, FOOT, top, 0, windows[i]?.(f) ?? []); if (posts[i]) between(f, ...posts[i]);
    k.string(f, -L, L, 32.6, 0.16, 0.3); k.string(f, -L, L, top - 0.1, 0.2, 0.3);
    k.battlement(STONE, f, -L, L, top, { low: up * 0.45, high: up * 0.6, wide: 1, pitch: 1.9, thick: 0.35 });
  }
  if (roof) roof(); else k.lid(LEAD, plan, top + 0.15);
}
const box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
/** A low lead roof with a ridge and rolls down its slopes. */
const lead = (axis, a0, a1, c, half, eave, ridge) => { k.roof(LEAD, STONE, axis, a0, a1, c, half, eave, ridge, { over: 0, thick: 0.3 }); for (let a = a0 + 1; a < a1; a += 1.6) for (const e of [-1, 1]) { const P = (o, y) => (axis === "x" ? xyz([a, c + o], y) : xyz([c + o, a], y)); k.bar("lead #87908f", P(e * half, eave + 0.04), P(0, ridge + 0.04), 0.09, 0.09); } };

// The aisles on both sides, then the taller middle with its row of small windows
const big = (w, a, b, gap = 6.2, o) => (f) => rows(f, gap, w, a, b, o);
part(box(-41.4, -17.4, -17.2, -11.6), 38.2, { windows: { 2: big(2.6, 33.4, 37.2) }, posts: { 2: [6.2, [[36, 0.9], [37.8, 0.5]]] }, skip: [0, 1, 3] });
part(box(-9, 26.8, -17.2, -11.6), 38.2, { windows: { 2: big(2.6, 33.4, 37.2), 1: big(2.8, 33.4, 37.2) }, posts: { 2: [6.2, [[36, 0.9], [37.8, 0.5]]] }, skip: [0, 3] });
part(box(-41.4, -17.4, -34.8, -28.6), 38.2, { windows: { 0: big(2.6, 33.4, 37.2) }, posts: { 0: [6.2, [[36, 0.9], [37.8, 0.5]]] }, skip: [1, 2, 3] });
part(box(-8.8, 26.8, -34, -28.6), 38.2, { windows: { 0: big(2.6, 33.4, 37.2), 1: big(2.8, 33.4, 37.2) }, posts: { 0: [6.2, [[36, 0.9], [37.8, 0.5]]] }, skip: [2, 3] });
for (const [a, b, last] of [[-41.4, -17.6, false], [-9, 26.7, true]]) part(box(a, b, -28.6, -17.2), 43, { up: 0.8, skip: last ? [3] : [1, 3], windows: { 0: big(1.9, 39.6, 42.2, 4, { rise: 0.7 }), 2: big(1.9, 39.6, 42.2, 4, { rise: 0.7 }), 1: (f) => [k.pointed(f, 0, 6.4, 34, 42.4, { rise: 3.2, lights: 5 })] }, posts: last ? { 1: [10, [[37, 1.3], [42.5, 0.7]], 1.2] } : {}, roof: () => lead("x", a, b, -22.9, 5.5, 43.1, 44.2) });
for (const v of [-29, -16.8]) k.pinnacle(TRIM, [26.4, v], 0.45, 42.6, 4.6);
// The transepts, with a wide window at each end
part(box(-17.6, -8.9, -41, -0.4), 43, { up: 0.8, windows: { 0: (f) => [k.pointed(f, 0, 4.6, 34.2, 42, { rise: 2.6, lights: 5 })], 2: (f) => [k.pointed(f, 0, 4.4, 35.8, 42, { rise: 2.4, lights: 4 }), k.pointed(f, 0, 1.7, 31, 34.4, { rise: 1, fill: BLACK, lights: 1, glass: BLACK })], 1: (f) => [k.pointed(f, -17.4, 2.2, 34, 39, { rise: 1.4 }), k.pointed(f, 17.6, 2.2, 36, 41, { rise: 1.4 })], 3: (f) => [k.pointed(f, 17.3, 2.2, 34, 39, { rise: 1.4 }), k.pointed(f, -14.8, 2.2, 34, 39, { rise: 1.4 })] }, posts: { 0: [9, [[37, 1.3], [42.6, 0.7]], 1.1], 2: [9, [[37, 1.3], [42.6, 0.7]], 1.1] }, roof: () => lead("y", -40.8, -0.6, -13.25, 4.1, 43.1, 44.2) });
part(box(-8.9, 0, -11.6, -0.2), 38.6, { windows: { 1: big(2.2, 33.6, 37.2, 5), 2: big(2.6, 33.6, 37.2, 7) }, posts: { 2: [8, [[36, 0.9], [38, 0.5]]] }, skip: [0, 3] });
part(box(-20.8, -17.6, -11.6, -5.2), 37.4, { skip: [0, 1], up: 0.6 });
// The rooms around the tower's foot, the south porch and the vestry with its round windows
part(box(-50.8, -41.4, -18, -9.4), 39.8, { windows: { 2: (f) => [k.pointed(f, 0, 3.4, 33.4, 38.6, { rise: 1.9, lights: 4 })], 3: (f) => [k.pointed(f, 0, 3, 33.4, 38.4, { rise: 1.7, lights: 3 })] }, posts: { 2: [8.4, [[36, 1.1], [39, 0.6]]], 3: [8, [[36, 1.1], [39, 0.6]]] }, skip: [0] });
part(box(-50.8, -41.4, -38, -29), 39.8, { windows: { 0: (f) => [k.pointed(f, 0, 3.4, 33.4, 38.6, { rise: 1.9, lights: 4 })], 3: (f) => [k.pointed(f, 0, 3, 33.4, 38.4, { rise: 1.7, lights: 3 })] }, posts: { 0: [8.4, [[36, 1.1], [39, 0.6]]], 3: [8, [[36, 1.1], [39, 0.6]]] }, skip: [2] });
part(box(-35, -28.9, -39.9, -34.8), 37.4, { windows: { 0: (f) => [k.pointed(f, 0, 2.2, 31, 35.4, { rise: 1.4, glass: BLACK, lights: 1 })] }, skip: [2], up: 0.7 });
part(box(1.4, 19.2, -39.6, -34), 40.6, { windows: { 0: (f) => [-6.6, -2.2, 2.2, 6.6].flatMap((u) => [k.norman(f, u, 1.7, 36.6, 39.6), k.window(f, u, 1.3, 31.8, 34.4, { rows: 3 })]), 1: (f) => [k.norman(f, 0, 1.7, 36.6, 39.6)], 3: (f) => [k.norman(f, 0, 1.7, 36.6, 39.6)] }, skip: [2], up: 0.5 });

// The tower
const C = [-46.6, -23.4], H = 5.35, PLAN = square(C, H), TOP = 65;
for (const [i, f] of sides(PLAN).entries()) {
  const west = i === 3;
  k.wall(STONE, f, -H, H, FOOT, 46.6, 0, west ? [k.pointed(f, 0, 3.7, 35.8, 43.4, { rise: 2.3, lights: 4, deep: 0.7, mould: 0.4 }), k.pointed(f, 0, 2.2, 31, 34.6, { rise: 1.3, glass: BLACK, lights: 1, deep: 0.8, mould: 0.4 })] : []);
  k.wall(STONE, f, -H, H, 46.6, 54, 0, i % 2 ? [k.pointed(f, 0, 1.3, 47.8, 50.8, { lights: 2, glass: BACK })] : [k.pointed(f, 0, 1.1, 47.6, 49.4, { lights: 1, glass: BACK })]);
  k.wall(STONE, f, -H, H, 54, TOP, 0, [-2.05, 2.05].map((u) => k.pointed(f, u, 2.3, 55, 63.4, { rise: 2, lights: 2, deep: 0.8, glass: "slate #4b4740", mould: 0.32, thick: 0.2 })));
  for (const [y, o] of [[34.6, 0.3], [46.6, 0.3], [54, 0.3], [TOP - 0.2, 0.36]]) k.string(f, -H - 0.2, H + 0.2, y, o, 0.42);
  k.battlement(STONE, f, -H, H, TOP, { low: 1, high: 0.9, wide: 0.75, pitch: 1.5, thick: 0.4 });
  // Buttresses beside each corner, up to where the turrets begin
  for (const e of [-1, 1]) k.buttress(STONE, TRIM, f, e * (H - 0.95), 1.5, FOOT, [[34.6, 1.9], [46.4, 1.25], [54.4, 0.75]]);
  if (i === 2 || i === 0) { const u = i === 2 ? 0 : 0, y = 51.8; k.gable("paint #8c3f2c", f, [[u - 1.2, y - 1.3], [u + 1.2, y - 1.3], [u + 1.2, y + 1.2], [u, y + 2.7], [u - 1.2, y + 1.2]], 0.1, 0.55); k.hoop("paint #ece8da", f, [u, y], [[0.98, 0.6], [0.02, 0.6]], 20); k.hoop("gold #c9a24a", f, [u, y], [[1.08, 0.62], [0.94, 0.66]], 20); for (const [a, l] of [[0.6, 0.55], [2.4, 0.8]]) k.bar(BLACK, f.at(u, y, 0.66), f.at(u + sin(a) * l, y + cos(a) * l, 0.66), 0.08, 0.05); }
}
k.lid(LEAD, PLAN, TOP + 0.1);
// Eight-sided turrets on the corners, and the crown: eight ribs that carry a lantern and a small spire
const crocket = (c, r, y0, y1, n = 5) => { for (let j = 1; j < n; j++) { const t = j / n, q = r * (1 - t) + 0.05; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.turned(TRIM, c[0] + a * q * 0.8, c[1] + b * q * 0.8, [[0, y0 + (y1 - y0) * t - 0.12], [0.13, y0 + (y1 - y0) * t], [0, y0 + (y1 - y0) * t + 0.16]], 4); } };
const vane = (c, y) => { k.turned("gold #b8923f", ...c, [[0.04, y - 0.3], [0.03, y + 1]], 4); k.turned("gold #b8923f", ...c, [[0, y], [0.12, y + 0.12], [0, y + 0.24]], 6); const [x, z] = [c[0], -c[1]]; for (const e of [0, 0.03]) { const q = [[x, y + 0.6, z + e], [x + 0.6, y + 0.6, z + e], [x + 0.6, y + 0.95, z + e], [x, y + 0.95, z + e]]; s.quad("gold #b8923f", ...(e ? q : q.reverse())); } };
const rib = (from, to, w, h, low, high) => { let last; for (let j = 0; j <= 9; j++) { const t = j / 9, q = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t], y = low + (high - low) * sin((t * PI) / 2) ** 0.85, p = xyz(q, y); if (last) { k.bar(STONE, last, p, w, h); if (j % 2 === 0 && j < 9) k.turned(TRIM, ...q, [[0.02, y + h * 0.4], [0.16, y + h * 0.6], [0.02, y + h * 0.95]], 4); } last = p; } };
for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
  const c = [C[0] + a * H, C[1] + b * H];
  k.lathe(STONE, c, 8, [[1.05, 53.6], [1.05, 68]], 22.5); for (const y of [54, 59.4, TOP, 67.9]) k.lathe(TRIM, c, 8, [[1.05, y - 0.2], [1.22, y], [1.05, y + 0.22]], 22.5, false);
  for (const f of sides(ngon(c, 1.05, 8, 22.5))) k.battlement(STONE, f, -f.long / 2, f.long / 2, 68, { low: 0.15, high: 0.4, wide: 0.42, pitch: f.long, thick: 0.25 });
  k.lathe(STONE, c, 8, [[0.7, 68], [0.7, 69.6]], 22.5); k.lathe(TRIM, c, 8, [[0.7, 69.5], [0.85, 69.7], [0.6, 69.9], [0.06, 74.6]], 22.5); crocket(c, 0.6, 69.9, 74.4); vane(c, 74.6);
  rib([c[0] - a * 0.6, c[1] - b * 0.6], [C[0] + a * 1.05, C[1] + b * 1.05], 0.62, 0.95, 65.6, 74.6);
}
for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
  const c = [C[0] + a * (H - 0.25), C[1] + b * (H - 0.25)]; k.pinnacle(TRIM, c, 0.42, TOP + 0.4, 6.2); rib([c[0] - a * 0.3, c[1] - b * 0.3], [C[0] + a * 1.05, C[1] + b * 1.05], 0.42, 0.7, 65.8, 73.4);
}
const lantern = square(C, 1.35); k.lathe(TRIM, C, 4, [[1.0, 73.2], [1.6, 74.2], [1.6, 74.7], [1.35, 74.9]], 0, false); k.lid(STONE, square(C, 1.5), 73.9, true);
for (const f of sides(lantern)) { k.wall(STONE, f, -1.35, 1.35, 74.7, 81, 0, [k.pointed(f, 0, 1.35, 75.4, 79.9, { rise: 1.2, lights: 2, deep: 0.4, glass: "slate #4b4740", mould: 0.16, thick: 0.13 })]); k.gable(TRIM, f, [[-1.1, 80.6], [1.1, 80.6], [0, 82.9]], -0.1, 0.12); k.string(f, -1.4, 1.4, 80.9, 0.14, 0.24); }
for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.pinnacle(TRIM, [C[0] + a * 1.4, C[1] + b * 1.4], 0.33, 78.6, 6);
k.lathe(STONE, C, 8, [[1.15, 80.9], [0.95, 82.4], [0.09, 89.4]], 22.5); crocket(C, 0.95, 82.4, 89, 7); vane(C, 89.4);

console.log("cathedral", k.count());
k.place(-MIDDLE[0], -MIDDLE[1], TURN); k.move(0, -GROUND, 0);
const t = (TURN * PI) / 180, [e, n] = [MIDDLE[0] * cos(t) - MIDDLE[1] * sin(t), MIDDLE[0] * sin(t) + MIDDLE[1] * cos(t)];
await put(k.save(), process.argv[2] ?? "places/gb/newcastle-and-gateshead", { id: "newcastle-cathedral", name: "Newcastle Cathedral", building: "w145633296", at: [FROM[0] + n / 111320, FROM[1] + e / (111320 * cos((FROM[0] * PI) / 180))].map((x) => Math.round(x * 1e6) / 1e6),
  notes: "Drawn in code by site/scripts/art/newcastle-cathedral.mjs. The plan, the roofs, the tower and the pinnacles are measured from the scan. The scan misses the thin tip of the spire, so that is estimated. Windows, buttresses, the clock and the ribs of the crown are read from open photos." });
