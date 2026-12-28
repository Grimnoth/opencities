// The Wilhelmsturm on Dillenburg's castle hill: a square tower of dark quarry stone on a crenellated base, with a round stair turret, small corner turrets and a steep slate roof.
// The base's outline and its height are from Hesse's survey office (LoD2). The tower's width, place and heights are from its surface model (DOM1). The windows, battlements and turrets are drawn by eye from photos on Wikimedia Commons, which SOURCES.md names. The sides that they don't show are estimated.
// Run with: node site/scripts/art/dillenburg-tower.mjs dillenburg-tower.glb
import { writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const t = survey(Number(process.argv[3] ?? 0)), { PI, cos, sin, hypot } = Math;
const STONE = "stone #726657", TRIM = "stone #b7a58a", ROOF = "slate #4b4d53", CAP = "lead #7f8488", DOOR = "paint #7a2e28", FRAME = "paint #d8d0bd";
const trim = { trim: TRIM, frame: FRAME, side: TRIM, wide: 0.14 };

/** The corners of a square that stands on its point, counterclockwise from the south, `r` from its middle to each corner. */
const diamond = ([x, y], r) => [[x, y - r], [x + r, y], [x, y + r], [x - r, y]];
/** A flat lid over a ring, seen from above. */
const lid = (m, ring, h) => t.flat(m, (x, y) => [x, y, h], ring);
/** A parapet around a ring: a ledge on small brackets, a low wall and its merlons. */
function parapet(ring, y, { out = 0.35, low = 0.6, merlon = 0.7, step = 1.3 } = {}) {
  ring.forEach((a, i) => {
    const f = t.wall(a, ring[(i + 1) % ring.length]), n = Math.max(2, Math.round(f.long / step)), s = f.long / n;
    for (let k = 0; k < n; k++) t.block(TRIM, f.at, s * k + s * 0.3, s * k + s * 0.7, y - 0.55, y, 0, out * 0.7);
    t.block(TRIM, f.at, -out, f.long + out, y, y + 0.25, -0.2, out);
    t.block(STONE, f.at, -out * 0.8, f.long + out * 0.8, y + 0.25, y + low, -0.25, out * 0.8, true);
    for (let k = 0; k <= n; k++) { const c = -out * 0.4 + ((f.long + out * 0.8) * k) / n; t.block(STONE, f.at, c - s * 0.27, c + s * 0.27, y + low, y + low + merlon, -0.25, out * 0.8, true); t.block(TRIM, f.at, c - s * 0.3, c + s * 0.3, y + low + merlon, y + low + merlon + 0.12, -0.28, out * 0.86, true); }
  });
}
/** A round turret that ends in a pointed slate roof. */
function turret(c, r, from, eaves, tip) {
  t.turned(TRIM, c, [[0.15, from - r * 1.6], [r * 0.6, from - r * 0.8], [r, from]], 10);
  t.turned(STONE, c, [[r, from], [r, eaves]], 10);
  t.turned(TRIM, c, [[r, eaves - 0.3], [r * 1.2, eaves], [r * 1.2, eaves + 0.25]], 10);
  t.turned(ROOF, c, [[r * 1.18, eaves + 0.2], [r * 0.12, tip]], 10);
  t.turned(CAP, c, [[0.12, tip - 0.15], [0.22, tip + 0.15], [0.05, tip + 0.4], [0.03, tip + 1.2], [0.001, tip + 1.22]], 6);
}

// The base, as the survey measured it, with a little turret at each corner.
const BASE = diamond([0, 0], 11.25), B = 9.4;
BASE.forEach((a, i) => {
  const f = t.wall(a, BASE[(i + 1) % 4]), windows = [0.27, 0.5, 0.73].flatMap((k) => [[f.long * k, 0.9, 2.2, 3.8, { ...trim, bars: [2, 3] }], [f.long * k, 0.9, 5.6, 7.2, { ...trim, bars: [2, 3] }]]);
  t.facade(f.at, [[0, -5], [f.long, -5], [f.long, B], [0, B]], [[-99, STONE]], windows);
  t.block(TRIM, f.at, -0.1, f.long + 0.1, 4.6, 4.8, 0, 0.12);
});
lid("stone #8c867c", BASE, B - 0.05);
parapet(BASE, B, { out: 0.35, low: 0.5, merlon: 0.6, step: 1.6 });
for (const c of BASE) { t.turned(TRIM, c, [[0.4, 6.8], [1.15, 8.6]], 10); t.turned(STONE, c, [[1.15, 8.6], [1.15, 12.4]], 10); parapet(Array.from({ length: 8 }, (_, i) => [c[0] + 1.15 * cos((i * PI) / 4), c[1] + 1.15 * sin((i * PI) / 4)]), 12.4, { out: 0.15, low: 0.35, merlon: 0.4, step: 0.9 }); lid("stone #8c867c", Array.from({ length: 8 }, (_, i) => [c[0] + 1.15 * cos((i * PI) / 4), c[1] + 1.15 * sin((i * PI) / 4)]), 12.5); }

// The tower.
const MID = [0.8, 0], SHAFT = diamond(MID, 6), TOP = 28.2;
SHAFT.forEach((a, i) => {
  const f = t.wall(a, SHAFT[(i + 1) % 4]), x = f.long / 2;
  // The northeast side faces the town: a door onto the base, and tall windows above it.
  const windows = i === 1
    ? [[x, 1.7, 9.6, 12.8, { ...trim, arch: "round", glass: "wood #4a2c22", frame: DOOR, bars: [2, 1] }], [x, 1.5, 15.2, 17.6, { ...trim, arch: "round" }], [x - 1.4, 0.8, 21, 22.6, trim], [x + 1.4, 0.8, 21, 22.6, trim], [x - 1.4, 0.8, 24.6, 26.2, { ...trim, arch: "round" }], [x + 1.4, 0.8, 24.6, 26.2, { ...trim, arch: "round" }]]
    : [12.5, 17, 21].map((y) => [x, 0.8, y, y + 1.5, trim]).concat([[x - 1.4, 0.8, 24.6, 26.2, { ...trim, arch: "round" }], [x + 1.4, 0.8, 24.6, 26.2, { ...trim, arch: "round" }]]);
  t.facade(f.at, [[0, 8], [f.long, 8], [f.long, TOP], [0, TOP]], [[-99, STONE]], windows);
  if (i === 1) { t.block(TRIM, f.at, x - 1.8, x + 1.8, 14.3, 14.6, 0, 0.9, true); t.block(TRIM, f.at, x - 1.8, x + 1.8, 14.6, 15.5, 0.75, 0.9, true); }
  t.block(TRIM, f.at, -0.1, f.long + 0.1, 23.4, 23.65, 0, 0.14);
});
lid("stone #8c867c", SHAFT, TOP);
parapet(SHAFT, TOP, { out: 0.5, low: 0.7, merlon: 0.7, step: 1.2 });
for (const c of SHAFT) turret(c, 0.95, 27.2, 32.4, 35.4);

// The round stair turret on the southeast side, a little higher than the walls.
const STAIR = [MID[0] + 2.9, MID[1] - 2.9];
t.turned(STONE, STAIR, [[2.3, 8], [2.3, 30.4]], 20);
t.turned(TRIM, STAIR, [[2.3, 29.4], [2.65, 30.2], [2.65, 30.7]], 20); t.turned(STONE, STAIR, [[2.55, 30.6], [2.55, 31.3]], 20); t.turned(TRIM, STAIR, [[2.7, 31.2], [2.7, 31.45]], 20);
t.turned(ROOF, STAIR, [[2.55, 31.4], [0.15, 36.6]], 20); t.turned(CAP, STAIR, [[0.2, 36.4], [0.3, 36.8], [0.06, 37.1], [0.03, 38], [0.001, 38.05]], 8);
for (const y of [13, 18.5, 24]) t.port(STAIR, 2.3, -45, 0.5, y, y + 1.1, { bars: [1, 2], frame: FRAME, trim: TRIM });

// The steep roof in the middle, with a small dormer on each side and the weathervane at the top.
const eave = diamond(MID, 4.3), tip = [...MID, 38];
eave.forEach((a, i) => {
  const b = eave[(i + 1) % 4];
  t.tri(ROOF, [...a, TOP + 0.4], [...b, TOP + 0.4], tip);
  const out = [(a[0] + b[0]) / 2 - MID[0], (a[1] + b[1]) / 2 - MID[1]], l = hypot(...out), d = l * 0.72;
  t.dormer([MID[0] + (out[0] / l) * d, MID[1] + (out[1] / l) * d], (Math.atan2(out[1], out[0]) * 180) / PI, 0.9, 30.8, 32, 1.4, { wall: ROOF, roof: ROOF, frame: FRAME });
});
t.turned(CAP, MID, [[0.25, 37.6], [0.35, 38.1], [0.08, 38.5], [0.04, 40], [0.001, 40.02]], 8);
t.flat("metal #c9b36a", (x, y) => [MID[0] + x, MID[1], y], [[0.04, 39.2], [0.8, 39.35], [0.04, 39.6]]);
t.flat("metal #c9b36a", (x, y) => [MID[0] - x, MID[1], y], [[-0.8, 39.35], [-0.04, 39.2], [-0.04, 39.6]]);

writeFileSync(process.argv[2] ?? "dillenburg-tower.glb", glb(t.s));
