// The four-legged structure on the aquarium's plaza in Draper, as a simple shape on purpose: four straight legs, a flat roof and a plain mast through it.
// Its footprint and heights are measured in the public domain USGS 3DEP laser scan of 2023, which misses the thin tip of the mast. The mast goes on to the published height of 165 feet.
// The curves of its roof and legs, its openings, lights, speakers, panels and joints are left out, because it was built as a stage in 2009.
//   node site/scripts/art/draper-claw.mjs OUT.glb   after draper-ground.mjs
import { AT, CLAW } from "./draper-plaza.mjs";
import { kit } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { hypot } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-claw.mjs OUT.glb");
const k = kit(), { ground } = grounds("us/draper", AT), [cx, cy] = CLAW, low = ground(cx + 20, cy - 24), Z = (h) => h + low + 0.5, WHITE = "paint #eceae4", STEEL = "metal #8b9094";
/** Where a leg meets the roof and the ground, from the middle to the east and to the north, and half its thickness there. */
const HEAD = [9.6, 12.6, 1.5], TOE = [20.4, 29.7, 0.75];
for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  const run = hypot(TOE[0] - HEAD[0], TOE[1] - HEAD[1]), u = [(sx * (TOE[0] - HEAD[0])) / run, (sy * (TOE[1] - HEAD[1])) / run], ring = ([x, y, w]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + sx * x + (u[0] * a - u[1] * b) * w, cy + sy * y + (u[1] * a + u[0] * b) * w]);
  k.skin(STEEL, [[ring(TOE), ground(cx + sx * TOE[0], cy + sy * TOE[1]) - 0.8], [ring(HEAD), Z(28.4)]], { base: true });
}
// The roof: one flat piece with its corners cut.
k.prism(WHITE, [[-11.5, -7], [-7, -14.5], [7, -14.5], [11.5, -7], [11.5, 7], [7, 14.5], [-7, 14.5], [-11.5, 7]].map(([x, y]) => [cx + x, cy + y]), Z(28.2), Z(29.6), { base: true });
// The mast, plain and square, from over people's heads to its tip.
const square = (w, h) => [[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [cx + u * w, cy + v * w]), Z(h)];
k.skin(STEEL, [square(0.35, 6.6), square(1, 14), square(1, 34), square(0.06, 49.8)], { base: true });
k.save(out, { crease: 40 });
