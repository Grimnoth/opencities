// Castello della Colombaia, the sea castle on its islet at the mouth of Trapani's harbor: the octagonal tower, the ring of walls around its court, and the low battery on the east side:
//   node site/scripts/art/trapani-colombaia.mjs .cache/trapani/colombaia.glb
// The outlines of the walls, the courts and the tower, and the height of their tops at every corner, are from the Regione Siciliana's 1:10,000 survey of 2012-2013 (CC BY 4.0). The tower's place and width are from OpenStreetMap's w108546412.
// From openly licensed photos of the north and south sides, listed in places/it/trapani/SOURCES.md: the plain tower with the small house on its roof, the windows, the worn wall tops, the sloping battery with its round band, and the lookout. The sides around the two courts are guesses.
import { DARK, arch, ccw, groundAt, pairs, stones } from "./trapani-stone.mjs";

const { PI, cos, sin, hypot, round } = Math;
/** Everything is in meters east and north of this spot, and meters above the sea. */
const HOME = [38.01141, 12.495766], ZERO = groundAt(HOME)(0, 0), Y = (z) => z - ZERO;
const WALL = "ashlar #bfae8c", OLD = "ashlar #b3a282", TRIM = "stone #c6b591", FLOOR = "stone #b9a785", ROCK = "stone #8f8468";
const k = stones(5), { s, at } = k;

/** Moves an outline in by `d` meters, corner by corner. */
const inset = (ring, d) => { const r = ccw(ring), n = r.length, side = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }; return r.map((p, i) => { const u = side(r[(i + n - 1) % n], p), v = side(p, r[(i + 1) % n]), q = Math.max(0.4, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + ((u[0] + v[0]) / q) * d, p[1] + ((u[1] + v[1]) / q) * d]; }); };
/** The walls of an outline with openings. `holes` gives, for each wall by its length, a list of outlines on it. `turned` faces them inward, as around a court. */
const walls = (m, ring, y0, y1, holes = () => [], { turned = false, deep = 0.7 } = {}) => {
  const r = turned ? ccw(ring).reverse() : ccw(ring);
  pairs(r).forEach(([a, b], i) => { const f = k.face(a, b), list = holes(f.l, i, a, b); k.sheet(m, f, [[0, Y(y0)], [f.l, Y(y0)], [f.l, Y(y1)], [0, Y(y1)]], list); for (const h of list) { k.reveal(TRIM, f, h, -deep, 0); k.sheet(DARK, f, h, [], -deep); } });
};
const window = (x, y, w, h) => [[x - w / 2, Y(y)], [x + w / 2, Y(y)], [x + w / 2, Y(y + h)], [x - w / 2, Y(y + h)]], arched = (x, y, w, h) => arch(x, w / 2, Y(y), Y(y + h), { n: 8 }), pointed = (x, y, w, h) => [[x - w / 2, Y(y)], [x + w / 2, Y(y)], [x + w / 2, Y(y + h * 0.6)], [x + w * 0.3, Y(y + h * 0.84)], [x, Y(y + h)], [x - w * 0.3, Y(y + h * 0.84)], [x - w / 2, Y(y + h * 0.6)]];
/** A row of openings along a wall, one about every `each` meters, away from its corners. */
const row = (l, each, make) => { const n = Math.floor((l - 2.4) / each); return n < 1 ? [] : Array.from({ length: n }, (_, i) => make(1.2 + ((i + 0.5) * (l - 2.4)) / n)); };
/** A flat top with courts cut out of it. */
const top = (m, out, courts, y) => { const f = { p: (x, n, z = 0) => at(x, n, Y(y) + z) }; k.sheet(m, f, out, courts); };
/** A low wall along an edge, on the inside of the outline. */
const parapet = (m, ring, y, h, w = 0.7) => { const r = ccw(ring), q = inset(r, w); pairs(r).forEach(([a, b], i) => { const [c, d] = [q[i], q[(i + 1) % q.length]]; s.quad(m, at(...a, Y(y)), at(...b, Y(y)), at(...b, Y(y + h)), at(...a, Y(y + h))); s.quad(m, at(...d, Y(y)), at(...c, Y(y)), at(...c, Y(y + h)), at(...d, Y(y + h))); s.quad(TRIM, at(...a, Y(y + h)), at(...b, Y(y + h)), at(...d, Y(y + h)), at(...c, Y(y + h))); }); };

// The high ring of rooms around the inner court. Its tops stand 15.1 to 17.9 m above the sea.
const HIGH = [[17.6, -13.8], [9.9, -16.4], [-19.8, -21.8], [-32.5, -19.1], [-36.8, -13.6], [-39.2, -6.3], [-37.9, 1.3], [-29.4, 7.4], [9.8, 18.9], [12.9, 22.5], [20.6, 21.9], [21.2, 15.9], [27.2, 5]];
const COURT = [[4.8, 8.7], [-1.8, 10.2], [-3, 7.4], [-6.9, 5.6], [-12.3, 8.1], [-19.9, 1.5], [-18.5, -8.7], [6.8, -5.7]], WEST = 16.2, YARD = 4;
const base = 3.2;
// The south and west sides look at the sea with rows of small square windows. The north side has a few pointed ones.
walls(WALL, HIGH, base, WEST, (l, i, a, b) => { const north = b[0] < a[0] && Math.abs(b[0] - a[0]) > 20; if (north) return [...[6, 13].flatMap((x) => [pointed(x, 11.2, 1.25, 2.1)]), pointed(6, 6.6, 1.1, 1.7), pointed(13, 3.4, 1.4, 2.7)]; return l < 8 ? [] : [...row(l, 3.9, (x) => window(x, 11.9, 0.9, 1)), ...row(l, 3.9, (x) => window(x, 8.5, 0.9, 1)), ...row(l, 7.8, (x) => window(x, 5.4, 0.8, 0.9))]; });
walls(OLD, COURT, YARD - 0.5, WEST, (l) => (l > 7 ? [...row(l, 4.6, (x) => arched(x, YARD, 1.7, 3)), ...row(l, 4.6, (x) => window(x, 10.8, 1, 1.7))] : []), { turned: true });
top(FLOOR, HIGH, [COURT], WEST); top(FLOOR, COURT, [], YARD);
// The top of the wall has crumbled to many heights, 0.4 to 1.9 m above the roofs.
{ const r = ccw(HIGH), q = inset(r, 0.8); pairs(r).forEach(([a, b], i) => { const [c, d] = [q[i], q[(i + 1) % q.length]], n = Math.max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2.6)), mix = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; for (let j = 0; j < n; j++) { const h = 0.4 + k.random() * 1.1 + (a[0] > 5 ? 0.4 : 0); k.prism(WALL, [mix(a, b, j / n), mix(a, b, (j + 1) / n), mix(c, d, (j + 1) / n), mix(c, d, j / n)], Y(WEST), Y(WEST + h), TRIM); } }); }

// The battery on the east side, around a court of its own. Its tops stand 6.3 to 7.9 m above the sea.
const LOW = [[17.6, -13.8], [30, -9.3], [46.5, -10.7], [63.1, 8.4], [18.4, 53.6], [5.8, 49.1], [12.9, 22.5], [20.6, 21.9], [21.2, 15.9], [27.2, 5]], GUNS = [[27.2, 5.4], [41.4, 1.7], [47.1, 8.8], [13.7, 44.9], [18.1, 24.5], [21, 22.4]], EAST = 7;
// Its walls lean back by 1.2 m up to a round band, with a low upright wall above.
{ const r = ccw(LOW), q = inset(r, 1.2); pairs(r).forEach(([a, b], i) => { const [c, d] = [q[i], q[(i + 1) % q.length]]; s.quad(WALL, at(...a, Y(-1)), at(...b, Y(-1)), at(...d, Y(EAST - 1.2)), at(...c, Y(EAST - 1.2))); const f = k.face(c, d); k.block(TRIM, f, 0, f.l, Y(EAST - 1.25), Y(EAST - 0.95), -0.1, 0.18); s.quad(WALL, at(...c, Y(EAST - 1.2)), at(...d, Y(EAST - 1.2)), at(...d, Y(EAST)), at(...c, Y(EAST))); }); }
walls(OLD, GUNS, 2.5, EAST - 0.9, (l) => (l > 15 ? row(l, 4.4, (x) => arched(x, 3, 2.2, 2.4)) : []), { turned: true });
top(FLOOR, inset(LOW, 1.2), [GUNS], EAST - 0.9); top(FLOOR, GUNS, [], 3);
// The parapet around the battery, and the round lookout where it meets the castle on the north side.
parapet(WALL, inset(LOW, 1.2), EAST - 0.9, 1.6, 0.8);
k.turned(TRIM, [9, 25.5], [[Y(1), 1.5], [Y(9.6), 1.35], [Y(9.65), 1.5], [Y(9.9), 1.5], [Y(9.95), 1.3], [Y(10.7), 0.8], [Y(11), 0]], 14);

// The rock and the sloping foot below the high walls.
{ const r = ccw(HIGH), q = inset(r, -1.6), low = inset(r, -3.2); pairs(r).forEach(([a, b], i) => { const j = (i + 1) % r.length; s.quad(OLD, at(...q[i], Y(1)), at(...q[j], Y(1)), at(...b, Y(base)), at(...a, Y(base))); s.quad(ROCK, at(...low[i], Y(-1)), at(...low[j], Y(-1)), at(...q[j], Y(1)), at(...q[i], Y(1))); }); }

// The tower, a plain octagon. Its walls end 33.1 m above the sea, under a low roof with a small square house in the middle.
const MID = [-7.13, 13.35], eight = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI + 0.27; return [MID[0] + r * cos(a), MID[1] + r * sin(a)]; });
walls(OLD, eight(7.75), 1.5, 27.6, (l, i) => [...(i % 2 ? [pointed(l / 2, 18.4, 0.9, 1.7)] : [window(l / 2, 21.6, 0.75, 1)]), ...(i % 3 ? [] : [window(l / 2, 12.2, 0.7, 0.9)])]);
walls(WALL, eight(7.7), 27.6, 32.8, (l, i) => (i % 2 ? [] : [pointed(l / 2, 28.6, 0.8, 1.4)]));
k.prism(TRIM, eight(7.85), Y(32.8), Y(33.1), null);
{ const e = eight(7.85), c = at(...MID, Y(33.9)); for (const [a, b] of pairs(ccw(e))) s.tri(FLOOR, at(...a, Y(33.1)), at(...b, Y(33.1)), c); }
k.prism(WALL, [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]].map(([x, y]) => [MID[0] + x, MID[1] + y]), Y(33), Y(35.6), TRIM);

k.save(process.argv[2], ".cache/trapani/colombaia.glb");
console.log(`Place it at "${HOME.join(", ")}". The map's ground is ${ZERO.toFixed(1)} m above the sea there.`);
