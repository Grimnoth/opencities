// The long garden and the parking west of the Taylorsville Utah Temple: two walks beside an oval lawn with rows of slim junipers, the lots with their islands, the open ramp to the garage below, and the lawns along the street.
// Islands, beds, lawns, walks, the fence and lamps follow OpenStreetMap (ODbL), the rows of spaces and the paving the public domain USDA NAIP aerial photo of 2024. Levels, the ramp, the stairwell, walls and each juniper are measured in the public domain USGS 3DEP laser scan of 2023.
// The temple is from 2024, so what is built here is plain on purpose: straight walls and a fence of upright bars. Typical, not recorded: which spaces are taken, the cars, which plant stands where, and the flowers' colors.
//   node site/scripts/art/taylorsville-temple-parking.mjs OUT.glb   after taylorsville-ground.mjs
import { ASPHALT, CURB, HEDGE, IRON, LEAF, LINE, PANSY, PAVER, PRECAST, parts, ROSE, SAGE, STRAW, WINE } from "./taylorsville-parts.mjs";
import { box, landAt, LOTWELL, map, RAMP, UNDER } from "./taylorsville.mjs";
import { rect, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { hypot, max, min } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/taylorsville-temple-parking.mjs OUT.glb");
const k = parts(), g = (x, y) => landAt(x, y) + UNDER, Z = k.z, find = (list, n) => Object.entries(list).find(([id]) => id.endsWith(n))[1], bed = (n) => find(map.beds, n), lawn = (n) => find(map.lawns, n), all = { level: g };
const cut = (ring, hole) => { const turn = (r) => r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0); let best = [1e9, 0, 0]; ring.forEach((p, i) => hole.forEach((q, j) => { const d = hypot(p[0] - q[0], p[1] - q[1]); if (d < best[0]) best = [d, i, j]; })); const [, i, j] = best, h = turn(ring) > 0 === turn(hole) > 0 ? [...hole].reverse() : hole, at = h.indexOf(hole[j]); return [...ring.slice(0, i + 1), ...h.slice(at), ...h.slice(0, at + 1), ...ring.slice(i)]; };

// ---- Asphalt, and concrete where cars stop at the doors ----

const LOT = [[-123.4, -27], [-123.4, -16.9], [-114.6, -12.4], [-114.6, -9], [-117.6, -6.8], [-120.6, -6.8], [-124.6, -4.8], [-128, -1.8], [-129.7, 3.4], [-120.7, 3.4], [-120.7, 31], [-120.2, 31.8], [-114.4, 31.8], [-114, 33], [-107, 33], [-106.8, 31.6], [-98.7, 31.6], [-98.7, 47], [-92.4, 47], [-92.4, 53.4], [-48.4, 53.4], [-48.4, 48.1], [-43.7, 48.1], [-43.7, -88.2], [-47, -88.3], [-47, -94.7], [-128.4, -95.1], [-128.8, -88.7], [-139.8, -88.7], [-139.8, -80.7], [-133.4, -80.7], [-128.9, -77.6], [-129.2, -74.2], [-135, -74], [-135, -49.8], [-128.8, -49.8], [-127.4, -45], [-123.6, -40.6], [-118, -38], [-113.9, -33.6], [-113.9, -30], [-115.4, -28]];
k.area(ASPHALT, cut(LOT, LOTWELL.edge), 0.06, { ...all, cell: 2.5 }); k.curb([[-98.7, 47], [-92.4, 47], [-92.4, 53.4], [-48.4, 53.4], [-48.4, 48.1], [-43.7, 48.1]], { m: CURB, h: 0.22, ...all });
for (const r of [[[-57.6, 1.6], [-56, 6], [-55.4, 22.6], [-48, 24.4], [-45, 18.8], [-43.7, 17], [-43.7, -2.2], [-46.8, -5.6], [-54.6, -5.8]], [[-58.6, -45.8], [-55.6, -50], [-54.9, -63.8], [-47.6, -63.8], [-44.2, -58.4], [-43.7, -57], [-43.7, -40.9], [-46.4, -38], [-54.8, -37.2]]]) { k.pave(r, { m: ["concrete #c9c5bb", "concrete #c4c0b5"], ...all, h: 0.1, every: 3 }); }
k.pave([[-139.8, -88.6], [-133.8, -88.6], [-133.8, -80.8], [-139.8, -80.8]], { ...all, h: 0.1, every: 3 }); k.pave([[-123.4, -27], [-123.4, -16.9], [-129.4, -15.6], [-129.4, -28.2]], { ...all, h: 0.1, every: 3 });
// A gutter of concrete runs along the drive to the south.
k.area("concrete #c4c0b5", box(-128.8, -43.7, -81.5, -80.7), 0.1, all);

// ---- The long garden ----

const GARDEN = [[-106.2, -31.4], [-106.2, -12.3], [-43.7, -11.7], [-43.7, -31.4]]; k.pave(GARDEN, { ...all, h: 0.105, every: 1.8 }); k.curb([[-96, -12.2], [-106.2, -12.3], [-106.2, -31.5], [-96, -31.5]], { m: CURB, h: 0.2, ...all });
for (const r of [box(-79.8, -76.2, -12.2, -5.9), box(-79.8, -76.2, -37.7, -31.5)]) k.pave(r, { ...all, h: 0.105, every: 1.8 });
k.pave([[-79.5, -26], [-79.5, -17.6], [-76.3, -17.6], [-76.3, -26]], { m: PAVER, ...all, h: 0.12, every: 1.2, cell: 1.25 }); k.pave([[-62, -20.1], [-51.6, -20], [-51.6, -23.8], [-62, -23.7]], { ...all, h: 0.115, every: 1.8 });
// The oval lawn in two halves, with a bed of flowers in each.
const oval = (c, a, b, from, to, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [c[0] + a * Math.cos(t), c[1] + b * Math.sin(t)]; });
k.lawn([...oval([-79.6, -21.9], 15.5, 5, 90, 270)], { ...all, h: 0.14, edge: CURB, wide: 1.25, turn: 90 }); k.lawn([...oval([-76.2, -21.9], 15.4, 5, 90, -90)], { ...all, h: 0.14, edge: CURB, wide: 1.25, turn: 90 });
for (const n of ["3845", "3846"]) { const r = bed(n); k.curb([...r, r[0]], { m: CURB, h: 0.26, thick: 0.34, ...all }); k.blooms(r, { ...all, h: 0.17, colors: PANSY, seed: 5 + Number(n) % 7, high: 0.34 }); }
const TREES = [[-105, -16.4], [-100.5, -16.3], [-96.4, -16.3], [-92.8, -16], [-89.3, -16.1], [-85.5, -15.8], [-81.2, -16.1], [-74.5, -16], [-71, -16], [-67.1, -15.9], [-63.3, -15.8], [-59.1, -15.8], [-55.4, -15.9], [-105, -27.8], [-100.4, -27.9], [-96.8, -28], [-93, -28], [-89.5, -28], [-85.1, -27.9], [-81.4, -27.9], [-74.6, -27.9], [-70.5, -27.7], [-66.5, -28], [-63, -28], [-59, -27.8], [-55.5, -27.9]], clear = (x, y) => TREES.some(([a, b]) => hypot(a - x, b - y) < 0.75);
for (const [n, s] of [["3841", 1], ["3838", 2], ["3839", 3]]) k.bed(bed(n), { ...all, h: 0.13, mix: [...LEAF, ...LEAF, WINE, STRAW], every: 0.95, r: 0.42, high: 0.42, seed: s, clear: 0.4, skip: clear });
// The bed at the western end, with roses beside the name stone.
k.bed(box(-106, -103.5, -29.2, -14.6), { ...all, h: 0.13, mix: LEAF, every: 1, high: 0.3, r: 0.4, seed: 4, clear: 0.4 }); k.bed(box(-101.7, -98.6, -25.6, -18), { ...all, h: 0.128, edge: null, mix: LEAF, every: 0.85, r: 0.42, high: 0.5, seed: 6, clear: 0.3, skip: (x, y) => x > -101.4 && x < -98.9 && y > -25 && y < -18.9 });
for (const y of [-25.3, -18.4]) k.blooms(box(-101.6, -98.8, y - 0.55, y + 0.55), { ...all, h: 0.13, soil: null, colors: ROSE, high: 0.55, seed: 9 });
for (const [i, [x, y]] of TREES.entries()) k.juniper(x, y, 1.75 + 0.35 * roll(i * 3.1), 0.36);

// ---- Islands and beds in the lots ----

const DRY = [...LEAF, ...LEAF, SAGE, STRAW], ISLE = { ...all, h: 0.17, every: 1, r: 0.42, high: 0.5, clear: 0.5 };
for (const [n, s] of [["0578", 1], ["0579", 2], ["0580", 3], ["0581", 4], ["0582", 5], ["0583", 6], ["0584", 7], ["0585", 8], ["0613", 10], ["0615", 12], ["0616", 13], ["0617", 14], ["0618", 15], ["0620", 16], ["0621", 17], ["0622", 18], ["0623", 19], ["0624", 20]]) k.bed(bed(n), { ...ISLE, mix: s % 3 ? DRY : [...LEAF, SAGE, WINE], seed: 60 + s });
k.bed([[-120, 31.6], [-120, 32.8], [-117.8, 34.4], [-106.2, 34.6], [-106.2, 37.2], [-98.7, 37.4], [-98.7, 6.4], [-92.4, 6.2], [-92.3, 3], [-94, 1.2], [-104.2, 1.2], [-106.6, 3.4], [-106.6, 6.2], [-101.1, 6.2], [-101.2, 31.2], [-107, 31.2], [-107.2, 32.6], [-113.8, 32.6], [-114.2, 31.4]], { ...ISLE, mix: DRY, seed: 81 });
k.bed([[-106.7, -77.6], [-106, -76.8], [-100.9, -76.8], [-100.9, -70.7], [-98.7, -70.7], [-98.7, -77], [-92.6, -77], [-92.5, -79.6], [-94, -80.7], [-105, -80.6]], { ...ISLE, mix: DRY, seed: 82 });
// A low hedge along the edge of the beds beside the drives, where the scan has one.
k.leafy([[-134.6, -49], [-128.9, -49], [-127, -44.4], [-123, -39.8], [-117.6, -37.2], [-114.7, -33.2]], { wide: 0.9, high: 0.75, m: HEDGE, level: (x, y) => g(x, y) + 0.1 });
for (const y of [-47.2, -79]) for (const [a, b] of [[-106, -93.4], [-84.8, -71.8]]) for (const d of [-1.5, 1.5]) k.leafy([[a, y + d], [b, y + d]], { wide: 0.7, high: 0.6, m: HEDGE, level: (x, z) => g(x, z) + 0.12 });
for (const y of [2, 35.4]) for (const [a, b] of y < 9 ? [[-105.6, -93.2], [-84.4, -71.6]] : [[-84.4, -71.6]]) k.leafy([[a, y], [b, y]], { wide: 0.65, high: 0.45, m: HEDGE, level: (x, z) => g(x, z) + 0.12 });

// ---- Spaces, cars and crossings ----

const COLORS = ["#f0f1f0", "#23272b", "#9da3a7", "#5b6066", "#8c2a2c", "#2f4a68", "#c9c4b8", "#3c4a40", "#dfe2e4"], line = (a, b, w = 0.1) => k.along([a, b], 2.6, (p, q) => { const L = hypot(q[0] - p[0], q[1] - p[1]), n = [(-(q[1] - p[1]) / L) * w * 0.5, ((q[0] - p[0]) / L) * w * 0.5], P = (c, s) => [c[0] + n[0] * s, c[1] + n[1] * s, g(...c) + 0.085]; k.quad(LINE, P(p, -1), P(q, -1), P(q, 1), P(p, 1)); });
let count = 0;
/** A row of spaces: from one end to the other along its closed side, `deep` toward its open side. The lines are 2.72 m apart, as in the photo. */
function row(a, b, open, full, seed, { step = 2.72, deep = 5.5, skip = () => false } = {}) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [open[0] * deep, open[1] * deep], many = Math.round(L / step), w = L / many, turn = (Math.atan2(open[1], open[0]) * 180) / Math.PI;
  for (let i = 0; i <= many; i++) { const p = [a[0] + d[0] * w * i, a[1] + d[1] * w * i]; line(p, [p[0] + n[0], p[1] + n[1]]); if (i === many) break; const c = [p[0] + (d[0] * w) / 2, p[1] + (d[1] * w) / 2]; if (skip(...c)) continue; k.slab("concrete #c9c5bb", c[0] + open[0] * 0.5, c[1] + open[1] * 0.5, 0.16, 1.7, 0.06, 0.2, turn); if (roll(seed * 17 + i * 3.1) < full) { count++; k.car(c[0] + n[0] * 0.52, c[1] + n[1] * 0.52, turn + (roll(i * 7 + seed) < 0.7 ? 180 : 0), COLORS[Math.floor(roll(i * 2.3 + seed * 5) * COLORS.length)], roll(i * 9 + seed) < 0.45); } }
}
const E = [1, 0], WW = [-1, 0], NN = [0, 1], SS = [0, -1];
row([-92, 53.2], [-51.2, 53.2], SS, 0.3, 1); row([-98.6, 37.9], [-98.6, 46.3], E, 0.3, 2); row([-98.6, 6.6], [-98.6, 36.6], E, 0.35, 3); row([-120.4, 6.4], [-120.4, 30.6], E, 0.3, 4); row([-101.4, 6.6], [-101.4, 30.8], WW, 0.3, 5); row([-80.4, 6.6], [-80.4, 33.4], WW, 0.4, 6); row([-77.6, 6.6], [-77.6, 33.4], E, 0.45, 7); row([-57.9, 6.6], [-57.9, 33.4], WW, 0.5, 8);
row([-43.9, 26.4], [-43.9, 47.4], WW, 0.5, 9, { skip: (_, y) => y > 27.2 && y < 34.8 && Math.abs(y - 30.9) > 1.4 });
row([-95.8, -12.3], [-82.6, -12.3], NN, 0.5, 10); row([-73.4, -12.3], [-56, -12.3], NN, 0.6, 11, { skip: (x) => Math.abs(x + 59.1) < 1.5 }); row([-95.8, -31.5], [-82.6, -31.5], SS, 0.5, 12); row([-73.4, -31.5], [-56, -31.5], SS, 0.6, 13, { skip: (x) => Math.abs(x + 59.1) < 1.5 });
row([-134.8, -73.6], [-134.8, -50.2], E, 0.25, 14); row([-120.5, -76.6], [-120.5, -49.8], E, 0.3, 15); row([-101.2, -76.4], [-101.2, -49.8], WW, 0.3, 16); row([-98.6, -68.6], [-98.6, -49.8], E, 0.3, 17); row([-79.8, -76.4], [-79.8, -49.6], WW, 0.35, 18); row([-77, -76.4], [-77, -49.6], E, 0.4, 19); row([-57.8, -76.6], [-57.8, -49.6], WW, 0.45, 20);
row([-43.9, -72.4], [-43.9, -65.4], WW, 0.5, 21, { skip: (_, y) => Math.abs(y + 69.2) < 1.3 }); row([-128, -94.6], [-47.4, -94.4], NN, 0.22, 22);
const zebra = (a, b, wide = 2.6) => { const L = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1] * wide * 0.5, d[0] * wide * 0.5]; for (const s of [-1, 1]) line([a[0] + n[0] * s, a[1] + n[1] * s], [b[0] + n[0] * s, b[1] + n[1] * s], 0.14); for (let t = 0.9; t < L; t += 1.3) { const c = [a[0] + d[0] * t, a[1] + d[1] * t]; line([c[0] + n[0], c[1] + n[1]], [c[0] - n[0] - d[0] * 0.5, c[1] - n[1] - d[1] * 0.5], 0.13); } };
for (const y of [-13.5, -30.4]) zebra([-114.4, y], [-106.4, y]); for (const [a, b] of [[-5.8, -0.4], [-37.8, -43]]) zebra([-78, a], [-78, b]); zebra([-50.6, 30.9], [-44.2, 30.9], 1.6);

// ---- The ramp to the garage, with its walls, and the stairwell ----

for (const f of RAMP.floor) { const r = f.map(([x, y]) => [x, y]), [a, b, c] = f, D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), level = (x, y) => { const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D; return Z(a[2] + (b[2] - a[2]) * s + (c[2] - a[2]) * t); }; k.area((x, y) => ["concrete #b6b1a5", "concrete #b1aca0"][Math.floor((x + y + 400) / 2.5) % 2], r, 0.05, { level, cell: 2.5 }); }
const hold = (pts, top, o) => k.hold(pts, top, { m: PRECAST, cap: "concrete #bdb8ad", joint: "concrete #8f8b83", thick: 0.4, every: 3, deep: 0.5, ...o }), deep = () => Z(-5.4), slope = (y) => Z(1.42 - max(0, min(1, (y - 6) / 24)) * 0.8);
hold([[-120.45, 3.4], [-120.45, 31.6], [-119.4, 34.6], [-117.6, 36.3], [-107.1, 36.3], [-107.1, 38.6], [-98.4, 38.6]], (x, y) => (x < -120 ? slope(y) : Z(0.52)), { foot: deep }); hold([[-98.4, 38.4], [-98.4, 46]], () => Z(0.53), { foot: deep, thick: 0.6 });
hold([[-130, 3.4], [-130, 31.6], [-127.5, 39.8], [-124.2, 43.1], [-117.6, 45.7], [-98.4, 46]], (x, y) => max(g(x - 1.4, y + 0.6), g(x, y)) + 0.3, { foot: deep }); hold([[-131, 46.7], [-98.7, 46.8]], (x, y) => g(x, y + 1.4) + 0.35);
// The dark mouth of the garage, under the parking.
k.quad("dull #17181a", [-98.75, 38.7, Z(-5.1)], [-98.75, 38.7, Z(-1.7)], [-98.75, 45.6, Z(-1.7)], [-98.75, 45.6, Z(-5.1)]); k.box(PRECAST, -99, 42.2, 0.5, 7, Z(-1.7), Z(-0.9)); k.bars([[-120.45, 32], [-119.4, 34.6], [-117.6, 36.3], [-107.1, 36.3], [-107.1, 38.6], [-98.4, 38.6], [-98.4, 46]], { level: () => Z(0.5), high: 1.05, from: 0.04 }); k.bars([[-120.45, 5], [-120.45, 32]], { level: (_, y) => slope(y), high: 1, from: 0.04 });
k.bed([[-130.6, 32.4], [-128, 40], [-124.6, 43.6], [-118.4, 46.2], [-130.7, 46.3]], { ...all, edge: null, mix: DRY, every: 1.3, seed: 90, clear: 0.6 });
{ const [a, b, c, d] = [-98.4, -94.1, -75.5, -69.8], top = () => Z(0.45); hold([[a, d], [a, c]], top, { foot: deep, thick: 0.35 }); hold([[a, c], [b, c]], top, { foot: deep, thick: 0.35 }); hold([[b, c], [b, d]], top, { foot: deep, thick: 0.35 }); hold([[a, d], [-96.1, d]], top, { foot: deep, thick: 0.35 }); hold([[-96.15, -74], [-96.15, -69.9]], () => Z(-1.2), { foot: deep, thick: 0.2 }); const s = { m: "concrete #cfcabf", rail: IRON }; k.stairs([-95.2, -69.9], [-95.2, -74], 1.7, { ...s, from: Z(-0.5), to: Z(-2.75) }); k.stairs([-97.2, -74], [-97.2, -70], 1.9, { ...s, from: Z(-2.75), to: Z(-4.6) }); k.area("concrete #cfcabf", box(-98.2, -94.3, -75.3, -74), 0.03, { level: () => Z(-2.75) }); k.pave([[-101.2, -70.4], [-92.4, -70.4], [-92.4, -68], [-101.2, -68]], { ...all, h: 0.17 }); }

// ---- Beds and lawns along the street, and the plain fence ----

for (const [n, s] of [["0591", 1], ["0592", 2], ["0594", 3], ["0605", 5], ["0611", 6]]) k.bed(bed(n), { ...all, h: 0.12, mix: DRY, every: n === "0592" ? 1.8 : 1.5, r: 0.5, high: 0.5, seed: 100 + s, clear: 0.6 });
for (const [n, s] of [["0595", 7], ["0596", 8]]) k.blooms(bed(n), { ...all, h: 0.12, colors: PANSY, seed: s });
k.bed(bed("0606"), { ...all, h: 0.12, mix: DRY, every: 1.7, seed: 110 }); k.bed([[-131.7, -97.4], [-131.9, -88.8], [-128.8, -88.8], [-128.6, -95.2], [-47, -94.9], [-47, -88.5], [-43.8, -88.5], [-43.8, -97]], { ...all, h: 0.12, mix: DRY, every: 1.3, seed: 111, clear: 0.5 });
for (const n of ["3842", "3843", "3844", "0604"]) k.lawn(lawn(n), { ...all, edge: CURB, turn: n === "3842" ? 0 : 90 });
// Walks from the street, and the sidewalks along it.
for (const l of map.sidewalks) { const p = l.filter(([x, y]) => x < -20 && x > -142.4 && y > -99 && y < 63.6); if (p.length > 1) for (let i = 0; i + 1 < p.length; i++) if (hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) > 0.3) k.pave(k.strip([p[i], p[i + 1]], 2), { ...all, h: 0.115, every: 1.8 }); }
for (const [y0, y1] of [[-15, -12], [-32, -29]]) k.pave([[-129.6, y0], [-114.4, y0], [-114.4, y1], [-129.6, y1]], { ...all, h: 0.13 }); for (const [x, y] of [[-115.4, -13.5], [-115.4, -30.5], [-105.6, -13.6], [-105.6, -30.5], [-78, -6.5], [-78, -37.1]]) { const e = Math.abs(x + 78) < 1, z = g(x, y) + (x > -110 ? 0.095 : 0.145); k.quad("dull #9a4f35", ...rect(x, y, e ? 2.4 : 0.7, e ? 0.7 : 2.4).map((p) => [...p, z])); }
const open = (x, y) => map.gates.some((r) => r.slice(1).some((b, i) => { const a = r[i], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)); return hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y) < 0.12; }));
for (const [f, r] of map.fences.entries()) if (f !== 4) { const l = f ? r : r.slice(0, 10); k.bars(l, { ...all, high: 1.75, skip: open }); }
for (const r of map.gates.slice(1)) for (const [x, y] of [r[0], r.at(-1)]) k.pier(x, y, 2.2, { ...all, wide: 0.62 });
// The gates stand open, turned in along the drive.
for (const [x, y, u, v] of [[-122.9, -17.3, 4.6, -0.5], [-122.9, -26.2, 4.6, 0.5], [-122.9, -12.3, 1.4, -0.15], [-122.9, -31.5, 1.4, 0.15], [-135.4, -81, 3.6, 0.5], [-135.2, -88.5, 3.6, -0.5]]) k.bars([[x, y], [x + u, y + v]], { ...all, from: 0.14, high: 1.7, every: 0.16, far: 9 });
k.hold([map.walls.edge[0], map.walls.edge[1], map.walls.edge[2]], (x, y) => g(x, y) + 2.3, { m: PRECAST, cap: PRECAST, joint: "concrete #8f8b83", thick: 0.3, every: 3.6, deep: 0.6 });
for (const [x, y] of map.lamps) if (x < -42) { const garden = Math.abs(y + 21.8) < 11; if (garden) k.lantern(x, y, { ...all, tall: 4.6 }); else k.mast(x, y, 0, { tall: 7, m: IRON, base: "concrete #c6c2b8" }); }
console.log(count, "cars"); k.save(out, { crease: 66 });
