// Dillenburg's station: a long pink building with a one-floor front, a middle block with a stepped gable and a clock, and a porch with three red awnings.
// Its walls, roofs and heights are from Hesse's survey office (LoD2). The windows, doors, gable, clock, awnings and chimneys are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-station.mjs dillenburg-station.glb
import { readFileSync, writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).bahnhof, t = survey(Number(process.argv[3] ?? 0));
const PINK = "paint #dcc0b6", ROSE = "paint #bd8d84", TRIM = "stone #c29a8c", FOOT = "stone #b5877b", ROOF = "slate #67635f", RED = "paint #c4161c", FRAME = "paint #f1eee9", DOOR = "paint #6d6f70";
const style = { trim: TRIM, wide: 0.12, bars: [2, 2], frame: FRAME };

// The west face of the middle block and the porch in front of it are drawn on their own.
const front = (w) => w.every(([e, n]) => n > -4.9 && n < 6.2 && (e < -7 || (e > -5 && e < -2.6)));
for (const p of parts) t.walls({ walls: p.walls.filter((w) => !front(w)) }, [[-99, FOOT], [1.2, PINK]], [], 4, { every: 3.2, wide: 1.15, style, levels: [[2, 4.4], [7.2, 8.8], [10.6, 12.1]] });
for (const p of parts) t.roofs(p, ROOF);

// The middle block: two rows of three windows, the clock and the stepped gable.
{
  const f = t.wall([-4.87, 6.03], [-2.83, -3.81]), L = f.long, x = L / 2, at = (a, b, o = 0) => f.at(a, b, o + 0.06);
  const steps = [[0, 0], [L, 0], [L, 15.4], [L - 1.3, 15.4], [L - 1.3, 17.5], [x + 2.6, 17.5], [x + 2.6, 17.95], [x - 2.6, 17.95], [x - 2.6, 17.5], [1.3, 17.5], [1.3, 15.4], [0, 15.4]];
  t.facade(at, steps, [[-99, PINK]], [6.8, 9.6].flatMap((y) => [-2.8, 0, 2.8].map((k) => [x + k, 1.15, y, y + 1.4, style])));
  // The gable's back and its stone cap.
  t.flat(PINK, (a, b) => at(L - a, b, -0.4), steps.map(([a, b]) => [L - a, Math.max(b, 13.5)]));
  for (let i = 2; i < steps.length - 1; i++) { const [a, b] = steps[i], [c, d] = steps[i + 1]; t.quad(TRIM, at(a, b, 0.08), at(a, b, -0.45), at(c, d, -0.45), at(c, d, 0.08)); }
  t.clock(at, x, 13.5, 0.75, "paint #f4f2ec", "metal #2b2d30");
}

// The porch: three doors under red awnings. The railway's logo and the eagle above them are left out.
{
  const f = t.wall([-9.29, 5.14], [-7.3, -4.74]), L = f.long, at = (a, b, o = 0) => f.at(a, b, o + 0.6);
  const bays = [1.9, L / 2, L - 1.9];
  t.facade(at, [[0, -4], [L, -4], [L, 6.8], [0, 6.8]], [[-99, ROSE]], bays.map((c) => [c, 2.4, 1.0, 3.9, { bars: [4, 3], frame: DOOR, deep: 0.35 }]));
  for (const [a, b] of [[0, 0], [L, L]]) t.quad(ROSE, ...(a === 0 ? [at(a, -4, -0.7), at(b, -4, 0), at(b, 6.8, 0), at(a, 6.8, -0.7)] : [at(a, -4, 0), at(b, -4, -0.7), at(b, 6.8, -0.7), at(a, 6.8, 0)]));
  t.quad(ROOF, at(0, 6.8, 0), at(L, 6.8, 0), at(L, 6.8, -0.7), at(0, 6.8, -0.7));
  for (const c of bays) t.block(RED, at, c - 1.45, c + 1.45, 4.05, 4.95, 0, 0.55, true);
  for (let i = 0; i < 5; i++) t.block("stone #a9a39a", at, 0.6, L - 0.6, i * 0.2 - 0.2, i * 0.2, 0, 1.8 - i * 0.3);
}

// Two chimneys on the north wing.
for (const [e, n] of [[0.5, 9], [-0.5, 16]]) t.turned("slate #3f3f42", [e, n], [[0.55, 11], [0.55, 14.6], [0.68, 14.6], [0.68, 14.9], [0.001, 14.9]], 4, 0.5);
writeFileSync(process.argv[2] ?? "dillenburg-station.glb", glb(t.s));
