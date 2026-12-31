// The Freiberg Temple as a simple shape: a wide hipped roof of slate with a gable at each end, plain white walls, and an open tower of plain slabs before the doors.
// Plan, roof, eaves and tower come from the ground and surface scans and the aerial photo of Saxony's survey office (GeoSN). The tower's pointed top and the colors follow a photo by Jörg Blobelt on Wikimedia Commons (CC BY-SA 4.0), listed in SOURCES.md.
// Heights are above the ground around the temple.
//   node site/scripts/art/freiberg-temple.mjs OUT.glb
import { kit } from "./temple-kit.mjs";
import { outward } from "./south-jordan-parts.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, hypot, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/freiberg-temple.mjs OUT.glb");
const k = outward(kit()), WALL = "neon #bdbbb5", ROOF = "slate #4b525b", EDGE = "slate #646a70", GLASS = "glass #4d5f68", LOW = -3;
// `u` runs from the back through the tower to the parking lot, `v` to its left.
const TURN = (13.34 * PI) / 180, C = cos(TURN), S = sin(TURN), at = (u, v) => [u * C - v * S, u * S + v * C], P = (u, v, z) => [...at(u, v), z];
const up = (m, ...q) => { const n = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]), r = n >= 0 ? q : [...q].reverse(); for (let i = 1; i + 1 < r.length; i++) k.tri(m, r[0], r[i], r[i + 1]); };

// ---- The roof: a hip, and a gable at each end whose edge rises to a point ----
const EAVE = 3.6, TOP = 11.25, V = 15.4, [W, E] = [-21.4, 20.8], [RW, RE] = [-9.9, 7.8], EAST = { tip: 23.7, top: 7.65, v: 6.4, from: 13.4 }, WEST = { tip: -23.3, top: 9.2, v: 7.5, from: -12.9 };
const hipE = (u) => TOP - ((u - RE) / (E - RE)) * (TOP - EAVE), hipW = (u) => TOP - ((RW - u) / (RW - W)) * (TOP - EAVE);
EAST.from = RE + ((TOP - EAST.top) / (TOP - EAVE)) * (E - RE); WEST.from = RW - ((TOP - WEST.top) / (TOP - EAVE)) * (RW - W);
for (const s of [1, -1]) {
  up(ROOF, P(W, V * s, EAVE), P(E, V * s, EAVE), P(RE, 0, TOP), P(RW, 0, TOP));
  up(ROOF, P(E, V * s, EAVE), P(E, EAST.v * s, EAVE), P(EAST.from, 0, hipE(EAST.from)), P(RE, 0, TOP)); up(ROOF, P(W, V * s, EAVE), P(W, WEST.v * s, EAVE), P(WEST.from, 0, hipW(WEST.from)), P(RW, 0, TOP));
  for (const [g, u] of [[EAST, E], [WEST, W]]) up(ROOF, P(g.from, 0, g.top), P(g.tip, 0, g.top), P(u, g.v * s, EAVE));
}
// The edge under the roof, and the walls below it.
const edge = [[E, -V], [E, -EAST.v], [EAST.tip, 0, EAST.top], [E, EAST.v], [E, V], [W, V], [W, WEST.v], [WEST.tip, 0, WEST.top], [W, -WEST.v], [W, -V]].map(([u, v, z = EAVE]) => [u, v, z]), DEEP = 0.75, n = edge.length;
edge.forEach(([u, v, z], i) => { const [a, b, c] = edge[(i + 1) % n]; k.quad(EDGE, P(u, v, z - DEEP), P(a, b, c - DEEP), P(a, b, c), P(u, v, z)); });
const IN = 0.7, wall = edge.map(([u, v, z]) => [u - Math.sign(u) * IN, v - Math.sign(v) * IN * (abs(v) > 14 ? 1 : 0.4), z - DEEP - (v ? 0 : 0.3)]);
wall.forEach(([u, v, z], i) => { const [a, b, c] = wall[(i + 1) % n], [x, y, h] = edge[i], [p, q, r] = edge[(i + 1) % n]; k.quad(WALL, P(u, v, LOW), P(a, b, LOW), P(a, b, c + 0.05), P(u, v, z + 0.05)); k.quad(EDGE, P(u, v, z), P(a, b, c), P(p, q, r - DEEP), P(x, y, h - DEEP)); });

// ---- Plain glass between the walls of the tower ----
{ const w = k.wall(WALL, at(23.35, -1.2), at(23.35, 1.2), LOW, 6.2); w.block(GLASS, 0, w.long, 0.3, 5.4, 0.05, { back: -1.6 }); w.block(EDGE, 0, w.long, 5.4, 6.4, 0.1, { back: -1.6 }); }

// ---- The tower: two upright slabs across and two along ----
const slab = (u0, u1, v0, v1, z0, z1, z2 = z1) => { const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], h = [z1, z1, z2, z2]; q.forEach((a, i) => { const j = (i + 1) % 4, b = q[j]; k.quad(WALL, P(...a, z0), P(...b, z0), P(...b, h[j]), P(...a, h[i])); }); up(WALL, ...q.map((a, i) => P(...a, h[i]))); if (z0 > 0) up(WALL, ...q.map((a) => P(...a, z0))); };
for (const s of [1, -1]) {
  for (const u of [24.55, 25.75]) { const a = [1.2 * s, 2.3 * s].sort((x, y) => x - y); slab(u - 0.2, u + 0.2, a[0], a[1], LOW, s > 0 ? 15.05 : 14.6, s > 0 ? 14.6 : 15.05); }
  const v = 1.35 * s; slab(23.25, 27, v - 0.15, v + 0.15, LOW, 15.7);
}
for (const u of [24.55, 25.75]) for (const s of [1, -1]) { const A = [0, 15.55, 13.9], B = [1.2 * s, 15.05, 13.35], face = (x, f) => { const q = [P(x, A[0], A[2]), P(x, B[0], B[2]), P(x, B[0], B[1]), P(x, A[0], A[1])]; k.quad(WALL, ...(f * s > 0 ? q : q.reverse())); }; face(u + 0.2, 1); face(u - 0.2, -1); for (const j of [1, 2]) { const q = [P(u - 0.2, A[0], A[j]), P(u + 0.2, A[0], A[j]), P(u + 0.2, B[0], B[j]), P(u - 0.2, B[0], B[j])]; k.quad(WALL, ...(j === 1 === s > 0 ? q : q.reverse())); } }
// A plain rod on top.
k.lathe("metal #a9adb0", ...at(25.15, 0), [[0.12, 14.6], [0.12, 16.2], [0.05, 16.3], [0.05, 18.2], [0.01, 18.25]], 10);
k.save(out, { crease: 12 });
