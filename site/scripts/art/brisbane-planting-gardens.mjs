// The closed groves of the City Botanic Gardens, the avenue on Bunya Walk and the gardens beside the river at Kangaroo Point.
// The outlines of the groves and the paths follow OpenStreetMap. The Queensland Heritage Register (CC BY 4.0) names the avenue of
// bunya pines, the figs and the palms. Kinds, heights and spacing are estimates from open photos and photos by jernejk.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { onRoads, within } from "../../../packages/opencities/src/builder/standing.mjs";
import { BANYAN, EVERGREEN, JACARANDA, OVAL, PALM, ROUND, shapeIn, SPREADING, tallOf } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const place = process.argv[2] ?? "places/au/brisbane", read = (name) => JSON.parse(readFileSync(join(place, name + ".json"), "utf8"));
const scene = read("scene"), { exact, from } = project(read("place").center);
const pairs = (row, first = 0) => Array.from({ length: (row.length - first) / 2 }, (_, i) => row.slice(first + 2 * i, first + 2 * i + 2));
/** A list of 1e-5 degrees from -27.47, 153.03. */
const ring = (row) => pairs(row).map(([lat, lon]) => [+(-27.47 + lat / 1e5).toFixed(5), +(153.03 + lon / 1e5).toFixed(5)]);
const plot = (r) => r.map(([lat, lon]) => exact({ lat, lon }));

const paths = read("footpaths").paths.map(([id, , [lat, lon, ...steps], wide]) => {
  const line = [[lat, lon]];
  for (const [a, b] of pairs(steps)) line.push([line.at(-1)[0] + a, line.at(-1)[1] + b]);
  return { id, wide, line: line.map(([a, b]) => exact({ lat: a / 1e6, lon: b / 1e6 })) };
});
const house = within([...scene.buildings.map((b) => pairs(b, 2)), ...scene.parts.map((b) => pairs(b, 10))]);
const water = within(scene.water.map((r) => pairs(r)));
const street = onRoads(scene.roads.map((r) => [r[0] + 1.5, pairs(r, 1)])), path = onRoads(paths.map(({ wide, line }) => [wide + 1.2, line]));
// The sports courts, the pools, the paving at the jetty and the terrace of the cafe stay clear.
const open = within([
  [-824, -129, -842, -144, -876, -106, -854, -88], [-733, 48, -736, 72, -750, 72, -750, 48], [-116, 440, -116, 480, -125, 480, -125, 425],
  [-200, 512, -200, 531, -230, 531, -230, 512], [40, 618, 40, 641, 5, 641, 5, 618], [6, 622, 6, 655, -10, 655, -10, 622], [-28, 628, -32, 651, -65, 645, -61, 620],
  [-33, 611, -33, 627, -52, 627, -52, 611], [-236, 432, -236, 442, -254, 442, -254, 432],
].map((r) => plot(ring(r))));
const around = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)])];
/** Whether a tree can stand here, `room` meters from every wall and the river. */
const clear = ([x, y], room) => !street([x, y]) && !path([x, y]) && !open([x, y]) && around.every(([a, b]) => { const q = [x + 2 * room * a, y + 2 * room * b]; return !house(q) && !water(q); });

const byShape = new Map(), plant = (shape, [x, y], high) => {
  const { lat, lon } = from([x, y]);
  if (!byShape.has(shape)) byShape.set(shape, []);
  byShape.get(shape).push([+lat.toFixed(6), +lon.toFixed(6), +high.toFixed(1)]);
};
const roll = (i, j, salt) => { const v = Math.sin(i * 127.1 + j * 311.7 + salt * 74.7) * 43758.5453; return v - Math.floor(v); };
/** Trees `apart` meters from each other, never in rows. `kinds` is a list of [share, shape, lowest, highest], and another `salt` gives other places. */
function grove(outline, apart, kinds, salt = 0) {
  const spots = plot(outline), holds = within([spots]), xs = spots.map((p) => p[0]), ys = spots.map((p) => p[1]), step = 2 * apart, up = step * 0.87;
  for (let j = Math.floor(Math.min(...ys) / up); j * up <= Math.max(...ys); j++) for (let i = Math.floor(Math.min(...xs) / step) - 1; i * step <= Math.max(...xs); i++) {
    const at = [(i + (j & 1) / 2 + 0.5 * roll(i, j, salt + 1)) * step, (j + 0.5 * roll(i, j, salt + 2)) * up];
    if (!holds(at)) continue;
    let n = roll(i, j, salt + 3), [, shape, low, high] = kinds.find(([share]) => (n -= share) < 0) ?? kinds.at(-1);
    // Only a slim palm fits beside a wall.
    if (shape !== PALM && !clear(at, high * 0.28)) [shape, low, high] = [PALM, 6, 10];
    if (clear(at, 1.4)) plant(shape, at, low + (high - low) * roll(i, j, salt + 4));
  }
}

// The mapped woods, without the small beds at the gate.
const groves = [
  [-593, -139, -578, -121, -542, -142, -558, -162, -566, -165], // w28257841
  [-503, -150, -501, -133, -480, -126, -472, -114, -468, -95, -459, -77, -470, -61, -462, -50, -419, -55, -451, -90, -462, -118, -461, -148, -474, -154, -489, -174], // w28807813
  [-727, -131, -732, -142, -742, -135, -739, -125, -734, -122], // w361550687
  [-764, -95, -767, -88, -778, -95, -778, -103, -773, -117, -766, -119, -762, -128, -747, -140, -744, -128, -737, -119, -753, -124, -766, -115], // w361550688
  [-770, -183, -754, -181, -736, -159, -749, -149, -748, -154], // w361652601
  [-480, -192, -493, -210, -478, -227, -457, -224, -445, -215, -451, -201, -426, -173, -426, -157, -440, -162, -459, -181, -474, -196], // w482481153
  [-898, -74, -894, -66, -837, -16, -826, -2, -815, 29, -791, 45, -778, 37, -790, 14, -818, -21, -839, -37, -881, -82], // w482481154
  [-738, 84, -702, 79, -676, 103, -716, 115, -743, 113], // w482481155
  [-789, 103, -789, 73, -774, 73, -740, 84, -744, 113], // w482481156
  [-712, 152, -775, 131, -806, 112, -796, 107, -716, 118], // w482481157
  [-914, 23, -912, 32, -899, 48, -808, 110, -815, 97, -808, 88, -796, 103, -791, 72, -776, 71, -773, 52, -807, 53, -829, 69, -860, 52, -897, 39, -908, 26], // w482481158
  [-930, -151, -913, -132, -912, -121, -931, -89, -947, -73, -943, -110], // w482481159
  [-807, 115, -816, 130, -740, 159, -689, 171, -688, 159, -776, 135], // w482481160
  [-930, 7, -901, 51, -811, 113, -820, 129, -878, 89, -910, 50, -925, 25], // w482481163
  [-350, 76, -393, 26, -399, 12, -421, -14, -430, 11, -422, 23, -402, 77, -385, 96], // w482488284
  [-589, 104, -572, 126, -575, 138, -591, 141, -596, 113], // w482488285
  [-581, 98, -555, 134, -488, 118, -502, 91, -527, 98, -540, 113, -560, 94], // w482488287
  [-556, 65, -560, 52, -583, 58, -588, 70, -578, 82, -557, 71], // w482488288
  [-537, 42, -519, 62, -507, 47, -517, 31], // w482488289
  [-551, 51, -546, 45, -532, 54, -536, 65, -549, 67], // w482488290
  [-600, 11, -528, -3, -536, 6, -550, 6, -567, 38, -591, 44], // w482488291
  [-528, -9, -610, 6, -620, -28, -606, -45, -602, -15, -578, -27, -531, -16], // w482488292
  [-347, -97, -230, 54, -233, 66, -262, 53, -270, 11, -313, -43, -357, -80], // w482488293
  [-365, 43, -344, 73, -338, 62, -356, 37], // w482492878
  [-362, 28, -376, 20, -382, 31, -370, 42], // w482492879
  [-391, -49, -409, -30, -396, 0, -379, 12, -374, -30], // w482492880
  [-426, -199, -353, -105, -361, -96, -415, -172], // w482492883
  [-621, -100, -613, -87, -632, -68, -645, -88, -611, -121], // w483356963
  [-684, -52, -664, -36, -635, -65, -650, -83], // w483356968
  [-660, -34, -631, -51, -601, -83, -605, -89], // w483439395
  [-481, 113, -469, 113, -459, 82, -471, 67, -495, 82, -489, 108], // w483862861
  [-664, -20, -665, -10, -652, 4, -633, 0, -619, -10, -626, -21, -655, -26], // w483862863
  [-709, 55, -694, 61, -688, 28, -709, 32], // w483862867
  [-731, 54, -720, 37, -711, 64, -721, 71], // w483862869
  [-683, -9, -674, 8, -690, 24, -716, 28], // w483862872
  [-699, 133, -699, 154, -667, 156, -680, 128], // w483862876
  [-684, 113, -706, 128, -712, 129, -716, 118, -671, 106, -645, 105, -637, 136, -650, 153, -677, 128], // w483862880
  [-414, -50, -458, -44, -445, -29, -427, -37], // w508673035
].map(ring);
const rainforest = [[0.36, EVERGREEN, 13, 18], [0.16, SPREADING, 13, 17], [0.13, ROUND, 12, 17], [0.1, OVAL, 15, 20], [0.08, BANYAN, 11, 14], [0.17, PALM, 13, 20]];
groves.forEach((g) => grove(g, 7.2, rainforest));
// Young trees and low palms close the view under the crowns on the side of the university and in the south.
const low = [[0.4, EVERGREEN, 4, 7], [0.25, ROUND, 4, 6], [0.35, PALM, 3, 6]];
groves.slice(6, 14).concat(groves.slice(27, 30), groves.slice(31, 35), [groves[0]]).forEach((g) => grove(g, 8, low, 20));
// The named banyan keeps its own size.
plant(BANYAN, exact({ lat: -27.4763201, lon: 153.0291499 }), 16.6);

// Large trees behind the strip of lawn at the blue court of the university, and across the road toward the river.
const campus = [
  [-853, -142, -875, -135, -878, -124, -862, -117, -848, -134], [-826, -152, -848, -142, -843, -131, -826, -146],
  [-885, -138, -905, -124, -925, -90, -932, -68, -915, -62, -887, -96],
].map(ring);
campus.forEach((g) => grove(g, 9, [[0.5, EVERGREEN, 14, 17], [0.3, BANYAN, 12, 14], [0.2, SPREADING, 13, 15]]));
for (const [lat, lon, high] of [[-27.47872, 153.02900, 7.2], [-27.47867, 153.02905, 6.6]]) plant(ROUND, exact({ lat, lon }), high);

// Fan palms in the beds at the cafe.
for (const [lat, lon, high] of [[-27.477292, 153.030500, 5.2], [-27.477280, 153.030535, 4.4], [-27.477302, 153.030568, 5.6], [-27.477412, 153.030790, 6.8]]) plant(PALM, exact({ lat, lon }), high);

// Bunya Walk, the path along the river: old pines by turns on both sides, above a broken row of round shade trees.
const walk = paths.filter(({ id }) => id === "w426097353").flatMap(({ line }) => line);
/** Calls `tree` with a number, a side and a function that gives the spot a few meters to that side. */
function beside(from, to, step, tree) {
  let gone = 0, next = from, n = 0;
  for (let i = 1; i < walk.length; i++) {
    const [[x, y], [u, v]] = [walk[i - 1], walk[i]], long = Math.hypot(u - x, v - y) / 2;
    for (; next < gone + long && next < to; next += step * (0.8 + 0.4 * roll(n, 1, 6)), n++) {
      const t = (next - gone) / long, side = n & 1 ? -1 : 1;
      tree(n, (off) => [x + (u - x) * t - ((v - y) * off * side) / long, y + (v - y) * t + ((u - x) * off * side) / long]);
    }
    gone += long;
  }
}
const pines = [];
beside(50, 590, 19, (n, at) => { const p = at(4.8); if (clear(p, 2) && roll(n, 2, 7) > 0.12) { pines.push(p); plant(OVAL, p, 23 + 9 * roll(n, 2, 5)); } });
beside(56, 590, 9, (n, at) => {
  const p = at(4 + 5 * roll(n, 3, 8)), high = 9 + 5 * roll(n, 3, 5);
  if (clear(p, 2) && roll(n, 3, 7) > 0.2 && pines.every(([x, y]) => Math.hypot(x - p[0], y - p[1]) > 9)) plant([ROUND, EVERGREEN, SPREADING][n % 3], p, high);
});

// Kangaroo Point: the slope between the river walk and the apartments, then the gardens around them.
const slope = ring([-65, 413, -70, 455, -100, 460, -113, 455, -134, 448, -192, 435, -218, 439, -238, 450, -257, 455, -309, 455, -368, 453, -407, 448, -407, 439, -381, 422, -290, 415, -244, 422, -225, 421, -147, 411]);
const yards = [
  [38, 476, 35, 503, -4, 505, -8, 476], [24, 520, 24, 538, -27, 541, -27, 523], [-69, 457, -69, 495, -95, 495, -95, 461],
  [-127, 466, -127, 481, -225, 483, -225, 462], [-173, 490, -173, 530, -200, 533, -200, 490], [-204, 530, -204, 537, -255, 541, -255, 525],
  [42, 618, 40, 665, 0, 672, -4, 690, -30, 712, -74, 714, -76, 615, 0, 612], [18, 722, 18, 750, -100, 750, -100, 728],
  [-270, 603, -262, 612, -300, 628, -318, 625, -312, 606], [-262, 631, -262, 700, -274, 722, -315, 722, -318, 650, -290, 634], [-450, 472, -450, 500, -512, 540, -512, 472],
].map(ring);
grove(slope, 6.8, [[0.36, PALM, 10, 16], [0.24, EVERGREEN, 9, 13], [0.2, ROUND, 8, 13], [0.2, SPREADING, 9, 13]]);
yards.forEach((g) => grove(g, 8.6, [[0.25, PALM, 8, 14], [0.25, ROUND, 8, 12], [0.25, SPREADING, 8, 12], [0.15, EVERGREEN, 9, 13], [0.1, OVAL, 9, 13]]));

// A jacaranda that already stands in a grove stays, because it has a list of its own.
const held = within([...groves, ...campus, slope, ...yards].map(plot)), file = readFileSync(join(place, "trees.bin"));
for (let i = 0; i < file.length; i += 6) {
  const at = [file.readInt16LE(i), file.readInt16LE(i + 2)], tree = file.readInt16LE(i + 4);
  if (shapeIn(tree) === JACARANDA && held(at)) plant(JACARANDA, at, tallOf(tree) / 10);
}

// Typical trees that stood in the middle of a path in these two places.
const inWay = paths.flatMap(({ wide, line }) => line.slice(1).map((b, i) => {
  const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, [u, v] = [((b[0] - a[0]) / l) * (wide + 0.8), ((b[1] - a[1]) / l) * (wide + 0.8)];
  return [[a[0] - v, a[1] + u], [b[0] - v, b[1] + u], [b[0] + v, b[1] - u], [a[0] + v, a[1] - u]].map((p) => { const { lat, lon } = from(p); return [lat, lon]; });
})).filter(([[lat, lon]]) => (lat > -27.4797 && lat < -27.4722 && lon > 153.0268 && lon < 153.032) || (lat > -27.4756 && lat < -27.469 && lon > 153.0338 && lon < 153.0376));

export const felled = [
  { why: "A closed grove takes the place of loose typical trees.", rings: [...groves, ...campus] },
  { why: "Palms, figs and shade trees take the place of typical trees.", rings: [slope, ...yards] },
  { why: "The path stays free.", rings: inWay },
].flatMap(({ why, rings }) => rings.map((r) => ({ why, ring: r })));
export const planted = [...byShape].map(([shape, at]) => ({ shape, at }));
