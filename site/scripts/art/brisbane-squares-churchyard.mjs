// The lawn at the corner of Ann and Albert streets. Use the axes and
// floor of the adjoining church so both stairs meet the porch arches.
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { box, mix } from "./london-kit.mjs";
import { shrub } from "./sao-paulo/plants.mjs";

export const churchyard = [-27.467723, 153.023831], angle = 40.5;
const { min, ceil, cos, sin, PI } = Math;
const rail = "metal #454c49", coping = "stone #b4987f", tuff = "ashlar #66554c", brick = "brick #884834";
const lawn = "lawn #809746", step = "stone #bba68e", path = "stone #b89e81";
const corner = -24.88, edge = -16.81, back = -11.49;
const left = -10.68, right = -7.16, toe = -16.41, landing = -10.11;
const outer = (level, x, v) => level(x, v) + 0.82;
const top = (level, x) => mix(outer(level, corner, back), 0.34, min(1, (x - corner) / 7.49));
const stair = level => level((left + right) / 2, toe) + 0.12;

export function churchGarden(d, far, level) {
  // The low stone course turns the corner. Each block of sloping lawn
  // starts just under its coping to avoid gaps at the ends.
  function wall(a, b) {
    const high = ([x, v, h]) => [x, h + 0.01, -v], low = ([x, v]) => [x, level(x, v) - 0.23, -v];
    d.face(tuff, [b[1] - a[1], 0, b[0] - a[0]], low(a), low(b), high(b), high(a));
    d.bar(coping, a, b, 0.37, 0.14);
    if (!far) {
      const course = ([x, v, z]) => [x, v, z - 0.49];
      d.bar("stone #827065", course(a), course(b), 0.075, 0.07);
    }
  }
  function slope(a, b, low, high) {
    const n = ceil(Math.abs(b - a) / (far ? 4 : 1.28));
    for (let i = 0; i < n; i++) {
      const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n);
      d.roof(lawn, low(p), low(q), high(q), high(p));
      wall(low(p), low(q));
    }
  }
  const side = x => [x, edge, outer(level, x, edge)], upper = x => [x, back, top(level, x)];
  slope(corner, -17.39, side, upper);
  for (const [u, b] of [[-17.39, left], [right, 16.41]]) {
    slope(u, b, side, upper);
    d.prism(brick, path, box(u, b, back, -9.25), -1.67, 0.37);
    d.bar(coping, [u, back, 0.38], [b, back, 0.38], 0.19, 0.12);
  }
  wall(side(16.41), upper(16.41));
  const west = v => [corner, v, outer(level, corner, v)];
  wall(west(back), west(edge));
  for (const [a, b] of [[back, -5.23], [5.23, 11.13]]) {
    slope(b, a, west, v => [-17.39, v, 0.34]);
    d.prism(brick, path, box(-17.39, -15.39, a, b), -1.86, 0.35);
  }
  wall([-17.39, 11.13, 0.34], west(11.13));
  // The existing wide flight faces Albert Street. Low brick cheeks
  // and dark handrails stand either side of the last ten treads.
  for (const e of [-1, 1]) {
    const v = e * 5.23, start = west(v);
    const end = [-21.94, v, mix(start[2], 0.34, 2.94 / 7.49)];
    if (e > 0) wall(start, end);
    else wall(end, start);
    for (let j = 0; j < 3; j++) {
      const x = -21.94 + 1.88 * j, h = -0.27 + j * 0.62;
      d.prism(brick, coping, box(x, x + 1.9, v - 0.26, v + 0.26), -1.92, h);
    }
    if (!far) {
      const at = x => [x, e * 4.84, 2.04 + (x + 16.23) * 0.616];
      d.bar(rail, at(-20.36), at(-16.31), 0.073);
      for (const x of [-20.36, -18.35, -16.31]) d.limb(rail, [x, e * 4.84, -1.35], at(x), 0.03);
    }
  }
  // A second stair crosses the grass bank to the return porch.
  const low = stair(level), n = far ? 7 : 14;
  for (let j = 0; j < n; j++) {
    const a = mix(toe, landing, j / n), b = mix(toe, landing, (j + 1) / n), h = mix(low, 1, (j + 1) / n);
    d.prism(brick, step, box(left, right, a, b), low - 0.42, h);
    if (!far) d.bar(coping, [left, a, h], [right, a, h], 0.075, 0.062);
  }
  d.prism(brick, step, box(left, right, landing, -9.31), -1.32, 1);
  for (const x of [left, right]) {
    const at = v => [x, v, mix(low, 1, (v - toe) / (landing - toe))];
    for (let i = 0; i < 4; i++) {
      const a = mix(toe, landing, i / 4), b = mix(toe, landing, (i + 1) / 4);
      d.prism(brick, coping, box(x - 0.23, x + 0.23, a, b), low - 0.31, at(b)[2] + 0.15);
    }
    if (far) continue;
    const bar = v => [x, v, at(v)[2] + 1.04];
    d.bar(rail, bar(toe), bar(landing), 0.07);
    for (let j = 0; j <= 14; j++) {
      const v = mix(toe, landing, j / 14);
      d.limb(rail, at(v), bar(v), j % 7 ? 0.018 : 0.039);
    }
  }
  if (!far) for (const [a, b] of [[-16.7, -12.2], [-6.3, -1.2], [6.4, 11.4]]) {
    for (let i = 0; i <= 7; i++) shrub(d, mix(a, b, i / 7), -11.1, 0.3, 0.6, 0.91 + 0.16 * sin(i), "planting #486637", i);
  }
}

// Set a walking surface on both flights and along the sloping verge.
export function walkGarden(place) {
  const [x, y] = place.flat(churchyard), a = angle * PI / 180;
  const foot = Math.round(10 * groundFrom(place.scene.hills)([x * 2, y * 2])) / 10;
  const at = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)];
  const level = (u, v) => place.up(...at(u, v)) - foot;
  const hold = (p, from, to, half, h) => place.hold({ at: s => at(...p(s)) }, from, to, 0, half, s => h(s) - level(...p(s)));
  const low = stair(level);
  hold(v => [(left + right) / 2, v], toe, landing, 1.8, v => mix(low + 0.11, 1, (v - toe) / (landing - toe)));
  hold(u => [u, 0], -20.82, -16.24, 5.11, u => mix(-1.73, 1, (u + 20.82) / 4.58));
  for (const [a, b] of [[corner, left], [right, 16.41]]) {
    const n = ceil((b - a - 3.6) / 2.1);
    for (let j = 0; j <= n; j++) {
      const u = mix(a + 1.8, b - 1.8, j / n);
      hold(v => [u, v], edge + 1.6, back, 1.8, v => mix(outer(level, u, edge), top(level, u), (v - edge) / (back - edge)));
    }
  }
  for (const v of [-9.68, -7.04, 7.04, 9.24]) {
    hold(u => [u, v], corner + 1.6, -17.39, 1.8, u => top(level, u));
  }
}
