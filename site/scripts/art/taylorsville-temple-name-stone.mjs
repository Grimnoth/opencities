// The name stone of the Taylorsville Utah Temple at the western end of its long garden, as a small model of its own, because letters are lost when large gardens are simplified. It is plain on purpose: a low panel between two square ends.
// Where it stands and its size are measured in the public domain USGS 3DEP laser scan of 2023. It carries the building's own name. The shape of the letters is typical, not recorded. They are drawn from Noto Serif (SIL Open Font License 1.1).
//   node site/scripts/art/taylorsville-temple-name-stone.mjs OUT.glb   after taylorsville-ground.mjs
import { text } from "./south-jordan-parts.mjs";
import { spotted, UNDER } from "./taylorsville.mjs";
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/taylorsville-temple-name-stone.mjs OUT.glb");
/** Its middle, from the temple's own spot. It looks west, to the street. */
export const SIGN = spotted([-100.2, -22.1]);
const k = kit(), at = (u, v) => [v, -u], z = UNDER, STONE = "ashlar #ddd2bf", CAP = "stone #e6dccb", PANEL = "stone #e0d6c4", block = (m, u, v, w, d, lo, hi) => k.prism(m, rect(...at(u, v), d, w), z + lo, z + hi, { base: lo > 0 });
block(CAP, 0, 0, 5.3, 1.3, -0.8, 0.24); block(PANEL, 0, 0, 4, 0.82, 0.24, 1.2); for (const s of [-1, 1]) block(STONE, s * 2.2, 0, 0.72, 1, 0.24, 1.22); block(CAP, 0, 0, 5.3, 1.24, 1.2, 1.36);
for (const s of [1, -1]) for (const [words, high, v] of [["TAYLORSVILLE", 0.27, 0.76], ["UTAH TEMPLE", 0.2, 0.43]]) text(k, "paint #5e564a", words, high, (u, w) => [...at(s * u, -s * 0.418), z + v + w], { gap: 0.09 });
k.save(out);
