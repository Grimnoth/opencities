// Gaudí's hexagonal tiles on the sidewalks of the Passeig de Gràcia in Barcelona, from the Plaça de Catalunya to the Diagonal.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/barcelona-passeig-de-gracia.mjs
// The size of the tile is its maker's, and the look follows openly licensed photos. All are listed in places/es/barcelona/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { picture, ribbon, roll, wrap } from "./ribbon.mjs";

const place = paver("places/es/barcelona", "barcelona-passeig-de-gracia.mjs"), UP = 0.24, D = 0.25, SIDE = D / Math.sqrt(3), ROW = 1.5 * SIDE, LONG = 6 * D, WIDE = 6 * ROW;
// The middle of the map's roadway, below and above the circle where the Gran Via crosses.
const lower = [[0.5, 108], [-12, 122], [-51, 163], [-60, 172], [-80.5, 194], [-121.5, 238.5]], upper = [[-184, 305], [-253, 379.5], [-344.5, 478.5], [-436.5, 577.5], [-525.5, 675], [-593, 747.5], [-618, 774], [-709, 872.5], [-777, 945.5], [-801, 970]];
for (const [x, y] of [...lower, ...upper]) if (!place.scene.roads.some(([, ...v]) => v.some((a, i) => i % 2 === 0 && a === x * 2 && v[i + 1] === y * 2))) throw new Error("The Passeig de Gràcia has moved on the map. Draw its line again.");

// Three tiles meet in every corner, and complete a shell, a starfish or a sea plant there. `x` and `y` are meters from such a corner.
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, line = (d, wide) => 1 - smooth(0, wide, Math.abs(d));
const reliefs = [
  // A shell: ribs that fan out, in four rings.
  (r, a) => { const ring = r / 0.024, rib = Math.abs(Math.sin(a * 12 + Math.floor(ring) * 0.4)); return r < 0.012 ? 0.8 : r > 0.122 ? 0 : (0.35 + 0.65 * rib) * (0.35 + 0.65 * wrap(ring, 1)) * (1 - smooth(0.095, 0.122, r)); },
  // A starfish: three winding arms full of dots.
  (r, a, x, y) => { const arm = wrap(a + 0.55 * Math.sin(r * 48) + Math.PI / 3, (2 * Math.PI) / 3) - Math.PI / 3, off = Math.abs(arm) * r, wide = 0.036 * (1 - smooth(0.05, 0.135, r)) + 0.004, i = Math.floor(x / 0.011), j = Math.floor(y / 0.011), dot = Math.hypot(wrap(x + (j % 2) * 0.0055, 0.011) - 0.0055, wrap(y, 0.011) - 0.0055); return r > 0.138 ? 0 : Math.max(line(off - wide, 0.0045), off < wide && i > -99 ? 0.75 * (1 - smooth(0.002, 0.005, dot)) : 0); },
  // A sea plant: three fans of leaves, with a curl at both sides of each.
  (r, a) => { const leaf = wrap(a, (2 * Math.PI) / 3) - Math.PI / 3, fan = Math.abs(leaf) < 0.62 ? Math.abs(Math.sin(leaf * 13 * (1 - 1.8 * r))) * smooth(0.008, 0.03, r) * (1 - smooth(0.07 - 0.03 * Math.abs(leaf), 0.1 - 0.03 * Math.abs(leaf), r)) : 0, cx = r * Math.cos(Math.abs(leaf) - 0.88) - 0.088, cy = r * Math.sin(Math.abs(leaf) - 0.88), curl = Math.hypot(cx, cy); return Math.max(fan, line(curl - 0.021, 0.005), 0.7 * line(curl - 0.009, 0.004)); },
];
/** The nearest spot of a grid of triangles with sides of `D`, and its place in the grid. */
const nearest = (x, y) => { let best = [Infinity]; const j0 = Math.round(y / ROW); for (let j = j0 - 1; j <= j0 + 1; j++) { const i = Math.round(x / D - j / 2), dx = x - (i + j / 2) * D, dy = y - j * ROW, d = dx * dx + dy * dy; if (d < best[0]) best = [d, i, j, dx, dy]; } return best; };
const height = (s, v) => { const [, i, j, x, y] = nearest(s, v - SIDE); return reliefs[wrap(i - j, 3)](Math.hypot(x, y), Math.atan2(y, x) + 0.35, x, y); };
function tile(s, v) {
  const [, i, j, x, y] = nearest(s, v), edge = D / 2 - Math.max(Math.abs(x), Math.abs(x / 2 + (y * Math.sqrt(3)) / 2), Math.abs(x / 2 - (y * Math.sqrt(3)) / 2)), speck = 0.95 + 0.1 * roll(Math.floor(s * 400), Math.floor(v * 400));
  if (edge < 0.0045) return [146, 141, 131].map((c) => c * speck);
  // Light from one side shows the relief, and dust lies in the low parts.
  const e = 0.0018, light = height(s + e, v + e) - height(s - e, v - e), flat = height(s, v), [p, q] = [wrap(2 * i + j, 12), wrap(j, 6)];
  return [130, 139, 140].map((c) => c * (0.93 + 0.12 * roll(p, q)) * (1 + 0.3 * Math.max(-1, Math.min(1, light)) + 0.1 * (flat - 0.4)) * (edge < 0.009 ? 0.86 : 1) * speck);
}
// The picture goes on past its 1.5 by 1.3 m on every side, and no triangle repeats it. Otherwise the empty sheet around it shows as dark lines between the pieces.
const MORE = 0.06, tiles = await picture({ long: LONG * (1 + 2 * MORE), wide: WIDE * (1 + 2 * MORE), pixels: [1024, 886], color: (s, v) => tile(s - MORE * LONG, v - MORE * WIDE) }), granite = await picture({ long: 3, wide: 0.4, pixels: [512, 72], color: (s, v) => [150, 147, 142].map((c) => c * (wrap(s, 1) < 0.012 ? 0.6 : 0.92 + 0.16 * roll(Math.floor(s * 150), Math.floor(v * 150)))) });

/** Lays the tiles in pieces of one picture each, `n` side by side from `u0` meters across. */
function lay({ far, pictures, put }, way, from, end, u0, n) {
  const [band] = tiles.bands, at = (s, u, h = UP) => put(...way.at(s, u), h), uv = (v) => (MORE + v) / (1 + 2 * MORE);
  let one = pictures.find((p) => p.band === band);
  if (!one) pictures.push(one = { ...band, band, position: [], uv: [] });
  for (let s = from; s < end - 0.01; s += LONG) for (let j = 0; j < n; j++) for (const t of [[[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 1], [1, 0]]]) for (const [a, b] of t) { one.position.push(...at(s + a * LONG, u0 + (j + b) * WIDE)); one.uv.push(uv(a), uv(b)); }
  for (let s = from; s < end - 0.01; s += 8 * LONG) { const [a, b, c, d] = [[s, u0], [s, u0 + n * WIDE], [Math.min(end, s + 8 * LONG), u0 + n * WIDE], [Math.min(end, s + 8 * LONG), u0]].map(([p, q]) => at(p, q, UP + 0.08)); far.tri("stone #8a9395", a, b, c); far.tri("stone #8a9395", a, c, d); }
}

// Each block: from where to where, how far from the middle the inner strips end, and where the outer ones begin.
const NEAR = 5.4, wide = 7, slim = 4, all = [
  { line: along(lower), building: "w338491784", parts: [[24, 62, slim, 18.6], [89, 164, slim, 18.6]] },
  { line: along(upper), building: "w679024127", parts: [[16, 87, wide, 21.3], [116, 222, wide, 21.3]] },
  { line: along(upper), building: "w249407036", parts: [[251, 308, wide, 21.3], [308, 357, slim, 18.6], [386, 426, slim, 18.6], [426, 489, wide, 21.3]] },
  { line: along(upper), building: "w648710797", parts: [[518, 624, wide, 21.3], [654, 758, wide, 21.3], [788, 892, wide, 21.3]] },
];
for (const [k, { line: way, building, parts }] of all.entries()) {
  await place.model({
    at: way.at((parts[0][0] + parts.at(-1)[1]) / 2, 0), id: `passeig-de-gracia-${k + 1}`, name: "Passeig de Gràcia", building,
    notes: `Part ${k + 1} of 4 of the hexagonal tiles that Antoni Gaudí designed in 1904, on both sidewalks and the strips between the lanes. Each is 25 cm wide, as its maker says. Three tiles meet in a shell, a starfish or a sea plant, drawn here in a simpler form. The gray and the granite curbs are from openly licensed photos. That the tiles reach from curb to wall everywhere is estimated. Left out: benches, lamps, tree pits and the entrances of the metro.`,
  }, (to) => {
    for (const [from, last, inner, outer] of parts) for (const side of [1, -1]) for (const [a, n] of [[NEAR, inner], [outer, Math.ceil((31 - outer) / WIDE)]]) {
      const end = from + LONG * Math.floor((last - from) / LONG), b = a + n * WIDE, [u0, u1] = side > 0 ? [a, b] : [-b, -a];
      lay(to, way, from, end, u0, n);
      for (const [p, q] of a === NEAR ? [[a - 0.4, a], [b, b + 0.4]] : [[a - 0.4, a]]) ribbon(to, way, granite, { from, to: end, u0: side > 0 ? p : -q, u1: side > 0 ? q : -p, up: UP + 0.005, across: 1, edge: "stone #96938e", plain: "stone #96938e" });
      // The two ends of the strip.
      const { near, put } = to, e = (s, u, h) => put(...way.at(s, u), h);
      for (let i = 0; i < n; i++) { const [p, q] = [u0 + i * WIDE, u0 + (i + 1) * WIDE]; near.quad("stone #96938e", e(from, q, UP), e(from, p, UP), e(from, p, -0.05), e(from, q, -0.05)); near.quad("stone #96938e", e(end, p, UP), e(end, q, UP), e(end, q, -0.05), e(end, p, -0.05)); }
    }
  });
  for (const [from, end, inner, outer] of parts) for (const side of [1, -1]) for (const [a, b] of [[NEAR, NEAR + inner * WIDE], [outer, 31]]) {
    const n = Math.ceil((b - a - 1) / 3.4), half = Math.max(1.8, (b - a) / n / 2);
    for (let i = 0; i < n; i++) place.hold(way, from + 1, end - 1, side * (a + ((i + 0.5) * (b - a)) / n), half, UP - 0.01);
  }
}
place.finish("Hexagonal tiles of the Passeig de Gràcia");
