// The grounds of the Oquirrh Mountain Utah Temple: the oval of lawns and hedges inside its iron fence, the paved eastern terrace with planters, a pool and broad stairs, the western court, walks, the ring drive and the curved parking lots with their planted islands.
// Every lawn, garden, island, walk, drive and parking aisle has its outline from OpenStreetMap, saved in oquirrh-temple-grounds.json. The terrace, stairs, planters, fence, bollards and lanterns follow openly licensed photos on Wikimedia Commons, their heights come from the public 2013 laser scan, and the slope is the map's own.
// Which spaces are taken and which plant stands where are typical, not recorded.
//   node site/scripts/art/oquirrh-temple-grounds.mjs OUT.glb
import { readFileSync } from "node:fs";
import { gon, roll, smooth } from "./temple-kit.mjs";
import { beside, reachTo, site, walked, within } from "./south-jordan-parts.mjs";
import { greens } from "./south-jordan-greens.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, ceil, cos, floor, hypot, max, min, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/oquirrh-temple-grounds.mjs OUT.glb");
const plan = JSON.parse(readFileSync(new URL("oquirrh-temple-grounds.json", import.meta.url), "utf8"));
const p = site({ place: "us/south-jordan", at: [40.551153, -111.987571], from: plan.from }), { k, ground } = p;

const PALE = "concrete #cbc6bb", ASPHALT = "dull #5d5d5e", CURB = "concrete #c6c2b8", STONE = "stone #ddd6ca", TOP = "stone #e8e2d7", PAVER = ["concrete #97938c", "concrete #9f9b93"], JOINT = "concrete #7f7b75", MULCH = "dull #5a4538", IRON = "metal #1d1f20", WATER = "metal #47606a", FOAM = "lamp #eef5f8";
// No open photo shows which flowers grow here, so the beds have only leaves: these are the tips of fresh green, gray green and red ones.
const BLOOMS = ["dull #8c9b52", "dull #a3ab6c", "dull #7d5148", "dull #93a07c", "dull #b0a468"];
const EVER = ["dull #37543a", "dull #3f5f3d", "dull #456542"], SHRUBS = [[0.28, 0.8, 0.95, "dull #3f5f3d"], [0.2, 0.6, 0.6, "dull #6a3a3e"], [0.2, 0.7, 0.75, "dull #6d8449"], [0.16, 0.6, 0.95, "dull #a88f52"], [0.16, 0.6, 0.75, "dull #527546", BLOOMS[1]]], ISLAND = [[0.24, 0.6, 0.65, "dull #46663f"], [0.2, 0.5, 0.95, "dull #ae9455"], [0.2, 0.55, 0.5, "dull #6a3a3e"], [0.12, 0.5, 0.5, "dull #5b7d48", BLOOMS[0]]], ROSES = [[0.4, 0.45, 0.6, "dull #527546", BLOOMS[0]], [0.3, 0.45, 0.55, "dull #5b7d48", BLOOMS[2]], [0.3, 0.45, 0.5, "dull #6d8449", BLOOMS[4]]];
const near = (q, lines, d) => lines.some((l) => reachTo(q, l, false) < d);

// ---- Lots, drives and lawns ----

// Pale concrete under everything, which shows as gutters and edges where nothing else lies.
const RIM = [[-120.3, 7.2], [-129, 15.5], [-134.1, 24.1], [-135.7, 33.6], [-134.6, 40.4], [-130.3, 47.9], [-121.8, 57.1], [-107.1, 66.2], [-89.2, 72.9], [-62.7, 76.7], [-34.2, 77], [-8.7, 71.6], [8.4, 64.4], [17.6, 57.4], [24, 49.4], [27.6, 41], [28, 33], [25.4, 24.4], [19.6, 15.4], [10.2, 8], [-5.6, -0.6], [-21.8, -6.4], [-41, -9.6], [-59.1, -9.4], [-87.5, -7], [-105.7, -1.6]].reverse();
p.area("concrete #bfbab0", k.inset(RIM, -2.6), 0.03); for (const d of plan.drive) p.band("concrete #bfbab0", smooth(d, 4), 12.4, 0.034);

for (const l of plan.lots) { p.area(ASPHALT, l, 0.05); p.curb(l, { h: 0.17 }); }
for (const d of plan.drive) p.band(ASPHALT, smooth(d, 4), 7.6, 0.055); for (const d of plan.entries) p.band(ASPHALT, d, 6.4, 0.06); for (const a of plan.aisles) p.band(ASPHALT, smooth(a, 5), 6.4, 0.052);
for (const l of plan.lawns) { p.lawn(l); p.curb(l, { h: 0.13, w: 0.16 }); }
for (const g of ["south", "north", "southEast", "northEast", "southWest", "northWest"]) { p.lawn(plan[g], { cell: 4 }); p.curb(plan[g], { h: 0.13, w: 0.16 }); }
p.planting(plan.grasses, { mix: [[1, 0.62, 1.25, "dull #c0a05a"]], every: 1.45 }); p.planting(plan.streetBed, { mix: ISLAND, every: 1.3 }); p.planting(plan.archBed, { mix: ROSES, every: 0.95, clear: 0.35 }); p.planting(plan.westBed, { mix: SHRUBS, every: 1.4 });

// ---- Walks ----

p.band(PALE, plan.ringWalk.slice(0, 7).concat([[17.6, 16.4]]), 2.4, 0.12);
const oval = [[-120.3, 7.2], [-122.7, 9.2], [-126.1, 12], [-129, 15.5], [-132.2, 19.8], [-134.1, 24.1], [-135.1, 27.4], [-135.5, 30.4], [-135.7, 33.6], [-135.3, 36.8], [-134.6, 40.4], [-133, 43.7], [-130.3, 47.9], [-127.9, 51.2], [-124.4, 55], [-121.8, 57.1], [-119.4, 59.1], [-113.8, 62.5], [-107.1, 66.2], [-97.1, 70.1], [-89.2, 72.9], [-78.1, 75.2], [-68.8, 76.5], [-62.7, 76.7], [-57.9, 73.8], [-56.3, 73.3], [-40.2, 72.8], [-36.9, 73.9], [-34.2, 75.8], [-27.3, 75.8], [-19, 74.2], [-8.7, 70.9], [0.3, 67.5], [8.4, 63], [15, 58], [17, 55.7], [13.1, 51.7], [10.4, 47.2], [8.7, 42.7]], back = [[9.4, 27.8], [13.8, 20.5], [18.1, 16.1], [10.2, 9.1], [2.5, 4.1], [-5.6, 0.3], [-14.3, -2.8], [-21.8, -5.3], [-27.1, -6.2], [-30.9, -6.5], [-36.2, -4.1], [-37.8, -3.8], [-54.3, -5.1], [-55.7, -5.7], [-59.1, -8.5], [-64.5, -9.2], [-75.7, -8], [-87.5, -6], [-95.9, -4.3], [-105.7, -0.8], [-114.6, 3.7], [-120.3, 7.2]];
p.walk(oval, 2.6, { every: 2.2 }); p.walk(back, 2.6, { every: 2.2 }); p.walk([[8.7, 42.7], [5.2, 42.8], [4.4, 39.5], [4.2, 35], [4.7, 30.7], [5.4, 27.7], [9.4, 27.8]], 2.6, { every: 2.2 });
for (const w of plan.walks.filter((_, i) => ![3, 6, 7].includes(i))) p.walk(w.length > 4 ? smooth(w, 3) : w, 2.3, { h: 0.125, every: 2.1 }); for (const w of plan.crossings) p.band("concrete #b9b5ab", w, 1.9, 0.095);
p.walk(plan.walks[6], 2.3); p.walk([[-89.6, 13], [-90, 22], [-90, 43.3], [-90.6, 51]], 2.6, { h: 0.122 });

// The two places to step out of a car, paved in pale squares, with stone bollards in a curve.
for (const s of [1, -1]) {
  const f = ([x, y]) => (s > 0 ? [x, y] : [x - 2, 67.8 - y]), pad = [[-61.4, -10.2], [-58.8, -7.6], [-55.2, -4.6], [-37.4, -3], [-31, -5.8], [-28.6, -7.6], [-30.6, -10.6], [-41, -11.7], [-54, -12.2]].map(f); p.area(PALE, pad, 0.115); p.curb(pad, { h: 0.13 });
  for (let x = -57; x < -31; x += 2.9) p.up("concrete #aca79c", [[x, -11], [x + 0.06, -11], [x + 0.06, -5.6], [x, -5.6]].map(f), 0.13);
  for (let i = 0; i < 11; i++) { const [x, y] = f([-57.4 + i * 2.62, -8.4 + 1.9 * sin((i / 10) * PI)]); k.post(STONE, x, y, [[0.27, 0], [0.27, 0.12], [0.2, 0.3], [0.15, 0.66], [0.17, 0.7]], 12); k.post(IRON, x, y, [[0.13, 0.7], [0.13, 0.9], [0.03, 0.96]], 10); k.post("lamp #ffe5b4", x, y, [[0.136, 0.75], [0.136, 0.82]], 10, { cap: false }); }
}
{ const [x, y] = [-58.1, -4.3], P = (u, z) => k.on(x + u, y + u * 0.06, z); p.area(PALE, [[-61, -5.6], [-55.4, -5.2], [-57.6, -2.6]], 0.118); for (let i = 0; i < 6; i++) { const u = -1.35 + i * 0.45, n = 5; for (let j = 0; j < n; j++) { const q = (t) => P(u + 0.225 - 0.225 * cos(t * PI), i % 2 ? 0.28 - 0.12 * sin(t * PI) : 0.75 + 0.12 * sin(t * PI)); p.rod("metal #2a2c2e", q(j / n), q((j + 1) / n), 0.05); } p.rod("metal #2a2c2e", P(u, 0.28), P(u, 0.75), 0.05); } p.rod("metal #2a2c2e", P(1.35, 0), P(1.35, 0.75), 0.05); p.rod("metal #2a2c2e", P(-1.35, 0), P(-1.35, 0.3), 0.05); }

// ---- The oval: a fence of black iron with evergreens along it, lawns, and shrubs beside the inner walks ----

const EAST = [[15.7, 53.4], [13.1, 48.6], [12.4, 44], [12.1, 40], [11.8, 36.6], [11.9, 32.4], [12.7, 28], [14.7, 23.6], [17.2, 18.6]], line = k.inset([...back.slice(3), ...oval.slice(1, 35)].map(([x, y]) => [x, y]).reverse(), 1.9).reverse(), fenced = [[17.2, 18.6], [15.2, 15.2], ...line, [13.4, 56.4], ...EAST], doors = [...plan.walks, ...plan.crossings], gap = (x, y) => near([x, y], [doors[8], doors[9], plan.crossings[2], plan.crossings[4]].filter((_, i) => i > 0), 1.5);
{
  // Posts with a ball on top, three rails, and thin pickets.
  const posts = walked(fenced, 2.5); for (const { at: [x, y] } of posts) if (!gap(x, y)) { k.post(IRON, x, y, [[0.075, -0.1], [0.075, 1.78], [0.11, 1.8], [0.11, 1.86], [0.05, 1.9]], 4, { cap: false }); k.post(IRON, x, y, [[0.03, 1.88], [0.085, 1.96], [0.03, 2.05]], 6); }
  for (const { at: [x, y] } of walked(fenced, 0.25)) if (!gap(x, y)) p.rod(IRON, k.on(x, y, 0.12), k.on(x, y, 1.68), 0.026);
  for (let i = 0; i + 1 < posts.length; i++) { const [a, b] = [posts[i].at, posts[i + 1].at]; if (gap(...a) || gap(...b)) continue; for (const z of [0.2, 1.4, 1.58]) p.rod(IRON, k.on(...a, z), k.on(...b, z), 0.045); }
  for (const [d, m] of [[1.15, 1.45], [-1.05, 2.1]]) for (const [i, { at: [x, y] }] of walked(beside(line, d), m).entries()) { if (near([x, y], [...doors, plan.ringWalk], 1.75)) continue; p.bush(x, y, 0.62 + 0.14 * roll(i), 0.85 + 0.3 * roll(i * 3), { m: EVER[i % 3] }); }
}
for (const [w, s] of [[plan.walks[0], 1], [plan.walks[1], 1]]) { const path = smooth(w, 3), south = w === plan.walks[1], d = south ? 1 : 1; void s; const mid = beside(path, d * 4.1).filter(([x]) => x > -87 && x < -29); p.band(MULCH, mid, 5.2, 0.112); for (const e of [-2.6, 2.6]) p.curb(beside(mid, e), { closed: false, h: 0.16, w: 0.14 }); for (const o of [-1.8, -0.6, 0.6, 1.8]) for (const [i, { at: [x, y] }] of walked(beside(mid, o), 1.75, { from: o > 0 ? 0.8 : 0.2 }).entries()) { const v = roll(x * 1.7 + y * 3.1), c = SHRUBS[floor(v * 5)]; if (v > 0.93) continue; void i; p.bush(x, y, c[1] * (0.8 + 0.4 * v), c[2] * (0.8 + 0.4 * v), { m: c[3], bloom: c[4] }); } }
for (const b of plan.wallBeds) p.planting(b, { mix: [[0.55, 0.42, 0.5, "dull #46663f"], [0.45, 0.42, 0.45, "dull #527546", BLOOMS[1]]], every: 1.05, clear: 0.35 });
// The front of the oval: a lawn along the drive, and a bed of low shrubs around the name stone.
const ENTRY = [[14.3, 54.2], [13, 50.8], [12.9, 45.4], [12.9, 27.4], [14, 24.8], [16.7, 20.8], [19.7, 19.4], [22, 21.4], [19, 26.8], [17.3, 31.4], [16.5, 36.8], [17, 42.8], [19, 46.8], [20.9, 52.4], [18.3, 55.2]], FRONT = [[22.4, 21.2], [25.3, 26], [26.9, 30.9], [27.6, 35.3], [27.1, 40.3], [25.7, 44.6], [23.8, 49.1], [21.3, 52.4], [19.4, 46.6], [17.4, 42.7], [16.9, 36.8], [17.7, 31.5], [19.4, 26.9]];
p.lawn(FRONT, { cell: 3 }); p.curb(FRONT, { h: 0.13, w: 0.16 });
for (const [r, w] of [[plan.southWest, 0], [plan.northWest, 0], [plan.westArc, 1], [ENTRY, 2]]) { const inn = k.inset(r.reduce((t, a, i) => { const b = r[(i + 1) % r.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? r : r.slice().reverse(), w ? 0.5 : 1.1); if (w) p.planting(r, { mix: w > 1 ? [[0.36, 0.5, 0.5, "dull #9aa04a"], [0.2, 0.55, 0.6, "dull #46663f"], [0.14, 0.45, 0.5, "dull #6a3a3e"], [0.14, 0.45, 0.5, "dull #527546", BLOOMS[1]], [0.16, 0.45, 0.9, "dull #b09a58"]] : SHRUBS, every: w > 1 ? 1.12 : 1.5, keep: (x, y) => !(x > 13.4 && x < 17 && y > 32.2 && y < 40.4) }); else for (const { at: [x, y] } of walked(inn, 1.25, { closed: true })) if (within([x, y], r)) p.bush(x, y, 0.45, 0.5, { m: roll(x + y) > 0.5 ? "dull #527546" : "dull #6d8449", bloom: roll(x * 3 + y) > 0.45 ? BLOOMS[floor(roll(floor(x / 6) + floor(y / 6) * 3) * 5)] : undefined }); }
// Two wide beds of mixed shrubs between the porches, the terrace and its stairs, and a small one behind each porch.
const MIXED = [[0.3, 0.75, 0.85, "dull #7f9148"], [0.24, 0.7, 0.8, "dull #5f7f45"], [0.18, 0.65, 0.95, "dull #a88f52"], [0.16, 0.7, 0.9, "dull #46663f"], [0.12, 0.6, 0.6, "dull #6a3a3e"]];
for (const b of [[[-20.6, 50.2], [-9.6, 50], [-8.8, 46.4], [-3.4, 45], [3.3, 42.4], [4, 48.1], [5.4, 50.8], [2.3, 53.4], [-3.7, 57.1], [-11.7, 59.2], [-18.4, 58.6]], [[-20.3, 20.2], [-20, 11.4], [-15, 12.8], [-4.3, 16.1], [3.4, 22], [3.4, 28.6], [-3.4, 26.4], [-8.2, 24.6], [-8.2, 20.3]]]) p.planting(b, { mix: MIXED, every: 1.45, edge: null });
for (const b of [[[-34, 53], [-27, 53], [-27, 58], [-32, 57.4]], [[-34, 15.4], [-27, 15.6], [-26, 10.6], [-32, 10.8]]]) p.planting(b, { mix: SHRUBS, every: 1.5 });
for (const [x, y, h] of [[-15, 54, 3.8], [-11.6, 52.8, 3], [-15.4, 15.4, 3.8], [-12, 16.8, 3], [-30, 55.6, 4], [-29.6, 12.8, 4], [-102, 57, 3.6], [-105, 53, 3], [-101, 10, 3.6], [-105, 13.4, 3], [17.6, 23, 2.6], [17.4, 51, 2.6]]) p.conifer(x, y, h, { m: "dull #3d5a45", r: h * 0.33 });

// ---- The western court: tree boxes, a long bed in front, and benches ----

p.area(PALE, [[-99.4, 21], [-83.4, 20.9], [-83.4, 44.8], [-99.4, 44.6]], 0.118); for (let y = 23; y < 44; y += 2.6) p.up("concrete #aca79c", [[-99.3, y], [-84, y], [-84, y + 0.05], [-99.3, y + 0.05]], 0.132); for (let x = -97; x < -84; x += 2.6) p.up("concrete #aca79c", [[x, 21], [x + 0.05, 21], [x + 0.05, 44.6], [x, 44.6]], 0.132);
/** A raised box of stone with a rim, soil and plants. */
function raised(x0, x1, y0, y1, base, high, { plants = ROSES, every = 0.85, low = -2.5 } = {}) { const r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z = base + high; k.skin(STONE, [[r, base + low], [r, z - 0.14]], { cap: false }); k.skin(TOP, [[r, z - 0.14], [k.inset(r, -0.06), z - 0.12], [k.inset(r, -0.06), z], [k.inset(r, 0.3), z], [k.inset(r, 0.3), z - 0.14]], { cap: false }); k.flat("dull #4f3d31", k.inset(r, 0.28), z - 0.1); if (plants) for (let x = x0 + 0.62; x < x1 - 0.4; x += every) for (let y = y0 + 0.62; y < y1 - 0.4; y += every) { const v = roll(x * 3.3 + y * 1.9), c = plants[floor(v * plants.length)], g = ground(x, y), q = 0.34 + 0.1 * v, a = gon(x, y, q, 6, v * 60), b = gon(x, y, q * 0.75, 6, v * 60), m = c[3] ?? EVER[1], h = c[2] * 0.62; k.skin(m, [[a, z - 0.12], [gon(x, y, q * 1.15, 6, v * 60), z + h * 0.5], [b, z + h * 0.9]], { cap: false }); void g; b.forEach((e, i) => k.tri(m, [...e, z + h * 0.9], [...b[(i + 1) % 6], z + h * 0.9], [x, y, z + h * 1.05])); if (c[4]) for (let i = 0; i < 4; i++) { const t = i * 1.6 + v * 6, [X, Y] = [x + q * 0.6 * cos(t), y + q * 0.6 * sin(t)], Z = z + h * 0.92, l = gon(X, Y, 0.12, 4, v * 80); l.forEach((e, j) => k.tri(c[4], [...e, Z], [...l[(j + 1) % 4], Z], [X, Y, Z + 0.1])); } } }
for (const [i, r] of plan.westBoxes.entries()) { const xs = r.map((q) => q[0]), ys = r.map((q) => q[1]), c = [xs, ys].map((l) => (min(...l) + max(...l)) / 2), b = [min(...xs), max(...xs), min(...ys), max(...ys)]; if (i < 2) { raised(...b, ground(...c), 0.55, { plants: ROSES }); k.lamps.push([...c, 1]); } else p.planting(r, { mix: [[0.6, 0.45, 0.55, "dull #46663f"], [0.4, 0.45, 0.5, "dull #527546", BLOOMS[4]]], every: 1, clear: 0.35 }); }
p.lawn(plan.westLawn, { cell: 3 }); p.curb(plan.westLawn, { h: 0.2, w: 0.3, m: STONE }); for (const { at: [x, y] } of walked(k.inset(plan.westLawn.slice().reverse(), -0.9).filter(Boolean), 0.8, { closed: true })) if (within([x, y], plan.westLawn)) p.bush(x, y, 0.32, 0.36, { bloom: BLOOMS[floor(roll(floor(x / 3) + floor(y / 3)) * 5)] });
// Dwarf pines at the head of the court.
for (const { at: [x, y] } of walked(beside([[-114, 37], [-113.6, 32.5], [-113.9, 27.8]], -1.2), 0.9)) p.bush(x - 2.4, y, 0.55, 0.95, { m: EVER[floor(roll(y) * 3)] });
for (const [x, y, t] of [[-98.6, 24.6, 90], [-98.6, 40.8, 90], [-94.6, 28.2, 180], [-94.6, 37.7, 0]]) p.seat(x, y, t, { long: 1.9 });
for (const [x, y] of [[-99.6, 21.8], [-99.6, 43.8], [-90.6, 21.4], [-90.6, 44.2], [-100.4, 28.4], [-100.4, 36.4], [-107, 28.7], [-107, 36.2]]) p.bollard(x, y);

// ---- The eastern terrace: dark pavers, planters, the pool, and stairs down to the garden walk ----

const Z = 0.22, Z1 = -0.62;
{
  const floorOf = (x0, x1, y0, y1, z, size = 1.45) => { k.prism(STONE, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], -3.4, z - 0.02); const nx = max(1, Math.round((x1 - x0) / size)), ny = max(1, Math.round((y1 - y0) / size)), a = (x1 - x0) / nx, b = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + i * a, y = y0 + j * b; k.quad(PAVER[roll(i * 3.7 + j * 1.9 + x0) > 0.5 ? 1 : 0], [x + 0.015, y + 0.015, z], [x + a - 0.015, y + 0.015, z], [x + a - 0.015, y + b - 0.015, z], [x + 0.015, y + b - 0.015, z]); } k.quad(JOINT, [x0, y0, z - 0.012], [x1, y0, z - 0.012], [x1, y1, z - 0.012], [x0, y1, z - 0.012]); };
  floorOf(-32, -9.4, 20.7, 49.1, Z); floorOf(-26.2, -18.9, 9.9, 20.7, Z); floorOf(-26, -18.9, 49.1, 57.8, Z); floorOf(-9.4, -8, 29.6, 33.1, Z); floorOf(-9.4, -8, 37.6, 40.8, Z);
  /** Stairs that go down toward the east, with a rail on each side. */
  const stairs = (x, y0, y1, top, foot, n, run, rails = [y0, y1]) => { const rise = (top - foot) / n; for (let i = 0; i < n; i++) k.box(i % 2 ? "stone #d5cec2" : "stone #dbd4c8", x + (i + 0.5) * run, (y0 + y1) / 2, run, y1 - y0, foot - 2, top - (i + 1) * rise + 0.001); for (const y of rails) { const a = [x - 0.2, y], b = [x + n * run + 0.2, y]; for (const [q, z] of [[a, top], [b, foot]]) p.rod(IRON, [...q, z], [...q, z + 0.92], 0.06); for (const h of [0.92, 0.5]) p.rod(IRON, [...a, top + h], [...b, foot + h], 0.055); } };
  stairs(-8, 29.75, 33, Z, Z1, 5, 0.36, [30, 32.8]); stairs(-8, 37.7, 40.65, Z, Z1, 5, 0.36, [37.9, 40.45]); floorOf(-6.2, -1.2, 29.6, 40.9, Z1); const low = ground(4, 35) + 0.14, n = ceil((Z1 - low) / 0.15); stairs(-1.2, 29.6, 40.9, Z1, low, n, 0.42, [30, 33.7, 36.8, 40.5]); p.area(PALE, [[-1.2 + n * 0.42 - 0.1, 28.8], [5, 28.6], [5, 41.6], [-1.2 + n * 0.42 - 0.1, 41.6]], 0.121);
  // Walls beside the stairs and around the edge of the terrace.
  const wall = (x0, y0, x1, y1, base, high) => { const l = hypot(x1 - x0, y1 - y0), t = (atan2(y1 - y0, x1 - x0) * 180) / PI, c = [(x0 + x1) / 2, (y0 + y1) / 2]; k.box(STONE, ...c, l, 0.42, -4, base + high - 0.12, t); k.box(TOP, ...c, l + 0.1, 0.54, base + high - 0.12, base + high, t); };
  wall(-18.8, 49, -9.2, 49, Z, 0.55); wall(-9.2, 45.9, -9.2, 49, Z, 0.55); wall(-18.8, 20.8, -8.7, 20.8, Z, 0.55); wall(-8.7, 20.8, -8.7, 24.3, Z, 0.55); for (const y of [29.35, 41.15]) wall(-3, y, 3.4, y, Z1, 0.42);
  // Planters: two square ones with trees of their own, a long one between the stairs, and stepped ones beside them.
  const PL = { plants: ROSES, every: 0.8, low: -3 }; for (const y of [42.7, 26.5]) raised(-16.6, -11.4, y - 2.5, y + 2.5, Z, 0.62, PL);
  raised(-9.7, -3.4, 33.15, 37.55, Z, 0.68, { ...PL, plants: [[0, 0, 1.1, "dull #46663f", BLOOMS[1]], [0, 0, 0.9, "dull #6d8449"], [0, 0, 0.8, "dull #6a3a3e"]] }); raised(-3.4, -1.5, 33.5, 37.2, Z1, 0.6, PL);
  for (const s of [1, -1]) { const f = (a, b) => (s > 0 ? [a, b] : [70.7 - b, 70.7 - a]); raised(-9.9, -7, ...f(40.95, 45.8), Z, 0.68, PL); raised(-7, -3.2, ...f(40.95, 43.2), Z, 0.5, PL); raised(-3.2, -1.3, ...f(41.05, 42.9), Z1, 0.55, PL); }
  // The pool, with three low spouts over black stone.
  { const [x0, x1, y0, y1] = [-23.2, -19.4, 31.2, 36.4], r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; k.skin(TOP, [[r, Z], [r, Z + 0.5], [k.inset(r, 0.34), Z + 0.5], [k.inset(r, 0.34), Z + 0.1]], { cap: false }); k.flat(WATER, k.inset(r, 0.33), Z + 0.36); for (const [x, y, h] of [[-21.3, 33.8, 1.3], [-21.3, 32.5, 0.8], [-21.3, 35.1, 0.8]]) { k.box("stone #3d4144", x, y, 0.6, 0.6, Z, Z + 0.62); k.lathe(FOAM, x, y, [[0.16, Z + 0.6], [0.13, Z + 0.7 + h * 0.4], [0.07, Z + 0.7 + h * 0.8], [0.01, Z + 0.7 + h]], 8); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, q = (t) => [x + cos(a) * (0.1 + 0.62 * t), y + sin(a) * (0.1 + 0.62 * t), Z + 0.7 + h * (0.75 + 1.1 * t - 1.75 * t * t)]; for (let j = 0; j < 5; j++) p.rod(FOAM, q(j / 5), q((j + 1) / 5), 0.04); } } k.lamps.push([-21.3, 33.8, 1, "water"]); }
  // Small lights set in the planters' walls, benches, and stone tubs by the doors.
  for (const y of [42.7, 26.5]) for (const [dx, dy] of [[-2.63, -1.3], [-2.63, 1.3], [2.63, -1.3], [2.63, 1.3], [-1.3, -2.53], [1.3, -2.53], [-1.3, 2.53], [1.3, 2.53]]) k.box("lamp #ffdca4", -14 + dx, y + dy, abs(dx) > 2 ? 0.05 : 0.34, abs(dx) > 2 ? 0.34 : 0.05, Z + 0.18, Z + 0.3);
  for (const [x, y] of [[-28.8, 31], [-28.8, 36.8]]) { k.skin(STONE, [[gon(x, y, 0.62, 4), Z], [gon(x, y, 0.74, 4), Z + 0.7]], { cap: false }); k.skin(TOP, [[gon(x, y, 0.8, 4), Z + 0.7], [gon(x, y, 0.8, 4), Z + 0.8]]); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.14 * Math.sqrt(i), l = gon(x + q * cos(a), y + q * sin(a), 0.17, 5, i * 20); k.skin(i % 2 ? BLOOMS[i % 5] : EVER[1], [[l, Z + 0.78], [k.inset(l, 0.05), Z + 1 + 0.12 * roll(i)]]); } }
}

// ---- The parking lots: planted islands, lines and cars ----

for (const r of plan.islands) { p.planting(r, { mix: ISLAND, every: 1.7, clear: 0.4, h: 0.12 }); }
{
  const taken = [], ok = (x, y) => plan.lots.some((l) => within([x, y], l) && reachTo([x, y], l) > 2.3) && !plan.islands.some((r) => within([x, y], r) || reachTo([x, y], r) < 0.95) && !near([x, y], plan.crossings, 2.1) && !near([x, y], plan.aisles, 5.2) && !near([x, y], plan.drive, 5.6) && !taken.some(([a, b]) => hypot(a - x, b - y) < 2.5);
  for (const a of plan.aisles) for (const s of [1, -1]) for (const { at: [x, y], n } of walked(smooth(a, 4), 2.75, { from: 1.4 })) { const q = (v, u = 0) => [x + n[0] * s * v + n[1] * u, y + n[1] * s * v - n[0] * u], c = q(5.95); if (!ok(...c)) continue; taken.push(c); for (const u of [-1.37, 1.37]) p.up("paint #e4e2da", [q(3.4, u - 0.05), q(8.5, u - 0.05), q(8.5, u + 0.05), q(3.4, u + 0.05)], 0.068); if (roll(x * 1.31 + y * 2.17 + s) < 0.56) p.car(...c, atan2(n[1] * s, n[0] * s) + (roll(x + y * 3) > 0.35 ? PI : 0)); }
}

// ---- Lamps, the name stone, and seats along the walks ----

/** A tall black post with a six-sided lantern. */
function lantern(x, y, tall = 4.3) { k.post(IRON, x, y, [[0.24, 0], [0.24, 0.3], [0.17, 0.4], [0.15, 0.95], [0.1, 1.05], [0.075, tall - 0.85], [0.12, tall - 0.8], [0.12, tall - 0.72], [0.08, tall - 0.66]], 8, { cap: false }); k.post(IRON, x, y, [[0.08, tall - 0.68], [0.17, tall - 0.55], [0.18, tall - 0.5]], 6); k.post("lamp #ffe7c0", x, y, [[0.15, tall - 0.5], [0.26, tall - 0.02]], 6, { cap: false }); const g = ground(x, y); for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; p.rod(IRON, [x + 0.16 * cos(a), y + 0.16 * sin(a), g + tall - 0.5], [x + 0.27 * cos(a), y + 0.27 * sin(a), g + tall - 0.02], 0.03); } k.post(IRON, x, y, [[0.33, tall - 0.03], [0.33, tall + 0.03], [0.1, tall + 0.22], [0.05, tall + 0.26], [0.06, tall + 0.32], [0.01, tall + 0.46]], 6); k.lamps.push([x, y, tall - 0.2]); }
const posts = []; for (const [l, step] of [[oval, 21], [back, 21]]) for (const { at, n } of walked(l, step, { from: 7 })) { const q = [at[0] + n[0] * 1.75, at[1] + n[1] * 1.75]; if (near(q, [plan.ringWalk, ...doors], 1.4)) continue; posts.push(q); lantern(...q); } for (const q of [[-97.6, 19.8], [-97.6, 45.9], [-88, 47.4], [-88, 18.6], [-6.8, 42.9], [-6.8, 27.8]]) { posts.push(q); lantern(...q, 3.6); }
for (const r of plan.islands) { const c = r.reduce((t, q) => [t[0] + q[0] / r.length, t[1] + q[1] / r.length], [0, 0]); if (within(c, r)) p.lot(...c, roll(c[0]) * 180, { tall: 8.2 }); } for (const [x, y] of [[-85, -62], [-50, -80], [-28, -58], [-60, -108], [-5, -45], [-30, 118], [-62, 104], [-15, 130], [12, 100]]) if (!near([x, y], plan.aisles, 3.6)) p.lot(x, y, 45);
// Low plants at the foot of the name stone, which is a model of its own (south-jordan-name-stones.mjs).
for (let i = 0; i < 22; i++) for (const e of [1.05, 1.65]) p.bush(14.9 + e, 33 + i * 0.31, 0.26, 0.32, { m: i % 2 ? "dull #7f9148" : "dull #5f7f45" });
for (const [x, y, t] of [[-72, 58.6, 190], [-48, 58.8, 176], [-72, 9.4, 12], [-48, 9.2, -12], [6.8, 46.8, 60], [7.4, 24, 128]]) p.seat(x, y, t);

greens(k);
p.save(out);
