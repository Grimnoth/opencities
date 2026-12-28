// The riding hall of Dillenburg's state stud: a long hall with a cross wing that faces the riding ground with a stone center, a pediment with a clock, round windows over arched ones, under a steep roof.
// Its walls, roofs and heights are from Hesse's survey office (LoD2). The front's windows, door, pediment, clock, roof windows and chimneys are drawn by eye from a photo on Wikimedia Commons, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/dillenburg-riding-hall.mjs dillenburg-riding-hall.glb
import { readFileSync, writeFileSync } from "node:fs";
import { DARK, survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("dillenburg.json", import.meta.url), "utf8")).reithaus, t = survey(Number(process.argv[3] ?? 0)), { PI, cos, sin, abs } = Math;
const WALL = "paint #e6e3d9", STONE = "stone #8d8674", TRIM = "stone #a39b8a", ROOF = "slate #4e5054", FRAME = "paint #eceae4", GLASS = "glass #39434c", DOOR = "wood #4a3a2c";
const tall = { arch: "round", trim: TRIM, wide: 0.25, bars: [3, 5], frame: FRAME, deep: 0.25 };

/** A round window: a stone ring, its glass and a cross of glazing bars. */
function oculus(at, x, y, r) {
  const ring = (q) => Array.from({ length: 24 }, (_, i) => [x + q * cos((i / 24) * 2 * PI), y + q * sin((i / 24) * 2 * PI)]);
  t.flat(TRIM, (a, b) => at(a, b, 0.05), ring(r + 0.25)); t.flat(GLASS, (a, b) => at(a, b, 0.07), ring(r));
  t.beams(FRAME, at, [[x - r, y, x + r, y], [x, y - r, x, y + r]], 0.08, 0.09);
}

// The front to the east, from south to north: south wing, stone center, north wing.
const SOUTH = [[20.65, -17.35], [19.99, -4.38]], MIDDLE = [[19.99, -4.38], [19.54, 4.53]], NORTH = [[19.54, 4.53], [18.86, 17.97]];
for (const [ends, bays] of [[SOUTH, [2, 6.8, 11.6]], [NORTH, [1.5, 6.3, 11.2]]]) {
  const f = t.wall(...ends), L = f.long;
  t.facade(f.at, [[0, -4], [L, -4], [L, 9.84], [0, 9.84]], [[-99, STONE], [0.8, WALL]], bays.map((x) => [x, 1.6, 1.2, 5.4, tall]));
  for (const x of bays) oculus(f.at, x, 7.4, 0.8);
  t.block(TRIM, f.at, -0.1, L + 0.1, 9.45, 9.9, 0, 0.3);
}
{
  const f = t.wall(...MIDDLE), L = f.long, x = L / 2;
  t.facade(f.at, [[0, -4], [L, -4], [L, 9.84], [0, 9.84]], [[-99, STONE]], [
    [x, 2.6, 0.2, 5.4, { arch: "round", trim: TRIM, wide: 0.4, glass: DOOR, frame: "wood #2f251d", bars: [2, 3], deep: 0.4 }],
    [x - 3, 1.3, 1.2, 4.6, tall], [x + 3, 1.3, 1.2, 4.6, tall], [x - 3, 1.5, 6.6, 8.3, { trim: TRIM, bars: [2, 2] }], [x + 3, 1.5, 6.6, 8.3, { trim: TRIM, bars: [2, 2] }],
  ]);
  oculus(f.at, x, 7.4, 0.85);
  for (const k of [0.25, 1.9, L - 1.9, L - 0.25]) t.block(TRIM, f.at, k - 0.22, k + 0.22, 0, 9.4, 0, 0.14);
  t.block(TRIM, f.at, -0.15, L + 0.15, 9.3, 9.9, 0, 0.35); t.block(TRIM, f.at, 1.6, L - 1.6, 6, 6.25, 0, 0.18);
  const at = (a, b, o = 0) => f.at(a, b, o + 0.2);
  t.gabled(at, x, 6.4, 9.8, 9.95, 11.9, 2.4, [], { wall: STONE, roof: ROOF, over: 0.3 });
  t.clock((a, b, o) => at(a, b, o), x, 10.65, 0.55, "paint #e8e5da", "metal #3a3d40");
}

// The other walls, with the same arched windows all around.
const isFront = (w) => w.every(([e]) => e > 18.5);
for (const p of parts) t.walls({ walls: p.walls.filter((w) => !isFront(w)) }, [[-99, WALL]], [], 4, { every: 4.6, wide: 1.5, style: tall, levels: [[2.6, 6.4], [7, 8.6, { bars: [2, 2] }]] });
for (const p of parts) t.roofs(p, ROOF);

// Small roof windows toward the riding ground, and two chimneys. The flag in the photo is left out, because the site shows no flags.
const small = { wall: ROOF, roof: ROOF, frame: FRAME };
for (const n of [-13.5, -9.8, -6.2, 6.2, 9.8, 13.5]) t.dormer([17.9 - n * 0.05, n], -3, 0.6, 11.7, 12.3, 1.3, small);
for (const [e, n, y] of [[17.6, -0.3, 12.7], [16.5, -0.3, 14.3]]) t.dormer([e, n], -3, 0.6, y, y + 0.6, 1.3, small);
for (const n of [-11.5, 11.5]) t.turned(STONE, [14, n], [[0.55, 13.5], [0.55, 16.3], [0.68, 16.3], [0.68, 16.55], [0.001, 16.55]], 4, 0.5);
writeFileSync(process.argv[2] ?? "dillenburg-riding-hall.glb", glb(t.s));
