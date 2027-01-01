// The Théâtre des Lices in Albi: a front of pale stone from 1892 with three arched windows, before a hall of red brick.
//   BY=your-github-username node site/scripts/art/albi-lices.mjs FOLDER
// The plan comes from OpenStreetMap, and the heights of its roofs from IGN's laser scan, LiDAR HD (Licence Ouverte 2.0).
// The front is measured in an open photo that looks straight at it. The sides and the back are estimated. SOURCES.md lists the photos.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the model, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/albi", import.meta.url).pathname, k = masonry(), { s } = k;
const STONE = "ashlar #ddd3bd", TRIM = "stone #e6dcc7", RED = "stone #a97a64", BRICK = "brick #ad5b41", TILE = "tile #a65a42", SLATE = "slate #5a606b", BLUE = "paint #7f9fc0", GLASS = "glass #4b5963", STEP = "stone #c9c4b8", LAMP = "lamp #ffdf9e", IRON = "metal #2c2f33";
// Plans are [right, back] in meters from the middle of the front, as someone before it sees them. Heights are above the street, and T is the landing at the doors.
const T = 1, FRONT = box(-6.4, 6.4, 0, 6), WINGS = box(-10.2, 10.2, 2.8, 9), HALL = box(-10.2, 10.2, 7, 34.5);
/** A roof surface through [right, back, up] corners, facing up. */
const roof = (m, ...p) => { const [a, b, c, d] = p, turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0, q = (turn ? p : [...p].reverse()).map(([x, n, y]) => [x, y, -n]); if (d) s.quad(m, ...q); else s.tri(m, ...q); };
const bars = (h, e, list) => { for (const [u0, u1, y0, y1] of list) k.block(BLUE, h.f, u0, u1, y0, y1, e, e + 0.07); };

{ // The stone front
  const [f, right, , left] = sides(FRONT), bays = [-2.72, 0, 2.72], w = 0.94;
  k.wall(STONE, f, -6.4, 6.4, -2, T + 4.7, 0, bays.map((c) => ({ f, u0: c - w, u1: c + w, y0: T, y1: T + 3.6, deep: 0.55, arch: true, rise: 0.75, fill: (h, e) => { k.pane(GLASS, f, c - w, c + w, T, T + 3.6, e); bars(h, e, [[c - w, c + w, T + 2.45, T + 2.6], [c - 0.05, c + 0.05, T, T + 2.5], [c - w, c - w + 0.1, T, T + 2.9], [c + w - 0.1, c + w, T, T + 2.9]]); } })));
  for (const [a, b] of [[-6.4, -3.66], [-1.78, -0.94], [0.94, 1.78], [3.66, 6.4]]) k.block(RED, f, a, b, -2, T + 0.6, 0, 0.1);
  // Long joints in the ground floor, and a keystone over each door
  for (let y = T + 0.95; y < T + 4.5; y += 0.42) for (const [a, b] of y < T + 3.4 ? [[-6.4, -3.75], [-1.7, -1.02], [1.02, 1.7], [3.75, 6.4]] : [[-6.4, 6.4]]) k.block(TRIM, f, a, b, y, y + 0.34, 0, 0.05);
  for (const c of bays) k.slab(TRIM, f, [[c - 0.18, T + 3.55], [c + 0.18, T + 3.55], [c + 0.28, T + 4.45], [c - 0.28, T + 4.45]], 0, 0.2);
  k.ledge(TRIM, FRONT, [[0, T + 4.65], [0.12, T + 4.75], [0.38, T + 4.95], [0.38, T + 5.08], [0, T + 5.14]]);
  k.wall(TRIM, f, -6.4, 6.4, T + 5.1, T + 11.2, -0.1, bays.map((c) => ({ f, u0: c - w, u1: c + w, y0: T + 5.1, y1: T + 9, deep: 0.7, arch: true, fill: (h, e) => {
    k.pane(GLASS, f, c - w, c + w, T + 5.1, T + 9, e); bars(h, e, [[c - w, c + w, T + 7.5, T + 7.75], [c - 0.09, c + 0.09, T + 5.1, T + 7.6], [c - w, c - w + 0.14, T + 5.1, T + 8.1], [c + w - 0.14, c + w, T + 5.1, T + 8.1], [c - w, c + w, T + 6.35, T + 6.41], [c - w, c + w, T + 6.95, T + 7.01]]);
    k.hoop(BLUE, f, [c, T + 8.28], [[0.6, e], [0.6, e + 0.09], [0.45, e + 0.09], [0.45, e]], 20); k.hoop(BLUE, f, [c, T + 8.06], [[w, e], [w, e + 0.08], [w - 0.13, e + 0.08]], 16, 0, 0.5);
  } })));
  for (const c of bays) {
    k.hoop(TRIM, f, [c, T + 8.06], [[1.34, -0.1], [1.34, 0.12], [1.16, 0.12], [1.16, 0.04], [w, 0.04], [w, -0.1]], 20, 0, 0.5); k.block(TRIM, f, c - 0.16, c + 0.16, T + 8.95, T + 9.65, -0.1, 0.24);
    k.block(TRIM, f, c - 1.1, c + 1.1, T + 5.12, T + 5.26, 0.02, 0.3); k.block(TRIM, f, c - 1.1, c + 1.1, T + 5.78, T + 5.92, 0.02, 0.3); k.row(TRIM, f, c - 1, c + 1, 0.22, 0.12, T + 5.26, T + 5.78, 0.08, 0.22);
  }
  for (const u of [-4.08, -1.36, 1.36, 4.08]) {
    k.block(TRIM, f, u - 0.3, u + 0.3, T + 5.12, T + 5.98, -0.1, 0.36); k.turned(TRIM, u, -0.12, [[0.25, T + 5.98], [0.25, T + 6.1], [0.2, T + 6.18], [0.18, T + 7.55], [0.24, T + 7.62], [0.29, T + 7.85]], 12); k.block(TRIM, f, u - 0.36, u + 0.36, T + 7.85, T + 8.08, -0.1, 0.34);
  }
  for (const u of [-5.95, -4.98, 4.98, 5.95]) { k.block(TRIM, f, u - 0.42, u + 0.42, T + 5.12, T + 5.95, -0.1, 0.2); k.block(TRIM, f, u - 0.34, u + 0.34, T + 5.95, T + 9.4, -0.1, 0.1); for (const [g, y] of [[0.36, 9.4], [0.4, 9.62], [0.45, 9.85]]) k.block(TRIM, f, u - g, u + g, T + y, T + y + 0.2, -0.1, g - 0.2); }
  for (const f2 of [right, left]) { k.wall(STONE, f2, -f2.long / 2, f2.long / 2, -2, T + 11.2, 0); }
  k.ledge(TRIM, FRONT, [[0, T + 10.05], [0.14, T + 10.1], [0.14, T + 10.35], [0.05, T + 10.4], [0.05, T + 11.05], [0.2, T + 11.15], [0.2, T + 11.45], [0.75, T + 11.6], [0.9, T + 11.95], [0, T + 12.05]]);
  for (const g of [f, right, left]) k.row(TRIM, g, -g.long / 2, g.long / 2, 0.36, 0.18, T + 11.2, T + 11.5, 0.15, 0.5);
  for (const u of [-1.36, 1.36]) k.block(TRIM, f, u - 0.2, u + 0.2, T + 10.35, T + 11.15, 0.05, 0.4);
  k.block(STONE, f, -6.4, 6.4, T + 12, T + 12.6, -0.6, 0); k.block(TRIM, f, -6.5, 6.5, T + 12.6, T + 12.75, -0.7, 0.1);
  for (const u of [-5.05, 5.05]) k.square(TRIM, u, 0.35, [[0.34, T + 12.7], [0.3, T + 13.1], [0.36, T + 13.2], [0.26, T + 13.6]]);
  // The gable with the name, two scrolls beside it, and a lyre on top
  k.block(TRIM, f, -1.75, 1.75, T + 12, T + 13.75, -0.6, 0.12); k.block(STONE, f, -1.1, 1.1, T + 12.95, T + 13.5, 0.12, 0.17); k.slab(TRIM, f, [[-0.32, T + 12.7], [0, T + 12.1], [0.32, T + 12.7], [0.32, T + 12.85], [-0.32, T + 12.85]], 0.12, 0.3);
  k.block(TRIM, f, -2, 2, T + 13.75, T + 13.95, -0.7, 0.28); const arc = (r, h) => Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [r * Math.cos(a), T + 13.95 + h * Math.sin(a)]; });
  k.slab(STONE, f, arc(1.7, 0.85), -0.6, 0.1); { const a = arc(2, 1.12), b = arc(1.7, 0.85); for (let i = 0; i < 14; i++) k.slab(TRIM, f, [a[i], a[i + 1], b[i + 1], b[i]], -0.65, 0.3); }
  for (const e of [-1, 1]) { k.slab(TRIM, f, [[e * 1.75, T + 12.7], [e * 2.9, T + 12.7], [e * 2.55, T + 13], [e * 2.05, T + 13.2], [e * 1.75, T + 13.75]], -0.45, 0.05); k.hoop(TRIM, f, [e * 2.6, T + 12.98], [[0.3, 0.05], [0.3, 0.16], [0.08, 0.16]], 14); }
  k.block(TRIM, f, -0.28, 0.28, T + 14.6, T + 15.05, -0.3, 0.25); for (const e of [-1, 1]) k.slab(TRIM, f, [[e * 0.12, T + 15.05], [e * 0.42, T + 15.3], [e * 0.36, T + 15.85], [e * 0.22, T + 15.85], [e * 0.24, T + 15.35]], -0.12, 0.08); k.block(TRIM, f, -0.4, 0.4, T + 15.8, T + 15.92, -0.12, 0.08);
  for (const u of [-5.55, 5.55]) { k.block(IRON, f, u - 0.04, u + 0.04, T + 4, T + 4.1, 0, 0.55); k.square(LAMP, u, -0.5, [[0.1, T + 3.05], [0.2, T + 3.6]]); k.square(IRON, u, -0.5, [[0.26, T + 3.6], [0.05, T + 3.95]]); k.block(TRIM, f, u - 0.42, u + 0.42, T + 1.3, T + 2.5, 0, 0.12); k.block(GLASS, f, u - 0.26, u + 0.26, T + 1.45, T + 2.3, 0.12, 0.14); }
  // Wide steps on three sides of the landing
  for (let i = 0; i < 6; i++) { const e = 0.4 * i, plan = box(-6.6 - e, 6.6 + e, -4 - e, 0.1), y = T - (i * T) / 6; k.ledge(STEP, plan, [[0, -1.5], [0, y]]); k.lid(STEP, plan, y); }
}

/** Brick walls with windows in rows. `at` gives, for each side, how far right of its middle each window is. */
function brick(plan, high, at, rows) {
  sides(plan).forEach((f, i) => {
    const h = f.long / 2, holes = (at[i] ?? []).flatMap((c) => rows.map(([y0, y1]) => ({ f, u0: c - 0.5, u1: c + 0.5, y0, y1, deep: 0.25, arch: true, rise: 0.22, fill: (q, e) => { k.pane(GLASS, f, q.u0, q.u1, y0, y1, e); bars(q, e, [[c - 0.05, c + 0.05, y0, y1 - 0.02], [c - 0.5, c - 0.42, y0, y1 - 0.2], [c + 0.42, c + 0.5, y0, y1 - 0.2], [c - 0.5, c + 0.5, y0 + (y1 - y0) * 0.6, y0 + (y1 - y0) * 0.6 + 0.07]]); } })));
    k.wall(BRICK, f, -h, h, -2, high, 0, holes);
    for (const { u0, u1, y0, y1 } of holes) { k.block(TRIM, f, u0 - 0.28, u1 + 0.28, y0 - 0.25, y0, 0, 0.14); k.block(TRIM, f, u0 - 0.24, u0, y0, y1 - 0.1, 0, 0.07); k.block(TRIM, f, u1, u1 + 0.24, y0, y1 - 0.1, 0, 0.07); k.block(TRIM, f, u0 - 0.3, u1 + 0.3, y1, y1 + 0.28, 0, 0.12); k.block(TRIM, f, (u0 + u1) / 2 - 0.12, (u0 + u1) / 2 + 0.12, y1 - 0.05, y1 + 0.42, 0, 0.18); }
    for (const e of [-1, 1]) k.block(TRIM, f, Math.min(e * h, e * (h - 0.5)), Math.max(e * h, e * (h - 0.5)), T + 5.1, Math.min(high, T + 8.1), 0, 0.07);
  });
  k.ledge(RED, plan, [[0.1, -2], [0.1, T + 0.6], [0, T + 0.7]]); if (high > T + 5) k.ledge(TRIM, plan, [[0, T + 4.5], [0.1, T + 4.55], [0.1, T + 4.95], [0.2, T + 5.05], [0, T + 5.15]]);
  k.ledge(TRIM, plan, [[0, high - 0.85], [0.08, high - 0.8], [0.08, high - 0.45], [0.35, high - 0.25], [0.45, high], [-0.3, high + 0.05]]);
}
const two = [[T + 1.4, T + 3.2], [T + 5.9, T + 7.9]], along = (n, long) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * long);
brick(WINGS, 9.8, [[-8.35, 8.35], [-0.9], [], [0.9]], two);
s.skin(SLATE, [lift(grow(WINGS, 0.2), 9.82), lift(grow(WINGS, -0.75), 11.7)], { cap: false }); s.skin(TILE, [lift(grow(WINGS, -0.65), 11.7), lift(grow(WINGS, -2.6), 12.3)]);
{ const [f] = sides(WINGS); for (const u of [-8.35, 8.35]) { k.block(TRIM, f, u - 0.35, u + 0.35, 10.3, 11.4, -0.9, -0.15); k.block(GLASS, f, u - 0.22, u + 0.22, 10.42, 11.28, -0.15, -0.13); } }
brick(HALL, 13.2, [[], [-10.5, -7, 8, 11.5], [], [-11.5, -8, 7, 10.5]], [...two, [T + 9.4, T + 10.9]]);
brick(box(-14.2, -10.2, 17.9, 24.8), 11.4, [[], [], [], along(2, 6.9)], two); brick(box(10.2, 14, 18.1, 25), 11.3, [[], along(2, 6.9), [], []], two); brick(box(-13.6, -10.2, 24.8, 33.9), 6.6, [[], [], [], along(3, 9)], [two[0]]); brick(box(-9.4, 9.4, 34.5, 38.5), 9.8, [[], [0], along(5, 17), [0]], two);
roof(TILE, [-14.6, 17.5, 11.4], [-14.6, 25.2, 11.4], [-10.2, 25.2, 12.3], [-10.2, 17.5, 12.3]); roof(TILE, [14.4, 17.7, 11.3], [14.4, 25.4, 11.3], [10.2, 25.4, 12.2], [10.2, 17.7, 12.2]); roof(TILE, [-14, 24.8, 6.6], [-14, 34.2, 6.6], [-10.2, 34.2, 7.6], [-10.2, 24.8, 7.6]); roof(TILE, [-9.8, 38.9, 9.8], [9.8, 38.9, 9.8], [9.8, 34.5, 10.8], [-9.8, 34.5, 10.8]);

{ // The hall's roof rises from three sides to a ridge, and runs on over the front.
  const K = [0, 17, 18.2], F = [0, 0.6, 13.7], R = [0, 34.5, 18.2];
  for (const e of [-1, 1]) { const a = [e * 6.3, 0.6, 13.1], b = [e * 10.6, 7, 13.2], c = [e * 10.6, 34.5, 13.2]; roof(TILE, F, K, a); roof(TILE, a, K, b); roof(TILE, b, K, R, c); k.slab(STONE, sides(FRONT)[e > 0 ? 1 : 3], [[-3, T + 11.9], [3, T + 11.9], [3, 13.15], [-3, 13.1]], -0.4, -0.1); }
  const back = sides(HALL)[2]; k.slab(BRICK, back, [[-10.2, 13], [10.2, 13], [0, 18.2]], -0.3, 0);
  // Two pale walls stand a little above the tiles.
  for (const d of [25, 34.3]) for (const e of [-1, 1]) { const f = sides(box(-10.2, 10.2, d, d + 0.45))[0]; k.slab(TRIM, f, [[0, 18], [e * 10.6, 13], [e * 10.6, 13.6], [0, 18.65]], -0.45, 0); }
  k.square(TRIM, 0.4, 18.4, [[0.85, 17], [0.85, 20.2], [1.05, 20.3], [1.05, 20.45]]); k.square(SLATE, 0.4, 18.4, [[1.1, 20.45], [0.05, 21.2]]);
  for (const f of sides(box(-0.45, 1.25, 17.55, 19.25))) for (let y = 18.6; y < 20; y += 0.22) k.block(STONE, f, -0.65, 0.65, y, y + 0.1, 0, 0.07);
}
for (const list of s.sets.values()) for (let i = 2; i < list.length; i += 3) list[i] += 19;
k.turn(-80.9);
fs.mkdirSync(folder, { recursive: true }); const file = `${folder}/albi-lices.glb`; fs.writeFileSync(file, k.save());
await addLandmark(PLACE, file, { building: "w75149007", name: "Théâtre des Lices", by: BY, at: [43.925624, 2.148941], source: "https://www.openstreetmap.org/way/75149007", license: "ODbL-1.0", credit: "OpenStreetMap contributors",
  notes: "Drawn in code by site/scripts/art/albi-lices.mjs. The plan comes from OpenStreetMap, and the heights of the roofs are measured in the laser scan of IGN, LiDAR HD. The front is measured in an open photo that looks straight at it. The windows at the sides and the back are estimated." }, console.log);
