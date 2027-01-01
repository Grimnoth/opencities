// The name stones of the two temples in South Jordan, with their words cut in. They are models of their own, because the letters are lost when the large gardens are simplified.
// Their sizes and words follow openly licensed photos on Wikimedia Commons, listed in places/us/south-jordan/SOURCES.md. Where Oquirrh Mountain's stands comes from the public domain aerial photo (USDA NAIP).
//   node site/scripts/art/south-jordan-name-stones.mjs OUT.glb jordan-river|oquirrh
import { readFileSync } from "node:fs";
import { site, text } from "./south-jordan-parts.mjs";

const [out, which] = process.argv.slice(2), SPOTS = { "jordan-river": [40.566167, -111.929356], oquirrh: [40.551176, -111.986774] }, { cos, PI, sin } = Math;
if (!SPOTS[which]) throw new Error("Say where to save it and which one: node site/scripts/art/south-jordan-name-stones.mjs OUT.glb jordan-river|oquirrh");
const plan = JSON.parse(readFileSync(new URL(`./${which}-temple-grounds.json`, import.meta.url), "utf8")), p = site({ place: "us/south-jordan", at: SPOTS[which], from: plan.from }), { k, ground } = p;
const CAST = "stone #d9d1c2", STONE = "stone #ddd6ca", TOP = "stone #e8e2d7";

if (which === "jordan-river") {
  // The stone stands back from the street in the middle of the fence, and faces east.
  const X = 185.6, Y = -20.4, g = ground(X, Y), P = (u, o, z) => [X + o, Y + u, g + z], slab = (u0, u1, d, z1) => k.box(CAST, X, Y + (u0 + u1) / 2, d * 2, u1 - u0, g - 0.8, g + z1);
  slab(-2.62, 2.62, 0.42, 3.05); for (const s of [-1, 1]) { slab(...[s * 2.62, s * 2.92].sort((a, b) => a - b), 0.34, 2.72); slab(...[s * 3.68, s * 4.02].sort((a, b) => a - b), 0.36, 2.82); for (let i = 0; i < 8; i++) { const [t, r] = [i / 8, (i + 1) / 8], z = (v) => 2.72 - 0.5 * (1 - (2 * v - 1.1) ** 2 / 1.21), [u, v] = [s * (2.92 + 0.76 * t), s * (2.92 + 0.76 * r)], Q = s > 0 ? [[u, z(t)], [v, z(r)]] : [[v, z(r)], [u, z(t)]]; k.quad(CAST, P(Q[0][0], 0.26, -0.8), P(Q[1][0], 0.26, -0.8), P(Q[1][0], 0.26, Q[1][1]), P(Q[0][0], 0.26, Q[0][1])); k.quad(CAST, P(Q[1][0], -0.26, -0.8), P(Q[0][0], -0.26, -0.8), P(Q[0][0], -0.26, Q[0][1]), P(Q[1][0], -0.26, Q[1][1])); k.quad("stone #e6dfd0", P(Q[0][0], 0.26, Q[0][1]), P(Q[1][0], 0.26, Q[1][1]), P(Q[1][0], -0.26, Q[1][1]), P(Q[0][0], -0.26, Q[0][1])); } }
  k.box("stone #e6dfd0", X, Y, 0.92, 5.3, g + 3.05, g + 3.09);
  for (const [words, high, z] of [["JORDAN RIVER", 0.255, 2.52], ["TEMPLE", 0.255, 2.14], ["THE CHURCH OF JESUS CHRIST", 0.165, 1.72], ["OF", 0.165, 1.44], ["LATTER-DAY SAINTS", 0.165, 1.16]]) text(k, "paint #4f4639", words, high, (u, v) => P(u, 0.428, z + v), { gap: 0.09 });
} else {
  const [x, y] = [14.9, 36.3], a = 0, g = ground(x, y), P = (u, o, z) => [x + cos(a) * o - sin(a) * u, y + sin(a) * o + cos(a) * u, g + z], turn = (a * 180) / PI; k.prism(TOP, [[-0.62, -3.2], [0.62, -3.2], [0.62, 3.2], [-0.62, 3.2]].map(([o, u]) => P(u, o, 0).slice(0, 2)), g - 0.8, g + 0.3); const b = (o, u) => [[-o, -u], [o, -u], [o, u], [-o, u]].map(([c, d]) => P(d, c, 0).slice(0, 2)); k.skin(STONE, [[b(0.42, 2.95), g + 0.3], [b(0.4, 2.85), g + 1.5]]); k.skin(TOP, [[b(0.46, 2.95), g + 1.5], [b(0.46, 2.95), g + 1.6], [b(0.3, 2.75), g + 1.72]]); void turn; for (const [t, h, z] of [["THE CHURCH OF JESUS CHRIST", 0.17, 1.2], ["OF LATTER-DAY SAINTS", 0.17, 0.93], ["OQUIRRH MOUNTAIN UTAH TEMPLE", 0.13, 0.62]]) text(k, "paint #4d463c", t, h, (u, v) => P(u, 0.436 - 0.012 * (z - 0.4) + 0.004, z + v), { gap: 0.08 });
}
p.save(out);
