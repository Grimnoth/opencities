// The Enid A. Haupt Conservatory at the New York Botanical Garden: the Palm Dome, ten glass houses around it in the shape of a C, and their crossings.
// Heights are measured in the public domain USGS 3DEP laser scan. The dome's 100 ft width, 90 ft height, 22 ribs and the plan come from the pages in SOURCES.md in the place. Ribs, bars and doors on the wings are estimated.
//   node site/scripts/art/bronx-conservatory.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin, hypot, atan2, round } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bronx-conservatory.mjs OUT.glb");
const k = kit(), GLASS = "glass #b9d0d3", WHITE = "paint #eef0ec", BASE = "ashlar #c9c3b6", DARK = "glass #6d8b90";
const P = [15.8, 8.9], corner = [[-17.7, 62.9], [50, -43.5]], end = [[-54.8, 40.3], [12.3, -67.7]], tip = [[-37, 11.3], [-4.8, -38.7]];

/** A long glass house with a curved roof from `a` to `b`: low stone, glass walls and a rounded roof with white ribs. */
function house(a, b, { half = 5.5, wall = 3.1, top = 7, from = 0, to = 0, closed = false } = {}) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-d[1], d[0]], at = (u, v, z) => [a[0] + d[0] * u + n[0] * v, a[1] + d[1] * u + n[1] * v, z], u0 = from, u1 = L - to;
  const roof = Array.from({ length: 11 }, (_, i) => { const t = PI - (i / 10) * PI; return [half * cos(t), wall + (top - wall) * sin(t)]; }), line = [[-half, 0.8], ...roof, [half, 0.8]];
  for (const s of [-1, 1]) { const q = [at(u0, s * half, 0), at(u1, s * half, 0), at(u1, s * half, 0.8), at(u0, s * half, 0.8)]; k.quad(BASE, ...(s < 0 ? q : [q[1], q[0], q[3], q[2]])); }
  for (let i = 0; i + 1 < line.length; i++) { const [v, z] = line[i], [w, y] = line[i + 1]; k.quad(GLASS, at(u1, v, z), at(u0, v, z), at(u0, w, y), at(u1, w, y)); }
  const ribs = round((u1 - u0) / 1.9); for (let r = 0; r <= ribs; r++) { const u = u0 + ((u1 - u0) * r) / ribs; for (let i = 0; i + 1 < line.length; i++) k.bar(WHITE, at(u, ...line[i]), at(u, ...line[i + 1]), 0.14, 0.14); }
  for (const [v, z] of [[-half, wall], [half, wall], [0, top], [-half, 0.85], [half, 0.85]]) k.bar(WHITE, at(u0, v, z), at(u1, v, z), 0.22, 0.22);
  for (const [u, s] of [[u0, -1], [u1, 1]]) if (closed) for (let i = 0; i + 1 < line.length; i++) { const t = [at(u, 0, 0), at(u, line[i][0], i ? line[i][1] : 0), at(u, line[i + 1][0], i + 2 === line.length ? 0 : line[i + 1][1])]; k.tri(GLASS, ...(s > 0 ? t : [t[0], t[2], t[1]]).map((p) => p)); }
}
const way = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, along = (c, d, r) => [[c[0] - d[0] * r, c[1] - d[1] * r], [c[0] + d[0] * r, c[1] + d[1] * r]];

for (const i of [0, 1]) {
  const u = way(P, corner[i]), v = way(corner[i], end[i]);
  house(P, corner[i], { from: 15, to: 8 }); house(corner[i], end[i], { from: 8, to: 5, top: 5.8, wall: 2.7 }); house(end[i], tip[i], { from: 5, closed: true });
  // The crossing at the corner: two taller houses through each other, with lower ones around them.
  for (const d of [u, v]) { house(...along(corner[i], d, 9.6), { half: 6.4, wall: 4.6, top: 9.6, closed: true }); house(...along(corner[i], d, 5.4), { half: 4.6, wall: 9, top: 13.2, closed: true }); }
  // The pavilion at the end of the side wing.
  for (const d of [u, v]) house(...along(end[i], d, 6.6), { half: 5.4, wall: 4, top: 8, closed: true });
  k.lathe(GLASS, ...end[i], [[4.3, 6.6], [4.1, 8], [3, 9.4], [1.4, 10.1], [0, 10.3]], 16);
}

// ---- The Palm Dome ----
const R = 22, dome = [[15.3, 0.9], [15.3, 7.2], [14.6, 8.4], [13.4, 11], [12, 12.8], [10, 14.4], [8, 15.7], [6.9, 16.3]], upper = [[6.6, 19.2], [6.2, 20.4], [5.2, 21.8], [3.8, 22.9], [2, 23.7], [1.5, 23.8]];
k.lathe(BASE, ...P, [[15.6, 0], [15.6, 0.9], [15.3, 0.9]], R * 2); k.lathe(GLASS, ...P, dome, R * 2); k.lathe(WHITE, ...P, [[15.4, 6.9], [15.9, 7.1], [15.9, 7.7], [15, 7.9]], R * 2, { cap: false });
k.lathe(DARK, ...P, [[6.9, 16.3], [6.9, 18.6]], R * 2, { cap: false }); k.lathe(WHITE, ...P, [[6.9, 18.5], [7.4, 18.7], [7.4, 19.2], [6.6, 19.3]], R * 2, { cap: false }); k.lathe(GLASS, ...P, upper, R * 2);
for (let i = 0; i < R; i++) { const t = (i / R) * 2 * PI, q = ([r, z]) => [P[0] + (r + 0.05) * cos(t), P[1] + (r + 0.05) * sin(t), z]; for (const line of [dome, [[6.9, 16.3], [6.9, 18.6]], upper]) for (let j = 0; j + 1 < line.length; j++) k.bar(WHITE, q(line[j]), q(line[j + 1]), 0.26, 0.26); }
for (const [r, z] of [[13.4, 11], [12, 12.8], [10, 14.4], [5.2, 21.8]]) for (let i = 0; i < R; i++) { const q = (n) => { const t = (n / R) * 2 * PI; return [P[0] + (r + 0.04) * cos(t), P[1] + (r + 0.04) * sin(t), z]; }; k.bar(WHITE, q(i), q(i + 1), 0.12, 0.12); }
k.lathe(WHITE, ...P, [[1.5, 23.7], [1.5, 25.4], [1.8, 25.5], [1.2, 26.4], [0.3, 26.9], [0.08, 27.4]], 8);
// The entrance, on the side of the lawn between the wings.
const f = way(P, [(end[0][0] + end[1][0]) / 2, (end[0][1] + end[1][1]) / 2]), e = [P[0] + f[0] * 16.4, P[1] + f[1] * 16.4], a = (atan2(f[1], f[0]) * 180) / PI; k.box(WHITE, ...e, 3.4, 6.4, 0, 5, a); k.box(DARK, P[0] + f[0] * 18.1, P[1] + f[1] * 18.1, 0.12, 3.6, 0.1, 3.8, a);
k.save(out);
