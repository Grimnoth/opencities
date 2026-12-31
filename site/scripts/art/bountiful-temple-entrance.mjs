// The porch and the curved arcades before the doors of the Bountiful Utah Temple as a simple shape on purpose: plain posts under flat roofs, at the footprint and heights of the public domain USGS 3DEP laser scan of 2013. They are from 1995, so arches, moldings and doors are left out. People can walk through.
//   node site/scripts/art/bountiful-temple-entrance.mjs OUT.glb   after bountiful-ground.mjs
import { AT } from "./bountiful.mjs";
import { park } from "./bountiful-parts.mjs";
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { cos, PI, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bountiful-temple-entrance.mjs OUT.glb");
const k = kit(), Z = park(AT).level, WALL = "neon #bebcb6", CY = 76.2, R0 = 31.3, R1 = 34.4, FROM = 0.126, STEP = 0.1085, MANY = 6, TOP = 5.5, at = (r, a, s) => [s * r * sin(a), CY - r * cos(a)];
for (const s of [-1, 1]) {
  for (let i = 0; i <= MANY; i++) for (const r of [R0 + 0.3, R1 - 0.3]) { const a = FROM + i * STEP; k.prism(WALL, rect(...at(r, a, s), 0.8, 0.6, (s * a * 180) / PI), Z(-0.6), Z(TOP - 0.9)); }
  const n = 18, line = (r) => Array.from({ length: n + 1 }, (_, i) => at(r, FROM - 0.03 + ((MANY * STEP + 0.05) * i) / n, s)), [a, b] = [line(R0), line(R1)];
  for (let i = 0; i < n; i++) { const q = s > 0 ? [b[i], b[i + 1], a[i + 1], a[i]] : [a[i], a[i + 1], b[i + 1], b[i]]; k.quad(WALL, ...q.map((p) => [...p, Z(TOP)])); k.quad(WALL, ...[...q].reverse().map((p) => [...p, Z(TOP - 0.9)])); for (const [e, f] of [[q[0], q[1]], [q[2], q[3]]]) k.quad(WALL, [...e, Z(TOP - 0.9)], [...f, Z(TOP - 0.9)], [...f, Z(TOP)], [...e, Z(TOP)]); }
  for (const i of [0, n]) { const [p, q] = (i === 0) === s > 0 ? [a[i], b[i]] : [b[i], a[i]]; k.quad(WALL, [...p, Z(TOP - 0.9)], [...q, Z(TOP - 0.9)], [...q, Z(TOP)], [...p, Z(TOP)]); }
}
// The porch in the middle: a flat roof on four posts.
k.box(WALL, 0, 44.1, 6.8, 5.8, Z(5.2), Z(7.4)); for (const x of [-2.8, 2.8]) for (const y of [46.4, 41.8]) k.box(WALL, x, y, 1.1, 1.1, Z(-0.6), Z(5.3));
for (const s of [-1, 1]) k.box("lamp #fff0d2", s * 1.4, 44.2, 0.5, 0.5, Z(5.12), Z(5.2)); void cos;
k.save(out);
