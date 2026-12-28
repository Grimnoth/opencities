// Dillenburg's town church: a cream plaster hall and choir under steep slate roofs, with a square west tower and its eight-sided spire.
// Its walls, roofs and heights are from Hesse's survey office (LoD2). The windows, the clock and the weathervane are drawn by eye from photos on Wikimedia Commons, which SOURCES.md names. The sides that they don't show are estimated.
// Run with: node site/scripts/art/dillenburg-church.mjs dillenburg-church.glb
import { readFileSync, writeFileSync } from "node:fs";
import { SLATE, survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).kirche, t = survey(Number(process.argv[3] ?? 0)), { PI, hypot } = Math;
const CREAM = "paint #e6d9b8", RED = "stone #a4644c", FRAME = "paint #b9735a", CAP = "lead #7f8488";
const gothic = { arch: "pointed", bars: [3, 6], deep: 0.4, trim: RED, wide: 0.18, side: CREAM, frame: FRAME, glass: "glass #39434c" };
/** A window in the middle of every outer wall of a part that is long enough for one. */
const walled = (part, [x, y]) => part.walls.some((w) => w.some((a) => w.some((b) => hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y) < 0.3 && hypot(a[0] - b[0], a[1] - b[1]) > 1)));
const middles = (part, w, y0, y1, o, min = 2.6) => part.floor.map((a, i) => { const b = part.floor[(i + 1) % part.floor.length], at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return hypot(b[0] - a[0], b[1] - a[1]) >= min && walled(part, at) ? [...at, w, y0, y1, o] : null; }).filter(Boolean);
/** Windows spread along one straight side. */
const along = ([a, b], [c, d], ks, w, y0, y1, o) => ks.map((k) => [a + (c - a) * k, b + (d - b) * k, w, y0, y1, o]);

const HALL_S = [[-12.6, -1.45], [6.61, -3.14]], HALL_N = [[6.93, 0.69], [-12.76, 2.4]];
const windows = {
  0: [[-10.3, 7.86], [-5.47, 7.45], [-0.73, 7.6], [4.79, 6.9]].map(([x, y]) => [x, y, 1.5, 6.2, 11, gothic]),
  1: along([4.86, -5.59], [-13.21, -3.42], [0.12, 0.38, 0.64, 0.9], 1.4, 7, 11.6, gothic),
  4: middles(parts[4], 1.6, 3.6, 9.6, gothic), 5: middles(parts[5], 1.5, 5, 10.4, gothic), 6: middles(parts[6], 1.5, 4, 10.4, gothic, 3.5), 9: middles(parts[9], 1.6, 4, 11.6, gothic),
};
// The roof windows of the survey's parts are left to the photos' small ones.
parts.forEach((part, i) => { if (i !== 7) { t.walls(part, [[-99, CREAM]], windows[i] ?? []); t.roofs(part, SLATE); } });

// The west tower: its walls up to the spire, twin bell openings on every side and a red clock below them.
const tower = parts[7], louvre = { arch: "round", bars: [1, 6], deep: 0.25, glass: "wood #4a3c33", frame: "wood #3a2f29", trim: RED, wide: 0.1 };
// The spire's own tip: the floor's corners are uneven, so their mean lies beside it.
const C = tower.roofs.flat().reduce((a, b) => (b[2] > a[2] ? b : a)).slice(0, 2);
t.walls(tower, [[-99, CREAM]], []); t.roofs(tower, SLATE);
for (const [a, b] of [[[-18.9, 6.66], [-19.53, -0.9]], [[-12.42, 6.06], [-18.9, 6.66]], [[-13.12, -1.45], [-12.42, 6.06]], [[-19.53, -0.9], [-13.12, -1.45]]]) {
  const f = t.wall(a, b), m = f.long / 2, out = [f.u[1], -f.u[0]];
  // Each wall is drawn so that its outside is away from the middle.
  const g = (a[0] - C[0]) * out[0] + (a[1] - C[1]) * out[1] > 0 ? f : t.wall(b, a);
  for (const k of [-0.55, 0.55]) t.window((x, y, d) => g.at(x, y, d + 0.18), m + k, 0.85, 19.2, 22, louvre);
  t.clock((x, y, d) => g.at(x, y, d + 0.02), m, 16.4, 1.15, "paint #7d1f2a", "metal #d9c06a");
  t.block(RED, g.at, -0.15, g.long + 0.15, 23.1, 23.45, 0, 0.18);
}
t.turned(CAP, C, [[0.12, 37.3], [0.45, 37.8], [0.45, 38.1], [0.08, 38.5], [0.05, 41], [0.001, 41.02]], 8);
t.flat("metal #c9b36a", (x, y) => [C[0] + x, C[1], y], [[0.05, 40.1], [1.1, 40.3], [0.05, 40.5]]);
t.flat("metal #c9b36a", (x, y) => [C[0] - x, C[1], y], [[-1.1, 40.3], [-0.05, 40.1], [-0.05, 40.5]]);
writeFileSync(process.argv[2] ?? "dillenburg-church.glb", glb(t.s));
