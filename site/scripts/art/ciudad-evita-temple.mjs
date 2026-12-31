// The Buenos Aires Argentina Temple in Ciudad Evita as a few plain shapes: a gray hall under one pitched roof, two lower wings, a flat foyer between them, and six plain spires.
// The outlines are OpenStreetMap's. The height, the light gray granite, the sloping roofs, the six spires and the three wings around a foyer are from churchofjesuschristtemples.org. Where the spires stand follows the aerial photo of 2013 by the Instituto Geográfico Nacional. The other heights are estimated.
//   node site/scripts/art/ciudad-evita-temple.mjs OUT.glb
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/ciudad-evita-temple.mjs OUT.glb");
const k = kit(), WALL = "neon #a9abab", BAND = "paint #dcdddc", ROOF = "slate #8b8e91", FLAT = "concrete #b9bab8", GLASS = "glass #5d7f8f", DOOR = "glass #46606c", LOW = -3;

/** A six-sided hall with a point at each end under one ridge. `mid` is a spot on its middle line, `turn` the way it runs in degrees from east. `u0` and `u1` are its points, `a` and `b` where its long sides begin and end. */
function hall([x, y], turn, u0, a, b, u1, half, eave, ridge) {
  const t = (turn * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), P = (u, v, z) => [x + u * c - v * s, y + u * s + v * c, z], z = (v) => ridge - ((ridge - eave) * Math.abs(v)) / half, O = 0.35;
  const ring = [[u0, 0], [a, -half], [b, -half], [u1, 0], [b, half], [a, half]];
  ring.forEach((p, i) => { const q = ring[(i + 1) % 6]; k.quad(WALL, P(...p, LOW), P(...q, LOW), P(...q, z(q[1])), P(...p, z(p[1]))); });
  for (const v of [1, -1]) { const h = half + O, e = eave - ((ridge - eave) * O) / half, face = [P(a - O, v * h, e), P(b + O, v * h, e), P(u1 + O, 0, ridge), P(u0 - O, 0, ridge)].map(([q, r, w]) => [q, r, w + 0.12]), under = face.map(([q, r, w]) => [q, r, w - 0.34]); k.quad(ROOF, ...(v < 0 ? face : [...face].reverse())); k.quad(BAND, ...(v < 0 ? [...under].reverse() : under)); for (let i = 0; i < 3; i++) { const j = [3, 0, 1][i], n = (j + 1) % 4, side = [under[j], under[n], face[n], face[j]]; k.quad(BAND, ...(v < 0 ? side : side.reverse())); } }
  return P;
}
// The great hall, the west wing and the north wing.
const H = hall([-0.45, -0.52], -40.62, 6.2, 13.7, 48, 55.5, 12.1, 4.7, 13.6);
hall([-7, -0.6], 184.9, 1, 8.6, 29.2, 36.4, 7.6, 3.8, 7.8);
hall([-1.4, 13.4], 94.4, 0, 1.6, 20.2, 28.4, 7.45, 3.8, 7.8);
// The foyer between them, with its flat roof, and plain doors toward the court.
const FOYER = [[16.1, -2.3], [6.2, 6.3], [5.5, 15.7], [-9.3, 13.9], [-16.6, 6.2], [-15.5, -8.7], [-6.2, -7.9], [3.9, -16.6], [12, -9]];
k.prism(WALL, FOYER, LOW, 4.5, { cap: false }); k.flat(FLAT, FOYER, 4.4); k.molding(BAND, FOYER, [[0, 4.1], [0.2, 4.15], [0.2, 4.6], [-0.3, 4.6], [-0.3, 4.4]]);
{ const m = [-12.95, 10.05], d = [-0.688, 0.726], n = [-0.726, -0.688], q = (u, o) => [m[0] + n[0] * u + d[0] * o, m[1] + n[1] * u + d[1] * o]; k.prism(WALL, [q(-3, -0.2), q(-3, 2.6), q(3, 2.6), q(3, -0.2)].reverse(), 3.3, 3.8, { base: true }); for (const u of [-2.7, 2.7]) k.prism(WALL, [q(u - 0.25, 2), q(u - 0.25, 2.5), q(u + 0.25, 2.5), q(u + 0.25, 2)].reverse(), LOW, 3.3); k.prism(DOOR, [q(-1.9, 0), q(-1.9, 0.08), q(1.9, 0.08), q(1.9, 0)].reverse(), 0, 2.9); }
// Plain tall panes of glass in the two front walls, and a plain base around them.
for (const s of [1, -1]) for (const t of [0.24, 0.36, 0.48]) { const u = 55.5 - 7.5 * t, v = s * 12.1 * t, d = [-7.5 / 14.24, (s * 12.1) / 14.24], n = [12.1 / 14.24, (s * 7.5) / 14.24], c = (a, o) => H(u + d[0] * a + n[0] * o, v + d[1] * a + n[1] * o, 0).slice(0, 2), r = [c(-0.45, -0.05), c(-0.45, 0.07), c(0.45, 0.07), c(0.45, -0.05)]; k.prism(GLASS, s > 0 ? r : [...r].reverse(), 0.6, 5.2 - 2.4 * (t - 0.24), { base: true }); }

/** A plain square tower with one step and a plain spire. */
function spire([u, v], wide, first, second, top) {
  const sq = (w) => [[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, b]) => H(u + ((a - b) / 2) * Math.SQRT1_2, v + ((a + b) / 2) * Math.SQRT1_2, 0).slice(0, 2)), w1 = wide * 0.8;
  k.prism(WALL, sq(wide), LOW, first); k.prism(WALL, sq(w1), first, second); k.skin("neon #c4c8c9", [[sq(w1 * 0.74), second], [sq(0.08), top]]);
}
spire([63, 0.1], 2.6, 12.8, 22.8, 34.1);
for (const p of [[12.8, 16.1], [48, 16.1], [48, -16.1], [12.8, -16.1]]) spire(p, 2.2, 7.6, 11.4, 22);
spire([-1.4, 0.1], 2.2, 7.6, 11.4, 22);
k.save(out);
