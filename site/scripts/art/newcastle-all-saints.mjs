// All Saints' Church in Newcastle, drawn for the map. Usage, from the main folder: node site/scripts/art/newcastle-all-saints.mjs places/gb/newcastle-and-gateshead
// The oval body, the wings and the stages of the tower are measured from the Environment Agency's 1 m laser scan. Windows, columns, the clock and the spire above 68 m are read from open photos on Wikimedia Commons.
import { BLACK, DARK, GLASS, LEAD, STONE, TRIM, put, sides, stonework } from "./durham-kit.mjs";
import { ngon } from "./gothic.mjs";

// Plans are meters along the front and toward the back from the middle of the outline, and heights are above the sea until the end.
const FROM = [54.970196, -1.607014], TURN = 15.5, GROUND = 24, FOOT = 20;
const { PI, cos, sin } = Math, k = stonework(), { s } = k, xyz = ([x, y], h) => [x, h, -y], box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
const arch = (f, u, w, a, b, o = {}) => k.norman(f, u, w, a, b, { fill: GLASS, mould: 0.2, deep: 0.35, ...o });

// ---------- The oval body, with a low lead roof that rises to its middle ----------
const M = [1.6, 1.8], oval = (r, n = 32) => Array.from({ length: n }, (_, i) => { const a = ((i - 0.5) / n) * 2 * PI; return [M[0] + r * 12.7 * cos(a), M[1] + r * 12.2 * sin(a)]; });
for (const [i, f] of sides(oval(1)).entries()) {
  const L = f.long / 2, back = i > 20 && i < 28; if (back) { k.wall(STONE, f, -L, L, 30, 40); continue; }
  k.wall(STONE, f, -L, L, FOOT, 39.6, 0, i % 2 ? [arch(f, 0, 1.6, 33.4, 37.6), arch(f, 0, 1.6, 26.2, 28.8)] : []);
  for (const [y, o, h] of [[25.6, 0.16, 0.3], [31.6, 0.22, 0.5], [38, 0.1, 0.25]]) k.string(f, -L, L, y, o, h); k.mould(TRIM, f, -L - 0.05, L + 0.05, [[0, 38.7], [0.2, 38.9], [0.5, 39.3], [0.55, 39.7], [0, 39.8]]);
}
{ const rings = [[1, 39.8], [0.94, 40.2], [0.7, 41.7], [0.42, 43], [0.18, 43.9]].map(([r, h]) => oval(r).map((p) => xyz(p, h))); for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < 32; i++) { const n = (i + 1) % 32; s.quad(LEAD, rings[j][i], rings[j][n], rings[j + 1][n], rings[j + 1][i]); } for (let i = 0; i < 32; i++) s.tri(LEAD, xyz(M, 44.1), rings.at(-1)[i], rings.at(-1)[(i + 1) % 32]); }
// The small round chapels at both ends of the oval
for (const [u, r] of [[-10.6, 3.7], [14.2, 3.4]]) { const c = ngon([u, 0.2], r, 14); for (const [i, f] of sides(c).entries()) { const L = f.long / 2; k.wall(STONE, f, -L, L, FOOT, 36.6, 0, i % 2 ? [arch(f, 0, 0.9, 27, 29.6)] : []); for (const y of [31.6, 36]) k.string(f, -L, L, y, 0.25, 0.45); } k.lid(LEAD, c, 36.6); }

// ---------- The wings on both sides of the tower ----------
const venetian = (f, u) => [k.window(f, u, 1.3, 26.4, 29.4, { rows: 3, lights: 2, bar: "paint #e0dccf", thick: 0.07 }), ...[-1.55, 1.55].map((o) => k.window(f, u + o, 0.95, 26.4, 28.9, { rows: 3, lights: 1, bar: "paint #e0dccf", thick: 0.07 }))];
{
  const p = box(-9.8, 13.2, -23.6, -7.5); for (const [i, f] of sides(p).entries()) {
    if (i === 2) continue; const L = f.long / 2; k.wall(STONE, f, -L, L, FOOT, 31, 0, i ? venetian(f, 0) : [...venetian(f, -8.2), ...venetian(f, 8.2)]);
    for (const u of i ? [-L + 0.6, -3.4, 3.4, L - 0.6] : [-L + 0.6, -5.2, 5.2, L - 0.6]) k.block(TRIM, f, u - 0.5, u + 0.5, 25.4, 30.2, 0, 0.22); k.string(f, -L, L, 25.2, 0.2, 0.3); k.mould(TRIM, f, -L - 0.5, L + 0.5, [[0.05, 30.1], [0.2, 30.3], [0.25, 31.1], [0.6, 31.5], [0.7, 31.9], [0, 32]]); for (const u of i ? [0] : [-8.2, 8.2]) k.hoop(TRIM, f, [u, 29.4], [[1.7, 0], [1.7, 0.12], [1.45, 0.12], [1.45, 0]], 16);
  } k.lid(LEAD, p, 32);
}
// The porch: four Doric columns below a pediment
{
  const [a, b, v0, v1] = [-4.6, 6.6, -27.2, -23.6], p = box(a, b, v0, v1); for (const [i, f] of sides(p).entries()) { if (i === 2) continue; const L = f.long / 2; k.wall(TRIM, f, -L, L, 30.1, 31.8); k.mould(TRIM, f, -L - 0.4, L + 0.4, [[0, 31.3], [0.4, 31.6], [0.5, 31.9], [0, 32]]); }
  k.lid(DARK, p, 30.1, true); for (const u of [a + 0.7, a + 3.9, b - 3.9, b - 0.7]) k.turned(STONE, u, v0 + 0.8, [[0.62, FOOT], [0.6, 25.4], [0.48, 29.4], [0.72, 29.7], [0.72, 30.1]], 12);
  for (const e of [0, 1, 2]) k.solid(TRIM, sides(box(a, b, v0 - 0.35 * e, v1))[0], -5.6 - 0.35 * e, 5.6 + 0.35 * e, FOOT, 25.1 - e * 0.35, -3.6, 0);
  k.roof(LEAD, STONE, "y", v0 - 0.2, v1, (a + b) / 2, 5.9, 32, 34.2, { over: 0.1, thick: 0.3 });
}
// ---------- The tower ----------
const T = [1, -17.4], sq = (r) => box(T[0] - r, T[0] + r, T[1] - r, T[1] + r), cornice = (f, y, o = 0.6) => k.mould(TRIM, f, -f.long / 2 - o, f.long / 2 + o, [[0, y - 0.9], [o * 0.3, y - 0.7], [o * 0.8, y - 0.35], [o, y], [0, y + 0.05]]);
for (const f of sides(sq(5.6))) {
  const L = f.long / 2; k.wall(STONE, f, -L, L, 31, 52.4, 0, [arch(f, 0, 3.2, 33.2, 36.4), k.norman(f, 0, 3.6, 45.8, 49, { fill: "louvre #4a4640", mould: 0.3, deep: 0.5, bar: false })]);
  for (const [y, o, h] of [[37.4, 0.25, 0.4], [44.6, 0.2, 0.35], [50.4, 0.12, 0.3]]) k.string(f, -L, L, y, o, h); for (const u of [-L + 0.8, L - 0.8]) k.block(STONE, f, u - 0.8, u + 0.8, 38, 50.3, 0, 0.16); cornice(f, 52.6, 0.75);
  // The low gable halfway up
  for (const e of [-1, 1]) k.bar(TRIM, f.at(e * L, 38.1, 0.2), f.at(0, 40.3, 0.2), 0.55, 0.45);
}
k.lid(LEAD, sq(5.6), 52.6); for (const [x, y] of sq(4.9)) k.turned(TRIM, x, y, [[0.45, 52.6], [0.45, 53.6], [0.2, 53.8], [0.5, 54.5], [0.42, 55], [0.1, 55.4], [0.02, 55.9]], 8);
for (const f of sides(sq(4.1))) { const L = f.long / 2; k.wall(STONE, f, -L, L, 52.6, 57.2); cornice(f, 57.4, 0.4); k.hoop("lamp #ece8d8", f, [0, 55.1], [[1.35, 0.12], [0.02, 0.12]], 24); k.hoop(BLACK, f, [0, 55.1], [[1.5, 0.05], [1.5, 0.2], [1.33, 0.2]], 24); k.bar(BLACK, f.at(0, 55.1, 0.17), f.at(0.45, 55.5, 0.17), 0.11, 0.05); k.bar(BLACK, f.at(0, 55.1, 0.17), f.at(-0.3, 56.1, 0.17), 0.08, 0.05); }
k.lid(LEAD, sq(4.1), 57.4);
// The open stage with pairs of columns at the corners, then the lantern and the spire
for (const f of sides(sq(2.7))) { const L = f.long / 2; k.wall(STONE, f, -L, L, 57.4, 64.6, 0, [k.norman(f, 0, 2.5, 58.6, 63.4, { fill: GLASS, mould: 0.2, deep: 0.4 })]); }
for (const [dx, dy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const c = [T[0] + dx * 3.15, T[1] + dy * 3.15]; for (const [a, b] of [[0.35, -0.55], [-0.55, 0.35]]) k.turned(TRIM, c[0] + dx * a, c[1] + dy * b, [[0.42, 57.4], [0.42, 57.9], [0.33, 58], [0.28, 62.9], [0.45, 63.2], [0.45, 63.5]], 9); const p = box(c[0] - 0.95, c[0] + 0.95, c[1] - 0.95, c[1] + 0.95); for (const f of sides(p)) { k.wall(TRIM, f, -0.95, 0.95, 63.5, 65); cornice(f, 65, 0.3); } k.lid(TRIM, p, 63.5, true); k.lid(TRIM, p, 65); k.turned(TRIM, ...c, [[0.4, 65], [0.4, 65.5], [0.2, 65.6], [0.4, 66.1], [0.05, 66.8]], 8); }
for (const f of sides(sq(2.7))) cornice(f, 65, 0.35); k.lid(LEAD, sq(2.7), 65);
const eight = (r) => ngon(T, r, 8); for (const f of sides(eight(2.15))) { const L = f.long / 2; k.wall(STONE, f, -L, L, 65, 70.4, 0, [k.norman(f, 0, 0.85, 66.2, 69.4, { fill: BLACK, mould: 0.1, deep: 0.3, bar: false })]); k.string(f, -L, L, 66, 0.12, 0.2); cornice(f, 70.5, 0.35); }
k.turned(STONE, ...T, [[2.4, 70.5], [1.65, 71.2], [1.5, 72], [1.62, 72.2], [1.35, 72.5], [0.2, 79.6], [0.32, 79.9], [0.05, 80.3]], 8); k.bar("gold #b08d3a", xyz(T, 80.2), xyz(T, 81.8), 0.1); k.bar("gold #b08d3a", xyz([T[0] - 0.6, T[1]], 81.1), xyz([T[0] + 0.6, T[1]], 81.1), 0.25, 0.06);

console.log("all-saints", k.count()); k.place(0, 0, TURN); k.move(0, -GROUND, 0);
await put(k.save(), process.argv[2] ?? "places/gb/newcastle-and-gateshead", { id: "all-saints-church", name: "All Saints' Church", building: "w145315452", at: FROM, notes: "Drawn in code by site/scripts/art/newcastle-all-saints.mjs. The plan and the heights up to 68 m above the sea are measured from the scan, which misses the thin spire. The spire's tip, the windows and the columns are estimated from open photos." });
