// Nottingham Castle: the sandstone rock with its caves, the walls of the outer bailey, and the palace on top.
// The rock, the terraces and the line and height of every wall come from the Environment Agency's laser scan. So do the plan and the height of the palace. Its windows, columns and railings are drawn after openly licensed photos.
// The map's own ground under the rock is lowered just enough to stay hidden, so run this once after npm run new.
// Run with: node site/scripts/art/nottingham-castle.mjs places/gb/nottingham
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lightShape } from "../../../packages/opencities/src/builder/detail.mjs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { drawRock, landOf, scanAround, sink } from "./crags.mjs";
import { box, sides } from "./masonry.mjs";
import { englandLevels, kit, put } from "./nottingham-kit.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { hypot, max, min, round, PI, cos, sin } = Math;
const [folder] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json");
const HOME = [52.9494, -1.1545], scan = await scanAround(HOME, 200, englandLevels), { ground, top } = scan;

const EDGE = [[82, -23], [86, -40], [84, -50], [70, -54], [62, -60], [52, -71], [38, -71], [28, -67], [18, -60], [5, -59], [-10, -59], [-25, -56], [-35, -51], [-45, -45], [-60, -39], [-75, -34], [-92, -30], [-100, -22], [-112, -15], [-119, -6], [-108, 0], [-100, 3], [-99, 20], [-102, 40], [-104, 60], [-104, 78], [-99, 94], [-86, 106], [-74, 108], [-62, 119], [-40, 126], [-10, 127], [20, 126], [45, 124], [57, 128], [64, 122], [72, 110], [81, 101], [92, 105], [99, 100], [102, 86], [113, 73], [127, 59], [143, 22], [139, 13], [129, 3], [118, -9], [106, -17], [94, -22]];
/** Stone paving around the palace. */
const TERRACE = [[-28, -10], [-12, -36], [4, -45], [27, -41], [34, -31], [39, -18], [22, 8], [9, 27], [-1, 33], [-7, 31], [-2, 26], [-26, 10]];
const WALLS = [
  [[54.7, 128.6], [63.5, 114.9], [75.6, 97.7], [77.8, 95.8], [80.9, 96.1], [87.6, 99.9], [92.2, 100.9], [95.4, 98.1], [95.4, 93.8], [92.3, 91.2], [98.1, 80.7], [105.8, 68.4], [115, 57.1], [135.1, 20.8], [137.1, 18.1], [134.4, 15.4], [111.1, 4.7], [101.4, -2.8], [98.4, -1.2], [73.2, -8.4]],
  [[-80, 30.1], [-56.7, 11.6], [-41.8, -3.6], [-27.9, -14.3], [-13.7, -35.4], [-12.5, -38], [-1.6, -42.4], [4.1, -47.2], [13.2, -45.7], [27.6, -42.8], [32.4, -38.3], [36.4, -30.2], [40.6, -18.3]],
];
const RAILING = [[40.6, -18.3], [23.9, 6.8], [10, 27.3], [2.8, 31.3]];
const STONE = "#9f8f70", COPING = "#887a61";

const scene = sink(read("scene.json"), center, scan, [{ edge: EDGE, under: (q) => (inside(q, TERRACE) ? 0.15 : 0.4) }]), land = landOf(scene, center, scan), low = scene.hills.low ?? 0;
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));

// The model's own spot is at the foot of the rock, because from far away the map lays every corner below it flat on the ground.
const AT = [38, -76], base = land(AT);
const { g, normals, at3, plain, coverAt } = drawRock(scan, land, {
  edge: EDGE, at: AT, base, built: [...WALLS, RAILING], masonry: STONE, rough: 1.5, columns: 0.35,
  rock: ["#6b5c45", "#7d6b4f", "#8d7b5b", "#9c8a68", "#aa9875"], grass: ["#5a7a3f", "#648446", "#51703a"], scrub: ["#456038", "#506b3e"],
  paved: (q) => (inside(q, TERRACE) ? "concrete #8d8678" : null),
});
/** The walls and caves once more, for the light version. */
const walls = shape();
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const block = (mat, a, b, thick, h0, h1) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [((b[1] - a[1]) / l) * thick / 2, (-(b[0] - a[0]) / l) * thick / 2], ring = (h) => [[a, 1], [b, 1], [b, -1], [a, -1]].map(([q, k]) => at3([q[0] + n[0] * k, q[1] + n[1] * k, h])); for (const to of [g, walls]) to.skin(mat, [ring(h0), ring(h1)]); };
for (const line of WALLS) for (let i = 0; i + 1 < line.length; i++) {
  const [a, b] = [line[i], line[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(long / 2.5)), on = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], out = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long];
  const across = (k, list) => { const [x, y] = on((k + 0.5) / n); return list.map((d) => [x + out[0] * d, y + out[1] * d]); }, sills = Array.from({ length: n }, (_, k) => max(...across(k, [-3, 3]).map((q) => ground(...q))));
  // The wall ends as high as the scan's highest echo beside it, but a tree over it doesn't count.
  const tops = sills.map((sill, k) => min(sill + 1.5, max(sill + 0.9, ...across(k, [-1, -0.5, 0, 0.5, 1]).map((q) => top(...q) ?? 0)))), calm = tops.map((_, k) => middle(tops.slice(max(0, k - 2), k + 3)));
  for (let k = 0; k < n; k++) { const [p, q] = [on(k / n), on((k + 1) / n)], foot = min(...across(k, [-3, -2, -1, 0, 1, 2, 3]).map((r) => ground(...r))); block(`ashlar ${STONE}`, p, q, 0.9, foot - 1, calm[k]); block(`stone ${COPING}`, p, q, 1.15, calm[k] - 0.02, calm[k] + 0.18); }
}
// A stone railing runs along the terrace in front of the palace.
for (let i = 0; i + 1 < RAILING.length; i++) { const [a, b] = [RAILING[i], RAILING[i + 1]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2.4)), on = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)]; for (let k = 0; k < n; k++) { const [p, q] = [on(k / n), on((k + 1) / n)], h = max(ground(...p), ground(...q)); block(`stone ${STONE}`, p, on((k + 0.16) / n), 0.5, h - 1, h + 1.15); block(`stone ${STONE}`, p, q, 0.36, h - 1, h + 0.3); block(`stone ${STONE}`, p, q, 0.42, h + 0.85, h + 1.05); } }
// Mouths of caves along the foot of the rock. Their places are read off photos, so they are only about right.
for (const [x, wide, tall, sill] of [[-44, 2.4, 2.4, 0.2], [-37, 1.6, 2, 3.2], [-28, 1.8, 1.9, 0.2], [-24, 1.4, 1.7, 0.4], [-8, 1.6, 1.8, 2.6], [12, 2, 2.2, 0.1], [36, 1.7, 2, 0.2], [44, 3.2, 3, 0.1], [49, 1.5, 1.6, 4]]) {
  let y = -85; while (y < 0 && ground(x, y + 1) < ground(x, y - 3) + 2.2) y += 0.25;
  const foot = ground(x, y - 3), h0 = foot + sill; while (y < 0 && ground(x, y) < h0 + tall * 0.6) y += 0.1;
  const slope = [ground(x + 2, y) - ground(x - 2, y), ground(x, y + 2) - ground(x, y - 2)], l = hypot(...slope) || 1, n = slope.map((v) => -v / l), ring = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI; return [cos(a) * wide / 2, tall * (0.45 + 0.55 * sin(a))]; }), all = [[-wide / 2, 0], [wide / 2, 0], ...ring], spot = ([u, v], d) => at3([x - n[1] * u + n[0] * d, y + n[0] * u + n[1] * d, h0 + v]);
  for (let i = 1; i + 1 < all.length; i++) for (const to of [g, walls]) to.tri("paint #2b241c", spot(all[0], 1.5), spot(all[i], 1.5), spot(all[i + 1], 1.5));
  all.forEach((a, i) => { const b = all[(i + 1) % all.length]; g.quad("paint #3a3026", spot(a, -2.5), spot(b, -2.5), spot(b, 1.5), spot(a, 1.5)); });
}
// The palace. Its long front looks northeast over the outer bailey, and two wings stand around the court behind it.
{
  const k = kit(), W = "ashlar #9c8b6c", TRIM = "stone #ad9d7e", DARK = "stone #87785e", LEAD = "lead #7f8385";
  const PLAN = [[-31.2, -28], [-7, -28], [-7, -12.3], [9.9, -12.3], [9.9, -27.6], [31.3, -27.6], [31.3, 0], [-31.2, 0]], all = sides(PLAN), BAYS = [3, 2, 3, 2, 3, 4, 11, 4], TOP = 12.4;
  all.forEach((f, i) => {
    const n = BAYS[i], part = (f.long - (i === 6 ? 2.4 : 1.6)) / n, front = i === 6, at = Array.from({ length: n }, (_, j) => (j - (n - 1) / 2) * part), holes = [];
    at.forEach((u, j) => {
      const door = i === 2 && j === 1;
      if (i !== 2) holes.push(k.hole(f, u, 1.5, 1.2, 3.4, { bar: DARK }));
      holes.push(k.hole(f, u, 1.65, door ? 5 : 5.5, 8.4, { cross: 2 }), ...(door ? [] : [k.hole(f, u, 1.1, 10, 11.6, { arch: true })]));
      k.frame(TRIM, f, u, 1.65, 5.5, 8.4, 0.3, 0.16);
      if (!door) k.frame(TRIM, f, u, 1.5, 9.9, 11.65, 0.16, 0.1);
      if (front || door) k.pediment(TRIM, f, u, 2.9, 8.75, 0.7, 0.5, door || j % 2 === 1); else k.block(TRIM, f, u - 1.35, u + 1.35, 8.7, 8.95, 0, 0.4);
      if (front) k.balustrade(TRIM, f, u - 1.2, u + 1.2, 4.75, 0.85, { d: 0.65, pier: 9, thick: 0.6, step: 0.42, wide: 0.3 });
    });
    k.wall(W, f, -f.long / 2, f.long / 2, -2, TOP, 0, holes);
    k.block(TRIM, f, -f.long / 2, f.long / 2, 4.5, 4.75, 0, 0.18);
    // Large blocks at the corners, long and short by turns.
    if (!front) for (const e of [-1, 1]) for (let y = 0, j = 0; y < 12; y += 0.6, j++) { const a = (e * f.long) / 2, b = a - e * (j % 2 ? 0.6 : 1); k.block(DARK, f, min(a, b), max(a, b), y, y + 0.5, 0, 0.08); }
    // Tall half columns stand between the windows of the front.
    if (front) for (let j = 0; j <= n; j++) { const u = (j - n / 2) * part; if (j === 0 || j === n) k.block(TRIM, f, u - 0.5, u + 0.5, 4.75, 12.2, 0, 0.3); else { k.block(TRIM, f, u - 0.65, u + 0.65, 0, 4.75, 0, 0.6); k.column(TRIM, f, u, 4.75, 12.2, 0.5, 0.2); } }
    k.row(DARK, f, -f.long / 2, f.long / 2, 0.75, 0.32, 12.45, 12.75, 0, 0.6);
    k.balustrade(TRIM, f, -f.long / 2, f.long / 2, 13.1, 1.35, { d: 0.05, pier: part });
  });
  k.ledge(TRIM, PLAN, [[0, 12.2], [0.35, 12.35], [0.35, 12.75], [0.85, 12.85], [0.95, 13.1], [0, 13.15]]);
  k.lid(LEAD, PLAN, 13.15);
  // Long skylights over the galleries.
  for (const [x0, x1, y0, y1] of [[-28, 28, -7.6, -4.6], [-28, -11, -18.5, -15], [-28, -11, -25.5, -22.5], [13, 17, -25, -14], [23, 27, -25, -14]]) { const flat = x1 - x0 > y1 - y0, c = flat ? (y0 + y1) / 2 : (x0 + x1) / 2, q = (x, n, y) => [x, y, -n], h = 14.7, b = 13.4; k.s.skin(LEAD, [13.1, b].map((y) => box(x0, x1, y0, y1).map(([x, n]) => q(x, n, y))), { cap: false }); const R = flat ? [q(x0 + 1, c, h), q(x1 - 1, c, h)] : [q(c, y0 + 1, h), q(c, y1 - 1, h)], [A, B, C, D] = box(x0, x1, y0, y1).map(([x, n]) => q(x, n, b)), G = "slate #6f7f88"; if (flat) { k.s.quad(G, A, B, R[1], R[0]); k.s.quad(G, C, D, R[0], R[1]); k.s.tri(G, B, C, R[1]); k.s.tri(G, D, A, R[0]); } else { k.s.quad(G, B, C, R[1], R[0]); k.s.quad(G, D, A, R[0], R[1]); k.s.tri(G, A, B, R[0]); k.s.tri(G, C, D, R[1]); } }
  // The curved walk with columns around the entrance.
  const N = 12, curve = (t, d = 0) => { const x = mix(-7, 9.9, t); return [x, -19.2 + 4 * sin(t * PI) + d]; };
  for (let i = 0; i < N; i++) { const [a, b] = [curve(i / N), curve((i + 1) / N)], q = ([x, n], y) => [x, y, -n]; k.s.quad(TRIM, q(a, 3.9), q(b, 3.9), q(b, 4.7), q(a, 4.7)); k.s.quad(DARK, q(b, 3.9), q(a, 3.9), q([a[0], -12.3], 3.9), q([b[0], -12.3], 3.9)); k.s.quad(LEAD, q(a, 4.7), q(b, 4.7), q([b[0], -12.3], 5), q([a[0], -12.3], 5)); }
  for (let i = 0; i <= 7; i++) { const [x, n] = curve(0.04 + (0.92 * i) / 7, 0.35); k.turned(TRIM, x, n, [[0.4, -0.2], [0.4, 0.25], [0.29, 0.4], [0.25, 3.5], [0.42, 3.75], [0.42, 3.95]], 10); }
  k.pane("paint #4b3a2c", all[2], -1, 1, 0, 3, 0.06);
  // Model east is along the front, toward the southeast.
  k.turn(-56.4);
  // The middle of the front, as the scan has it.
  const N0 = [-2.5, 28], along = [0.5535, -0.8329], AT2 = [N0[0] + along[0] * 31.2, N0[1] + along[1] * 31.2], floor0 = 64.4;
  k.raise(floor0 - land(AT2));
  console.log("palace", round(k.count()), "triangles, floor", (floor0 - land(AT2)).toFixed(2), "over the map");
  await put(folder, k.save(), {
    id: "nottingham-castle", name: "Nottingham Castle", building: "w16459858", replaces: ["w246736373"], at: scan.from(AT2).map((v) => +v.toFixed(6)),
    notes: "Drawn in code by site/scripts/art/nottingham-castle.mjs. The plan and height come from the Environment Agency's laser scan. Windows, columns, railings and colors are drawn after openly licensed photos on Geograph, so their sizes are estimates.",
  });
}
// The palace takes the place of the map's own block, so the rock comes after it.
const rock = await put(folder, glb({ sets: g.sets, normals }), {
  id: "castle-rock", name: "Nottingham Castle", building: "w16459858", partly: true, at: scan.from(AT).map((v) => +v.toFixed(6)),
  notes: "Drawn in code by site/scripts/art/nottingham-castle.mjs. Every meter of the Environment Agency's laser scan is a corner of the rock, and every wall has the line and height that the scan shows. The colors and the places of the cave mouths are estimated from openly licensed photos.",
});
// People stand on the light version, even while the detailed one shows. Simplified color by color, it gets gaps that people fall through. So its ground is made in one color, without gaps, and painted afterward. It is simplified at twice its size, so it stays closer to the real ground.
{
  const FINER = 2, light = async (sets, k) => { const { corners, faces } = await lightShape((await readGlb(glb({ sets: new Map([...sets].map(([m, p]) => [m, p.map((v) => v * k)])), normals: new Map() }))).soup), sum = [0, 0, 0]; return { spots: corners.map((v, i) => round((sum[i % 3] += v) / k)), faces }; };
  const [land1, stones] = [await light(plain.sets, FINER), await light(walls.sets, 1)], colors = new Map(), paint = (color, list) => { if (!colors.has(color)) colors.set(color, []); colors.get(color).push(...list); };
  for (const [, , ...f] of land1.faces) for (let i = 0; i < f.length; i += 3) {
    const three = f.slice(i, i + 3), q = [0, 2].map((j) => three.reduce((v, c) => v + land1.spots[c * 3 + j], 0) / 30 + AT[j / 2]);
    paint((coverAt(q) ?? "cliff #8d7b5b").split(" ")[1], three);
  }
  for (const [color, , ...f] of stones.faces) paint(color, f.map((c) => c + land1.spots.length / 3));
  const spots = [...land1.spots, ...stones.spots];
  Object.assign(rock, { corners: spots.map((v, i) => v - (spots[i - 3] ?? 0)), faces: [...colors].map(([color, list]) => [color, "plain", ...list]) });
  saveModel(folder, rock);
  writeFileSync(join(folder, "scene.json"), JSON.stringify(addToScene(read("scene.json"), rock, center)));
}
