// The brick sidewalks of Water Street in Vancouver, its posts and chains, and the brick of Maple Tree Square.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/vancouver-water-street.mjs
// Drawn after openly licensed photos, listed in places/ca/vancouver/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { picture, ribbon, roll, wrap } from "./ribbon.mjs";
import { fill, inside } from "./square.mjs";

const place = paver("places/ca/vancouver", "vancouver-water-street.mjs"), UP = 0.24, ROAD = 0.07, CURB = 5.4, STONE = 0.45, LONG = 8, WIDE = 5.4, BRICK = [0.105, 0.21];
// The middle of the map's roadway, from Maple Tree Square west to Cordova Street.
const road = [[1065, 54.5], [1051, 61], [1032, 67], [956, 87], [915, 98], [893, 104], [720, 152.5], [621, 181], [601, 186.5]];
if (!road.every(([x, y]) => place.scene.roads.some(([, ...v]) => v.some((a, i) => i % 2 === 0 && a === x * 2 && v[i + 1] === y * 2)))) throw new Error("Water Street has moved on the map. Draw its line again.");
const line = along(road), far = (x, y) => { let s = 0, best = Infinity; for (let t = 0; t <= line.long; t += 0.5) { const [a, b] = line.at(t, 0), d = Math.hypot(a - x, b - y); if (d < best) [s, best] = [t, d]; } return s; }, abbott = far(915, 98), cambie = far(740.5, 147);

const red = (a, b) => { const t = roll(a, b); return (t > 0.93 ? [104, 72, 70] : [142 + 16 * t, 76 + 12 * t, 66 + 10 * t]); }, dark = (a, b) => [96, 72, 72].map((c) => c * (0.88 + 0.24 * roll(a, b)));
/** Bricks in rings around one spot: `r` meters from it, at the angle `a`. */
const rings = (r, a, pick) => { const row = Math.floor(r / BRICK[0]), n = Math.max(6, Math.round((2 * Math.PI * (row + 0.5) * BRICK[0]) / BRICK[1])), x = (a / (2 * Math.PI) + 0.5) * n + (row % 2) / 2, one = Math.floor(x), joint = Math.min(wrap(r, BRICK[0]), (wrap(x, 1) * BRICK[1])) < 0.012; return pick(row, one, n).map((c) => c * (joint ? 0.62 : 1)); };
// One 8 m piece of sidewalk, `v` meters from the curb: a curb stone, a strip of concrete across, bricks in rows, and a circle of bricks.
function walk(s, v) {
  const speck = 0.93 + 0.14 * roll(Math.floor(s * 90), Math.floor(v * 90));
  if (v < STONE) return [150, 146, 138].map((c) => c * (wrap(s, 2) < 0.015 || v > STONE - 0.012 ? 0.65 : speck));
  if (s < 0.35) return [152, 148, 140].map((c) => c * (s < 0.012 || s > 0.338 || wrap(v, 0.9) < 0.012 ? 0.65 : speck));
  const [x, y] = [s - 4.3, v - 2.35], r = Math.hypot(x, y);
  if (r < 1.78) return rings(r, Math.atan2(y, x), (row, one) => ([5, 11, 16].includes(row) ? dark : red)(row, one)).map((c) => c * speck);
  const row = Math.floor(s / BRICK[0]), t = v / BRICK[1] + (row % 2) / 2, joint = Math.min(wrap(s, BRICK[0]), wrap(t, 1) * BRICK[1]) < 0.012;
  return red(row, Math.floor(t)).map((c) => c * (joint ? 0.62 : 1) * speck);
}
// The roadway of the square: rings of worn bricks around one spot, in patches of red, slate and gray repairs.
const R = 10.5, soft = (x, y, k) => { const [i, j] = [Math.floor(x), Math.floor(y)], [a, b] = [x - i, y - j].map((t) => t * t * (3 - 2 * t)), n = (p, q) => roll(i + p + k, j + q - k); return (n(0, 0) * (1 - a) + n(1, 0) * a) * (1 - b) + (n(0, 1) * (1 - a) + n(1, 1) * a) * b; }, cloud = (x, y, k) => 0.65 * soft(x, y, k) + 0.35 * soft(x * 2.6, y * 2.6, k + 9);
function wheel(x, y) {
  const speck = 0.93 + 0.14 * roll(Math.floor(x * 40), Math.floor(y * 40)), [e, n] = [x - R, y - R], r = Math.hypot(e, n), a = Math.atan2(n, e);
  if (cloud(x / 2.2, y / 1.7, 40) > 0.71) return [124, 124, 120].map((c) => c * speck);
  const row = Math.floor(r / 0.13), many = Math.max(6, Math.round((2 * Math.PI * (row + 0.5) * 0.13) / 0.24)), t = (a / (2 * Math.PI) + 0.5) * many + (row % 2) / 2, one = Math.floor(t), way = ((one + 0.5 - (row % 2) / 2) / many - 0.5) * 2 * Math.PI, [p, q] = [R + (row + 0.5) * 0.13 * Math.cos(way), R + (row + 0.5) * 0.13 * Math.sin(way)];
  if (Math.min(wrap(r, 0.13), wrap(t, 1) * 0.24) < 0.016) return [138, 128, 122].map((c) => c * speck);
  return (cloud(p / 2.6, q / 2.6, 3) + 0.12 * roll(row, one) > 0.55 ? [92, 92, 100] : [136, 92, 84]).map((c) => c * (0.88 + 0.24 * roll(one, row)) * speck);
}
const right = await picture({ long: LONG, wide: WIDE, pixels: [1024, 692], color: walk }), left = await picture({ long: LONG, wide: WIDE, pixels: [1024, 692], color: (s, v) => walk(s, WIDE - v) });
const circle = await picture({ long: 2 * R, wide: 2 * R, pixels: [1024, 1024], color: wheel }), plain = await picture({ long: LONG / 2, wide: BRICK[1] * 20, pixels: [840, 882], color: (s, v) => { const row = Math.floor(s / BRICK[0]), t = v / BRICK[1] + (row % 2) / 2, joint = Math.min(wrap(s, BRICK[0]), wrap(t, 1) * BRICK[1]) < 0.012; return red(row % 38, Math.floor(t) % 20).map((c) => c * (joint ? 0.62 : 0.97)); } });

const IRON = "paint #1c1d1f";
/** Iron posts with a chain between them, along the curb. Every ninth gap is open, so people can cross. From far away a run of them is a low wall in the color of the bricks, which stops people. */
function posts({ near, far, put, stop }, line, from, to, u) {
  const n = Math.floor((to - from) / 2.2), spot = (i) => from + i * 2.2, ring = (s, r, h) => { const o = put(...line.at(s, u), h); return Array.from({ length: 6 }, (_, k) => [o[0] + r * Math.cos((k * Math.PI) / 3), o[1], o[2] - r * Math.sin((k * Math.PI) / 3)]); };
  for (let i = 0; i <= n; i++) {
    if (i % 9 === 0) {
      const end = Math.min(n, i + 8), wide = (half, past) => { const s = Array.from({ length: end - i + 1 }, (_, k) => spot(i + k) + (k === 0 ? -past : k === end - i ? past : 0)); return end > i ? [...s.map((v) => line.at(v, u + half)), ...s.reverse().map((v) => line.at(v, u - half))] : [[-past, half], [past, half], [past, -half], [-past, -half]].map(([a, b]) => line.at(spot(i) + a, u + b)); }, wall = wide(0.3, 0.3);
      stop(wide(0.15, 0.15)); far.skin("stone #8f5a50", [0, UP + 0.75].map((h) => wall.map(([x, y]) => put(x, y, h))));
    }
    near.skin(IRON, [[0.11, UP - 0.02], [0.11, UP + 0.16], [0.065, UP + 0.2], [0.045, UP + 0.8], [0.075, UP + 0.86], [0.02, UP + 0.98]].map(([r, h]) => ring(spot(i), r, h)));
    if (i === n || i % 9 === 8) continue;
    const link = (t) => put(...line.at(spot(i) + 2.2 * t, u), UP + 0.76 - 0.95 * t * (1 - t));
    for (let k = 0; k < 6; k++) near.bar(IRON, link(k / 6), link((k + 1) / 6), 0.035);
  }
}
const blocks = [
  { id: "water-street-1", building: "w136258924", right: [7, abbott - 5.5], left: [6, abbott - 7.5] },
  { id: "water-street-2", building: "w136570544", right: [abbott + 5.5, cambie - 5.5], left: [abbott + 7.5, cambie - 9] },
  { id: "water-street-3", building: "w183489019", right: [cambie + 5.5, line.long - 3], left: [cambie + 8, line.long - 14] },
];
// The bricks in front of the Byrnes Block, where the statue of Gassy Jack stood until 2022.
const corner = [[1061.6, 50], [1080.6, 35], [1077.4, 23.4], [1059.9, 29.2], [1060.4, 45], [1059, 49.6]], middle = [1071.5, 50.5];
for (const [k, b] of blocks.entries()) await place.model({
  at: line.at((b.right[0] + b.right[1]) / 2, 0), id: b.id, name: "Water Street", building: b.building,
  notes: `Part ${k + 1} of 3 of Water Street's brick sidewalks, with their circles, curb stones, posts and chains${k ? "" : ", and the brick of Maple Tree Square"}. The look is from openly licensed photos. The size of the bricks and circles and the distances between them and between the posts are estimated${k ? "" : ", and so are the patches of red and slate in the square"}. Left out: the lamps with their globes, benches, and the asphalt patches.`,
}, (to) => {
  const look = { up: UP, across: 3, edge: "stone #928e86", plain: "stone #8f5a50" };
  ribbon(to, line, right, { ...look, from: b.right[0], to: b.right[1], u0: CURB, u1: CURB + WIDE });
  ribbon(to, line, left, { ...look, from: b.left[0], to: b.left[1], u0: -CURB - WIDE, u1: -CURB });
  posts(to, line, b.right[0] + 2, b.right[1] - 2, CURB + 0.65); posts(to, line, b.left[0] + 2, b.left[1] - 2, -CURB - 0.65);
  if (k) return;
  fill(to, corner, [], plain, along([corner[0], corner[1]]), { up: UP, edge: "stone #928e86", plain: "stone #8f5a50" });
  posts(to, along([corner[0], corner[1]]), 1, 23.5, 0.5);
  const [x, y] = middle;
  fill(to, Array.from({ length: 48 }, (_, i) => [x + R * Math.cos((i * Math.PI) / 24), y + R * Math.sin((i * Math.PI) / 24)]), [], circle, along([[x - R, y + R], [x + R, y + R]]), { up: ROAD, plain: "stone #7c5650" });
});
for (const b of blocks) for (const [[from, to], side] of [[b.right, 1], [b.left, -1]]) for (const u of [2, 3.6]) place.hold(line, from + 1.8, to - 1.8, side * (CURB + u), 1.8, UP - 0.01);
const down = along([[1069.6, 52], [1068.7, 21]]);
for (let u = -12; u <= 12; u += 2.4) for (const [a, b] of inside(corner, [], down, u)) if (b - a > 2.5) place.hold(down, a + 0.8, b - 0.8, u, 1.8, UP - 0.01);
// The round brick in the middle of the square: strips from edge to edge, side by side.
for (let y = -9.6; y <= 9.6; y += 2.4) { const reach = Math.sqrt(R * R - y * y), across = along([[middle[0] - reach, middle[1] + y], [middle[0] + reach, middle[1] + y]]); place.hold(across, 1, across.long - 1, 0, 1.8, ROAD); }
place.finish("Brick sidewalks, posts and chains of Water Street, and the brick of Maple Tree Square");
