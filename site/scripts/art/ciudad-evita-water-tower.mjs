// The old water tower in the middle of Ciudad Evita: a round concrete shaft with tall narrow windows on a square foot, and a wide tank on a flared collar under a low roof.
// The spot is OpenStreetMap's. The shape follows "Plazoleta de la Salud" by Celeste Castillo on Wikimedia Commons (CC BY-SA 4.0). The width is from the aerial photo of 2013 by the Instituto Geográfico Nacional, and the height is estimated from its shadow there and from the first photo.
//   node site/scripts/art/ciudad-evita-water-tower.mjs OUT.glb
import { gon, kit, rect, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/ciudad-evita-water-tower.mjs OUT.glb");
const k = kit(), WALL = "concrete #cfc9bb", PALE = "concrete #ddd7ca", BASE = "concrete #b9b3a6", TANK = "concrete #b7a692", RIM = "concrete #a39483", ROOF = "concrete #a9826a", DARK = "glass #2f373b", FRAME = "metal #6f7274", DOOR = "metal #575b5c";
const R = 4.65, N = 48;

// The foot: a square base with a door on two sides and a ledge over it.
const foot = rect(0, 0, 10.6, 10.6, 45); k.prism(BASE, foot, -2, 3.7); k.molding(PALE, foot, [[0, 3.35], [0.22, 3.45], [0.22, 3.75], [-0.4, 3.85]]); k.flat(PALE, foot, 3.8);
for (let i = 0; i < 4; i++) { const w = k.wall(BASE, foot[i], foot[(i + 1) % 4], -2, 0.02); for (const e of [2.1, 8.5]) w.block(PALE, e - 0.45, e + 0.45, -0.3, 3.3, 0.1); if (i % 2 === 0) { w.block(FRAME, 4.4, 6.2, 0, 2.75, 0.06); w.block(DOOR, 4.5, 5.27, 0.05, 2.65, 0.1); w.block(DOOR, 5.33, 6.1, 0.05, 2.65, 0.1); for (const z of [0.7, 1.4, 2.1]) w.block(FRAME, 4.6, 6, z, z + 0.05, 0.12); } }
// The shaft, a little narrower toward the top, with a faint joint at every pour of the concrete.
k.lathe(WALL, 0, 0, [[R, 3.7], [R * 0.985, 9.5], [R * 0.965, 17.05]], N, { cap: false }); for (let z = 4.9; z < 17; z += 1.2) { const r = R * (1 - (0.035 * (z - 3.7)) / 13.4) + 0.012; k.lathe("concrete #bfb8a9", 0, 0, [[r, z], [r, z + 0.05]], N, { cap: false }); }
// Tall narrow windows in two storeys, and small ones between them.
const slit = (a, z0, z1, wide) => { const r = R + 0.01, n = [cos(a), sin(a)], t = [-n[1], n[0]], p = (u, z, o) => [n[0] * (r + o) + t[0] * u, n[1] * (r + o) + t[1] * u, z], W = wide / 2; k.quad(DARK, p(-W, z0, 0.02), p(W, z0, 0.02), p(W, z1, 0.02), p(-W, z1, 0.02)); for (const [a0, b0] of [[[-W, z0], [-W, z1]], [[W, z0], [W, z1]], [[-W, z0], [W, z0]], [[-W, z1], [W, z1]], [[0, z0], [0, z1]]]) k.bar(PALE, p(...a0, 0.05), p(...b0, 0.05), 0.12, 0.14); for (let z = z0 + 0.75; z < z1 - 0.2; z += 0.75) k.bar(FRAME, p(-W, z, 0.05), p(W, z, 0.05), 0.05, 0.06); };
for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26; slit(a, 5.2, 8.9, 0.95); slit(a, 11.2, 15.2, 0.95); slit(a + TAU / 12, 14.1, 15.3, 0.6); }
// The collar and the tank, stained by rain, with a rounded rim and a low roof with a hatch.
k.lathe(PALE, 0, 0, [[R * 0.965, 16.8], [R * 1.02, 17.05], [R * 1.02, 17.35], [R * 1.12, 17.6]], N, { cap: false }); k.lathe(RIM, 0, 0, [[R * 1.12, 17.6], [6.35, 19.55]], N, { cap: false }); k.lathe(TANK, 0, 0, [[6.35, 19.55], [6.5, 19.7], [6.5, 23.0]], N, { cap: false });
for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, h = 0.6 + 2.4 * roll(i * 3.3), w = 0.05 + 0.1 * roll(i), p = (e, z) => [6.515 * cos(a + e), 6.515 * sin(a + e), z]; k.quad(i % 3 ? "concrete #9d8c79" : "concrete #c4b5a1", p(-w / 2, 22.95 - h), p(w / 2, 22.95 - h), p(w / 2, 22.95), p(-w / 2, 22.95)); }
k.lathe(PALE, 0, 0, [[6.5, 22.95], [6.78, 23.05], [6.78, 23.3], [6.45, 23.36]], N, { cap: false }); k.lathe(ROOF, 0, 0, [[6.5, 23.3], [3.4, 23.75], [1.3, 23.95]], N, { cap: false }); k.lathe(RIM, 0, 0, [[1.3, 23.8], [1.3, 24.35], [1.45, 24.4], [1.45, 24.5], [0.1, 24.7]], 24);
// The iron ladder and the pipe on the side of the plaza.
{ const a = -0.9, n = [cos(a), sin(a)], t = [-n[1], n[0]], p = (u, z, r) => [n[0] * r + t[0] * u, n[1] * r + t[1] * u, z]; for (const u of [-0.22, 0.22]) k.bar(FRAME, p(u, 3.9, 4.85), p(u, 17.4, 4.7), 0.05); for (let z = 4.2; z < 17.3; z += 0.36) k.bar(FRAME, p(-0.22, z, 4.8), p(0.22, z, 4.8), 0.03); k.bar("metal #8a7a6b", p(0.9, -0.2, 5.05), p(0.9, 17.6, 4.72), 0.16); }
k.save(out);
