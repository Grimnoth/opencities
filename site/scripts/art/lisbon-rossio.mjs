// The black and white waves of Rossio, the "Wide Sea", in Lisbon.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/lisbon-rossio.mjs
// Drawn after openly licensed photos, listed in places/pt/lisbon/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { picture, roll, wrap } from "./ribbon.mjs";
import { fill, inset, inside } from "./square.mjs";

const place = paver("places/pt/lisbon", "lisbon-rossio.mjs"), { roads, water } = place.scene, UP = 0.24;
const ring = [[2542, 544.5], [2530, 581.5], [2531.5, 590.5], [2534, 595], [2537.5, 598.5], [2552.5, 609], [2564.5, 612.5], [2571, 611.5], [2574, 611], [2581, 604], [2589, 582], [2614, 503], [2621, 480], [2621, 472], [2617.5, 466], [2610, 462], [2599.5, 458.5], [2585, 454.5], [2575.5, 457.5], [2570.5, 462.5], [2563.5, 477]];
// The streets around it are the map's own. If the map changes, this has to be looked at again.
if (!ring.every(([x, y]) => roads.some(([, ...v]) => v.some((a, i) => i % 2 === 0 && a === x * 2 && v[i + 1] === y * 2)))) throw new Error("The streets around Rossio have moved on the map. Draw the square's outline again.");
// The column in the middle is the building that a tap on the paving opens, so the model has its name.
const square = inset(ring, 7.2), basins = water.map((w) => Array.from({ length: w.length / 2 }, (_, i) => [w[2 * i] / 2, w[2 * i + 1] / 2])).filter((P) => P.every(([x, y]) => x > 2540 && x < 2612 && y > 465 && y < 605)).map((P) => inset(P, -0.4));
// The waves run from side to side, one behind the other from the column to the theater.
const across = along([[2528, 474], [2632, 507]]), WAVE = 2.2, BAND = 0.52, SWING = 0.52, STONE = 0.075, LONG = 3 * WAVE, WIDE = 6 * BAND;

function sea(s, u) {
  // Small stones, about square, that follow the waves. Every joint is a little different.
  const shift = SWING * Math.sin((2 * Math.PI * s) / WAVE) + 0.05 * Math.sin((6 * Math.PI * s) / WAVE), v = wrap(u + shift, WIDE), row = Math.floor(v / (BAND / 7)), dark = Math.floor(v / BAND) % 2;
  const n = Math.round(LONG / STONE), x = wrap(s / (LONG / n) + 0.5 * (row % 2), n), stone = Math.floor(x), joint = Math.min(x - stone, wrap(v, BAND / 7) / (BAND / 7)) < 0.13, tone = 0.86 + 0.28 * roll(stone, row);
  return (dark ? [84, 88, 94] : [203, 197, 180]).map((c) => c * (joint ? 0.76 : tone));
}
const waves = await picture({ long: LONG, wide: WIDE, pixels: [1024, 484], color: sea });
await place.model({
  at: across.at(across.long / 2, 0), id: "rossio-paving", name: "Dom Pedro IV", building: "w663311597",
  notes: "The waves of Rossio, the Wide Sea. Their shape is from openly licensed photos. Their size is estimated from a person in one of them: 2.2 m from crest to crest, and bands 52 cm wide. The square's outline is the map's streets, moved in by the sidewalk's curb. Left out: the plain borders around the fountains and the column, and the benches.",
}, (to) => fill(to, square, basins, waves, across, { up: UP, edge: "stone #b9b3a3", plain: "stone #929289" }));
for (let u = -110; u <= 60; u += 3.6) for (const [a, b] of inside(square, basins, across, u)) if (b - a > 4) place.hold(across, a + 1.6, b - 1.6, u, 1.8, UP - 0.01);
place.finish("Paving of Rossio");
