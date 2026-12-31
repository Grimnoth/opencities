// The name stone in the island before the Reno Nevada Temple: a block of pale rose granite on a base, with the temple's name on its west side. It is a model of its own, because small letters get lost in one as wide as the grounds.
// Its place and height come from the public domain USGS 3DEP laser scan of 2017, its proportions and words from the photos on Wikimedia Commons that SOURCES.md lists.
//   node site/scripts/art/reno-temple-sign.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";
import { text } from "./temple-letters.mjs";

const [out] = process.argv.slice(2), k = kit(), W = 4.7, FACE = "stone #b9aaa1", BASE = "stone #b1a299", SEAM = "stone #938379", WORDS = "metal #3d3733";
if (!out) throw new Error("Say where to save it.");
const slab = (m, w, d, low, high, x = 0, y = 0) => k.prism(m, rect(x, y, d, w), low, high, { base: low > 0 });
slab(BASE, W + 0.14, 0.62, -0.6, 0.5); slab(SEAM, W + 0.02, 0.5, 0.5, 0.53); slab(FACE, W, 0.5, 0.53, 1.5); slab("stone #c4b6ad", W + 0.03, 0.53, 1.37, 1.41);
for (const u of [-W / 6 - 0.78, 0.0, W / 6 + 0.78]) for (const [x, a, b] of [[-0.2515, 0.53, 1.5], [-0.3115, 0, 0.5]]) k.quad(SEAM, [x, u + 0.006, a], [x, u - 0.006, a], [x, u - 0.006, b], [x, u + 0.006, b]);
// Read from the west, where north is on the left. Each letter is drawn four times, a few millimeters apart, so its thin strokes stay whole when the model is packed.
const bold = (words, high, z, x, o) => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(k, WORDS, words, high, (u, v) => put(z, x)(u + a * 0.006, v + b * 0.006), o); };
const put = (z, x) => (u, v) => [x, -u, z + v];
bold("THE CHURCH OF JESUS CHRIST OF LATTER-DAY SAINTS", 0.112, 1.09, -0.266, { gap: 0.045 }); bold("RENO NEVADA TEMPLE", 0.1, 0.83, -0.266, { gap: 0.2 });
slab(SEAM, 0.4, 0.02, 0.34, 0.47, -0.315); bold("2000", 0.09, 0.36, -0.334, { gap: 0.06 });
k.save(out);
