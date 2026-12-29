// The Johannesburg South Africa Temple as a few plain shapes: a brick hall under a steep slate roof, with three towers at each end and white spires.
// The outline is OpenStreetMap's. The height, slate and white-tipped spires are from churchofjesuschristtemples.org, the length and width from the Church News, and the brick from its almanac. The front spire is the tallest (Church News, MormonWiki). The other heights are estimated.
//   node site/scripts/art/johannesburg-temple.mjs OUT.glb
import { L, LEVEL, raise } from "./johannesburg.mjs";
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/johannesburg-temple.mjs OUT.glb");
const k = kit(), BRICK = "brick #b89a78", BASE = "ashlar #9c8b74", BAND = "paint #d9c9ae", SLATE = "slate #54575b", WHITE = "neon #e4e6e6", DOOR = "paint #4a4038";
const ring = (list) => list.map(([u, v]) => L(u, v)), rect = (u, v, w, d) => ring([[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]]);
const EAVE = 9.2, RIDGE = 15.6, END = 20.5, SIDE = 10.8;

// The hall on its stone base, with a pale band under the eaves.
const hall = ring([[-END, -SIDE], [END, -SIDE], [END, SIDE], [-END, SIDE]]);
k.prism(BASE, k.inset(hall, -0.18), -7, 0.9); k.prism(BRICK, hall, 0.9, EAVE); k.molding(BAND, hall, [[0, EAVE - 0.7], [0.22, EAVE - 0.6], [0.22, EAVE - 0.1], [0.45, EAVE]]);
// The roof, and the two gable ends.
const p = (u, v, z) => [...L(u, v), z], O = 0.45, G = END + 0.2;
k.quad(SLATE, p(-G, -SIDE - O, EAVE), p(G, -SIDE - O, EAVE), p(G, 0, RIDGE), p(-G, 0, RIDGE)); k.quad(SLATE, p(G, SIDE + O, EAVE), p(-G, SIDE + O, EAVE), p(-G, 0, RIDGE), p(G, 0, RIDGE));
k.tri(BRICK, p(END, -SIDE, EAVE), p(END, SIDE, EAVE), p(END, 0, RIDGE - 0.1)); k.tri(BRICK, p(-END, SIDE, EAVE), p(-END, -SIDE, EAVE), p(-END, 0, RIDGE - 0.1));
k.bar(SLATE, p(-G, 0, RIDGE + 0.05), p(G, 0, RIDGE + 0.05), 0.4, 0.2);

/** A square brick tower with a pale cap and a white spire. */
function tower(u, v, wide, shaft, top) {
  k.prism(BASE, rect(u, v, wide + 0.36, wide + 0.36), -7, 0.9); k.prism(BRICK, rect(u, v, wide, wide), 0.9, shaft);
  const sq = (w) => rect(u, v, w, w), a = wide;
  k.skin(BAND, [[sq(a), shaft - 0.5], [sq(a + 0.4), shaft - 0.3], [sq(a + 0.4), shaft], [sq(a * 0.8), shaft + 0.25]]);
  k.skin(WHITE, [[sq(a * 0.7), shaft + 0.2], [sq(a * 0.62), shaft + (top - shaft) * 0.12], [sq(a * 0.46), shaft + (top - shaft) * 0.17], [sq(0.06), top]]);
}
// The tallest one stands before the east front, its mate before the west end, and four at the corners.
tower(24.6, 0, 3.9, 19, 31.4); tower(-24.6, 0, 3.9, 16, 27.4);
for (const u of [-19.6, 19.6]) for (const v of [-10.3, 10.3]) tower(u, v, 3, 12.6, 22);
// The plain doors on the south side.
k.prism(BASE, rect(0, -12.4, 9, 3.4), -7, 4.2); k.prism(SLATE, rect(0, -12.4, 9.6, 4), 4.2, 4.6, { base: true }); k.prism(DOOR, rect(0, -14.13, 3, 0.12), 0, 2.9, { base: true });
raise(k, LEVEL); k.save(out);
