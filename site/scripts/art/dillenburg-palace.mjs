// The Stadtschloss in Dillenburg: a long white palace with red window surrounds, a slate mansard roof with two rows of dormers, and a tower at its east end over an arched passage.
// Its walls, roof and heights are from Hesse's survey office (LoD2). The windows, dormers, balcony and archway are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-palace.mjs dillenburg-palace.glb
import { readFileSync, writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).schloss, t = survey(Number(process.argv[3] ?? 0)), { abs, atan2, PI } = Math;
const WHITE = "paint #eeebe2", FOOT = "stone #c9c2b4", RED = "paint #9c3f37", ROOF = "slate #6c6f74", DARK = "slate #55585d", FRAME = "paint #f4f2ec", IRON = "metal #3b3d40", PALE = "paint #dcd8cc";
const style = { trim: RED, wide: 0.22, bars: [2, 4], frame: FRAME };

// The garden front faces south-southeast, from its west end to the tower's east end.
const A = [-17.79, -12.31], B = [22.63, 0.58], f = t.wall(A, B), L = f.long, at = (x, y, o = 0) => f.at(x, y, o + 0.12), TOWER = 36.35;
const onFront = (w) => w.every(([e, n]) => abs((e - A[0]) * f.u[1] - (n - A[1]) * f.u[0]) < 0.7);
for (const p of parts) t.walls({ walls: p.walls.filter((w) => !onFront(w)) }, [[-99, FOOT], [1, WHITE]], [], 4, { every: 3.1, wide: 1.25, style, levels: [[1.6, 4.3], [7.1, 9.8]] });
for (const p of parts) t.roofs(p, ROOF);

const axes = [2.8, 6, 9.1, 12.1, 17.7, 20.4, 22.9, 26.9, 29.4];
t.facade(at, [[0, -4], [L, -4], [L, 15.17], [TOWER, 15.17], [TOWER, 11.54], [0, 11.54]], [[-99, FOOT], [0.9, WHITE]], [
  ...axes.flatMap((x) => [[x, 1.25, 1.6, 4.3, style], [x, 1.25, 7.1, 9.8, style]]),
  [15, 1.5, 0.5, 4.3, { ...style, bars: [2, 3] }], [15, 1.25, 7.1, 9.8, style],
  // The doors onto the balcony, the windows below it and the passage through the tower.
  ...[31.9, 34.3].flatMap((x) => [[x, 1.1, 1.6, 4.3, style], [x, 1.1, 6.2, 9.8, style]]),
  [37.3, 1.2, 7.1, 9.8, style], [40.3, 1.2, 7.1, 9.8, style], [37.3, 1.2, 11.7, 13.9, style], [40.3, 1.2, 11.7, 13.9, style],
  [39.6, 2.6, 0.2, 3.9, { trim: PALE, wide: 0.25, arch: "round", glass: "paint #3a332c", bars: [1, 1], frame: "paint #3a332c", deep: 0.6 }],
]);
t.block(RED, at, -0.15, TOWER, 11.25, 11.54, 0, 0.22); t.block(IRON, at, -0.25, TOWER, 11.54, 11.66, 0, 0.4);
t.block(PALE, at, TOWER, L + 0.15, 14.85, 15.17, 0, 0.3);
for (const x of [24.6, 30.7]) t.block("metal #9a9ea3", at, x, x + 0.14, 0.3, 11.3, 0, 0.14);
// The balcony with its iron railing.
t.block(IRON, at, 30.8, 35.4, 5.95, 6.15, 0, 1.1, true);
t.beams(IRON, at, [[30.8, 7.2, 35.4, 7.2], ...Array.from({ length: 19 }, (_, i) => [30.85 + i * 0.25, 6.15, 30.85 + i * 0.25, 7.2])], 0.05, 1.05);
// Vines on a pergola beside the door.
t.block(IRON, at, 17, 22, 5.1, 5.25, 0, 1.3, true);
t.ivy(at, 120, (a, b) => [17.2 + a * 4.8, 5.1 + b * 1.4], 17);

// Dormers: a lower row with red gables, an upper row and the tower's with pale ones.
const face = (atan2(-f.u[0], f.u[1]) * 180) / PI;
const dormer = (w, x, depth, wide, y0, y1, roof) => { const p = w.at(x, 0, -depth); t.dormer([p[0], p[1]], (atan2(-w.u[0], w.u[1]) * 180) / PI, wide, y0, y1, 1.8, { wall: roof, roof, frame: FRAME }); };
for (const x of [3, 5.9, 9, 12, 14.9, 17.8, 20.4, 22.8, 26.8, 29.2, 33.6, 35.4]) dormer(f, x, 0.45, 1.1, 12.4, 14, RED);
dormer(f, 31.5, 0.45, 1.5, 12.4, 14.2, RED);
for (const x of [8.3, 18.5, 28.8, 32.7]) dormer(f, x, 2.7, 0.9, 15.4, 16.5, PALE);
for (const x of [38.6, 40.8]) dormer(f, x, 0.7, 1.05, 16, 17.6, PALE);
dormer(f, 39.7, 2.3, 0.7, 19.6, 20.5, PALE);
const west = t.wall([-22.63, 2.67], A), north = t.wall([-2.66, 9.16], [-22.63, 2.67]);
for (const x of [3.5, 7.9, 12.3]) dormer(west, x, 0.45, 1.1, 12.4, 14, RED);
for (const x of [3, 7.5, 12, 16.5]) dormer(north, x, 0.45, 1.1, 12.4, 14, RED);
// The finial on the tower.
t.turned(DARK, [17.74, 3.27], [[0.3, 22.7], [0.12, 23.2], [0.07, 23.8], [0.25, 24.05], [0.001, 24.35]], 8);
writeFileSync(process.argv[2] ?? "dillenburg-palace.glb", glb(t.s));
