// The name stone of the Bountiful Utah Temple at the corner of the grounds, as a small model of its own, because letters are lost when the large gardens are simplified.
// Where it stands and its size come from the public domain USDA NAIP aerial photo of 2024 and the public domain USGS 3DEP laser scan of 2013. It carries the building's own name. The shape of the letters is typical, not recorded: they are drawn from Noto Serif (SIL Open Font License 1.1).
//   node site/scripts/art/bountiful-temple-name-stone.mjs OUT.glb   after bountiful-ground.mjs
import { AT, spotted } from "./bountiful.mjs";
import { text } from "./south-jordan-parts.mjs";
import { kit } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/bountiful-temple-name-stone.mjs OUT.glb");
/** Where it stands, from the middle of the temple. Its long side runs north and south. */
export const SIGN = spotted([73.6, -23.6]);
const k = kit(), g = grounds("us/bountiful", SIGN).ground, STONE = "stone #e7e4dc", TOP = "stone #f3f1ea", b = (o, u) => [[-o, -u], [o, -u], [o, u], [-o, u]], z = g(0, 0); void AT;
k.prism(TOP, b(0.62, 2.9), z - 1, z + 0.36); k.skin(STONE, [[b(0.4, 2.55), z + 0.36], [b(0.38, 2.5), z + 1.62]]); k.skin(TOP, [[b(0.46, 2.62), z + 1.62], [b(0.46, 2.62), z + 1.74], [b(0.28, 2.42), z + 1.88]]);
// Both faces have the name: one looks to the street in the east, one to the temple.
for (const s of [1, -1]) for (const [words, high, v] of [["BOUNTIFUL", 0.36, 1.1], ["UTAH TEMPLE", 0.27, 0.66]]) text(k, "paint #51483d", words, high, (u, w) => [s * 0.408, s * u, z + v + w], { gap: 0.09 });
k.save(out);
