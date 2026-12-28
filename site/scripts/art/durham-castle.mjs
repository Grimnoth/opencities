// Durham Castle, drawn for the map of Durham. Usage, from the main folder: node site/scripts/art/durham-castle.mjs places/gb/durham
// The plan, the roofs and the keep are measured from the Environment Agency's 1 m laser scan of December 2017. The fronts around the courtyard, the keep and the gatehouse are read from
// open photos on Geograph by Rob Farrow, Chris Holifield, Philip Halling, Rod Grealish and Jim Barton. The sides toward the river, which few photos show, are plainer guesses.
import { BACK, BLACK, East, GLASS, LEAD, STONE, SLATE, TRIM, put, sides, stonework } from "./durham-kit.mjs";
import { ngon, square } from "./gothic.mjs";

// Plans are meters east and north of a corner of the British grid (427300, 542300), and heights are above the sea until the end. The courtyard lies at 63.7.
const AT = [54.775425, -1.576362], MIDDLE = [50, 60], YARD = 63.7, GRID = -0.35;
const k = stonework(), { s } = k, { hypot, max, round, floor, abs } = Math;

/** A wing with battlements: `rows` lists its windows as [sill, head, width, lights, spacing, kind], and `only` keeps them to some sides. */
function wing(plan, foot, top, rows = [], { only, up = 1.1, roof = 0.5, pitch = 2.3, strings = [], own = {}, bare = [] } = {}) {
  for (const [i, f] of sides(plan).entries()) {
    const L = f.long / 2, list = own[i] ?? (only && !only.includes(i) ? [] : rows.flatMap(([a, b, w, lights = 2, gap = 4, kind]) => { const n = floor((f.long - 1.6) / gap) || (f.long > w + 1.4 ? 1 : 0), step = (f.long - 1.2) / max(1, n); return Array.from({ length: n }, (_, j) => opening(f, -L + 0.6 + step * (j + 0.5), w, a, b, lights, kind)); }));
    if (bare.includes(i)) continue;
    k.wall(STONE, f, -L, L, foot, top, 0, list);
    for (const y of [...strings, top - 0.05]) k.string(f, -L, L, y, 0.16, 0.22);
    if (up) k.battlement(STONE, f, -L, L, top, { low: up * 0.5, high: up * 0.55, wide: pitch * 0.58, pitch, thick: 0.45 });
  }
  k.lid(LEAD, plan, top + roof - 0.45);
}
const opening = (f, u, w, a, b, lights, kind) => (kind === "arch" ? k.pointed(f, u, w, a, b, { rise: w * 0.75, lights, deep: 0.4, thick: 0.13 }) : kind === "round" ? k.norman(f, u, w, a, b) : k.window(f, u, w, a, b, { lights, rows: b - a > 1.9 ? 2 : 1 }));
/** A round turret, with a lead dome when `dome` is true. */
function turret(c, r, foot, top, { dome = true, n = 10, bands = [] } = {}) {
  k.lathe(STONE, c, n, [[r, foot], [r, top]]); for (const y of [...bands, top]) k.lathe(TRIM, c, n, [[r, y - 0.2], [r + 0.16, y - 0.1], [r + 0.16, y + 0.1], [r, y + 0.2]], 0, false);
  if (dome) { k.lathe(STONE, c, n, [[r * 0.98, top], [r * 0.98, top + 0.5], [r * 0.85, top + 1], [r * 0.5, top + 1.4], [0.15, top + 1.6]]); k.turned(TRIM, ...c, [[0.12, top + 1.5], [0.3, top + 1.8], [0.05, top + 2.2]], 6); }
  else for (const f of sides(ngon(c, r, n))) k.battlement(STONE, f, -f.long / 2, f.long / 2, top, { low: 0.4, high: 0.6, wide: f.long * 0.6, pitch: f.long, thick: 0.35 });
}
/** A straight wall between two spots, with battlements on both faces. */
function curtain(a, b, foot, top, thick = 1.1) { const [x, y] = [b[0] - a[0], b[1] - a[1]], l = hypot(x, y), [p, q] = [(-y / l) * thick * 0.5, (x / l) * thick * 0.5]; wing([[a[0] - p, a[1] - q], [b[0] - p, b[1] - q], [b[0] + p, b[1] + q], [a[0] + p, a[1] + q]], foot, top, [], { up: 0.9 }); }

// The west range: the great hall, with four round turrets, a columned porch and an oriel on the courtyard
wing([[13.6, 45.6], [27.2, 45.6], [25.6, 78], [24.6, 89.6], [11.9, 89.6]], 52, 79.2, [], { up: 1.2, strings: [71.6], own: {
  0: [opening(sides([[13.6, 45.6], [27.2, 45.6], [25.6, 78]])[0], 0, 3.4, 70.8, 76.6, 4, "arch")],
  1: ((f) => [[-14, 0.95, 65.6, 69.4, 2], [-10.6, 2.1, 65.6, 68, 3], [-7, 0.95, 65.4, 68.6, 2], [-13.4, 1.6, 75.6, 77.4, 2], [-10.4, 0.9, 75.3, 77, 1], [-7.2, 1.2, 75.2, 76.9, 2]].map(([u, w, a, b, n]) => opening(f, u, w, a, b, n)).concat([[5.6, 2.1], [12.4, 2.1]].map(([u, w]) => opening(f, u, w, 66, 73.2, 2, "arch")), [k.window(f, -1.4, 1.5, 73.6, 75.2, { lights: 1, glass: "stone #a0543f" })]))(sides([[13.6, 45.6], [27.2, 45.6], [25.6, 78]])[1]),
  4: ((f) => [-14, -5, 4, 13].map((u) => opening(f, u, 2.4, 67, 74.4, 3, "arch")).concat([-18, -9.5, -0.5, 8.5, 17].map((u) => opening(f, u, 1.1, 61.4, 63.4, 2))))(sides([[13.6, 45.6], [27.2, 45.6], [25.6, 78], [24.6, 89.6], [11.9, 89.6]])[4]) } });
for (const n of [46.6, 56.9, 64.4, 71.4]) turret([27.55 - (n - 46) * 0.05, n], 1.3, YARD - 4, 80.6, { bands: [67.6, 74.6] });
turret([12.8, 46.4], 1.5, 50, 80.4, { dome: false }); turret([12.2, 88.6], 1.7, 50, 80.8, { dome: false });
{ // The oriel and the porch
  const f = East(26.95); k.block(STONE, f, 50, 53.6, 69, 75, 0, 1.1); k.s.skin(STONE, [[[27, 68, -51.8], [27.1, 68, -51.8], [27.1, 68, -51.9], [27, 68, -51.9]], [[26.9, 69, -50], [28.05, 69, -50], [28.05, 69, -53.6], [26.9, 69, -53.6]]]);
  for (const [a, b] of [[69.5, 71.3], [72.2, 74]]) { k.pane(GLASS, f, 50.35, 53.25, a, b, 1.13); for (let i = 0; i <= 4; i++) k.block(TRIM, f, 50.3 + i * 0.725 - 0.06, 50.3 + i * 0.725 + 0.06, a, b, 1.1, 1.22); } k.battlement(STONE, f, 50, 53.6, 75, { low: 0.2, high: 0.3, wide: 0.5, pitch: 0.9, thick: 0.9 });
  const g = East(29.4), m = 60.7; k.wall(STONE, g, m - 2.6, m + 2.6, 60, 69, 0, [k.norman(g, m, 2.1, 64.6, 68, { deep: 1.3, fill: BLACK, mould: 0.3 })]); k.block(STONE, East(26.4), m - 2.6, m + 2.6, 60, 69, 0, 2.95); for (const u of [-2.2, -1.5, 1.5, 2.2]) k.turned(TRIM, 29.7, m + u, [[0.24, 64.6], [0.2, 65], [0.18, 68], [0.27, 68.3]], 8);
  k.block(TRIM, g, m - 2.8, m + 2.8, 68.3, 69.1, 0, 0.75); k.gable(TRIM, g, [[m - 2, 69.1], [m + 2, 69.1], [m + 1.2, 69.9], [m, 70.3], [m - 1.2, 69.9]], -0.2, 0.5); for (let i = 0; i < 5; i++) k.block(TRIM, East(29.4 + i * 0.45), m - 3 - i * 0.35, m + 3 + i * 0.35, 60, 64.55 - i * 0.18, -0.5, 0.45); }

// The kitchens and the wings at the southwest corner, over the river bank
const plain = [[62.6, 64.6, 1.2, 2, 4.2], [66.6, 68.8, 1.5, 2, 4.2], [71, 73.2, 1.5, 2, 4.2]];
wing([[2.6, 33], [15.4, 33], [15.4, 46.6], [2.6, 46.6]], 50, 76, plain, { strings: [70] }); wing([[15.4, 33], [28.9, 33], [28.9, 40.6], [15.4, 40.6]], 56, 75.6, plain.slice(1), { strings: [70] }); wing([[15.4, 40.6], [28, 40.6], [28, 45.8], [15.4, 45.8]], 58, 69.4, [[65.4, 67.6, 1.2, 2, 4]], { up: 0.7 });
k.roof(SLATE, STONE, "x", 16, 28.4, 36.8, 3, 75.6, 77, { over: 0 });
wing([[0, 46.6], [13.6, 46.6], [13.2, 55.6], [0, 55.6]], 48, 73.4, plain, {}); wing([[-3.6, 46], [0, 46], [0, 57], [-3.6, 57]], 46, 67.8, [[62, 64, 1.2, 2, 4]], { up: 0.8 }); wing([[5, 55.6], [13, 55.6], [12.4, 74], [5, 74]], 48, 69.2, [[64.4, 66.6, 1.3, 2, 4]], { up: 0.8 });
curtain([8.5, 32], [30, 32.2], 50, 69.6, 1.6); curtain([30, 32.8], [44, 34], 58, 66.6);

// The north range, which steps out into the corner, and the long gallery below it
const NORTH = [[24.6, 78], [32.9, 78], [32.9, 87.6], [60, 80.2], [64.6, 92], [40, 98.9], [32.4, 101], [24.6, 101]];
const three = [[64.8, 66.6, 1.1, 2, 3.6], [68.4, 70.6, 1.1, 2, 3.6], [72.2, 74.4, 1.1, 2, 3.6], [76.2, 78.2, 1, 2, 3.6]];
wing(NORTH, 54, 81.4, three, { strings: [75.4], own: { 2: ((f) => [-10.5, -7, -3.5, 0, 3.5, 7].map((u) => k.norman(f, u, 1.1, 75.4, 78, { mould: 0.25 })))(sides(NORTH)[2]), 4: ((f) => [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5].flatMap((u) => [k.norman(f, u, 1.4, 75.4, 78.2), opening(f, u, 1.5, 69, 71.6, 2), opening(f, u, 1.1, 64, 66, 2)]))(sides(NORTH)[4]) }, bare: [] });
wing([[25, 101], [31.4, 100.8], [31.6, 105], [25.4, 105]], 54, 82.8, [[70, 72, 1, 1, 4], [76, 78, 1, 1, 4]], {}); wing([[22.6, 89], [24.8, 89], [24.8, 94], [22.6, 94]], 54, 84, [], { pitch: 1.4 });
{ const p = [[32.9, 82.6], [56, 76.4], [59.4, 80.4], [32.9, 87.6]], f = sides(p)[0]; wing(p, 60, 71.4, [], { own: { 0: [...[-9.4, -5.6, -1.8].flatMap((u) => [opening(f, u, 1.9, 67.6, 69.8, 3), opening(f, u, 0.9, 64.2, 65.8, 1)]), opening(f, 2, 0.9, 64.2, 65.8, 1)] }, bare: [2] });
  const q = [[45.6, 78.4], [51.8, 76.7], [52.8, 80.6], [46.6, 82.4]], g = sides(q)[0]; wing(q, 60, 73, [], { own: { 0: [k.window(g, 0, 4.4, 66.4, 71.6, { lights: 5, rows: 2, frame: 0.3 }), k.norman(g, 0, 1.3, 63.7, 65.8, { fill: BLACK })] } }); }
// The clock turret in the courtyard, and a taller stair turret behind it
{ const c = [53.7, 74.8]; for (const [i, f] of sides(ngon(c, 2.5, 8)).entries()) { k.wall(STONE, f, -f.long / 2, f.long / 2, 60, 75.4, 0, i % 2 === 0 && i > 2 ? [k.window(f, 0, 1.3, 65.6, 67.8, { lights: 2, rows: 2 }), k.window(f, 0, 1.3, 69.4, 71.2, { lights: 2 })] : []); for (const y of [68.6, 72, 75.3]) k.string(f, -f.long / 2, f.long / 2, y, 0.16, 0.2); k.battlement(STONE, f, -f.long / 2, f.long / 2, 75.4, { low: 0.4, high: 0.55, wide: 1.2, pitch: 2, thick: 0.35 }); }
  k.lathe(LEAD, c, 8, [[2.4, 75.5]]); for (const i of [4, 6]) { const f = sides(ngon(c, 2.5, 8))[i]; k.ring(f, 0, 73.7, 0, 1.05, 0.12); k.face(BLACK, f, Array.from({ length: 24 }, (_, j) => [0.95 * Math.cos((j / 24) * 2 * Math.PI), 73.7 + 0.95 * Math.sin((j / 24) * 2 * Math.PI)]), 0.14); for (let j = 0; j < 12; j++) { const a = (j / 12) * 2 * Math.PI; k.bar("gold #c9a553", f.at(0.7 * Math.cos(a), 73.7 + 0.7 * Math.sin(a), 0.16), f.at(0.86 * Math.cos(a), 73.7 + 0.86 * Math.sin(a), 0.16), 0.07, 0.04); } k.bar("gold #c9a553", f.at(0, 73.7, 0.17), f.at(0.38, 74, 0.17), 0.08, 0.04); k.bar("gold #c9a553", f.at(0, 73.7, 0.17), f.at(-0.1, 74.4, 0.17), 0.07, 0.04); }
  turret([60, 82], 2.1, 60, 83.2, { dome: false, n: 8, bands: [76] }); }

// The chapel and the rooms that climb to the keep
{ const p = [[56, 75.7], [73.8, 65.5], [81.6, 68], [69.6, 77.6], [60, 80.3], [57.6, 79]], f = sides(p)[0];
  wing(p, 58, 74.2, [], { strings: [65.6, 72], own: { 0: [-7, -2.6, 1.8, 6.2].map((u) => opening(f, u, 2.3, 67.2, 71.6, 3, "arch")).concat([-7, -4.8, -0.4, 4].map((u) => opening(f, u, 0.9, 63.9, 65.4, 1)), [k.norman(f, 7.6, 1.5, 63.7, 65.5, { fill: BLACK, mould: 0.2 })]) }, bare: [3, 4] });
  for (const u of [-9.2, -4.8, -0.4, 4, 8.4]) k.buttress(STONE, TRIM, f, u, 0.8, 58, [[66, 0.9], [71.5, 0.6]]); }
wing([[60, 80.3], [69.6, 77.6], [73.2, 87.2], [64.6, 92]], 56, 77.8, three.slice(0, 3), {});
wing([[69.6, 77.6], [81.6, 67.6], [87.2, 66.6], [88.4, 74.4], [76.2, 85], [73.2, 87.2]], 58, 80.4, [[76.2, 78.2, 1.4, 2, 4.4]], { own: { 4: ((f) => [-5, -1, 3].flatMap((u) => [opening(f, u, 1.4, 76, 78.2, 2), opening(f, u, 1.4, 71.4, 73.6, 2)]))(sides([[69.6, 77.6], [81.6, 67.6], [87.2, 66.6], [88.4, 74.4], [76.2, 85]])[4] ?? sides([[88.4, 74.4], [76.2, 85], [73.2, 87.2]])[0]) } });
wing([[86.2, 75.6], [89.8, 68.6], [92.4, 69.6], [88, 77]], 66, 83.4, [], { pitch: 1.8 });

// The keep, an uneven octagon on its mound, with a turret on every corner
{ const p = [[84.2, 52], [89, 45.2], [97, 44.3], [105.6, 50.8], [106, 60.6], [101, 67.8], [93, 69.3], [85.6, 63.5]], kinds = [[77.6, 79.4, 0.85, 1], [81, 83.2, 1.2, 2], [85, 87.6, 1.5, 2, "arch"]];
  for (const f of sides(p)) { const L = f.long / 2; k.wall(STONE, f, -L, L, 68, 89.4, 0, kinds.flatMap(([a, b, w, n, kind]) => [-0.24, 0.24].map((e) => opening(f, e * f.long, w, a, b, n, kind)))); k.string(f, -L, L, 89.3, 0.18, 0.25); k.battlement(STONE, f, -L, L, 89.4, { low: 0.6, high: 0.6, wide: 1, pitch: 1.8, thick: 0.5 }); k.bar(BLACK, f.at(0.4, 77, 0.1), f.at(0.4, 88.6, 0.1), 0.12); }
  k.lid(LEAD, p, 89.3); for (const c of p) { k.lathe(STONE, c, 8, [[1.35, 66], [1.35, 84], [1.15, 84.6], [1.15, 90.8]]); for (const f of sides(ngon(c, 1.15, 8))) k.battlement(STONE, f, -f.long / 2, f.long / 2, 90.8, { low: 0.35, high: 0.65, wide: 0.55, pitch: 0.95, thick: 0.4 }); k.lathe(LEAD, c, 8, [[1.1, 90.9]]); }
  k.turned("metal #d8dadb", 90, 60, [[0.09, 89.3], [0.05, 99]], 6); }

// The wall that holds the mound back from the courtyard, with its buttresses
{ const line = [[73.4, 65], [66.8, 66.2], [65, 59.6], [64.6, 53.8], [62, 48.6], [61.4, 42.4], [60.4, 39.6]]; for (let i = 0; i + 1 < line.length; i++) curtain(line[i], line[i + 1], 56, 70, 1); }

// The gatehouse, a little askew, with an arch that people can walk through
{ const [cx, cy] = [51.9, 36.4], a = (10.3 * Math.PI) / 180, at = (x, y) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)], rect = (x0, x1, y0, y1) => [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], B = 60, W = 2.1, HEAD = 69.2;
  const cross = (f, u, y) => { k.block(BLACK, f, u - 0.1, u + 0.1, y - 0.75, y + 0.75, -0.02, 0.03); k.block(BLACK, f, u - 0.45, u + 0.45, y - 0.1, y + 0.1, -0.02, 0.03); };
  for (const e of [-1, 1]) { const [x0, x1] = e < 0 ? [-8.9, -W] : [W, 8.9]; const p = rect(x0, x1, -4.2, 4.2); for (const [i, f] of sides(p).entries()) { const L = f.long / 2; k.wall(STONE, f, -L, L, B, i === (e < 0 ? 1 : 3) ? HEAD + 0.6 : 69.8, 0, []); if (i !== (e < 0 ? 1 : 3)) { k.string(f, -L, L, 69.7, 0.16); k.battlement(STONE, f, -L, L, 69.8, { low: 0.4, high: 0.5, wide: 1.4, pitch: 2.4 }); } if (i % 2 === 0) for (const u of [-0.55, 0, 0.55]) k.ring(f, (i === 0 ? e : -e) * 1.4 + u, 67.2, 0, 0.32, 0.04); } k.lid(LEAD, p, 69.85); }
  // The arch: its two faces and its vault
  for (const [y, n] of [[-4.2, 0], [4.2, 2]]) { const f = sides(rect(-W, W, -4.2, 4.2))[n]; k.wall(STONE, f, -W, W, B, 71, 0, [{ u0: -W + 0.01, u1: W - 0.01, y0: B, y1: HEAD, deep: 4.2, arch: true, rise: W - 0.01, open: true }]); for (const [r, d] of [[W + 0.02, 0.1], [W + 0.4, 0.18], [W + 0.8, 0.1]]) k.ring(f, 0, HEAD - W, r, r + 0.36, d); for (const e of [-1, 1]) k.block(TRIM, f, e * (W + 0.55) - 0.2, e * (W + 0.55) + 0.2, YARD - 0.6, HEAD - W, 0, 0.22); }
  const t = rect(-4.6, 4.6, -3.6, 3.2); for (const [i, f] of sides(t).entries()) { const L = f.long / 2; k.wall(STONE, f, -L, L, 69.4, 77.2, 0, i % 2 === 0 ? [k.pointed(f, 0, 1.15, 70.6, 72.9, { lights: 2, rise: 0.9 })] : []); k.string(f, -L, L, 77.1); k.battlement(STONE, f, -L, L, 77.2, { low: 0.5, high: 0.5, wide: 1, pitch: 1.8 }); if (i % 2 === 0) { k.hoop(TRIM, f, [0, 75.2], [[0.95, 0], [0.92, 0.12], [0.75, 0.12], [0.74, 0.02]], 20); k.ring(f, 0, 75.2, 0, 0.75, 0.03); for (const u of [-3.6, 3.6]) { cross(f, u, 72.2); cross(f, u, 75); } } }
  k.lid(LEAD, t, 77.3); for (const [x, y] of [[-3.9, -2.9], [3.9, -2.9], [3.9, 2.5], [-3.9, 2.5]]) { const p = rect(x - 1.1, x + 1.1, y - 1.1, y + 1.1); for (const f of sides(p)) { k.wall(STONE, f, -1.1, 1.1, 70, 78.2, 0, []); k.battlement(STONE, f, -1.1, 1.1, 78.2, { low: 0.35, high: 0.5, wide: 0.8, pitch: 1.1, thick: 0.4 }); } k.lid(LEAD, p, 78.3); } }

k.move(-MIDDLE[0], -YARD, MIDDLE[1]); k.turn(GRID);
console.log(k.count());
await put(k.save(), process.argv[2] ?? "durham-castle.glb", {
  building: "w81522967", id: "durham-castle", name: "Durham Castle", at: AT, replaces: ["w81522969", "w81522972", "w81522956", "w1435108890", "w1435108891", "w1435108893", "w1435108878", "w1435108901"],
  gates: [{ width: 3.9, height: 5, ends: [[54.775165, -1.57632], [54.775261, -1.576349]] }],
  notes: "Drawn in site/scripts/art/durham-castle.mjs. The plan, the heights and the keep are measured from the Environment Agency's 1 m laser scan of December 2017. The courtyard, the keep and the gatehouse follow open photos on Geograph. Windows are good to about half a meter, and the sides toward the river are estimated.",
});
