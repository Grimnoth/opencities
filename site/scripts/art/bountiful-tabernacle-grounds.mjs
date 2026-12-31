// The block of the Bountiful Tabernacle: its lawns under old trees, the long walk to the front steps, the walks to the two side entrances, beds of shrubs along the walls, lamps and a flagpole.
// Walks and the block follow OpenStreetMap and the public domain USDA NAIP aerial photo of 2024. Lawns, beds, lamps and the pole follow a public domain photo listed in SOURCES.md.
// Typical, not recorded: which shrub stands where, and the benches.
//   node site/scripts/art/bountiful-tabernacle-grounds.mjs OUT.glb   after `npm run measure`
import { inside, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { floor, max, min } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bountiful-tabernacle-grounds.mjs OUT.glb");
// The map lays its own grass a little over the bare land, so everything here lies above that.
const k = grounds("us/bountiful", [40.888865, -111.879424], { land: (z) => z + 0.2 }), g = k.ground, bar = k.bar; k.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
const WALK = "concrete #d6cebf", JOINT = "concrete #bdb4a4", IRON = "metal #25292b", GREEN = ["planting #4a6b38", "planting #5d7d43", "planting #6f8a4d", "planting #3f5f33"], box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// Lawns, in pieces between the walks.
const TONES = ["lawn #5f8240", "lawn #658846"], lawn = (r) => k.area((x, y) => TONES[(floor((x + 300) / 5) + floor((y + 300) / 5)) % 2], r, 0.05, { cell: 5 });
for (const r of [box(-92, -26.1, 1.4, 41), box(-92, -26.1, -43.6, -1.4), box(-21.2, 5, 16.2, 41), box(-21.2, -0.9, -43.6, -16.2), box(0.9, 5, -43.6, -21), box(-21.2, -19.5, 6.9, 13.7), box(-21.2, -19.5, -13.7, -6.9), box(-19.5, 2.4, 8.8, 13.7), box(-19.5, 2.4, -13.7, -8.8)]) lawn(r);
// The broad walk along the front, the long one from the street, and those to the side entrances.
k.walk([[-23.7, 43], [-23.7, -45.4]], 4.8, { m: WALK, joint: JOINT, h: 0.12, every: 2.4 }); k.walk([[-93.6, 0], [-26.1, 0]], 2.8, { m: WALK, joint: JOINT, h: 0.12, every: 2.4 }); k.walk([[-21.3, 0], [-20.2, 0]], 12.6, { m: WALK, joint: JOINT, h: 0.115 });
for (const s of [-1, 1]) k.walk([[-21.3, s * 14.95], [0.9, s * 14.95]], 2.6, { m: WALK, joint: JOINT, h: 0.12, every: 2.4 }); k.walk([[0, -16.3], [0, -44.6]], 1.8, { m: WALK, joint: JOINT, h: 0.12, every: 1.8 });
/** A bed of loose shrubs in brown mulch. */
const bed = (r, every = 1.05, high = 0.75, seed = 1) => { k.area("dull #5d4837", r, 0.09, { cell: 5 }); k.curb([...r, r[0]], { m: "concrete #c9c1b2", h: 0.16, thick: 0.14 }); const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); let i = seed * 11; for (let x = min(...xs) + every / 2; x < max(...xs); x += every) for (let y = min(...ys) + every / 2; y < max(...ys); y += every) { i++; const p = [x + (roll(i * 1.3) - 0.5) * 0.4, y + (roll(i * 2.1) - 0.5) * 0.4]; if (inside(p, r)) k.bush(...p, 0.5 + 0.25 * roll(i * 3.7), high * (0.65 + 0.7 * roll(i * 4.9)), GREEN[floor(roll(i * 5.3) * 4)], { z: g(...p) + 0.06, sides: 8, rings: 4 }); } };
for (const s of [-1, 1]) { const b = (x0, x1, y0, y1) => (s > 0 ? box(x0, x1, y0, y1) : box(x0, x1, -y1, -y0)); bed(b(-19.4, -13.9, 7.1, 8.7), 1, 0.85, 2); bed(b(-13, 2.2, 7.95, 8.8), 0.85, 0.7, 3); bed(b(0.9, 2.3, 9.2, 12.4), 0.95, 0.8, 4); bed(b(0.9, 2.3, 17.5, 21), 0.95, 0.8, 5); bed(b(3.6, 5.1, 22, 32.6), 1, 0.7, 6); }
// Lamps along the walks, benches, and the pole on the north lawn.
for (const [x, y] of [[-27, 17], [-27, -17], [-27, 38], [-27, -38], [-46, 2.6], [-68, -2.6], [-88, 2.6]]) { const z = g(x, y); k.lathe(IRON, x, y, [[0.16, z - 0.1], [0.16, z + 0.14], [0.09, z + 0.24], [0.06, z + 0.6], [0.05, z + 3]], 9); k.lathe("lamp #ffe9c4", x, y, [[0.1, z + 3], [0.17, z + 3.12], [0.17, z + 3.42]], 6, { cap: false }); k.lathe(IRON, x, y, [[0.24, z + 3.42], [0.2, z + 3.48], [0.04, z + 3.66], [0.02, z + 3.8]], 6); }
for (const [x, y, t] of [[-27.2, 8, 90], [-27.2, -8, 90]]) k.bench(x, y, t);
{ const [x, y] = [-29, 11.5], z = g(x, y); k.lathe("concrete #cfcabf", x, y, [[0.6, z - 0.1], [0.6, z + 0.1], [0.5, z + 0.14]], 18); k.lathe("metal #cfd3d4", x, y, [[0.09, z + 0.1], [0.07, z + 6], [0.045, z + 12.2]], 10); k.lathe("metal #dfe2e2", x, y, [[0.02, z + 12.2], [0.11, z + 12.3], [0.11, z + 12.38], [0.02, z + 12.48]], 10); }
k.save(out, { crease: 50 });
