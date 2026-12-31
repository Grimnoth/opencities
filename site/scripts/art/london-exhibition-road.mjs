// The granite of Exhibition Road in London, from Thurloe Street north for 790 m: pink bands that cross each other on gray, from wall to wall.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/london-exhibition-road.mjs
// Drawn after the architects' description and openly licensed photos, listed in places/gb/london/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { between, crossings, groups, picture, ribbon, roll, wrap } from "./ribbon.mjs";

const place = paver("places/gb/london", "london-exhibition-road.mjs"), HALF = 11.8, UP = 0.24, PITCH = 12, BAND = 1.75, CUBE = 0.15;
// The map's roadway, and how far the middle between the walls lies to its left.
const road = [[-3417, -1220.5, 5.2], [-3425.5, -1149.5, 5.2], [-3433.5, -1076, 4.8], [-3438.5, -1039, 4.6], [-3449.5, -965, 4.6], [-3455, -912, 4.6], [-3462.5, -859, 4.6], [-3484.5, -680.5, 4.6], [-3495.5, -605, 3], [-3504, -438, 2.5]];
if (!road.every(([x, y]) => place.scene.roads.some(([, ...v]) => v.some((a, i) => i % 2 === 0 && a === x * 2 && v[i + 1] === y * 2)))) throw new Error("Exhibition Road has moved on the map. Draw its line again.");
const line = along(road.map(([x, y, left], i) => { const [a, b] = [road[Math.max(0, i - 1)], road[Math.min(road.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - ((b[1] - a[1]) / l) * left, y + ((b[0] - a[0]) / l) * left]; }));

function color(s, v) {
  const u = v - HALF, speck = 0.94 + 0.12 * roll(Math.floor(s * 70), Math.floor(v * 70));
  // A narrow drain, and ridged stones that people who can't see feel under their feet, along both edges of the roadway.
  const edge = Math.min(Math.abs(u - 1), Math.abs(u - 8.4)), out = Math.min(Math.abs(u - 0.55), Math.abs(u - 8.85));
  if (edge < 0.08) return [52, 52, 54];
  if (out < 0.4) return [134, 131, 126].map((c) => c * (wrap(s, 0.075) < 0.03 ? 0.72 : 1) * speck);
  const row = Math.floor(s / CUBE), x = v / CUBE + (row % 2) / 2, one = Math.floor(x), joint = Math.min(wrap(s, CUBE), (x - one) * CUBE) < 0.011;
  // Each stone is pink or gray as a whole, so the bands have the small steps of the real ones.
  const a = (row + 0.5) * CUBE, b = (one + 0.5 - (row % 2) / 2) * CUBE - HALF, near = (t) => Math.abs(wrap(t + PITCH / 2, PITCH) - PITCH / 2) / Math.SQRT2 < BAND / 2, pink = near(a + b) || near(a - b);
  return (pink ? [198, 180, 169] : [116, 116, 119]).map((c) => c * (joint ? 0.72 : 0.88 + 0.24 * roll(one, row)) * speck);
}
const look = await picture({ long: PITCH, wide: 2 * HALF, pixels: [1024, 2016], color }), wide = place.scene.roads.filter(([w]) => w >= 13), pieces = between(crossings(wide, line, HALF, 0.5), 0, line.long), models = groups(pieces.flatMap(([a, b]) => { const n = Math.ceil((b - a) / 260); return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]); }), 420);
console.log(pieces.map(([a, b]) => `${Math.round(a)} to ${Math.round(b)} m`).join(", "));
for (const [k, parts] of models.entries()) await place.model({
  at: line.at((parts[0][0] + parts.at(-1)[1]) / 2, 0), id: `exhibition-road-${k + 1}`, name: "Exhibition Road", building: "w641757059",
  notes: `Part ${k + 1} of ${models.length} of Exhibition Road's granite. The architects give the stones, 15 cm cubes of pink and gray, and the bands, 1.75 m wide and 12 m apart. That the bands cross and run at 45 degrees is judged from photos. So are the colors, and where the drains and ridged stones along the roadway lie. Left out: the masts, bollards, benches, bus stops and the round spots of asphalt at some corners.`,
}, (to) => { for (const [from, end] of parts) ribbon(to, line, look, { from, to: end, u0: -HALF, u1: HALF, up: UP, across: 8, edge: "stone #8f8c88", plain: "stone #918d89" }); });
for (const [a, b] of pieces) for (const u of [-10, -6.6, -3.3, 0, 3.3, 6.6, 10]) place.hold(line, a + 1.8, b - 1.8, u, 1.8, UP - 0.01);
place.finish("Paving of Exhibition Road");
