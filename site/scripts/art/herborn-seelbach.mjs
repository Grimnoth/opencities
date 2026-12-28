// The Protestant church of Seelbach, a village that belongs to Herborn: a white hall under a steep hipped roof, and beside it a tower with a slate top story and a spire.
// Its outline and heights are from Hesse's survey office (LoD2), and its colors from a photo, which SOURCES.md names.
// The hall, the top story and the spire are from 1952 and 1953, and their design may still be protected, so this is a simple shape: plain walls and roofs, without windows, dormers, cornices or clocks.
// Run with: node site/scripts/art/herborn-seelbach.mjs herborn-seelbach.glb
import { writeFileSync } from "node:fs";
import { survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";
const t = survey(Number(process.argv[3])), { PI, SQRT2, atan2, hypot } = Math;
const WHITE = "paint #f1f0ec", ROOF = "slate #504d4e", SLATE = "slate #77766f";
// [along the front from left to right, out of the front, up]. 0 is the hall's left front corner, and up is from 236 m above sea.
const L = hypot(10.6, 5.9), u = [10.6 / L, 5.9 / L], o = [u[1], -u[0]], LOW = -5;
const spot = (a, b) => [-6 + u[0] * a + o[0] * b, -13.1 + u[1] * a + o[1] * b], p3 = ([a, b, z]) => [...spot(a, b), z];
const roof = (m, ...faces) => t.roofs({ roofs: faces.map((f) => f.map(p3)) }, m);
const wall = (a, b, top, m, low = LOW) => { const w = t.wall(spot(...a), spot(...b)); t.facade(w.at, [[0, low], [w.long, low], [w.long, top], [0, top]], [[-99, m]], []); };
const loop = (a0, a1, b0, b1) => [[a0, b1], [a1, b1], [a1, b0], [a0, b0]], box = (ring, top, m, low) => ring.forEach((a, i) => wall(a, ring[(i + 1) % 4], top, m, low));

// The hall.
{
  const [W, D] = [12.1, 16.6], e = 0.55, z = 11.55, top = 16.6, r1 = [W / 2, -4.1, top], r2 = [W / 2, 4.1 - D, top], [A, B, C, E] = [[-e, e, z], [W + e, e, z], [W + e, -D - e, z], [-e, -D - e, z]];
  box(loop(0, W, -D, 0), z, WHITE);
  roof(ROOF, [A, B, r1], [B, C, r2, r1], [C, E, r2], [E, A, r1, r2]);
}
// The tower.
{
  const [a0, a1, b0, b1] = [12.1, 17.7, -9.8, -3.8], ring = loop(a0, a1, b0, b1), mid = spot((a0 + a1) / 2, (b0 + b1) / 2);
  box(ring, 18.35, WHITE); box(ring, 22.35, SLATE, 18.35);
  t.turned(ROOF, mid, [[2.95, 22.34], [0.85, 24.6], [0.001, 29.05]].map(([r, z]) => [r * SQRT2, z]), 4, (atan2(u[1], u[0]) * 2) / PI + 0.5);
}
// A low room behind the tower.
box(loop(12.1, 16.4, -12.6, -9.6), 7.3, WHITE); roof("metal #8b8f91", loop(12.1, 16.6, -12.8, -9.6).map((q) => [...q, 7.3]));
writeFileSync(process.argv[2] ?? "herborn-seelbach.glb", glb(t.s));
