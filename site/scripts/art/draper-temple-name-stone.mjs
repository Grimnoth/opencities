// The name stone of the Draper Utah Temple at the corner where the drive begins, as a small model of its own, because letters are lost when large gardens are simplified. It is plain on purpose: a low panel between two square piers.
// Where it stands, how it is turned and its size are measured in the public domain USGS 3DEP laser scan of 2023. It carries the building's own name. The flowers and the shape of the letters are typical, not recorded. The letters are drawn from Noto Serif (SIL Open Font License 1.1).
//   node site/scripts/art/draper-temple-name-stone.mjs OUT.glb   after draper-ground.mjs
import { spotted } from "./draper.mjs";
import { text } from "./south-jordan-parts.mjs";
import { kit, rect, roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { PI, cos, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-temple-name-stone.mjs OUT.glb");
/** Its middle, from the middle of the temple, and its turn. It looks to the southwest, down the street. */
export const SIGN = spotted([-60.8, -65.5]), TURN = -33;
const k = kit(), G = grounds("us/draper", SIGN), g = G.ground, a = (TURN * PI) / 180, at = (u, v) => [u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)], z = g(0, 0), STONE = "ashlar #cdcdc8", CAP = "stone #dcdcd7", PANEL = "stone #d3d3ce", block = (m, u, v, w, d, lo, hi) => k.prism(m, rect(...at(u, v), w, d, TURN), z + lo, z + hi, { base: lo > 0 });
for (const s of [-1, 1]) { block(STONE, s * 2.75, 0, 1.15, 1.15, -1.2, 2.45); block(CAP, s * 2.75, 0, 1.3, 1.3, 2.45, 2.6); }
block(CAP, 0, 0, 4.5, 0.86, -1, 0.3); block(PANEL, 0, 0, 4.36, 0.6, 0.3, 1.5); block(CAP, 0, 0, 4.4, 0.74, 1.5, 1.64);
for (const s of [1, -1]) for (const [words, high, v] of [["DRAPER", 0.36, 0.98], ["UTAH TEMPLE", 0.27, 0.52]]) text(k, "paint #4f4c46", words, high, (u, w) => [...at(s * u, -s * 0.309), z + v + w], { gap: 0.09 });
// A bed of flowers in front, in drifts of color.
{ const colors = ["planting #c4374f", "planting #e8b832", "planting #c9507c", "planting #8a56a8", "planting #f0ece2"]; let i = 0; const inBed = (u, v) => (u / 4.6) ** 2 + ((v + 1.9) / 1.75) ** 2 < 1 && v < -0.55; for (let u = -4.6; u < 4.6; u += 0.4) for (let v = -3.8; v < -0.5; v += 0.4) { i++; const p = [u + (roll(i) - 0.5) * 0.2, v + (roll(i * 3) - 0.5) * 0.2]; if (!inBed(...p)) continue; const [x, y] = at(...p), h = 0.3 + 0.16 * roll(i * 5), f = (r, t) => [Array.from({ length: 5 }, (_, j) => [x + r * cos(j * 1.257 + i), y + r * sin(j * 1.257 + i)]), g(x, y) + 0.08 + t]; k.skin(i % 2 ? "planting #456d38" : "planting #557c3d", [f(0.16, 0), f(0.2, h * 0.6)], { cap: false }); k.skin(colors[Math.floor(roll(Math.floor(p[0] / 1.3) * 3.7 + Math.floor(p[1] / 1.1) * 7.9) * 5)], [f(0.21, h * 0.55), f(0.16, h), f(0.03, h * 1.12)]); }
  const ring = Array.from({ length: 28 }, (_, j) => { const t = (j / 28) * 2 * PI; return at(4.75 * cos(t), -1.9 + 1.95 * sin(t)); }).filter((_, j) => -1.9 + 1.95 * sin((j / 28) * 2 * PI) < -0.45); for (let j = 1; j + 1 < ring.length; j++) k.tri("dull #6a4f3c", ...[ring[0], ring[j], ring[j + 1]].map(([x, y]) => [x, y, g(x, y) + 0.09])); }
k.save(out);
