// Herborn's Hohe Schule, the old university: a stone wing and a timber-framed wing around a yard, with a round stair tower in the corner and a small eight-sided turret at the end.
// Its walls, roofs and heights are from Hesse's survey office (LoD2, and DOM1 for the turrets and dormers). The yard side is drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The street sides have evenly spaced windows, because no photo here shows them.
// Run with: node site/scripts/art/herborn-high-school.mjs herborn-high-school.glb
import { readFileSync, writeFileSync } from "node:fs";
import { DARK, FRAME, LEAD, SLATE, survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("herborn.json", import.meta.url), "utf8")).hoheschule, t = survey(Number(process.argv[3])), [timber, , stone, annex] = parts;
const RUBBLE = "stone #857767", BEAM = "paint #96322b", FILL = "paint #ece4dc", LIGHT = "stone #b7a99a", SHINGLE = "slate #7e8389", BASE = 1.2;
const inRed = { trim: BEAM, wide: 0.09, bars: [2, 3] }, inStone = { trim: LIGHT, wide: 0.16, bars: [2, 4] };

// The timber-framed wing across the yard.
{
  const f = t.wall([-0.2, -1.33], [-9.5, -1.6]), L = f.long, wins = [[1.2, 0.85, 6.25, 7.85, inRed], [4.7, 0.85, 6.25, 7.85, inRed], [7.7, 1, 6.25, 7.85, inRed], [0.95, 0.8, 1.9, 3.6, inRed], [2.1, 0.8, 1.9, 3.6, inRed], [7.7, 0.9, 1.9, 3.6, inRed]];
  t.facade(f.at, [[-1, -3], [L + 0.4, -3], [L + 0.4, 8.75], [-1, 8.75]], [[-99, FILL]], wins);
  t.block(BEAM, f.at, -0.2, L, 4.65, 4.95, 0, 0.12); t.block("stone #7d7468", f.at, -0.2, L, -1, BASE + 0.35, 0, 0.06);
  const posts = [0.1, 0.65, 1.75, 2.55, 3.1, 4.15, 5.3, 6.2, 7.05, 8.35, 9.2];
  t.beams(BEAM, f.at, [[0, 8.55, L, 8.55], [0, 5.1, L, 5.1], [0, 6.1, L, 6.1], [0, 4.5, L, 4.5], [0, 1.65, L, 1.65], ...posts.flatMap((x) => [[x, 5, x, 8.6]]), ...[0.4, 1.5, 2.65, 4.05, 5.75, 7.1, 8.3, 9.2].map((x) => [x, 1.6, x, 4.6]), [1.8, 5.2, 2.5, 8.4], [3.05, 5.2, 2.55, 8.4], [0.7, 5.15, 1.7, 6.05], [1.7, 5.15, 0.7, 6.05], [2.6, 5.15, 3.9, 6.05], [3.9, 5.15, 2.6, 6.05], [8.4, 5.2, 9.1, 7.8], [2.8, 1.7, 3.9, 4.3], [6, 4.3, 6.9, 1.7], [0, 7.1, 0.65, 7.1], [3.1, 7.1, 4.15, 7.1], [5.3, 7.1, 7.05, 7.1], [8.35, 7.1, L, 7.1], [5.75, 3, 7.1, 3], [2.65, 3, 4.05, 3]], 0.19, 0.03);
  // The restaurant's green door.
  t.block("paint #1f6257", f.at, 4.2, 5.65, BASE, 4.3, 0, 0.14); t.block("paint #7fb89a", f.at, 4.42, 5.43, BASE + 0.1, 3.5, 0.1, 0.17); for (const y of [1.5, 2.65]) t.block("paint #a9bccb", f.at, 4.58, 5.27, y, y + 0.75, 0.1, 0.19); t.block("paint #26312e", f.at, 4.1, 5.75, 4.05, 4.4, 0, 0.17);
  for (const [k, d, y, w] of [[1.3, 1, 9.3, 0.85], [4.3, 1, 9.3, 0.85], [7.2, 1, 9.3, 0.85], [2.6, 3.4, 11.05, 0.6], [5.5, 3.4, 11.05, 0.6]]) { const [e, n] = f.at(k, 0, -d); t.dormer([e, n], 88.4, w, y, y + (w > 0.7 ? 1.05 : 0.6), 1.6, { wall: BEAM, ...(w < 0.7 && { glass: BEAM, frame: BEAM }) }); }
}
const rows = { every: 2.6, wide: 1, levels: [[1.7, 3.3], [6.1, 7.7]], style: inRed, only: ([, n]) => n < 0.5 };
t.walls({ walls: timber.walls.filter((w) => w.some((p) => p[1] < -3)) }, [[-99, FILL], [4.7, SHINGLE]], [], 3, rows); t.roofs(timber, SLATE);
// Two gabled bays look out to the street.
for (const x of [-7.6, -2.6]) { const f = t.wall([-10.9, -10.6], [3.3, -9.9]); t.gabled((a, b, o = 0) => f.at(a, b, o + 0.05), x + 10.9, 2.4, 8.4, 10.2, 11.7, 4, [[-0.5, 0.75, 8.9, 10.1, inRed], [0.5, 0.75, 8.9, 10.1, inRed]], { wall: SHINGLE }); }

// The stone wing, with a slate house on its roof toward the yard.
t.walls(stone, [[-99, RUBBLE]], [], 3, { every: 2.9, wide: 1.05, levels: [[1.8, 3.8], [5.8, 8.2]], style: inStone }); t.roofs(stone, SLATE); t.walls(annex, [[-99, RUBBLE]], [], 3); t.roofs(annex, LEAD);
{
  const f = t.wall([1.7, 26], [2.8, 2.2]), at = (x, y, o = 0) => f.at(x, y, o + 0.25);
  for (const x of [f.long - 3.6, 6]) { t.gabled(at, x, 4.2, 9.8, 12.4, 14.4, 5, [[-0.45, 0.75, 10.6, 12.1, { bars: [2, 3], trim: FRAME, wide: 0.05 }], [0.45, 0.75, 10.6, 12.1, { bars: [2, 3], trim: FRAME, wide: 0.05 }]], { wall: SHINGLE, over: 0.4 }); t.block(BEAM, at, x - 2.2, x + 2.2, 12.3, 12.6, 0, 0.22); t.block(BEAM, at, x - 2.15, x + 2.15, 9.6, 9.85, -0.2, 0.08); }
  // Ivy covers the foot of the wall.
  t.ivy(f.at, 300, (a, b) => { const x = f.long - 0.8 - a * 13; return [x, BASE + 0.2 + b * (3.4 + 0.7 * Math.sin(x))]; }, 11);
}
for (const n of [-1.5, 5, 11.5, 18]) t.dormer([10.35 - (n + 4.7) * 0.064, n], 3.6, 1, 12, 13, 1.4, { wall: BEAM });

/** A turret: a slate floor with windows and a curved cap, on what stands below. */
function cap(c, r, y0, y1, tip, turn) { t.turned(LEAD, c, [[r - 0.1, y0 - 0.15], [r + 0.2, y0 - 0.1], [r + 0.02, y0 + 0.25]], 8, turn); t.turned(SHINGLE, c, [[r, y0], [r, y1]], 8, turn); t.turned(BEAM, c, [[r, y1 - 0.18], [r + 0.22, y1 - 0.02], [r + 0.22, y1 + 0.1]], 8, turn); t.turned(DARK, c, [[r + 0.36, y1 + 0.05], [r + 0.36, y1 + 0.14]], 8, turn); const h = tip - y1; t.turned(SLATE, c, [[r + 0.36, y1 + 0.14], [r * 0.93, y1 + h * 0.36], [r * 0.68, y1 + h * 0.67], [r * 0.32, y1 + h * 0.88], [0.09, tip]], 8, turn); t.turned(LEAD, c, [[0.12, tip - 0.1], [0.07, tip + 0.5], [0.2, tip + 0.75], [0.05, tip + 0.95], [0.02, tip + 1.5]], 8); }
const BIG = [1.15, 0.4], SMALL = [-11.2, -2.15];
t.turned(RUBBLE, BIG, [[2.1, -3], [2, 9.1]], 24); cap(BIG, 2.1, 9.1, 12.1, 14.3, 0.5);
for (const [a, y, w, h] of [[125, 7.4, 0.5, 0.9], [105, 5, 0.6, 0.7]]) t.port(BIG, 1.98, a, w, y, y + h, { trim: "stone #a88a5c", bars: [2, 2] });
t.port(BIG, 1.98, 112, 1.1, BASE, BASE + 2.2, { glass: "wood #37291f", frame: "wood #2b201a", bars: [2, 1], trim: LIGHT });
for (const i of [1, 2, 3, 4]) { const f = t.side(BIG, 2.1, 8, i, 0.5); if (i > 1) t.window((x, y, d) => f.at(x, y, d + 0.2), 0, 0.95, 10.2, 11.5, { bars: [2, 1], side: FRAME }); }
t.turned(FILL, SMALL, [[1.55, -3], [1.55, 4.7], [1.6, 4.7], [1.6, 8.6]], 8, 0.5); cap(SMALL, 1.62, 8.6, 10.9, 12.9, 0.5);
for (let i = 0; i < 8; i++) {
  const f = t.side(SMALL, 1.6, 8, i, 0.5), h = f.half; t.beams(BEAM, f.at, [[-h, 8.45, h, 8.45], [-h, 6.05, h, 6.05], [-h, 5.1, h, 5.1], [-h, 1.6, h, 1.6], [-h + 0.08, 1.2, -h + 0.08, 8.5], [h - 0.08, 1.2, h - 0.08, 8.5], ...(i % 2 ? [[-h, 5.1, h, 6.05], [-h, 7.2, h, 7.2]] : [])], 0.17, 0.02); t.block(BEAM, f.at, -h - 0.05, h + 0.05, 4.6, 4.95, -0.1, 0.12);
  if (i % 2 === 0 || i === 1) for (const [y0, y1] of [[6.25, 7.9], [1.9, 3.7], [9.3, 10.3]]) t.window((x, y, d) => f.at(x, y, d + 0.2), 0, y0 > 9 ? 0.75 : 0.82, y0, y1, { bars: [2, 3], side: y0 > 9 ? FRAME : BEAM });
}
writeFileSync(process.argv[2] ?? "herborn-high-school.glb", glb(t.s));
