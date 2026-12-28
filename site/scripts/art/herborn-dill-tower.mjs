// The Dillturm, the round tower at the northeast corner of Herborn's old town wall: rubble stone, a wider top story on a ring of stone brackets and a steep slate roof.
// Its place and the height of its roof are from Hesse's surface model. Its width, the brackets, openings, doors and the stub of the old wall are drawn by eye from a photo, which SOURCES.md names. The sides that it doesn't show are estimated.
// Run with: node site/scripts/art/herborn-dill-tower.mjs herborn-dill-tower.glb
import { writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const t = survey(Number(process.argv[3])), { PI, cos, sin } = Math, O = [0, 0], LOW = -4;
const WALL = "stone #7c7264", WARM = "stone #807161", DARK = "stone #55504a", ROOF = "slate #6b6a69", HOLE = "paint #26241f", BEAM = "paint #33302e", LEAD = "metal #59666c", RED = "paint #7d3a33";
/** The side that the photo shows, in degrees: 90 is north and 180 west. */
const SEEN = 160, R = 2.9, TOP = 3.12, SIDES = 10, turn = (SEEN + 3) / 36 - 0.5;
/** A place on the round wall, `a` degrees around: across, up and out. */
const on = (a, r = R) => { const g = (a * PI) / 180, out = [cos(g), sin(g)]; return (x, y, d = 0) => [out[0] * (r + d) - out[1] * x, out[1] * (r + d) + out[0] * x, y]; };

t.turned(WARM, O, [[R + 0.05, LOW], [R, 7.8]], 32); t.turned(WALL, O, [[R, 7.8], [R, 13.5]], 32);
// The top story has ten sides, and stands on a ring of dark brackets.
t.turned(DARK, O, [[R, 13.3], [TOP / cos(PI / SIDES) - 0.05, 13.65]], SIDES, turn); t.turned(WALL, O, [[TOP / cos(PI / SIDES), 13.6], [TOP / cos(PI / SIDES), 15.75]], SIDES, turn);
for (let i = 0; i < 28; i++) t.block(DARK, on((i * 360) / 28), -0.17, 0.17, 13.15, 13.55, -0.1, 0.33, true);
for (let i = 0; i < SIDES; i++) { const w = t.side(O, TOP / cos(PI / SIDES), SIDES, i, turn); t.block(HOLE, w.at, -0.31, 0.31, 14.95, 15.6, -0.1, 0.02); }
t.turned(BEAM, O, [[3.1, 15.55], [3.55, 15.6], [3.6, 15.78]], SIDES, turn); t.turned(ROOF, O, [[3.62, 15.76], [2.95, 16.6], [2.3, 17.7], [0.12, 23.2]], SIDES, turn);
t.turned(LEAD, O, [[0.2, 23], [0.07, 23.9], [0.18, 23.95], [0.25, 24.12], [0.18, 24.3], [0.03, 24.36], [0.03, 25.2], [0.001, 25.22]], 10);
{ const g = on(SEEN - 60, 0.03); for (const k of [1, -1]) t.flat("metal #5f7d74", (x, y) => { const [e, n, z] = g(0, y, x); return k > 0 ? [e, n, z] : [e + 0.001, n, z]; }, [[0, 24.8], [0.55, 24.85], [0.55, 25.1], [0, 25.1]]); }
// Slits for light, the upper door, which the wall walk once led to, and the door on the ground.
for (const a of [SEEN + 41, SEEN - 57, SEEN + 140, SEEN - 150]) { const at = on(a); t.block(DARK, at, -0.2, 0.2, 10.2, 11.5, -0.15, 0.03); t.block(HOLE, at, -0.11, 0.11, 10.3, 11.4, -0.1, 0.045); }
t.window((x, y, d = 0) => on(SEEN - 9)(x, y, d + 0.26), 0, 1.05, 4.9, 7, { arch: true, trim: DARK, wide: 0.28, out: -0.19, glass: "wood #6f6863", frame: RED, side: RED, bars: [2, 1], deep: 0.18 });
t.window((x, y, d = 0) => on(SEEN - 62)(x, y, d + 0.26), 0, 0.8, 0.05, 2.1, { arch: true, trim: DARK, wide: 0.15, out: -0.19, glass: "wood #84423a", frame: RED, side: RED, bars: [2, 1], deep: 0.18 });
// What is left of the town wall leans against the tower, and slopes down away from it.
{
  const at = on(SEEN - 26), w = 0.7, line = [[-0.5, 6.3], [0.35, 6.2], [0.75, 4.6], [1.15, 3], [1.3, 0.2], [1.3, LOW]];
  line.slice(1).forEach(([d1, y1], i) => { const [d0, y0] = line[i]; t.quad("stone #696156", at(-w, y1, d1), at(w, y1, d1), at(w, y0, d0), at(-w, y0, d0)); });
  for (const k of [-1, 1]) for (let i = 0; i + 1 < line.length; i++) { const [[d0, y0], [d1, y1]] = [line[i], line[i + 1]], q = [at(k * w, y1, -0.5), at(k * w, y1, d1), at(k * w, y0, d0), at(k * w, y0, -0.5)]; t.quad("stone #6d6458", ...(k > 0 ? q.reverse() : q)); }
}
writeFileSync(process.argv[2] ?? "herborn-dill-tower.glb", glb(t.s));
