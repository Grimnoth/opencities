// The Hartighaus on Marbachstraße in Dillenburg, the old forestry office: two timber-framed floors on a tall stone base, under a slate mansard roof with a gable on its north side.
// Its walls, roof and heights are from Hesse's survey office (LoD2). The timbering, windows, plaque, roof windows and chimney are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-forestry.mjs dillenburg-forestry.glb
import { readFileSync, writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).forstamt, t = survey(Number(process.argv[3] ?? 0)), { PI, atan2 } = Math;
const PLASTER = "paint #e6e0d0", BEAM = "wood #494330", STONE = "stone #a38a66", DARK = "slate #47423f", WOOD = "paint #70382c", RED = "paint #7e2e28", GREEN = "paint #4f7a5a";
const style = { trim: WOOD, wide: 0.1, bars: [2, 4], frame: WOOD }, small = { trim: WOOD, wide: 0.08, bars: [2, 2], frame: WOOD };
for (const p of parts) t.roofs(p, DARK);

const FLOORS = [[5.2, 8.45], [8.45, 11.75]], win = (x, i, w = 0.95) => [x, w, FLOORS[i][0] + 0.9, FLOORS[i][0] + 2.7, style];

// One timber-framed side: the stone base, the windows and the beams around them.
function side(ends, axes, base = [], top = 11.77, extra = []) {
  const f = t.wall(...ends), L = f.long, at = (x, y, o = 0) => f.at(x, y, o + 0.05);
  t.facade(at, [[0, -4], [L, -4], [L, top], [0, top]], [[-99, STONE], [5.2, PLASTER]], [...base, ...axes.flatMap((x) => [win(x, 0), win(x, 1)]), ...extra]);
  const beams = [[0.11, 5.2, 0.11, 11.77], [L - 0.11, 5.2, L - 0.11, 11.77]];
  for (const [y0, y1] of FLOORS) {
    const sill = y0 + 0.82, head = y0 + 2.78, edges = [0.11, ...axes.flatMap((x) => [x - 0.58, x + 0.58]), L - 0.11];
    beams.push([0, y0 + 0.1, L, y0 + 0.1], [0, y1 - 0.1, L, y1 - 0.1], [0, sill, L, sill]);
    for (const x of edges.slice(1, -1)) beams.push([x, y0, x, y1]);
    for (const x of axes) beams.push([x - 0.58, head, x + 0.58, head], [x, y0, x, sill]);
    for (let i = 0; i + 1 < edges.length; i += 2) {
      const a = edges[i], b = edges[i + 1], w = b - a;
      if (w < 0.35) continue;
      const n = Math.max(1, Math.round(w / 1.25));
      for (let k = 0; k < n; k++) {
        const x0 = a + (w * k) / n, x1 = a + (w * (k + 1)) / n;
        if (k) beams.push([x0, y0, x0, y1]);
        beams.push(k % 2 ? [x0, y1 - 0.1, x1, sill] : [x0, sill, x1, y1 - 0.1], k % 2 ? [x0, sill, x1, y0 + 0.1] : [x0, y0 + 0.1, x1, sill], [x0, head, x1, head]);
      }
    }
  }
  t.beams(BEAM, at, beams, 0.15, 0.03);
  // The carved sill beam between the floors, with red and green tooth blocks.
  t.block(BEAM, at, 0, L, 8.33, 8.58, 0, 0.1); t.block(RED, at, 0, L, 8.56, 8.61, 0, 0.12);
  for (let x = 0.1, i = 0; x < L - 0.3; x += 0.34, i++) t.block(GREEN, at, x, x + 0.24, 8.37, 8.47, 0.1, 0.13);
  t.block(BEAM, at, -0.1, L + 0.1, 5.05, 5.3, 0, 0.12);
  t.block(RED, at, -0.2, L + 0.2, 11.6, 11.8, 0, 0.22);
  return { at, L };
}

// East, north, west and south, each from its left end to its right end as seen from outside.
const low = (x) => [x, 0.75, 3.6, 4.75, small];
side([[8.53, -4.31], [7.04, 6.35]], [1.15, 2.85, 4.75, 8.85], [low(6.55), low(8.85)]);
side([[7.04, 6.35], [-8.53, 3.75]], [3, 12.8]);
side([[-8.53, 3.75], [-6.72, -7.08]], [1.6, 4.2, 6.8, 9.4]);
side([[-6.72, -7.08], [8.53, -4.31]], [2.2, 5.6, 9.9, 13.3]);

// The gabled bay on the north side.
{
  const gable = (x, y, w) => [x, w, y, y + (w > 0.6 ? 1.45 : 0.6), w > 0.6 ? style : small];
  const f = t.wall([0.88, 7.08], [-2.77, 6.47]), L = f.long, at = (x, y, o = 0) => f.at(x, y, o + 0.05);
  t.facade(at, [[0, -4], [L, -4], [L, 14.28], [L / 2, 16.03], [0, 14.28]], [[-99, STONE], [5.2, PLASTER]], [win(0.95, 0, 0.85), win(L - 0.95, 0, 0.85), win(0.95, 1, 0.85), win(L - 0.95, 1, 0.85), gable(1.2, 12.3, 0.8), gable(L - 1.2, 12.3, 0.8), gable(L / 2 - 0.32, 14.45, 0.5), gable(L / 2 + 0.32, 14.45, 0.5)]);
  const beams = [[0.11, 5.2, 0.11, 14.28], [L - 0.11, 5.2, L - 0.11, 14.28], [L / 2, 5.2, L / 2, 14.3], [0, 14.3, L / 2, 16], [L / 2, 16, L, 14.3]];
  for (const y of [5.3, 6.02, 7.98, 8.35, 9.27, 11.23, 11.75, 12.2, 13.85, 14.3]) beams.push([0, y, L, y]);
  for (const x of [0.4, 1.5, L - 1.5, L - 0.4]) beams.push([x, 5.2, x, 14.28]);
  beams.push([0.11, 12.2, 0.7, 14.3], [L - 0.11, 12.2, L - 0.7, 14.3]);
  t.beams(BEAM, at, beams, 0.14, 0.03);
  for (const y of [8.45, 11.75]) { t.block(BEAM, at, -0.05, L + 0.05, y - 0.12, y + 0.13, 0, 0.1); for (let x = 0.1; x < L - 0.3; x += 0.34) t.block(GREEN, at, x, x + 0.24, y - 0.08, y + 0.02, 0.1, 0.13); }
  t.beams(RED, at, [[-0.15, 14.35, L / 2, 16.2], [L / 2, 16.2, L + 0.15, 14.35]], 0.16, 0.2);
  // The bay's two sides.
  for (const ends of [[[1.16, 5.36], [0.88, 7.08]], [[-2.77, 6.47], [-2.48, 4.76]]]) { const s = t.wall(...ends), a = (x, y, o = 0) => s.at(x, y, o + 0.04); t.facade(a, [[0, -4], [s.long, -4], [s.long, 14.28], [0, 14.28]], [[-99, STONE], [5.2, PLASTER]]); t.beams(BEAM, a, [[0.1, 5.2, 0.1, 14.28], [s.long - 0.1, 5.2, s.long - 0.1, 14.28], [0, 8.45, s.long, 8.45], [0, 11.75, s.long, 11.75], [0, 14.2, s.long, 14.2], [0, 5.3, s.long, 8.35], [0, 11.6, s.long, 8.55]], 0.15, 0.03); }
  // The plaque between the lower windows.
  t.block("metal #34332f", at, L / 2 - 0.33, L / 2 + 0.33, 6.7, 7.75, 0.04, 0.12); t.block("metal #34332f", at, L / 2 - 0.2, L / 2 + 0.2, 7.75, 8.05, 0.04, 0.1);
}

// Small dormers with red gables beside the bay, skylights on the east slope and the slate chimney.
const n = t.wall([7.04, 6.35], [-8.53, 3.75]), north = (atan2(-n.u[0], n.u[1]) * 180) / PI;
for (const x of [2.6, 13.2]) { const p = n.at(x, 0, -0.5); t.dormer([p[0], p[1]], north, 0.85, 12.35, 13.8, 1.4, { wall: DARK, roof: RED, frame: WOOD }); }
const e = t.wall([8.53, -4.31], [7.04, 6.35]);
for (const x of [1.6, 3.4, 5.1]) { const at = (a, b, o = 0) => e.at(a, b, o - 0.55 - (b - 12.4) * 0.3); t.beams("metal #2f3134", at, [[x, 12.6, x, 13.6]], 0.6, 0.12); t.beams("glass #8b9aa6", at, [[x, 12.68, x, 13.52]], 0.46, 0.15); }
const c = e.at(7.2, 0, -4.6);
t.turned(DARK, [c[0], c[1]], [[0.62, 15.6], [0.52, 19.2], [0.64, 19.2], [0.64, 19.4], [0.001, 19.4]], 4, 0.5 + (atan2(-e.u[0], e.u[1]) * 2) / PI);
writeFileSync(process.argv[2] ?? "dillenburg-forestry.glb", glb(t.s));
