// The three candelabra of Plac Konstytucji in Warsaw: a stepped stone base, a fluted sandstone column, and a crown of eight bronze lanterns round a tall spike.
// Their spots follow OpenStreetMap. The height of 22.7 m and the size of the crown follow GUGiK's 0.5 m surface model of 2025. The rest is drawn by eye from Commons photos.
//   node site/scripts/art/constitution-candelabra.mjs constitution-candelabra.glb [--light]
import { church } from "./church.mjs";

const STONE = "stone #cdb992", FOOT = "stone #bda983", BRONZE = "copper #6d9a80", DARK = "copper #4c7461", LAMP = "lamp #fff1cf";
const LIGHT = process.argv.includes("--light"), { cos, sin, PI } = Math, MID = [374.7, -2023.2];
// u runs east and d runs south, from the middle candelabrum. The ground is a little higher at the western one.
const c = church({ o: [MID[0], MID[1]], t: [1, 0], at: MID }), { s, P } = c, SPOTS = [[-30.5, 11.4, 0.6], [0, 0, 0], [31.1, -11.4, 0]].map(([x, z, y]) => [x, z, y]);
for (const [x, z, up] of SPOTS) {
  const at = (u, d) => [x + u, z + d], turned = (m, q, list, n, off = 0) => c.turned(m, q, list.map(([r, y]) => [r, y + up]), LIGHT ? Math.min(n, 8) : n, off);
  // The base: broad steps with cut corners, then a block with a hollow curve.
  turned(FOOT, at(0, 0), [[3.9, -2.5 - up], [3.9, 0.35]], 8, 0.5); turned(FOOT, at(0, 0), [[3.4, 0.35], [3.4, 0.7]], 8, 0.5); turned(STONE, at(0, 0), [[2.6, 0.7], [2.6, 2.3], [2.45, 2.5], [2.45, 2.9], [1.9, 3], [1.8, 4.1], [1.45, 4.6], [1.3, 5.1], [1.35, 5.4], [1.05, 5.6]], 8, 0.5);
  if (!LIGHT) for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 2) * PI; turned(STONE, at(2.55 * cos(a), 2.55 * sin(a)), [[0.62, 0.7], [0.62, 2.1], [0.4, 2.5], [0.12, 2.9]], 8); }
  // The column: twelve flutes, drawn as a star with shallow hollows, and a plain neck.
  const n = LIGHT ? 8 : 48, ring = (r, y) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, k = LIGHT || i % 4 < 2 ? 1 : 0.93; const [px, , pz] = P(x, z, 0); return [px + r * k * cos(a), y + up, pz - r * k * sin(a)]; });
  s.skin(STONE, [ring(1, 5.6), ring(0.97, 8), ring(0.82, 14.2)]); turned(STONE, at(0, 0), [[0.9, 14.1], [1.02, 14.4], [1.02, 14.7]], 16); turned(BRONZE, at(0, 0), [[0.85, 14.7], [1.05, 15], [0.6, 15.5], [0.45, 16.4], [0.62, 16.8], [0.5, 17.4], [0.34, 17.9], [0.42, 18.1], [0.26, 18.4], [0.21, 19], [0.05, 22.7]], 12);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 4) * PI, r = i % 2 ? 2.15 : 1.75, h = i % 2 ? 0 : 0.35, q = at(r * cos(a), r * sin(a)), arm = (k, y) => P(x + r * k * cos(a), z + r * k * sin(a), y + up);
    if (LIGHT) s.bar(BRONZE, arm(0.3, 15), arm(1, 15.6 + h), 0.2); else for (const [p, v] of [[[0.35, 14.9], [0.6, 15.05 + h * 0.3]], [[0.6, 15.05 + h * 0.3], [0.85, 15.3 + h * 0.7]], [[0.85, 15.3 + h * 0.7], [1, 15.75 + h]], [[0.4, 15.9], [0.95, 15.6 + h]]]) s.bar(BRONZE, arm(...p), arm(...v), 0.15);
    turned(BRONZE, q, [[0.03, 14 + h], [0.17, 14.7 + h], [0.1, 15.1 + h], [0.24, 15.5 + h], [0.36, 15.9 + h], [0.36, 16.02 + h]], 8); turned(LAMP, q, [[0.27, 16 + h], [0.28, 17.35 + h]], 10); turned(DARK, q, [[0.36, 17.3 + h], [0.38, 17.45 + h], [0.2, 17.75 + h], [0.07, 17.95 + h], [0.12, 18.1 + h], [0.02, 18.35 + h]], 8);
    if (!LIGHT) for (let j = 0; j < 6; j++) { const e = (j / 3) * PI, o = [q[0] + 0.3 * cos(e), q[1] + 0.3 * sin(e)]; s.bar(DARK, P(...o, 16 + h + up), P(...o, 17.35 + h + up), 0.035); }
  }
}
if (process.argv[2] === "--at") console.log(c.where); else c.save(process.argv[2] ?? "constitution-candelabra.glb");
