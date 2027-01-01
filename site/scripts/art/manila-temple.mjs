// The Manila Philippines Temple as plain shapes, on purpose: the walls, the steep brown roof, six stepped towers with plain spires, and the low flat wings, with simple panes for windows and doors.
// The plan follows OpenStreetMap. Heights were worked out from openly licensed photos on Wikimedia Commons, listed in SOURCES.md, and the published height.
//   node --experimental-strip-types site/scripts/art/manila-temple.mjs OUT.glb
import { lift, turned } from "./manila.mjs";
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { abs, hypot } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/manila-temple.mjs OUT.glb");
const UP = lift(), Z = (v) => v + UP, LOW = Z(-6), k = kit(), WALL = "flood #eeede9", EDGE = "paint #f4f4f1", ROOF = "dull #87543c", FLAT = "dull #b9b7b0", PANE = "glass #4a5c62", LIT = "lamp #46565a", SPIRE = "neon #e6e9ea";
/** A flat pane on a wall between two spots, from u0 to u1 along it and z0 to z1 up. */
function pane(a, b, u0, u1, z0, z1, m = PANE) { const l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (u, z) => [a[0] + d[0] * u + d[1] * 0.04, a[1] + d[1] * u - d[0] * 0.04, Z(z)]; k.quad(m, p(u0, z0), p(u1, z0), p(u1, z1), p(u0, z1)); }

// The hall: six walls under two slopes.
const RIDGE = 13.1, V = 12.6, W = -31, E = 32, U0 = -22.6, U1 = 23.2, top = (v) => Z(RIDGE - 0.722 * abs(v)), HALL = [[W, 0], [U0, -V], [U1, -V], [E, 0], [U1, V], [U0, V]];
HALL.forEach((a, i) => { const b = HALL[(i + 1) % 6]; k.quad(WALL, [...a, LOW], [...b, LOW], [...b, top(b[1])], [...a, top(a[1])]); if (i === 1 || i === 4) return; const down = a[1] === 0, l = hypot(b[0] - a[0], b[1] - a[1]); for (const [v, z] of [[6, 6], [7.9, 5.1], [9.7, 4.2]]) { const u = down ? v : l - v; pane(a, b, u - 0.6, u + 0.6, 0.3, z, LIT); } });
const p = (u, v) => [u, v, top(v) + 0.05]; k.quad(ROOF, p(U0, -V), p(U1, -V), p(E, 0), p(W, 0)); k.quad(ROOF, p(U1, V), p(U0, V), p(W, 0), p(E, 0));
for (const [a, b] of [[[W, 0], [U0, -V]], [[W, 0], [U0, V]], [[E, 0], [U1, -V]], [[E, 0], [U1, V]], [[U0, -V], [U1, -V]], [[U0, V], [U1, V]], [[W, 0], [E, 0]]]) k.bar(EDGE, p(...a), p(...b), 0.5, 0.4);

/** A stepped square tower that stands on its corner, with a plain pointed spire. */
function tower(x, y, steps, tip) { let low = LOW; for (const [w, t] of steps) { k.prism("neon #e9ebe9", rect(x, y, w, w, 45), low, Z(t)); low = Z(t); } const w = steps.at(-1)[0] * 0.66; k.skin(SPIRE, [[rect(x, y, w, w, 45), low], [rect(x, y, 0.06, 0.06, 45), Z(tip)]]); }
for (const [x, y] of [[-22.1, 12.95], [-21.5, -13], [22, 13.2], [22.4, -12.9]]) tower(x, y, [[2.4, 5.85], [1.98, 9.9]], 21.45);
tower(42.3, 0, [[2.4, 11.9], [1.98, 16]], 27.5); tower(-41.2, 0, [[2.72, 12.7], [2.14, 18.55], [1.66, 22.6]], 31.8);

/** A low wing with a flat roof inside a plain edge. */
function wing(ring, high) { k.prism(WALL, ring, LOW, Z(high - 0.5), { cap: false }); k.prism(EDGE, k.inset(ring, -0.25), Z(high - 0.5), Z(high), { base: true, cap: false }); k.flat(FLAT, k.inset(ring, -0.25), Z(high)); }
wing([[-23.7, 13], [-18.8, 13], [-18.8, 20.3], [-23.7, 20.3]], 4.05); wing([[-22.3, -21.9], [-17.4, -21.9], [-17.4, -12.7], [-22.3, -12.7]], 4.05); wing([[12.4, -21.9], [22.6, -21.9], [22.6, -12.7], [12.4, -12.7]], 4.05); wing([[14.4, 12.7], [22.5, 12.7], [22.5, 21.5], [14.4, 21.5]], 4.05);
wing([[-23.35, 20.3], [-18.8, 20.3], [-18.8, 51.2], [-23.35, 51.2]], 3.75); wing([[-19.2, 31.1], [4.2, 31.1], [4.2, 57.2], [-19.2, 57.2]], 4.5);
pane([-23.7, 20.3], [-23.7, 13], 1.9, 4.2, 0.12, 2.4, LIT); pane([-22.3, -12.7], [-22.3, -21.9], 3.5, 5.8, 0.12, 2.4, LIT); for (const v of [48.4, 43.6, 38.8, 35.1, 31.4, 27.7, 22.2]) pane([-23.35, 51.2], [-23.35, 20.3], 51.2 - v - 1.1, 51.2 - v + 1.1, 0.5, 2.3);
turned(k).save(out);
