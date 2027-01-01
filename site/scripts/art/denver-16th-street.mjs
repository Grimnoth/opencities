// The granite of 16th Street in Denver, from Market Street to Broadway: light squares with red hearts on charcoal, turned like diamonds.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/denver-16th-street.mjs
// Drawn after openly licensed photos of the street as it was rebuilt in 2025, listed in places/us/denver/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { between, crossings, groups, picture, ribbon, roll, wrap } from "./ribbon.mjs";

const place = paver("places/us/denver", "denver-16th-street.mjs");
// The middle between the walls on both sides, from Market Street to Broadway. The map's two bus lanes still lie where they were before the street was rebuilt.
const line = along([[39.751237, -105.000071], [39.74838, -104.996351], [39.746795, -104.994282], [39.744317, -104.991061], [39.742859, -104.989157], [39.741496, -104.987377]].map(place.flat));
const HALF = 11.9, UP = 0.24, SIDE = 1.45, DIAGONAL = SIDE * Math.SQRT2, ROW = DIAGONAL / 2, LANES = 3.7;

/** How wide the light square in each row is, by its distance from the middle. The largest, with a red heart, stand where the trees are and in the middle of the bus lanes. Toward the shops they shrink. */
const light = (row) => [1.45, 0.82, 1.45, 0.82, 0.82, 1.45, 0.82, 0.72, 0.62, 0.52, 0.44, 0.36][Math.min(11, Math.abs(row))], heart = (row) => [0, 5].includes(Math.abs(row));
function color(s, v) {
  const u = v - HALF, off = Math.abs(u), p = (s + u) / Math.SQRT2, q = (s - u) / Math.SQRT2, i = Math.round(p / SIDE), j = Math.round(q / SIDE), a = p - i * SIDE, b = q - j * SIDE, far = Math.max(Math.abs(a), Math.abs(b)), row = i - j;
  // A rougher band beside the bus lanes tells people who can't see where they start.
  if (off > LANES && off < LANES + 0.3) { const x = Math.floor(wrap(s, DIAGONAL) / (DIAGONAL / 20)), y = Math.floor((off - LANES) / 0.1), t = 0.85 + 0.3 * roll(x, y + (u > 0 ? 5 : 0)); return [150, 148, 142].map((c) => c * t); }
  const speck = 1 + 0.16 * (roll(Math.floor(wrap(s, DIAGONAL) * 90), Math.floor(v * 90)) - 0.5);
  if (far < light(row) / 2) {
    const one = light(row) / 8, x = Math.floor(a / one), y = Math.floor(b / one), joint = Math.min(wrap(a, one), wrap(b, one)) < 0.009, red = heart(row) && far < SIDE / 4, tone = 0.94 + 0.12 * roll(x + 40 + row * 9, y + 40);
    return (red ? [172, 134, 120] : [186, 183, 174]).map((c) => c * (joint ? 0.72 : tone * speck));
  }
  // Charcoal stones, twice as long as wide.
  const LONG = SIDE / 6, SHORT = SIDE / 12, y = Math.floor(q / SHORT), x = Math.floor(p / LONG + (y % 2 ? 0.5 : 0)), joint = Math.min(wrap(p + (y % 2 ? LONG / 2 : 0), LONG), wrap(q, SHORT)) < 0.008, tone = 0.86 + 0.28 * roll(wrap(x - y / 2, 6) + 3 * Math.floor(off), wrap(y, 12));
  return [112, 113, 116].map((c) => c * (joint ? 0.7 : tone * speck));
}

const look = await picture({ long: DIAGONAL, wide: 2 * HALF, pixels: [320, 3720], color }), pieces = between(crossings(place.scene.roads, line, 9, 0.3), 0, line.long), models = groups(pieces);
console.log(`${pieces.length} blocks: ${pieces.map(([a, b]) => `${Math.round(a)} to ${Math.round(b)}`).join(", ")}`);
for (const [k, blocks] of models.entries()) await place.model({
  at: line.at((blocks[0][0] + blocks.at(-1)[1]) / 2, 0), id: `16th-street-${k + 1}`, name: "16th Street", building: "w907240286",
  notes: `Part ${k + 1} of ${models.length} of 16th Street's granite, from Market Street to Broadway. The pattern is from openly licensed photos of 2025, after the street was rebuilt: light squares with red hearts, turned like diamonds on charcoal, which shrink toward the shops. Their size, 1.45 m for the largest, is estimated from people in the photos. The paving between the bus lanes' two rough bands is simplified, and the same pattern runs through every block. Left out: planters, lamps, patios and the curbs at bus stops.`,
}, (to) => { for (const [from, end] of blocks) ribbon(to, line, look, { from, to: end, u0: -HALF, u1: HALF, up: UP, across: 8, edge: "stone #a5a39c", plain: "stone #89888a" }); });
for (const [a, b] of pieces) for (const u of [-10, -6.6, -3.3, 0, 3.3, 6.6, 10]) place.hold(line, a + 1.8, b - 1.8, u, 1.8, UP - 0.01);
place.finish("Paving of 16th Street");
