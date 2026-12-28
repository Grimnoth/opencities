// The old archive building (Altes Archivgebäude) in Dillenburg: yellow plaster with red sandstone pilasters, a mansard roof with a pediment and dormers, and a clock turret with an open lantern.
// Its walls, roof and heights are from Hesse's survey office (LoD2). The windows, pilasters, pediment, dormers and turret are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-archive.mjs dillenburg-archive.glb
import { readFileSync, writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).archiv, t = survey(Number(process.argv[3] ?? 0)), { PI, atan2, cos, sin } = Math;
const YELLOW = "paint #dcc185", RED = "stone #97493a", FOOT = "stone #8a5347", ROOF = "slate #48474a", DARK = "slate #38383b", POST = "paint #8c2f2c", FRAME = "paint #f0ede6", GOLD = "paint #c9a54a", METAL = "metal #3d3f42", COPPER = "paint #6f9a86";
const style = { trim: RED, wide: 0.14, bars: [2, 4], frame: FRAME }, low = { ...style, arch: "flat" };
for (const p of parts) t.roofs(p, ROOF);

// The four walls, each from its left end to its right end as seen from outside. The first is the front, on the east.
const E = [[11.65, -16.6], [4.7, 19.72]], N = [E[1], [-11.65, 16.62]], W = [N[1], [-4.67, -19.72]], S = [W[1], E[0]];
const long = [3.8, 8.18, 12.55, 24.57, 28.99, 33.2];
for (const [side, ends] of [E, N, W, S].entries()) {
  const f = t.wall(...ends), L = f.long, at = (x, y, o = 0) => f.at(x, y, o + 0.05), wide = side % 2 === 0;
  const axes = wide ? long : [3.2, L / 2, L - 3.2];
  t.facade(at, [[0, -4], [L, -4], [L, 13.5], [0, 13.5]], [[-99, FOOT], [0.4, YELLOW]], [
    ...axes.flatMap((x) => [[x, 1.35, 1.4, 4.6, low], [x, 1.35, 7.9, 10.8, style]]),
    ...(wide ? [[L / 2, 2.1, 7.9, 10.8, low], side === 0 ? [L / 2, 1.9, 0.3, 4.3, { ...low, glass: "wood #4a2f25", deep: 0.25 }] : [L / 2, 2.1, 1.4, 4.6, low]] : []),
  ]);
  // Red sandstone: the corner pilasters, the string courses and the cornice.
  for (const [x0, x1] of [[-0.05, 1.2], [L - 1.2, L + 0.05], ...(side === 0 ? [[14.7, 15.65], [21.4, 22.35]] : [])]) for (let y = 0.4; y < 12.8; y += 0.62) t.block(RED, at, x0, x1, y, y + 0.58, 0, 0.14);
  for (const y of [5.95, 6.6]) t.block(RED, at, 1.2, L - 1.2, y, y + 0.1, 0, 0.09);
  t.block(RED, at, -0.2, L + 0.2, 12.85, 13.2, 0, 0.28); t.block(RED, at, -0.4, L + 0.4, 13.2, 13.5, 0, 0.5);
  // Dormers with red gables, on the same axes as the windows.
  const face = (atan2(-f.u[0], f.u[1]) * 180) / PI;
  for (const x of axes) { const p = at(x, 0, -0.55); t.dormer([p[0], p[1]], face, 1.3, 14.1, 16.05, 1.8, { wall: DARK, roof: POST, frame: FRAME }); }
}

// The pediment over the middle of the front.
const f = t.wall(...E), L = f.long, at = (x, y, o = 0) => f.at(x, y, o + 0.25), m = L / 2;
t.gabled(at, m, 7.3, 13.4, 13.5, 16, 3.2, [], { wall: YELLOW, roof: ROOF, over: 0.2 });
t.beams(RED, at, [[m - 3.7, 13.55, m, 16], [m, 16, m + 3.7, 13.55], [m - 3.7, 13.45, m + 3.7, 13.45]], 0.36, 0.1);
t.flat(DARK, (x, y) => at(x, y, 0.06), Array.from({ length: 12 }, (_, i) => [m + 0.28 * cos((i / 12) * 2 * PI), 14.45 + 0.28 * sin((i / 12) * 2 * PI)]));

// The turret on the ridge: a slate base with the clock, an open lantern on red posts, a dome and a weathervane.
const face = (atan2(-f.u[0], f.u[1]) * 180) / PI, half = 8.3, c = at(m, 0, -half - 0.25), mid = [c[0], c[1]], turn = 0.5 + face / 90;
t.turned(DARK, mid, [[2.3, 20.2], [2.2, 23.4], [2.45, 23.55], [2.45, 23.8], [0.001, 23.8]], 4, turn);
t.clock((x, y, o = 0) => at(x, y, o - half - 0.25 + 1.62), m, 22.35, 0.75, "paint #2b2b2e", GOLD);
for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; t.turned(POST, [mid[0] + 1.15 * cos(a), mid[1] + 1.15 * sin(a)], [[0.14, 23.8], [0.12, 26.2]], 8); }
t.turned(POST, mid, [[0.001, 26.15], [1.4, 26.15], [1.4, 26.6], [1.65, 26.75], [1.65, 26.95], [0.001, 26.95]], 8, 0.5);
t.turned(DARK, mid, [[1.35, 26.95], [1.3, 27.5], [0.95, 28.1], [0.45, 28.45], [0.12, 28.6], [0.08, 29.6], [0.001, 29.6]], 8, 0.5);
t.turned(METAL, mid, [[0.001, 29.5], [0.24, 29.75], [0.001, 30], [0.05, 30], [0.04, 32], [0.001, 32]], 8);
const top = (x, y, o = 0) => at(x, y, o - half - 0.25);
t.beams(METAL, top, [[m - 0.8, 31.4, m + 0.8, 31.4], [m + 0.45, 31.65, m + 0.8, 31.4], [m + 0.45, 31.15, m + 0.8, 31.4], [m - 0.8, 31.65, m - 0.55, 31.4], [m - 0.8, 31.15, m - 0.55, 31.4]], 0.08, 0.02);
// The two green finials on the ridge and a chimney.
for (const x of [m - 8.2, m + 8.2]) { const p = at(x, 0, -half - 0.25); t.turned(COPPER, [p[0], p[1]], [[0.12, 20.6], [0.1, 21.7], [0.3, 22], [0.22, 22.3], [0.001, 22.6]], 8); }
const k = at(m - 5.8, 0, -half - 0.25);
t.turned(DARK, [k[0], k[1]], [[0.8, 20.4], [0.8, 22.4], [0.9, 22.4], [0.9, 22.6], [0.001, 22.6]], 4, turn);
writeFileSync(process.argv[2] ?? "dillenburg-archive.glb", glb(t.s));
