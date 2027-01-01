// The plaza of the Loveland Living Planet Aquarium in Draper: the round walk around its lawns, the paved court in the middle, gardens, the dry pond, the pool, low walls, the fence and the parking beside it.
// Every outline follows OpenStreetMap, colors and rows the public domain USDA NAIP aerial photo of 2024, and heights the public domain USGS 3DEP laser scan of 2023.
// Typical, not recorded: which plant stands where, benches, lamps, and the parked cars.
//   node site/scripts/art/draper-aquarium-plaza.mjs OUT.glb   after draper-ground.mjs
import { AT, CLAW, outlines as O } from "./draper-plaza.mjs";
import { inside, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { cos, floor, hypot, max, min, sin, PI } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-aquarium-plaza.mjs OUT.glb");
const k = grounds("us/draper", AT), g = k.ground, WALK = "concrete #d3cec1", CURB = "stone #cbc6b9", BARK = "dull #8a6a4e", ASPHALT = "dull #5e6063", LEAF = ["planting #4c6f39", "planting #5f8140", "planting #3f6135", "planting #748a48"], GOLD = "planting #b09a45", WINE = "planting #6f3a40", STEEL = "metal #8d9296", LAWN = ["lawn #6d8a48", "lawn #759150"];
const edge = ([x, y], ring) => { let best = 1e9; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)); best = min(best, hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y)); } return best; };
const wide = (w) => (w.length > 25 ? 4.2 : w.some(([x]) => x > 10 && x < 11) && w.length < 6 ? 3.6 : w.some(([x]) => x < -48) ? 1.9 : 2.8), strips = O.walks.map((w) => { const [l, r] = k.ribbon(w, wide(w)); return [...r, ...[...l].reverse()]; }), onWalk = (x, y) => strips.some((r) => inside([x, y], r)) || O.court.some((r) => inside([x, y], r));
let n = 1; const plant = (x, y, big = 1, mix = LEAF) => { n++; k.bush(x, y, (0.5 + 0.35 * roll(n)) * big, (0.6 + 0.55 * roll(n * 3)) * big, mix[floor(roll(n * 7) * mix.length)], { sides: 7, rings: 3 }); };
/** Shrubs all over an outline, but not on the walks. */
const fill = (ring, every, big, mix, room = 0.5) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); for (let x = min(...xs); x < max(...xs); x += every) for (let y = min(...ys); y < max(...ys); y += every) { const p = [x + roll(x * 3 + y) * every * 0.7, y + roll(y * 5 + x) * every * 0.7]; if (inside(p, ring) && !onWalk(...p) && edge(p, ring) > room) plant(...p, big, mix); } };

// The lawns, then the walks over them.
for (const r of O.grass) k.area((x) => LAWN[floor((x + 300) / 2.5) % 2], r, 0.07, { cell: 2.5 });
for (const [i, w] of O.walks.entries()) { const line = w.length > 6 ? smooth(w, 2) : w, W = wide(w); if (w.every(([x, y]) => x < -60 || y > 94)) continue; k.walk(line, W, { m: WALK, h: 0.12 + (i % 5) * 0.006, joint: "stone #b3ad9f", every: 2.4 }); }
for (const r of O.court) { k.area((x, y) => { const d = hypot(x - CLAW[0], y - CLAW[1]); return floor(d / 2.6) % 2 ? "concrete #d8d3c7" : "concrete #c9c4b6"; }, r, 0.14, { cell: 1.25 }); }
for (const s of O.steps) k.stairs(s[0], s.at(-1), 3, { rail: STEEL });
// Gardens: bark, shrubs in groups, and grasses.
for (const r of O.gardens) { k.area(BARK, r, 0.09, { cell: 2.5 }); k.curb([...r, r[0]], { m: CURB, h: 0.17, thick: 0.14 }); fill(r, 1.5, 0.9, [...LEAF, GOLD, WINE]); }
// The slopes inside the round walk are planted too: east of the lawns, down to the play areas.
const WEDGES = [[[-6.5, -6.4], [2.4, 9.2], [8.2, 9.8], [8.2, -10.2], [0.4, -9]], [[12.4, -10.2], [12.4, 15.6], [16.6, 11.6], [22, 2.4], [24, -4], [26.6, -7.6], [18.5, -10]], [[-2.4, 69.4], [4.9, 45.4], [6, 49], [0.2, 69.2]], [[23.4, 42], [27.6, 46.6], [21.2, 51.4], [24.4, 71], [29, 71], [37, 66.4], [44, 56], [48.8, 46], [42.6, 43.6], [41.6, 40], [33, 39.4]], [[32, 24.8], [36.2, 24], [46, 19.4], [44.8, 8.6], [38.6, 11.6], [29.8, 20.6]]];
for (const r of WEDGES) { k.area((x, y) => (onWalk(x, y) || O.play.some((q) => inside([x, y], q)) || O.pool.some((q) => inside([x, y], q)) ? null : "dull #94785c"), r, 0.06, { cell: 1.25 }); const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); for (let x = min(...xs); x < max(...xs); x += 1.9) for (let y = min(...ys); y < max(...ys); y += 1.9) { const p = [x + roll(x + y * 3) * 1.3, y + roll(x * 7 + y) * 1.3]; if (inside(p, r) && !onWalk(...p) && edge(p, r) > 0.7 && ![...O.play, ...O.pool].some((q) => inside(p, q) || edge(p, q) < 0.8) && hypot(p[0] - CLAW[0], p[1] - CLAW[1]) > 12) plant(...p, 1.05, [...LEAF, GOLD, WINE, LEAF[0]]); } }
// Play areas in soft sand colors, the pool between rocks, and the dry pond with its gravel.
for (const [i, r] of O.play.entries()) { k.area(["dull #d2b48a", "dull #c9a97f", "dull #cfb087"][i % 3], r, 0.1, { cell: 2.5 }); k.curb([...r, r[0]], { m: CURB, h: 0.24, thick: 0.2 }); }
const rock = (x, y, r) => { const z = g(x, y), f = (q, h, s) => [Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 2 * PI + roll(x + i) * 0.5, e = q * (0.75 + 0.5 * roll(x * 3 + y + i * 5 + s)); return [x + e * cos(a), y + e * sin(a)]; }), z + h]; k.skin("stone #a39c90", [f(r, -0.2, 1), f(r * 0.95, r * 0.35, 2), f(r * 0.5, r * 0.75, 3)]); };
for (const r of O.pool) { k.area("metal #4d7f92", r, 0.12, { cell: 2.5 }); for (const [x, y] of k.spots([...r, r[0]], 1.3)) rock(x, y, 0.45 + 0.4 * roll(x + y)); }
for (const r of O.gravel) { k.area((x, y) => (roll(floor(x) * 3 + floor(y) * 7) > 0.5 ? "dull #c8b594" : "dull #c0ac8a"), r, 0.09, { cell: 1.25 }); for (const [x, y] of k.spots([...r, r[0]], 2.6)) rock(x, y, 0.35 + 0.4 * roll(x * 3 + y)); for (const [x, y] of k.spots([...r, r[0]], 1.7)) { const c = [-40.5, -15], L = hypot(x - c[0], y - c[1]); plant(x + ((x - c[0]) / L) * 1.6, y + ((y - c[1]) / L) * 1.6, 0.9, [...LEAF, GOLD]); } }
for (const w of O.walls) k.hold(w, (x, y) => g(x, y) + 0.5, { m: "concrete #bdb8ad", cap: "stone #d3cec2", thick: 0.35, deep: 0.6, every: 4 });
// A plain fence of upright bars, on its real line.
for (const f of O.fences) { for (const [x, y] of k.spots(f, 0.32)) { const z = g(x, y); k.quad(STEEL, [x - 0.015, y, z], [x + 0.015, y, z], [x + 0.015, y, z + 1.75], [x - 0.015, y, z + 1.75]); k.quad(STEEL, [x, y - 0.015, z], [x, y + 0.015, z], [x, y + 0.015, z + 1.75], [x, y - 0.015, z + 1.75]); } k.along(f, 2.4, (a, b) => { for (const h of [0.2, 1.65]) k.bar(STEEL, [...a, g(...a) + h], [...b, g(...b) + h], 0.045); }); }
// Benches and lamps along the round walk.
{ const line = smooth(O.walks.reduce((a, b) => (b.length > a.length ? b : a)), 2); for (const [i, [x, y, t]] of k.spots(line, 13, 6).entries()) { const a = (t * PI) / 180, out = [sin(a), -cos(a)]; if (i % 2) k.bench(x + out[0] * 2.7, y + out[1] * 2.7, t + 180, { wood: "paint #8a6a4c" }); else k.lamp(x + out[0] * 2.7, y + out[1] * 2.7, { tall: 4 }); } }
// The parking west of the plaza, in the rows of the photo.
const LOT = [[-73.5, 70.2], [-67.8, 70.1], [-52.8, -37.4], [-58.3, -38], [-69.2, -12.6], [-72.4, -14.6], [-147, -7.6], [-160.6, 84], [-131, 90.4], [-109.4, 76.2], [-107, 73.8], [-104.4, 73.9], [-103.6, 79], [-73.4, 76]]; k.area(ASPHALT, LOT, 0.09); k.curb([...LOT, LOT[0]], { m: CURB, h: 0.2 });
for (const [a, b] of [[[-141, 63], [-76, 58.6]], [[-140, 44.6], [-75, 39.6]], [[-137.6, 27], [-72.6, 20.6]], [[-134.6, 7.8], [-70.6, 1.8]]]) for (const s of [1, -1]) k.bays([a, b], s * 0.1, { full: 0.62, seed: a[1] + s * 3, deep: 5, step: 2.7, h: 0.11, stops: false });
for (const [x, y] of [[-128, 62], [-92, 59.8], [-128, 43.8], [-92, 41], [-124, 25.7], [-88, 22.2], [-120, 6.6], [-86, 3.4]]) k.mast(x, y, 5, { tall: 8 });
k.save(out);
