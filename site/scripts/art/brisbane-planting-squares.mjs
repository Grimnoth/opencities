// Tree positions in metres across the two squares and towards Ann Street.
import { CONE, PALM, SPREADING } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { origin, turn } from "./brisbane-squares-terrace.mjs";

const { PI, sin, cos } = Math, a = turn * PI / 180;
const east = 111320 * cos(-27.469 * PI / 180);
const point = (u, v) => [origin[0] + (u * sin(a) + v * cos(a)) / 111320,
  origin[1] + (u * cos(a) - v * sin(a)) / east];
const ring = (w, v, t) => [point(-w, v), point(w, v), point(w, t), point(-w, t)];
const tree = ([u, v, h]) => [...point(u, v), h];

export const felled = [
  { why: "The lower lawns have two bottle trees in the paving model and rows of palms and pines.", ring: ring(28.5, -69, -2) },
  { why: "The open lawn of Post Office Square has trees on each side.", ring: ring(16.9, -191, -99) },
];
// The date palms in the park are part of its model.
const palms = [
  [-9.2, -184.3, 11.8], [9.12, -185.1, 12.4], [-4, -186.4, 9.6], [6.72, -187.8, 8.2],
];
const pines = [], shade = [];
for (const e of [-1, 1]) {
  for (const [v, height] of [[-13, 12.1], [-21, 13.1], [-30, 11.7], [-37.8, 10.4], [-44.4, 11.1], [-51.8, 12.6], [-59, 11.8]]) {
    pines.push([e * 24.5, v + e * 0.36, height + e * 0.32]);
  }
  for (const [v, height] of [[-112, 6.8], [-120, 6.3], [-129, 7.25], [-145, 7.7], [-153.2, 7.45], [-162, 7.6], [-170.6, 6.9]]) {
    shade.push([e * 12, v + e * 0.3, height + e * 0.44]);
  }
  shade.push([e * 5.9, -207.3, 8.51]);
}
export const planted = [
  { shape: PALM, at: palms.map(tree) },
  { shape: CONE, at: pines.map(tree) },
  { shape: SPREADING, at: shade.map(tree) },
];

// Two typical trees put in the paving on the church corner of King George Square.
for (const [x, y] of [[-509.5, 88.5], [-505.5, 91.5]]) {
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
    [-27.469 + (y + b) / 111320, 153.029 + (x + a) / east]);
  felled.push({ why: "The paved corner opposite Albert Street Uniting Church is clear.", ring });
}

// The two trees at the foot of the wide stair have grown over the kerb.
const nearChurch = (x, v, h) => {
  const a = -48.8 * PI / 180;
  return [-27.468664 + (x * sin(a) + v * cos(a)) / 111320,
    153.02894 + (x * cos(a) - v * sin(a)) / east, h];
};
planted.push({ shape: SPREADING, at: [nearChurch(-34.14, -9, 9.7), nearChurch(-34.32, 10.2, 9.6)] });
