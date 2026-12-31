// The McAllen Texas Temple as plain shapes: three stepped tiers with flat roofs, low curved gable ends, and a square tower in two stages under a plain dome.
// The outline is OpenStreetMap's. Every tier, roof and ledge has its place and height from the public laser scan of 2022 (US Geological Survey 3DEP). The dome's height, 98 feet, and the full height, 108 feet, are from churchofjesuschristtemples.org.
// The doors and windows are plain panes. Where they are is typical, not recorded.
//   node site/scripts/art/mcallen-temple.mjs OUT.glb
import { LIFT, TURN } from "./mcallen-temple-plan.mjs";
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node site/scripts/art/mcallen-temple.mjs OUT.glb");
const k = kit(), WALL = "neon #a4866a", BAND = "neon #ae9076", ROOF = "concrete #dcdad4", GLASS = "glass #4e6f78", DOOR = "glass #5b4a34", DOME = "paint #b9a68a", LOW = -4;

/** The outline of a tier: rectangles laid over each other around one middle. Each step is [half its width, how far it goes to the front, how far to the back]. */
function steps(list) { const right = [], left = []; for (const [i, [a, f]] of list.entries()) { right.push([a, -f]); if (list[i + 1]) right.push([a, -list[i + 1][1]]); } for (const [i, [a, , b]] of [...list.entries()].reverse()) { if (list[i + 1]) left.push([a, list[i + 1][2]]); left.push([a, b]); } const east = [...right, ...left]; return [...east, ...[...east].reverse().map(([x, y]) => [-x, y])]; }
/** A tier with a parapet of one plain band and a flat roof inside it. */
function tier(ring, low, roof, top) { k.prism(WALL, ring, low, top - 0.35, { cap: false }); k.molding(BAND, ring, [[0, top - 0.75], [0.3, top - 0.6], [0.3, top], [-0.35, top], [-0.35, roof - 0.05]]); k.skin(ROOF, [[k.inset(ring, 0.3), roof - 0.1], [k.inset(ring, 0.34), roof]]); }
const ONE = steps([[11.5, 26.6, 26.6], [18.2, 18.9, 18.9], [24, 12.6, 12.6]]), TWO = steps([[5.6, 30.3, 28.2], [8.8, 17.7, 17.7], [11.4, 13.1, 13.1], [13.5, 9.7, 9.7], [24.1, 6.4, 6.4]]), THREE = steps([[5.8, 14.9, 14.9], [7.8, 9.7, 9.7], [11.6, 6.4, 6.4]]);
tier(ONE, LOW, 6.3, 6.7); tier(TWO, LOW, 7.65, 8.7); tier(THREE, 7, 10.95, 11.35);

/** A low curved gable end on a wall. `at(u, o)` is a spot along the wall and outward from it. */
function crest(at, half, low, high) { const N = 20, rise = (u) => low + (high - low) * Math.cos((u / half) * (Math.PI / 2)) ** 1.15; for (let i = 0; i < N; i++) { const [a, b] = [i, i + 1].map((v) => -half + (2 * half * v) / N), [za, zb] = [rise(a * 0.9999), rise(b * 0.9999)], P = (u, o, z) => [...at(u, o), z]; k.quad(WALL, P(a, 0.06, low - 0.4), P(b, 0.06, low - 0.4), P(b, 0.06, zb), P(a, 0.06, za)); k.quad(WALL, P(b, -0.45, low - 0.4), P(a, -0.45, low - 0.4), P(a, -0.45, za), P(b, -0.45, zb)); k.quad(BAND, P(a, 0.3, za), P(b, 0.3, zb), P(b, -0.5, zb), P(a, -0.5, za)); k.quad(BAND, P(a, 0.3, za - 0.3), P(b, 0.3, zb - 0.3), P(b, 0.3, zb), P(a, 0.3, za)); k.quad(BAND, P(a, 0.06, za - 0.3), P(b, 0.06, zb - 0.3), P(b, 0.3, zb - 0.3), P(a, 0.3, za - 0.3)); } }
for (const [y, s] of [[-30.3, 1], [28.2, -1]]) crest((u, o) => [u * s, y - o * s], 5.1, 8.7, 10.4);
for (const s of [1, -1]) { crest((u, o) => [u * s, (-14.9 - o) * s], 5.2, 11.35, 12.9); crest((u, o) => [(11.6 + o) * s, u * s], 6, 11.35, 12.9); crest((u, o) => [(24.1 + o) * s, u * s], 6, 8.7, 10.35); }

/** Plain panes on a wall. */
const pane = (m, x, y, w, low, high, side) => k.box(m, x, y, side ? 0.14 : w, side ? w : 0.14, low, high);
for (const s of [1, -1]) { for (const x of [8.5, -8.5]) pane(GLASS, x, -26.6 * s, 1.3, 0.9, 3.4); for (const x of [13.4, 16.3, -13.4, -16.3]) pane(GLASS, x, -18.9 * s, 0.9, 0.9, 3.1); for (const y of [-3.2, 0, 3.2]) pane(GLASS, 24.1 * s, y, 1.1, 0.9, 3.4, true); }
for (const [x, w, h] of [[0, 2.1, 3.7], [-3.4, 1.1, 3.4], [3.4, 1.1, 3.4]]) { pane(DOOR, x, -30.3, w, 0, h); pane(x ? GLASS : DOOR, x, 28.2, w, x ? 0.9 : 0, h); }

// The tower.
const sq = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]];
k.skin(WALL, [[sq(4.3), 10.5], [sq(4.3), 13.7], [sq(3.5), 14.6], [sq(3.2), 14.6], [sq(3.2), 21.4], [sq(3.6), 21.7], [sq(3.6), 22.25], [sq(2.4), 22.6], [sq(2.05), 22.6], [sq(2.05), 26.7], [sq(2.45), 26.9], [sq(2.45), 27.4]]);
for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) k.box(GLASS, x * 3.2, y * 3.2, x ? 0.14 : 1.5, y ? 0.14 : 1.5, 17.3, 18.8);
k.lathe(DOME, 0, 0, [[1.95, 27.4], [1.93, 27.8], [1.75, 28.4], [1.4, 29], [0.9, 29.5], [0.35, 29.82], [0.12, 29.9]], 24); k.lathe("metal #b9a884", 0, 0, [[0.12, 29.9], [0.07, 30.6], [0.01, 32.9]], 8);
// Its floor stands on a low terrace over the land.
for (const list of k.s.sets.values()) for (let i = 1; i < list.length; i += 3) list[i] += LIFT;
k.s.turn(TURN); k.save(out);
