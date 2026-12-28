// Leonhard's Tower in Herborn, a gate tower of the town wall: rough stone, a steep slate roof and a pointed arch that was later closed with timber framing.
// Its outline and heights are from Hesse's survey office (LoD2). The arch, its framing, the dormer and the ivy are drawn by eye from a photo on the town's own website, which SOURCES.md names. The sides that no photo shows are plain.
// Run with: node site/scripts/art/herborn-tower.mjs herborn-tower.glb
import { readFileSync, writeFileSync } from "node:fs";
import { FRAME, survey } from "./herborn-survey.mjs";
import { glb } from "./tools.mjs";

const { parts } = JSON.parse(readFileSync(new URL("herborn.json", import.meta.url), "utf8")).leonhardsturm, t = survey(Number(process.argv[3]));
const ROUGH = "stone #78705f", ROOF = "slate #6d655c", RED = "paint #8e2f28", PLASTER = "paint #e9e2d2", TOP = 13.8, S = [[-1.1, -4.8], [5, -1.9]], e = 0.35;
const ring = [...S, [1.9, 4], [-3.8, 1.2]], mid = [0.5, -0.4], ridge = [[1.0, -1.3], [0.0, 0.9]];
ring.forEach((a, i) => {
  const b = ring[(i + 1) % 4], f = t.wall(a, b), front = i === 0;
  const holes = front ? [] : [[f.long / 2, 0.4, 10.6, 11.7, { bars: [1, 1], glass: "paint #24262a", frame: ROUGH, deep: 0.35 }]];
  if (!front) return t.facade(f.at, [[0, -4], [f.long, -4], [f.long, TOP], [0, TOP]], [[-99, ROUGH]], holes);
  // The tall arch: a dark passage below, which trees hide in the photo, and a timber wall with two windows in its point.
  const x = f.long / 2, w = 4, sill = 7.6, crown = 11.6;
  t.facade(f.at, [[0, -4], [f.long, -4], [f.long, TOP], [0, TOP]], [[-99, ROUGH]], [[x, w, 0.2, crown, { arch: "pointed", glass: PLASTER, frame: "stone #a39a8a", deep: 0.45, bars: [1, 1], thick: 0.05 }]]);
  const at = (p, q, o = 0) => f.at(p, q, o - 0.42);
  t.quad("paint #2a2725", at(x - 1.95, 0.2, 0.04), at(x + 1.95, 0.2, 0.04), at(x + 1.95, 4.2, 0.04), at(x - 1.95, 4.2, 0.04));   t.beams(RED, at, [[x - 2, sill, x + 2, sill], [x - 2, 4.3, x + 2, 4.3], [x - 1.75, 9, x + 1.75, 9], [x - 1.15, 10.3, x + 1.15, 10.3], [x, 10.3, x, 11.5], [x - 0.75, sill, x - 0.75, 10.3], [x + 0.75, sill, x + 0.75, 10.3], [x, 4.3, x, 10.3], [x - 1.9, sill, x - 0.8, 9], [x + 1.9, sill, x + 0.8, 9], [x - 1.9, 4.4, x - 1, sill], [x + 1.9, 4.4, x + 1, sill], [x - 1, 4.3, x - 1, sill], [x + 1, 4.3, x + 1, sill]], 0.17, 0.03);
  for (const k of [-0.38, 0.38]) t.window((p, q, o) => at(p, q, o + 0.22), x + k, 0.52, 9.12, 10.2, { side: RED, bars: [1, 2], frame: FRAME });
});
// The roof is steep and ends in a short ridge.
{
  const eave = ring.map(([x, y]) => { const d = [x - mid[0], y - mid[1]], l = Math.hypot(...d); return [x + (d[0] / l) * e * 1.4, y + (d[1] / l) * e * 1.4, TOP - 0.15]; }), [r, q] = ridge.map((p) => [...p, 18.9]), [a, b, c, d] = eave;
  t.tri(ROOF, a, b, r); t.quad(ROOF, b, c, q, r); t.tri(ROOF, c, d, q); t.quad(ROOF, d, a, r, q); t.flat("wood #4b4038", (x, y) => [x, y, TOP - 0.17], [a, d, c, b].map((p) => p.slice(0, 2)));
  t.quad("wood #4b4038", d, c, b, a);
}
t.dormer([2.0, -2.45], -64.6, 1, 15.2, 16.2, 1.3, { wall: RED, roof: ROOF, glass: "wood #5d4335", frame: RED });
// Ivy climbs the side toward the wall walk.
{
  const f = t.wall(ring[1], ring[2]);
  t.ivy(f.at, 230, (a, b) => { const up = a ** 1.2 * 12.4; return [0.5 + b * (f.long * 0.8 - up * 0.26), up + 0.3]; });
}
writeFileSync(process.argv[2] ?? "herborn-tower.glb", glb(t.s));
